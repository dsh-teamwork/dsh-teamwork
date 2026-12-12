import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { launchUrl } from './launch.mjs';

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
