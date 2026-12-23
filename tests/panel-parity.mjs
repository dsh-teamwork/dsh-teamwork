// Exercise the shipped panel transport, host route checks and member client against Platform's disposable team.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { say } from '../lib/messages.js';
import { panelRoutes } from '../lib/panel.js';
import { panelTeamRequests } from '../lib/team-api.js';

export async function panelParity({ base, client, teamId, spaceId, docs, query, documentId, title, version,
  artifactId, artifactTitle, artifactVersion, access }) {
  assert.match(base, /^http:\/\/localhost:\d+$/);
  const enabled = id => client.current().teams.some(t => t.teamId === id);
  const routes = panelRoutes(panelTeamRequests(client, enabled), { say: code => code, speak: fn => fn() });
  // Give only the panel bundle an in-process DSH listener; the client still uses real HTTP.
  const { outputFiles } = await build({ entryPoints: [fileURLToPath(new URL('../src/web/api.ts', import.meta.url))],
    write: false, bundle: true, format: 'iife', globalName: 'panel' });
  const api = Function('fetch', `${outputFiles[0].text}\nreturn panel.api;`)((path, init) => {
    const request = new Request(new URL(path, 'http://localhost/'), init);
    assert.equal(request.headers.has('authorization'), false, 'The panel must not receive the client token');
    const route = routes.find(r => r.path === new URL(request.url).pathname && r.methods.includes(request.method));
    assert.ok(route, `Missing host endpoint ${path}`);
    return route.fetch(request);
  });
  const team = `teams/${teamId}`, kb = `${team}/knowledge`;
  const get = (path, query) => api.team('GET', path, { query });
  const info = await get(team);
  assert.equal(info.role, access);
  assert.equal(info.capabilities.knowledge, true);
  assert.equal(info.capabilities.artifacts, true);
  assert.ok((await get(kb)).spaces.some(s => s.id === spaceId));
  const first = await api.searchKnowledge(teamId, query);
  assert.equal(first.total, docs.length);
  assert.ok(first.next);
  const last = await api.searchKnowledge(teamId, query, first.next);
  assert.equal(last.next, null);
  const rows = [...first.results, ...last.results];
  assert.equal(rows.length, docs.length);
  assert.deepEqual(new Map(rows.map(r => [r.id, r.title])), new Map(docs));
  for (const n of [1, version]) {
    const doc = await get(`${kb}/documents/${documentId}`, { version: String(n) });
    assert.equal(doc.version, n);
    assert.equal(doc.title, title);
    assert.equal(doc.text, n === 1 ? `# ${title}\n` : '# Replacement\n');
  }
  const mine = await api.artifacts(teamId, 'mine');
  assert.deepEqual(mine.artifacts.map(a => a.id), [artifactId]);
  assert.equal(mine.next, null);
  assert.deepEqual((await api.artifacts(teamId, 'shared')).artifacts, []);
  for (const page of [mine.artifacts[0], await get(`${team}/artifacts/${artifactId}`)]) {
    assert.equal(page.title, artifactTitle);
    assert.equal(page.currentVersion, artifactVersion);
  }
  assert.equal((await get(`${team}/loop-drafts`)).drafts.length, 4);
  for (const box of ['mine', 'archived']) assert.deepEqual((await get(`${team}/loops`, { box })).loops, []);
  await assert.rejects(get('teams/unselected/knowledge'), { message: say('summary.team') });
  await assert.rejects(get(`${team}/budgets`), { message: say('request.invalid') });
}
