import { createHash } from 'node:crypto';
import { expect, test, vi } from 'vitest';
import { mkdir, mkdtemp, readdir, utimes, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { existsSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { RelayLink } from '../src/relay.js';
import { Bridge } from '../src/bridge.js';
import { PhoneSecurity } from '../src/phone-security.js';
import { apply } from '../src/index.js';
import { TeamworkClient } from '../src/client.js';
import { recordDownload } from '../src/package-archives.js';
import { sessionTeamsPath } from '../src/session-team.js';
import { presetStampPath } from '../src/preset-session.js';
import type { FetchRoute, PanelState } from '../src/panel.js';

async function boundCache(path:string,snapshot:object) {
  const token='test-plugin-login',server='http://localhost:3800';
  await writeFile(path.replace('.json','.token.json'),JSON.stringify({server,token}));
  await writeFile(path,JSON.stringify({...snapshot,identity:{server,account:'member:test',credential:createHash('sha256').update(token).digest('hex')}}));
}

test('a panel request reads the plugin inventory once and sees changes on the next request', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'teamwork-panel-'));
  const cachePath = join(dir, 'cache.json');
  const teamworkArchive = `file:${join(dir, 'teamwork-packages', `${'a'.repeat(64)}.tgz`)}`;
  const configs = [
    { id: 'plugin', kind: 'plugin', name: 'Plugin', version: 1, data: { package: 'fixture', version: '1.0.0' } },
    ...Array.from({ length: 8 }, (_, i) => ({ id: `preset-${i}`, kind: 'preset', name: `Preset ${i}`, version: 1,
      data: { provider: 'fixture', model: 'model' } })),
  ];
  const snapshot = { teams: [{ teamId: 'team', teamName: 'Team', role: 'member', configs }] };
  await boundCache(cachePath,snapshot);
  const network = vi.spyOn(globalThis,'fetch').mockImplementation(async () => new Response(null,{status:503}));
  let enabled = true;
  const registry = { items: [] as { id: string; path: string; title: string }[], list() { return this.items; } };
  const persona = (prefix: string) => ({ name: '@deepseek-ai/dsh-persona', config: { prefix } });
  const presetEntry = (entryId: string, id: string, name: string, plugins: unknown[]) => ({ options: { id: entryId, name: '@deepseek-ai/dsh-agent-preset', config: { id, name, plugins } } });
  const manager = {
    listBundles: vi.fn(async () => [
      { name: '@dsh-teamwork/dsh-teamwork', version: '0.26.0', availability: 'profile', installed: true, enabled, meta: { title: 'DSH Teamwork', description: 'Teamwork itself' }, rows: [{ entryId: 'self' }] },
      { name: 'fixture', version: '1.0.0', availability: 'profile', installed: true, enabled, meta: { title: 'Local fixture', description: 'Local description' }, rows: [{ entryId: 'entry' }] },
      { name: 'team-installed', version: '1.0.0', availability: 'profile', installed: true, enabled, source: teamworkArchive, meta: { title: 'Team installed' }, rows: [{ entryId: 'team-entry' }] },
      { name: '@deepseek-ai/dsh-base', availability: 'installation', official: true, installed: true, rows: [
        { rowId: 'preset-standard', moduleName: '@deepseek-ai/dsh-agent-preset' },
        { rowId: 'preset-ptc', moduleName: '@deepseek-ai/dsh-agent-preset' },
      ] },
    ]),
    listPlugins: vi.fn(async () => [{ entryId: 'entry', enabled, fiberPhase: 'active' }]),
    removeBundle: vi.fn(async (_name: string) => ({ application: 'applied' })),
    setBundleEnabled: vi.fn(async (_name: string, _enabled: boolean) => ({ application: 'applied' })),
    installBundle: vi.fn(async (_target: string) => ({ application: 'applied' })),
  };
  const routes = new Map<string, FetchRoute>();
  const cleanup: Array<() => unknown> = [];
  const services: Record<string, any> = {
    pluginManager: manager,
    pluginPackages: { packageOf: vi.fn((name: string) => ({ name, version: '1.0.0', dir: `/private/${name}`, manifest: {} })) },
    loader: { entries: () => [
      presetEntry('preset-standard', 'standard', 'Standard', [persona('Host')]),
      presetEntry('preset-ptc', 'ptc', 'PTC', [persona('Host')]),
      presetEntry('local-review-row', 'local-review', 'Local review', [persona('Review the code')]),
      presetEntry('custom-row', 'custom', 'Custom composition', []),
    ] },
  };
  const ctx: any = {
    llm: { registerAdapter: () => Object.assign(() => {}, { replace() {} }) },
    sessionProjections: { register: async () => ({ dispose() {} }) },
    agentPresets: {
      config: { default: 'standard' },
      register: async () => async () => {},
      remoteExportList: async () => ({ presets: [
        { id: 'standard', name: 'Standard', isDefault: true },
        { id: 'ptc', name: 'PTC', isDefault: false },
        { id: 'team:team:plugin', name: 'Synced team', isDefault: false },
        { id: 'local-review', name: 'Local review', description: 'Review locally', isDefault: false },
        { id: 'custom', name: 'Custom composition', isDefault: false },
      ] }),
    },
    agents: { get: () => undefined },
    logger: { warn: vi.fn(), debug() {} },
    get: (name: string) => services[name],
    provide: (name: string, service: unknown) => { services[name] = service; },
    on: () => () => {},
    effect: (fn: () => (() => unknown)) => { cleanup.push(fn()); },
    connection: { fetch: { register: (route: FetchRoute) => { routes.set(route.path, route); return async () => {}; } } },
    inject: (names: string[], fn: (ctx: unknown) => void) => {
      if (names.length === 1 && names[0] === 'connection') fn(ctx);
      if (names.length === 1 && names[0] === 'workspaceRegistry') fn({ workspaceRegistry: registry, effect: ctx.effect });
    },
  };
  try {
    await apply(ctx, { apiEndpoint: 'http://localhost:3800', cachePath, autoSync: false });
    const read = async (): Promise<PanelState> => {
      const response = await routes.get('/api/teamwork/state')!.fetch(new Request('http://localhost/api/teamwork/state', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }));
      expect(response.status).toBe(200);
      return response.json();
    };
    // A team that never chose lands in DSH's own default workspace, else DSH's first, so its sessions are grouped.
    registry.items = [{ id: 'w1', path: '/work/first', title: 'first' }, { id: 'w2', path: '/docs/deepseek-harness/default-workspace', title: 'default-workspace' }];
    expect((await read()).teams.map(t => t.workspace)).toEqual(['/docs/deepseek-harness/default-workspace']);
    registry.items = registry.items.slice(0, 1);
    expect((await read()).teams.map(t => t.workspace)).toEqual(['/work/first']);
    registry.items = [];
    manager.listBundles.mockClear(); manager.listPlugins.mockClear();
    const first = await read();
    // With no DSH workspace, it starts in the folder DSH was started in.
    const started = realpathSync(process.cwd());
    expect(first.teams.map(t => t.workspace)).toEqual([started]);
    const setWorkspace = (body: unknown) => routes.get('/api/teamwork/workspace')!.fetch(new Request('http://localhost/api/teamwork/workspace', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }));
    expect((await setWorkspace({ teamId: 'team', path: '/not/a/workspace' })).status).toBe(400);
    expect((await setWorkspace({ teamId: 'other', path: started })).status).toBe(400);
    expect((await setWorkspace({ teamId: 'team', path: started })).status).toBe(200);
    expect(first.presets).toHaveLength(8);
    expect(first.presets.every(p => !('plugins' in p))).toBe(true);
    expect(first.plugins.map(p => p.state)).toEqual(['ready']);
    expect(manager.listBundles).toHaveBeenCalledTimes(1);
    expect(manager.listPlugins).toHaveBeenCalledTimes(1);
    enabled = false;
    expect((await read()).plugins.map(p => p.state)).toEqual(['disabled']);
    expect(manager.listBundles).toHaveBeenCalledTimes(2);
    expect(manager.listPlugins).toHaveBeenCalledTimes(2);
    // Uninstalling removes only a third-party bundle of this profile, and a team plugin only by its own package.
    const uninstall = (body: unknown) => routes.get('/api/teamwork/uninstall-plugin')!.fetch(new Request('http://localhost/api/teamwork/uninstall-plugin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }));
    for (const body of [{ teamId: null, id: null, name: '@dsh-teamwork/dsh-teamwork' }, { teamId: null, id: null, name: 'not-installed' }, { teamId: 'team', id: 'plugin', name: 'team-installed' }])
      expect((await uninstall(body)).status).toBe(400);
    expect(manager.removeBundle).not.toHaveBeenCalled();
    const removed = await uninstall({ teamId: null, id: null, name: 'team-installed' });
    expect(removed.status).toBe(200);
    expect((await removed.json()).message).toBe('Uninstalled from this DSH.');
    manager.listBundles.mockClear();
    expect(manager.removeBundle.mock.calls).toEqual([['team-installed']]);
    // Turning a bundle on or off reaches only a third-party bundle of this profile.
    const toggle = (body: unknown) => routes.get('/api/teamwork/plugin-enabled')!.fetch(new Request('http://localhost/api/teamwork/plugin-enabled', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }));
    for (const body of [{ name: '@dsh-teamwork/dsh-teamwork', enabled: false }, { name: 'not-installed', enabled: false }, { name: 'fixture', enabled: 'no' }])
      expect((await toggle(body)).status).toBe(400);
    expect(manager.setBundleEnabled).not.toHaveBeenCalled();
    expect(await (await toggle({ name: 'fixture', enabled: false })).json()).toEqual({ message: 'Disabled.' });
    expect(manager.setBundleEnabled.mock.calls).toEqual([['fixture', false]]);
    manager.listBundles.mockClear();
    // Installing never touches a bundle of the same package; replacing, the member's confirmed choice, removes it first,
    // and installs nothing over a bundle whose removal waits for a restart.
    const post = (route: string, body: unknown) => routes.get(`/api/teamwork/${route}`)!.fetch(new Request(`http://localhost/api/teamwork/${route}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }));
    manager.removeBundle.mockClear();
    const kept = await post('install', { id: 'plugin', version: '1.0.0' });
    expect(kept.status).toBe(400);
    expect(manager.removeBundle).not.toHaveBeenCalled();
    const replaced = await post('replace-plugin', { id: 'plugin', version: '1.0.0' });
    expect(replaced.status).toBe(400);
    expect((await replaced.json()).error).toBe('The installed version is removed when DSH restarts. Restart DSH, then install the team version.');
    expect(manager.removeBundle.mock.calls).toEqual([['fixture']]);
    expect(manager.installBundle).not.toHaveBeenCalled();
    manager.listBundles.mockClear();
    // Withdrawing reaches the server only for what the member shared: the route would delete an admin's target.
    const withdraw = vi.spyOn(TeamworkClient.prototype, 'withdraw').mockResolvedValue(undefined);
    const profile = vi.spyOn(TeamworkClient.prototype, 'profile').mockResolvedValue({ id: 'me' } as Awaited<ReturnType<TeamworkClient['profile']>>);
    const catalog = vi.spyOn(TeamworkClient.prototype, 'catalog').mockResolvedValue({ configs: [
      { id: 'mine', kind: 'skill', assetOwnerId: 'me' }, { id: 'theirs', kind: 'plugin', assetOwnerId: 'them' }, { id: 'team-owned', kind: 'preset' }, { id: 'model', kind: 'model', assetOwnerId: 'me' },
    ] } as unknown as Awaited<ReturnType<TeamworkClient['catalog']>>);
    const withdrawing = (id: string) => routes.get('/api/teamwork/withdraw')!.fetch(new Request('http://localhost/api/teamwork/withdraw', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ teamId: 'team', id }) }));
    for (const id of ['theirs', 'team-owned', 'model', 'unknown']) expect((await withdrawing(id)).status).toBe(400);
    expect(withdraw).not.toHaveBeenCalled();
    expect((await withdrawing('mine')).status).toBe(200);
    expect(withdraw.mock.calls).toEqual([['team', 'mine']]);
    for (const spy of [withdraw, profile, catalog]) spy.mockRestore();
    const closeChannels = vi.spyOn(PhoneSecurity.prototype, 'reset');
    const dropStreams = vi.spyOn(Bridge.prototype, 'dropAll');
    try {
      for (const pin of ['1234', '2345', null]) {
        const response = await routes.get('/api/teamwork/owner-pin')!.fetch(new Request('http://localhost/api/teamwork/owner-pin', {
          // The PIN is local management: a loopback browser, as the panel sends it.
          method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://localhost', 'sec-fetch-site': 'same-origin' }, body: JSON.stringify({ pin }),
        }));
        expect(response.status).toBe(200);
        expect(closeChannels).toHaveBeenCalled();
        expect(dropStreams).toHaveBeenCalled();
        closeChannels.mockClear();
        dropStreams.mockClear();
      }
    } finally {
      closeChannels.mockRestore();
      dropStreams.mockRestore();
    }
    // Signing out removes the team's archives except the one an installed bundle still installs from.
    const archives = join(dir, 'teamwork-packages');
    await mkdir(archives, { recursive: true });
    const settled = new Date(Date.now() - 3600_000);
    for (const name of [`${'a'.repeat(64)}.tgz`, `${'b'.repeat(64)}.tgz`, `${'c'.repeat(64)}.tgz.0f1e.tmp`, 'notes.txt']) { await writeFile(join(archives, name), 'x'); await utimes(join(archives, name), settled, settled); }
    // This profile downloaded both archives (src/package-archives.ts); only what it downloaded is its to remove.
    for (const c of ['a', 'b']) await recordDownload(cachePath, `${c.repeat(64)}.tgz`);
    // The confirmation's preview counts the same archives signing out removes and keeps.
    const preview = await routes.get('/api/teamwork/sign-out-preview')!.fetch(new Request('http://localhost/api/teamwork/sign-out-preview', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}',
    }));
    expect(await preview.json()).toEqual({ teams: ['Team'], knowledgeDocuments: 0, archives: { removed: 1, removedBytes: 2, kept: 1 } });
    await services.dshTeamwork.logout();
    expect((await readdir(archives)).filter(name => name !== '.profiles').sort()).toEqual([`${'a'.repeat(64)}.tgz`, 'notes.txt']);
    expect((await read()).plugins).toEqual([]);
    // The preview and signing out each read the bundles once more, to learn which archive is still installed.
    expect(manager.listBundles).toHaveBeenCalledTimes(2);
    expect(manager.listPlugins).toHaveBeenCalledTimes(2);
    const local = await routes.get('/api/teamwork/local-plugins')!.fetch(new Request('http://localhost/api/teamwork/local-plugins', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}',
    }));
    expect(local.status).toBe(200);
    expect(await local.json()).toEqual([
      { name: 'fixture', title: 'Local fixture', version: '1.0.0', description: 'Local description', shareable: true, fromTeamwork: false, enabled },
      { name: 'team-installed', title: 'Team installed', version: '1.0.0', description: '', shareable: false, fromTeamwork: true, enabled },
    ]);
    const localPresets = await routes.get('/api/teamwork/local-presets')!.fetch(new Request('http://localhost/api/teamwork/local-presets', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}',
    }));
    expect(localPresets.status).toBe(200);
    expect(await localPresets.json()).toEqual([
      { id: 'local-review', name: 'Local review', description: 'Review locally', shareable: true },
      expect.objectContaining({ id: 'custom', name: 'Custom composition', shareable: false, problem: expect.stringContaining('changes plugins') }),
    ]);
  } finally {
    network.mockRestore();
    for (const dispose of cleanup.reverse()) await dispose();
    await rm(dir, { recursive: true, force: true });
  }
});

test('a team model without its context window is shown as not ready and stops a request with the reason', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'teamwork-limits-'));
  const cachePath = join(dir, 'cache.json');
  const configs = [
    { id: 'sized', kind: 'model', modelId:'sized', name: 'Sized', version: 1, data: { provider: 'kimi', model: 'k2', contextWindow: 131072, maxTokens: 8192, vision: true } },
    { id: 'unsized', kind: 'model', modelId:'unsized', name: 'DeepSeek Flash', version: 1, data: { provider: 'hosted:billing', model: 'deepseek-flash' } },
    { id: 'writer', kind: 'preset', name: 'Writer', version: 1, data: { systemPrompt: 'Write' } },
  ];
  await boundCache(cachePath,{teams:[{teamId:'team',teamName:'Team',role:'member',configs}]});
  const routes = new Map<string, FetchRoute>();
  const listeners = new Map<string, (...args: any[]) => unknown>();
  const services: Record<string, any> = {};
  let active: unknown, chosen: unknown;
  const ctx: any = {
    llm: { registerAdapter: () => Object.assign(() => {}, { replace() {} }) },
    sessionProjections: { register: async () => ({ dispose() {} }) },
    agentPresets: { register: async () => async () => {}, presetForSession: () => undefined, serviceFor: () => active },
    agents: { get: () => chosen },
    logger: { warn: vi.fn(), debug() {} },
    get: (name: string) => services[name],
    provide: (name: string, service: unknown) => { services[name] = service; },
    on: (name: string, listener: (...args: any[]) => unknown) => { listeners.set(name, listener); return () => {}; },
    effect: (fn: () => unknown) => { fn(); },
    connection: { fetch: { register: (route: FetchRoute) => { routes.set(route.path, route); return async () => {}; } } },
    inject: (names: string[], fn: (ctx: unknown) => void) => { if (names.length === 1 && names[0] === 'connection') fn(ctx); },
  };
  try {
    await apply(ctx, { apiEndpoint: 'http://localhost:3800', cachePath, autoSync: false });
    const response = await routes.get('/api/teamwork/state')!.fetch(new Request('http://localhost/api/teamwork/state', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }));
    const state: PanelState = await response.json();
    expect(state.models.find(m => m.id === 'sized')).toMatchObject({ contextWindow: 131072, maxTokens: 8192, vision: true, contextWindowMissing: false });
    expect(state.models.find(m => m.id === 'unsized')?.contextWindowMissing).toBe(true);
    // A preset names no model (platform ADR 0079), so the panel shows none for it.
    expect(state.presets[0]).not.toHaveProperty('model');

    const request = listeners.get('agent/request')!;
    const agent = (model: string) => ({ id: 's', model: { current: () => ({ provider: 'teamwork-platform-team', model }) }, session: {} });
    active = { teamId: 'team', id: 'writer', name: 'Writer', version: 1, requiredTools: [], optionalTools: [] };
    const next = vi.fn(async () => 'config');
    await expect(request({ agent: agent('unsized') }, next)).rejects.toThrow('“DeepSeek Flash” has no context window');
    expect(next).not.toHaveBeenCalled();
    await expect(request({ agent: agent('sized') }, next)).resolves.toBe('config');

    // Choosing a team preset, or a session created under one, leaves the session's model as it is, as DSH's own do.
    const select = vi.fn();
    chosen = { id: 'chosen', status: 'idle', model: { current: () => ({ provider: 'kimi', model: 'k2' }), select }, session: { header: {} } };
    active = { teamId: 'team', id: 'writer', name: 'Writer', version: 1, description: '', instructions: '', outputDescription: '', systemPrompt: 'Write', requiredTools: [], optionalTools: [] };
    listeners.get('agent-preset/selected')!('chosen');
    listeners.get('agent/created')!({ agent: chosen, source: 'new' });
    expect(select).not.toHaveBeenCalled();
    // Choosing the preset stamps the session, and binds it to the preset's team, in the background; both writes land
    // before the directory goes.
    await vi.waitFor(() => expect(existsSync(presetStampPath(cachePath))).toBe(true));
    await vi.waitFor(() => expect(existsSync(sessionTeamsPath(cachePath))).toBe(true));
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('native Web is off by default, refused while it cannot work, kept across a restart and turned off by signing out', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'teamwork-native-web-'));
  const cachePath = join(dir, 'cache.json');
  await boundCache(cachePath,{teams:[]});
  // One DSH process: the plugin's routes, and DSH's own Web server only where `web` is set.
  const boot = async (web: boolean) => {
    const routes = new Map<string, FetchRoute>();
    const cleanup: Array<() => unknown> = [];
    const services: Record<string, any> = {};
    const ctx: any = {
      llm: { registerAdapter: () => Object.assign(() => {}, { replace() {} }) },
      sessionProjections: { register: async () => ({ dispose() {} }) },
      agentPresets: {
      config: { default: 'standard' },
      register: async () => async () => {},
      remoteExportList: async () => ({ presets: [
        { id: 'standard', name: 'Standard', isDefault: true },
        { id: 'ptc', name: 'PTC', isDefault: false },
        { id: 'team:team:plugin', name: 'Synced team', isDefault: false },
        { id: 'local-review', name: 'Local review', description: 'Review locally', isDefault: false },
        { id: 'custom', name: 'Custom composition', isDefault: false },
      ] }),
    },
      agents: { get: () => undefined },
      logger: { warn: vi.fn(), debug() {} },
      get: (name: string) => services[name],
      provide: (name: string, service: unknown) => { services[name] = service; },
      on: () => () => {},
      effect: (fn: () => (() => unknown)) => { cleanup.push(fn()); },
      connection: { fetch: { register: (route: FetchRoute) => { routes.set(route.path, route); return async () => {}; } } },
      inject: (names: string[], fn: (ctx: unknown) => void) => {
        if (names.length === 1 && names[0] === 'connection') fn(ctx);
        if (web && names.join() === 'connection,webServer') {
          fn({ connection: { authenticatedUrl: (base: string) => `${base}/?token=launch` }, webServer: { getOrigin: () => 'http://127.0.0.1:3080' }, effect: ctx.effect });
        }
      },
    };
    await apply(ctx, { apiEndpoint: 'http://localhost:3800', cachePath, autoSync: false });
    const call = (route: string, body: unknown) => routes.get(`/api/teamwork/${route}`)!.fetch(new Request(`http://localhost/api/teamwork/${route}`, {
      method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://localhost' }, body: JSON.stringify(body),
    }));
    const state = async (): Promise<PanelState> => (await call('state', {})).json();
    return { call, state, services, stop: async () => { for (const dispose of cleanup.reverse()) await dispose(); } };
  };
  try {
    // DSH serves no Web here: the switch is shown, off, and cannot be turned on.
    let dsh = await boot(false);
    expect((await dsh.state()).nativeWeb).toEqual({ enabled: false, blocked: 'web', active: { tunnels: 0 } });
    expect((await dsh.call('native-web', { enabled: true })).status).toBe(400);
    expect((await dsh.call('native-web', { enabled: 'yes' })).status).toBe(400);
    await dsh.stop();

    dsh = await boot(true);
    expect((await dsh.call('native-web', { enabled: true })).status).toBe(400);
    expect((await dsh.call('set-access', { mode: 'all', workspaceIds: [] })).status).toBe(200);
    expect((await dsh.state()).nativeWeb).toEqual({ enabled: false, active: { tunnels: 0 } });
    expect((await dsh.call('native-web', { enabled: true })).status).toBe(200);
    expect((await dsh.state()).nativeWeb).toEqual({ enabled: true, active: { tunnels: 0 } });
    await dsh.stop();
    // A restart keeps the owner's choice.
    dsh = await boot(true);
    expect((await dsh.state()).nativeWeb).toEqual({ enabled: true, active: { tunnels: 0 } });
    // A device PIN keeps it from working while it stays on, and turning it on again is refused until the PIN goes.
    expect((await dsh.call('owner-pin', { pin: '1234' })).status).toBe(200);
    expect((await dsh.state()).nativeWeb).toEqual({ enabled: true, blocked: 'pin', active: { tunnels: 0 } });
    expect((await dsh.call('native-web', { enabled: false })).status).toBe(200);
    expect((await dsh.call('native-web', { enabled: true })).status).toBe(400);
    expect((await dsh.call('owner-pin', { pin: null })).status).toBe(200);
    expect((await dsh.call('native-web', { enabled: true })).status).toBe(200);
    // Signing out turns it off, so it never carries over to another account.
    await dsh.services.dshTeamwork.logout();
    expect((await dsh.state()).nativeWeb).toEqual({ enabled: false, blocked: 'workspace', active: { tunnels: 0 } });
    await dsh.stop();
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

// Teamwork's cached access signature can already be current when the relay's first hello reports no teams.
test('every successful sync refreshes the relay announcement even with unchanged workspace and team grants',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'teamwork-sync-announce-')),cachePath=join(dir,'cache.json');
  const snapshot={teams:[{teamId:'a',teamName:'A',role:'member',configs:[]}]};
  const updates=vi.spyOn(RelayLink.prototype,'updateTeams');
  const fetch=vi.spyOn(globalThis,'fetch').mockImplementation(async input=>{
    const path=new URL(String(input)).pathname;
    if(path==='/api/configs')return Response.json(snapshot);
    if(path==='/api/teams')return Response.json([]);
    return new Response(null,{status:404});
  });
  const services:Record<string,any>={},cleanup:Array<()=>unknown>=[];
  try {
    await boundCache(cachePath,snapshot);
    const ctx:any={llm:{registerAdapter:()=>Object.assign(()=>{},{replace(){}})},sessionProjections:{register:async()=>({dispose(){}})},
      agentPresets:{register:async()=>async()=>{}},get:(id:string)=>services[id],provide:(id:string,v:unknown)=>{services[id]=v;},
      agents:{get:()=>undefined},logger:{warn(){},debug(){}},on:()=>()=>{},inject:()=>{},effect:(f:()=>()=>unknown)=>cleanup.push(f())};
    await apply(ctx,{apiEndpoint:'http://localhost:3800',cachePath,autoSync:false});
    for(let i=0;i<2;i++){updates.mockClear();await services.dshTeamwork.sync();expect(updates).toHaveBeenCalledTimes(1);}
  } finally {for(const f of cleanup.reverse())await f();updates.mockRestore();fetch.mockRestore();await rm(dir,{recursive:true,force:true});}
});
