import { syncTeams, panelClient } from './account.mjs';
// Real-host feasibility checks for inherited models, approval and private archives.
import { launchUrl } from './launch.mjs';
import { reportResult } from './result.mjs';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
// Signing out is the panel's and `teamwork dsh`'s, not `/teamwork`'s: the test reaches it as `teamwork dsh` does.
const { call: socketCall } = await import(new URL('../../lib/dsh-commands.js', import.meta.url));
const { controlSocketPath } = await import(new URL('../../lib/control-socket.js', import.meta.url));
const signOut = () => socketCall(controlSocketPath(process.env.DSH_TEAMWORK_TEST_CACHE), 'logout', {});
export const inject = [
  'agents',
  'agentPresets',
  'tools',
  'pluginManager',
  'dshTeamwork',
  'commands',
  'connection',
];
export function apply(ctx) {
  const timer = setTimeout(async () => {
    let server;
    const disposers = [];
    try {
      const preset = 'assistant-feasibility';
      disposers.push(
        await ctx.agentPresets.register({ id: preset, name: 'Assistant feasibility', plugins: [] }),
      );
      const id = `assistant-${process.pid}`;
      await ctx.agents.create({
        sessionId: id,
        meta: { cwd: process.env.DSH_TEAMWORK_TEST_CWD, agentPreset: preset },
        setup: async (child) => {
          await ctx.agentPresets.mount(child, preset);
        },
      });
      const agent = ctx.agents.get(id);
      agent.model.select({ provider: 'local-fixture', model: 'local-model' });
      await ctx.agentPresets.select(agent, preset);
      assert.deepEqual(agent.model.current(), { provider: 'local-fixture', model: 'local-model' });
      const snapshot = JSON.parse(await readFile(process.env.DSH_TEAMWORK_TEST_SNAPSHOT, 'utf8'));
      snapshot.configs.push({
        id: 'assistant',
        builtin: 'team-assistant',
        kind: 'preset',
        name: 'Team assistant',
        version: 1,
        data: {
          systemPrompt: 'Help the team',
          requiredTools: [],
          optionalTools: [],
        },
      });
      await syncTeams(ctx,[snapshot]);
      const publisherId = `publisher-${process.pid}`;
      await ctx.agents.create({
        sessionId: publisherId, meta: { cwd: process.env.DSH_TEAMWORK_TEST_CWD, agentPreset: preset },
        setup: async child => { await ctx.agentPresets.mount(child, preset); },
      });
      const publisher = ctx.agents.get(publisherId);
      publisher.model.select({ provider: 'local-fixture', model: 'local-model' });
      await ctx.agentPresets.select(publisher, preset);
      // DSH 0.2.2 resolves a step's tool set before a batch runs it; 0.2.3 runs a batch from the agent's own tools.
      const resolveTools = async agent => typeof ctx.tools.resolve === 'function'
        ? await ctx.tools.resolve({ agent, modelSelection: agent.model.current(), signal: new AbortController().signal })
        : undefined;
      let nativeTools = await resolveTools(publisher);
      const prepared = await ctx.tools.execute({
        agent: publisher, toolSet: nativeTools, signal: new AbortController().signal,
        calls: [{ type: 'tool-call', id: 'prepare-native', name: 'teamwork_prepare_preset', arguments: '{"localPresetId":"standard"}' }],
      });
      assert(!JSON.stringify(prepared).includes('published":false'), 'A personal preset cannot run a team tool');
      nativeTools?.dispose();
      const teamPreset = `team:${snapshot.teamId}:assistant`;
      await ctx.agentPresets.select(publisher, teamPreset);
      nativeTools = await resolveTools(publisher);
      // The legacy grammar is not a model request. The skill must offer migration, even for a retired command.
      const legacy = await ctx.commands.execute(publisher, '/teamwork status', [], new AbortController().signal);
      assert.match(legacy.result.text, /\/teamwork-cli help/);
      if (typeof ctx.tools.include === 'function') {
        const select = await ctx.commands.execute(agent, '/teamwork', [], new AbortController().signal);
        assert.equal(select.result.kind, 'success', select.result.text);
        assert.match(select.result.text, /\/teamwork @[a-f0-9]+ <task>/);
        assert.match(select.result.text, /local-fixture\/local-model/);
      }
      // `/teamwork-cli` reads team content with the CLI's words, through the plugin's sign-in, as the agent.
      const spaces = await ctx.commands.execute(publisher, '/teamwork-cli knowledge spaces', [], new AbortController().signal);
      assert.equal(spaces.result.kind, 'success', spaces.result.text);
      assert.equal(spaces.result.text, 's1  Handbook  (your change lands directly)');
      const unknown = await ctx.commands.execute(publisher, '/teamwork-cli status', [], new AbortController().signal);
      assert.equal(unknown.result.kind, 'error');
      assert.match(unknown.result.text, /Unknown \/teamwork-cli command: status/);
      publisher.session.append('turn/start', { turn: 1 });
      publisher.session.append('approval/policy', { policy: 'ask' });
      const approveShare = ctx.on('approval/request', async (req, next) => req.toolName === 'teamwork_share_preset' ? 'allowed-once' : next(), { prepend: true });
      const publishNative = async (name) => JSON.stringify(await ctx.tools.execute({
        agent: publisher, toolSet: nativeTools, signal: new AbortController().signal,
        calls: [{
          type: 'tool-call', id: `publish-${name}`, name: 'teamwork_share_preset',
          arguments: JSON.stringify({ config: { kind: 'preset', name, data: { description: 'Native share', systemPrompt: 'Shared native persona', requiredTools: [], optionalTools: [] } }, baseVersion: 0 }),
        }],
      }));
      try {
        const published = await publishNative('Native shared');
        assert(published.includes('published":true') && published.includes('synced":true'), published);
        // The result names the entry; it links nowhere, since members find it in DSH's panel.
        assert(published.includes('configVersion":1') && published.includes('configId":"shared-1') && !published.includes('?item='), published);
        assert(!published.includes('host-token'), 'The tool result never exposes the platform token');
        assert((await ctx.agentPresets.list()).some(item => item.id === 'team:host-smoke:shared-1'), 'Publication sync immediately registers the team preset');
        assert.equal(ctx.agentPresets.presetForSession(publisher.session), teamPreset, 'Publishing does not change the team session preset');
        await fetch(`${process.env.DSH_TEAMWORK_TEST_SERVER}/__test/fail-next-sync`, { method: 'POST' });
        const unsynced = await publishNative('Native unsynced');
        assert(unsynced.includes('published":true') && unsynced.includes('synced":false'), unsynced);
        assert(!(await ctx.agentPresets.list()).some(item => item.id === 'team:host-smoke:shared-2'), 'A failed sync never claims the new preset is available');
      } finally {
        approveShare(); nativeTools?.dispose();
      }
      await signOut();
      await syncTeams(ctx,[snapshot]);
      const selection = await ctx.commands.execute(
        agent,
        '/teamwork-cli use assistant',
        [],
        new AbortController().signal,
      );
      assert.equal(selection.result.kind,'success',selection.result.text);
      assert.equal(ctx.agentPresets.serviceFor(agent,'teamworkPreset')?.teamId,snapshot.teamId);
      assert.deepEqual(
        agent.model.current(),
        { provider: 'local-fixture', model: 'local-model' },
        'Team inherited preset must preserve model',
      );
      const freshResult = await ctx.commands.execute(
        agent,
        '/teamwork-cli new assistant',
        [],
        new AbortController().signal,
      );
      assert.equal(freshResult.result.kind, 'success', freshResult.result.text);
      const freshId = freshResult.result.text.match(/Created session ([a-z0-9-]+)/)[1];
      assert.deepEqual(
        ctx.agents.get(freshId).model.current(),
        agent.model.current(),
        'New inherited session retains the current model',
      );
      const toolSet = await resolveTools(agent);
      const query = await ctx.tools.execute({
        agent,
        toolSet,
        signal: new AbortController().signal,
        calls: [
          {
            type: 'tool-call',
            id: 'assistant-status',
            name: 'teamwork_query',
            arguments: '{"action":"status"}',
          },
        ],
      });
      assert(JSON.stringify(query).includes('host-smoke'), 'Query uses the bound team');
      agent.session.append('turn/start', { turn: 1 });
      agent.session.append('approval/policy', { policy: 'never' });
      const denied = await ctx.tools.execute({
        agent,
        toolSet,
        signal: new AbortController().signal,
        calls: [
          {
            type: 'tool-call',
            id: 'teamwork-real-denied',
            name: 'teamwork_manage',
            arguments: JSON.stringify({
              action: 'createConfig',
              input: { kind: 'preset', name: 'Never publish', data: { systemPrompt: '' } },
            }),
          },
        ],
      });
      assert(
        /denied|DENIED|rejected/.test(JSON.stringify(denied)),
        'Real Teamwork mutation cannot bypass host approval',
      );
      agent.session.append('approval/policy', { policy: 'ask' });
      let invalidate = false;
      const answer = ctx.on(
        'approval/request',
        async (req, next) => {
          if (req.toolName !== 'teamwork_new_session') return next();
          if (invalidate)
            await signOut();
          return 'allowed-once';
        },
        { prepend: true },
      );
      try {
        const accepted = await ctx.tools.execute({
          agent,
          toolSet,
          signal: new AbortController().signal,
          calls: [
            {
              type: 'tool-call',
              id: 'teamwork-approved',
              name: 'teamwork_new_session',
              arguments: '{"id":"assistant"}',
            },
          ],
        });
        assert(
          JSON.stringify(accepted).includes('Created session'),
          'Trusted host approval executes the real Teamwork operation',
        );
        invalidate = true;
        const expired = await ctx.tools.execute({
          agent,
          toolSet,
          signal: new AbortController().signal,
          calls: [
            {
              type: 'tool-call',
              id: 'teamwork-expired',
              name: 'teamwork_new_session',
              arguments: '{"id":"assistant"}',
            },
          ],
        });
        assert(
          !JSON.stringify(expired).includes('Created session') && /expired|enabled team|team preset|not available|not executable/i.test(JSON.stringify(expired)),
          `Account changes during host approval must invalidate the operation: ${JSON.stringify(expired)}`,
        );
      } finally {
        answer();
      }
      toolSet?.dispose();
      let mutations = 0;
      disposers.push(
        ctx.tools.register({
          name: 'assistant_feasibility',
          description: 'Test confirmation',
          parameters: {
            type: 'object',
            properties: { confirm: { type: 'boolean' } },
            additionalProperties: false,
          },
          output: {
            schema: {
              type: 'object',
              properties: { ok: { type: 'boolean' } },
              required: ['ok'],
              additionalProperties: false,
            },
            render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
          },
          execute: async () => {
            mutations++;
            return { ok: true };
          },
        }),
      );
      disposers.push(
        ctx.on('tools/pre-execute', (exec, next) =>
          exec.name === 'assistant_feasibility'
            ? { kind: 'ask', reason: 'Approve exact test mutation' }
            : next(),
        ),
      );
      agent.session.append('approval/policy', { policy: 'never' });
      const result = await ctx.tools.execute({
        agent,
        signal: new AbortController().signal,
        calls: [
          {
            type: 'tool-call',
            id: 'assistant-denied',
            name: 'assistant_feasibility',
            arguments: '{"confirm":true}',
          },
        ],
      });
      assert.equal(mutations, 0, 'Model arguments cannot grant approval');
      assert(
        JSON.stringify(result).includes('denied') ||
          JSON.stringify(result).includes('DENIED') ||
          JSON.stringify(result).includes('rejected'),
        'Approval must refuse this call',
      );
      const archive = await readFile(process.env.DSH_TEAMWORK_TEST_ARCHIVE);
      const token = randomBytes(16).toString('hex');
      server = createServer((req, res) => {
        if (req.headers.authorization !== `Bearer ${token}`) {
          res.writeHead(401);
          res.end();
          return;
        }
        res.end(archive);
      });
      await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
      const url = `http://127.0.0.1:${server.address().port}/package`;
      assert.equal((await fetch(url)).status, 401);
      const bytes = Buffer.from(
        await (await fetch(url, { headers: { Authorization: `Bearer ${token}` } })).arrayBuffer(),
      );
      assert.equal(
        createHash('sha256').update(bytes).digest('hex'),
        createHash('sha256').update(archive).digest('hex'),
      );
      const archiveDirectory = `${process.env.DSH_TEAMWORK_TEST_CWD}/teamwork-packages`;
      await mkdir(archiveDirectory, { recursive: true });
      const path = `${archiveDirectory}/${createHash('sha256').update(bytes).digest('hex')}.tgz`;
      await writeFile(path, bytes, { mode: 0o600 });
      const installed = await ctx.pluginManager.installBundle(path, {
        saveExact: true,
        enabled: false,
      });
      assert(!installed.error, JSON.stringify(installed.error));
      const bundle = (await ctx.pluginManager.listBundles()).find(
        (b) => b.name === '@teamwork-test/fixture',
      );
      assert(bundle?.installed, 'Local archive installed through real manager');
      assert.equal(bundle.enabled, false, 'Private plugin starts disabled');
      await rm(path);
      assert(
        (await ctx.pluginManager.listBundles()).some(
          (b) => b.name === '@teamwork-test/fixture' && b.installed,
        ),
        'Installed package survives source deletion',
      );
      const origin = ctx.get('webServer').getOrigin();
      const launch = new URL(launchUrl(ctx, ctx.get('webServer')));
      const exchange = await fetch(launch, { redirect: 'manual' });
      const cookie = exchange.headers.get('set-cookie')?.split(';', 1)[0];
      assert(cookie, 'The root launch token exchanges for the owner browser cookie');
      const panelCall = async (route, body) => {
        const url = new URL(origin);
        url.pathname = `/api/teamwork/${route}`;
        return fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(body) });
      };
      const localResponse = await panelCall('local-plugins', {});
      assert.equal(localResponse.status, 200);
      const local = await localResponse.json();
      const localFixture = local.find((plugin) => plugin.name === '@teamwork-test/fixture');
      assert(localFixture?.fromTeamwork && !localFixture.shareable, 'A Teamwork-installed plugin is not offered back for sharing');
      assert(!('directory' in localFixture), 'The browser response never carries a local directory');
      const localPresetResponse = await panelCall('local-presets', {});
      assert.equal(localPresetResponse.status, 200);
      const localPresets = await localPresetResponse.json();
      assert(localPresets.every((preset) => !['standard', 'cordis', 'ptc', 'creator'].includes(preset.id) && !preset.id.startsWith('team:')),
        'DSH built-in modes and synchronized team presets stay out of local presets');
      const unauthenticated = await panelCall('prepare-share', { teamId: 'host-smoke', name: '@teamwork-test/fixture', version: '1.0.0' });
      assert.equal(unauthenticated.status, 400, 'Local preparation still requires a signed-in team');
      await reportResult({
          passed: true,
          checks: [
            'inherited local model',
            'registered tool uses real executor',
            'trusted host approval executes operation',
            'account change invalidates approval',
            'model confirm cannot bypass host approval',
            'authenticated private download',
            'digest verification',
            'local archive installation disabled',
            'installed package survives source deletion',
            'panel lists local plugins without paths',
            'Teamwork-installed plugins are not shared back',
            'DSH built-in and team presets are excluded from local presets',
            'local share requires a signed-in team',
            'personal session may not prepare a team preset',
            'team preset publication approval and immediate sync',
            'publication survives sync failure without an availability claim',
          ],
        });
    } catch (error) {
      await reportResult({ passed: false, error: String(error), stack: error.stack });
    } finally {
      if (server) {
        server.closeAllConnections();
        await new Promise((resolve) => server.close(resolve));
      }
      for (const dispose of disposers.reverse()) await dispose();
    }
  }, 3000);
  ctx.effect(() => () => clearTimeout(timer));
}
