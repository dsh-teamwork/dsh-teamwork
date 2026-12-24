import { lstat, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';
import { launchUrl } from './launch.mjs';

export function assertTeamTools(ctx, agent, expected) {
  const tools = ctx.tools;
  const definitions = tools.definitions?.(agent) ?? tools.getAll(agent);
  for (const name of ['teamwork_team', 'teamwork_knowledge', 'teamwork_loop', 'teamwork_artifact']) {
    assert.equal(definitions.some(tool => tool.name === name), expected, `${name} visible to ${agent.id}`);
    assert.equal(!!tools.get(name, agent), expected, `${name} registered for ${agent.id}`);
  }
}

// Call the installed handler, not a fixture client. An agent from another session must
// still be refused by the handler, even if the caller kept this tool definition.
export async function knowledge(ctx, agent, snapshot, environment) {
  const tool = ctx.tools.executable?.('teamwork_knowledge', agent) ?? ctx.tools.get('teamwork_knowledge', agent);
  const run = (args, caller = agent) => tool.execute(args, { agent: caller, signal: new AbortController().signal });
  const team = ctx.tools.executable?.('teamwork_team', agent) ?? ctx.tools.get('teamwork_team', agent);
  const { status } = await team.execute({ action: 'status' }, { agent, signal: new AbortController().signal });
  assert.equal(status.teamId, snapshot.teamId);
  assert.equal(status.teamName, snapshot.teamName);
  assert.equal(status.runtime.environment, environment);
  return run;
}

export async function assertNoKnowledgeCopy(documentFetches) {
  const response = await fetch(`${process.env.DSH_TEAMWORK_TEST_SERVER}/__test/knowledge-counts`);
  assert.deepEqual(await response.json(), {manifestFetches:0, documentFetches}, 'only explicit document reads may reach the fixture');
  const cache = process.env.DSH_TEAMWORK_TEST_CACHE;
  for (const path of [join(dirname(cache),'teamwork-knowledge'),cache.replace(/\.json$/, '.knowledge.json')]) {
    await assert.rejects(lstat(path), {code:'ENOENT'}, `unexpected knowledge copy: ${path}`);
  }
}

// Only change the fixture platform. The installed plugin fetches its member profile,
// binds the snapshot itself, and writes its own cache just as on a signed-in host.
export async function syncTeams(ctx, teams, {computer = false} = {}) {
  const server = process.env.DSH_TEAMWORK_TEST_SERVER;
  const seeded = await fetch(`${server}/__test/configs`, {method:'POST',body:JSON.stringify({teams})});
  assert.equal(seeded.status, 200);
  if (!computer) {
    await writeFile(process.env.DSH_TEAMWORK_TEST_CACHE.replace(/\.json$/, '.token.json'), JSON.stringify({server, token:'host-token'}), {mode:0o600});
    const cache=process.env.DSH_TEAMWORK_TEST_CACHE;
    if ((await readFile(cache,'utf8').catch(()=>'')) === 'invalid-cache-json') {
      await writeFile(cache,JSON.stringify({teams}));
      await ctx.dshTeamwork.reload();
      assert.equal(ctx.dshTeamwork.list(),undefined,'unsigned legacy cache must not confer access');
    } else await ctx.dshTeamwork.reload();
  }
  await ctx.dshTeamwork.sync();
}

export async function panelClient(ctx, { desktop = false, headers = {} } = {}) {
  const web = ctx.get('webServer');
  const origin = new URL(web.getOrigin()).origin;
  const entered = await fetch(launchUrl(ctx, web), {redirect:'manual'});
  const cookie = entered.headers.getSetCookie().map(value=>value.split(';')[0]).join('; ');
  assert.ok(cookie, 'owner browser sign-in');
  return async (route, body) => { const resp = await fetch(`${origin}/api/teamwork/${route}`, {method:'POST',headers:{...(desktop ? {} : {origin, 'sec-fetch-site':'same-origin'}), ...headers, cookie,'content-type':'application/json'}, body:JSON.stringify(body)}); if (resp.status === 403) console.warn('Panel request refused',route,origin,await resp.clone().text()); return resp; };
}
