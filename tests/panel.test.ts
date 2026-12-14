import { describe, expect, it } from 'vitest';
import { desktopWindowRequest, panelRoutes, ROUTE_PREFIX, type PanelOps } from '../src/panel.js';
import { say, speaking } from '../src/messages.js';

const calls: Array<[string, unknown[]]> = [];
const ops: PanelOps = {
  readAccess: async () => ({ teams: [], remote: null }),
  setAccess: async change => { calls.push(['set-access', [change]]); return { teams: [], remote: null }; },
  summary: async () => ({ points: '0', budget: { remaining: null, state: "unlimited", resetAt: null, tokenLimited: false, exhausted: false } }),
  profile: async () => ({ id: 'user', email: 'user@example.com', name: null, image: null, locale: 'en' }),
  updateProfile: async input => { calls.push(['profile', [input]]); return { id: 'user', email: 'user@example.com', image: null, ...input }; },
  state: async (sessionId) => { calls.push(['state', [sessionId]]); return { authenticated: false } as never; },
  login: async () => ({ url: 'https://teamwork.example.com/plugin?challenge=abc', automatic: true }),
  authorize: async (code) => { calls.push(['authorize', [code]]); },
  sync: async () => { throw new Error('Sync failed'); },
  acknowledgeKnowledgeRecovery: async id => { calls.push(['knowledge-recovery-ack', [id]]); },
  syncKnowledge: async () => { calls.push(['knowledge-sync', []]); },
  logout: async () => {},
  signOutPreview: async () => ({ teams: [], knowledgeDocuments: 0, archives: null }),
  chooseKnowledgeSpace: async () => {},
  searchKnowledge: async () => [],
  artifacts: async (teamId, list, before) => { calls.push(['team-artifacts', [teamId, list, before]]); return { artifacts: [], next: null, counts: { mine: 0, shared: 0 } }; },
  teamApi: async (method, path, query, body) => { calls.push(['team-api', [method, path, query, body]]); return { status: 200, body: {} }; },
  artifactView: async (teamId, artifactId, version, parent) => { calls.push(['artifact-view', [teamId, artifactId, version, parent]]); return { path: '/teamwork-a/k/', origin: null, expiresAt: '' }; },
  knowledgeFiles: async (teamId, documentId) => { calls.push(['knowledge-files', [teamId, documentId]]); return { path: '/teamwork-k/k/', origin: null, expiresAt: '' }; },
  knowledgeCopy: async (teamId, documentId) => { calls.push(['knowledge-copy', [teamId, documentId]]); return null; },
  knowledgeAttach: async (teamId, documentId, name, bytes) => {
    calls.push(['knowledge-attach', [teamId, documentId, name, bytes.length]]);
    if (name === 'taken.png') throw Object.assign(new Error('Knowledge request refused (409 knowledge_name_taken)'), { code: 'knowledge_name_taken' });
    return { name, contentType: 'image/png', size: bytes.length };
  },
  setWorkspace: async (teamId, path) => { calls.push(['workspace', [teamId, path]]); },
  setServer: async (server) => { calls.push(['server', [server]]); },
  use: async (sessionId, id) => `used ${id} in ${sessionId}`,
  install: async (id, version) => { calls.push(['install', [id, version]]); return 'installed'; },
  selfUpdate: async () => ({ current: '1.0.0', status: 'current' }),
  replacePlugin: async (id, version) => { calls.push(['replace', [id, version]]); return 'replaced'; },
  uninstallPlugin: async (teamId, id, name) => { calls.push(['uninstall', [teamId, id, name]]); return 'uninstalled'; },
  withdraw: async (teamId, id) => { calls.push(['withdraw', [teamId, id]]); return 'withdrawn'; },
  setPluginEnabled: async (name, enabled) => { calls.push(['enabled', [name, enabled]]); return 'toggled'; },
  localPlugins: async () => [],
  preparePluginShare: async (teamId, name, version) => { calls.push(['prepare-share', [teamId, name, version]]); return { previewId: 'preview', teamId, package: name, version, name, description: '', sha256: 'a'.repeat(64), size: 1, files: [], targetId: '', targets: [] }; },
  sharePlugin: async input => { calls.push(['share-plugin', [input]]); return { configId: 'config', configVersion: 1, selected: true, synced: true }; },
  discardPluginShare: async previewId => { calls.push(['discard-share', [previewId]]); },
  localPresets: async () => [],
  preparePresetShare: async (teamId, localId) => { calls.push(['prepare-preset-share', [teamId, localId]]); return { previewId: 'preset-preview', teamId, localId, config: { kind: 'preset', name: localId, data: {} }, targetId: '', targets: [] }; },
  sharePreset: async input => { calls.push(['share-preset', [input]]); return { configId: 'preset-config', configVersion: 1, selected: true, synced: true }; },
  discardPresetShare: async previewId => { calls.push(['discard-preset-share', [previewId]]); },
  localSkills: async () => [],
  localMcp: async () => [],
  prepareSkillShare: async (teamId, localId) => { calls.push(['prepare-skill-share', [teamId, localId]]); return { previewId: 'skill-preview', teamId, skillName: localId, description: '', sha256: 'a'.repeat(64), size: 1, files: ['SKILL.md'], targetId: '', targets: [] }; },
  shareSkill: async input => { calls.push(['share-skill', [input]]); return { configId: 'skill-config', configVersion: 1, selected: false, synced: true }; },
  discardSkillShare: async previewId => { calls.push(['discard-skill-share', [previewId]]); },
  mcpTargets: async teamId => { calls.push(['mcp-targets', [teamId]]); return []; },
  shareMcp: async input => { calls.push(['share-mcp', [input]]); return { configId: 'mcp-config', configVersion: 1, selected: false, synced: true }; },
  catalog: async teamId => { calls.push(['catalog', [teamId]]); return []; },
  here: async (teamId, id, keep) => { calls.push(['here', [teamId, id, keep]]); },
  setCredential: async () => {},
  confirmMcp: async () => {},
};
let locale: 'en' | 'zh-CN' = 'en';
const routes = new Map(panelRoutes(ops, { say, speak: (answer, requested) => speaking(requested ?? locale, answer) }).map((r) => [r.path, r]));
const post = (name: string, body?: unknown) =>
  routes.get(`${ROUTE_PREFIX}/${name}`)!.fetch(new Request(`http://dsh.local${ROUTE_PREFIX}/${name}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body ?? {}) }));

describe('panel routes', () => {
  it('proxies only editable profile fields and rejects invalid updates', async () => {
    calls.length = 0;
    expect((await post('update-profile', { name: 'Ada', locale: 'en', token: 'ignored' })).status).toBe(200);
    expect((await post('update-profile', { locale: 'zh-CN' })).status).toBe(200);
    expect(calls).toEqual([['profile', [{ name: 'Ada', locale: 'en' }]], ['profile', [{ locale: 'zh-CN' }]]]);
    expect((await post('update-profile', { name: 'x'.repeat(81), locale: 'en' })).status).toBe(400);
    expect((await post('update-profile', { name: null, locale: 'invalid' })).status).toBe(400);
    expect(calls).toHaveLength(2);
  });
  it('checks browser origin and JSON on every panel POST', async () => {
    for (const route of routes.values()) {
      // The one route that takes bytes takes them as octet-stream, a type no form sends, and nothing else.
      const type = route.path.endsWith('/knowledge-attach') ? 'application/octet-stream' : 'application/json';
      for (const headers of [
        { 'content-type': 'text/plain' },
        { 'content-type': route.path.endsWith('/knowledge-attach') ? 'application/json' : 'multipart/form-data' },
        { 'content-type': type, origin: 'http://localhost:2000' },
        { 'content-type': type, 'sec-fetch-site': 'same-site' },
      ] as HeadersInit[]) {
        const response = await route.fetch(new Request('http://localhost:3000' + route.path, { method: 'POST', headers, body: '{}' }));
        expect(response.status).toBe(403);
      }
    }
  });
  it('checks the actual listener, not the host dispatcher URL', async () => {
    const [route] = panelRoutes(ops, { say, speak: answer => answer() }, () => 'http://127.0.0.1:6000').filter(r => r.path.endsWith('/access'));
    const send = (origin: string) => route!.fetch(new Request('http://dsh.internal/api/teamwork/access', { method: 'POST', headers: { origin, 'sec-fetch-site': 'same-origin', 'content-type': 'application/json' }, body: '{}' }));
    expect((await send('http://127.0.0.1:6000')).status).toBe(200);
    expect((await send('http://localhost:7000')).status).toBe(403);
    expect((await send('https://example.org')).status).toBe(403);
  });
  it('requires an exact loopback HTTP(S) origin without a webServer; the desktop proxy strips Origin', async () => {
    const routes = panelRoutes(ops, { say, speak: answer => answer() }, () => null);
    for (const route of routes.filter(r => /\/(set-)?access$/.test(r.path))) {
      const send = (base: string, origin?: string) => route.fetch(new Request(base + route.path, { method: 'POST', headers: {
        ...(origin ? {origin} : {}), 'content-type':'application/json', 'x-forwarded-host':'localhost:6000'
      }, body: JSON.stringify({teamId:'a',enabled:true}) }));
      expect((await send('http://localhost:6000', 'http://localhost:6000')).status).toBe(200);
      for (const [base, origin] of [ ['http://localhost:6000',undefined], ['http://localhost:6000','dsh-app://app'],
        ['http://localhost:6000','http://127.0.0.1:6000'], ['http://localhost:6000','http://localhost:7000'],
        ['http://dsh.internal','http://localhost:6000'], ['https://remote.example','https://remote.example'],
        ['ftp://localhost','ftp://localhost'] ] as const) expect((await send(base, origin)).status).toBe(403);
    }
  });
  it('holds every local-management route to one rule: a loopback browser, or a carrier that vouches for a request without Origin', async () => {
    const send = (name: string, vouched: boolean, listener: string, more: Record<string, string> = {}) => {
      const route = panelRoutes(ops, { say, speak: answer => answer() }, () => listener, () => vouched).find(r => r.path === `${ROUTE_PREFIX}/${name}`)!;
      return route.fetch(new Request('http://dsh.internal' + route.path, { method: 'POST', headers: { 'content-type': 'application/json', ...more }, body: '{"teamId":"a","enabled":true}' }));
    };
    const local = 'http://127.0.0.1:6000';
    // A refusal is 403; anything else means the request reached the operation (which may still reject the body).
    for (const name of ['self-update', 'access', 'set-access', 'owner-pin', 'native-web', 'native-web-disconnect', 'pair-phone', 'decide-phone', 'revoke-phone']) {
      expect((await send(name, true, local)).status, name).not.toBe(403);
      expect((await send(name, false, local, { origin: local, 'sec-fetch-site': 'same-origin' })).status, name).not.toBe(403);
      expect((await send(name, false, local)).status, name).toBe(403);
      expect((await send(name, true, local, { 'sec-fetch-site': 'cross-site' })).status, name).toBe(403);
      expect((await send(name, true, local, { origin: 'dsh-app://app' })).status, name).toBe(403);
      expect((await send(name, true, 'https://remote.example', { origin: 'https://remote.example', 'sec-fetch-site': 'same-origin' })).status, name).toBe(403);
      expect((await send(name, true, local, { 'x-teamwork-remote-web': '1' })).status, name).toBe(403);
      expect((await send(name, true, local, { 'x-teamwork-remote-web': '1', origin: local })).status, name).toBe(403);
    }
    expect((await send('state', false, local, { 'x-teamwork-remote-web': '1' })).status).toBe(200);
  });
  it('treats a request without Origin as the Desktop window only on a loopback Desktop listener that trusts no remote authority', () => {
    const request = (host: string) => new Request('http://dsh.internal/', { headers: { host } });
    const listener = new URL('http://127.0.0.1:6000'), desktop = { desktop: true, remoteAuthorities: false };
    expect(desktopWindowRequest(request('127.0.0.1:6000'), listener, desktop)).toBe(true);
    expect(desktopWindowRequest(request('127.0.0.1:6000'), listener, { ...desktop, desktop: false })).toBe(false);
    expect(desktopWindowRequest(request('127.0.0.1:6000'), listener, { ...desktop, remoteAuthorities: true })).toBe(false);
    expect(desktopWindowRequest(request('127.0.0.1:6000'), listener, { ...desktop, remoteAuthorities: undefined })).toBe(false);
    expect(desktopWindowRequest(request('127.0.0.1:6000'), null, desktop)).toBe(false);
    expect(desktopWindowRequest(request('127.0.0.1:6001'), listener, desktop)).toBe(false);
    expect(desktopWindowRequest(request('remote.example'), new URL('https://remote.example'), desktop)).toBe(false);
  });
  it('limits access settings to local same-origin requests and separates team and workspace edits', async () => {
    const send = (route: string, body: unknown, host = 'http://127.0.0.1:6000', origin = host) => routes.get(`${ROUTE_PREFIX}/${route}`)!.fetch(new Request(host + ROUTE_PREFIX + '/' + route, {method: 'POST', headers: {origin, 'content-type': 'application/json'}, body: JSON.stringify(body)}));
    calls.length = 0;
    expect((await send('access', {})).status).toBe(200);
    expect((await send('access', {}, 'https://example.org')).status).toBe(403);
    expect((await send('set-access', {teamId:'a', enabled:true}, undefined, 'https://example.org')).status).toBe(403);
    for (const bad of [null, [], {}, {teamId:'a'}, {enabled:true}, {teamId:'', enabled:false}, {teamId:'a',enabled:'yes'},
      {teamId:'a',enabled:true, mode:'all'}, {teamId:'a',mode:'selected', workspaceIds:['w']}, {teamId:'a',enabled:false,extra:true},
      {mode:'all',workspaceIds:[],extra:true}, {mode:'all'}, {mode:'other',workspaceIds:[]}, {mode:'team',workspaceIds:['w']},
      {mode:'all',workspaceIds:['w']}, {mode:'selected',workspaceIds:['w','w']}, {mode:'selected',workspaceIds:[false]}]) {
      expect((await send('set-access',bad)).status).toBe(400);
    }
    expect(calls).toHaveLength(0);
    for (const change of [{teamId:'a',enabled:false}, {mode:'team',workspaceIds:[]}, {mode:'selected',workspaceIds:['w']}, {mode:'all',workspaceIds:[]}]) {
      expect((await send('set-access',change)).status).toBe(200);
      expect(calls.at(-1)).toEqual(['set-access',[change]]);
    }
  });
  it('registers POST-only routes under /api/teamwork', () => {
    expect([...routes.keys()].sort()).toEqual(['access', 'artifact-view', 'authorize', 'catalog', 'confirm-mcp', 'credential', 'decide-phone', 'discard-preset-share', 'discard-share', 'discard-skill-share', 'here', 'install', 'knowledge-attach', 'knowledge-copy', 'knowledge-files', 'knowledge-recovery-ack', 'knowledge-search', 'knowledge-space', 'knowledge-sync', 'local-mcp', 'local-plugins', 'local-presets', 'local-skills', 'login', 'logout', 'mcp-targets', 'native-web', 'native-web-disconnect', 'owner-pin', 'pair-phone', 'plugin-enabled', 'prepare-preset-share', 'prepare-share', 'prepare-skill-share', 'profile', 'replace-plugin', 'revoke-phone', 'self-update', 'server', 'set-access', 'share-mcp', 'share-plugin', 'share-preset', 'share-skill', 'sidebar', 'sign-out-preview', 'state', 'summary', 'sync', 'team-api', 'team-artifacts', 'team-usage', 'uninstall-plugin', 'update-profile', 'use', 'withdraw', 'workspace'].map((n) => `${ROUTE_PREFIX}/${n}`));
    for (const route of routes.values()) expect(route.methods).toEqual(['POST']);
  });

  it('refreshes only the knowledge copy through its dedicated route', async () => {
    calls.length = 0;
    expect((await post('knowledge-sync')).status).toBe(200);
    expect(calls).toEqual([['knowledge-sync', []]]);
  });

  it('installs an item on this DSH or takes it off only with an explicit keep', async () => {
    calls.length = 0;
    await post('here', { teamId: 't', id: 'x', keep: { mode: 'latest' } });
    await post('here', { teamId: 't', id: 'x', keep: { mode: 'pinned', version: 2 } });
    await post('here', { teamId: 't', id: 'x', keep: null });
    expect(calls).toEqual([['here', ['t', 'x', { mode: 'latest' }]], ['here', ['t', 'x', { mode: 'pinned', version: 2 }]], ['here', ['t', 'x', null]]]);
    calls.length = 0;
    for (const keep of [undefined, true, { mode: 'latest', version: 2 }, { mode: 'pinned' }, { mode: 'pinned', version: 0 }, { mode: 'removed' }]) {
      expect((await post('here', { teamId: 't', id: 'x', keep })).status).toBe(400);
    }
    expect(calls).toEqual([]);
  });

  it('lists a team\'s artifacts only by a list the server knows, and continues a page by its cursor', async () => {
    calls.length = 0;
    await post('team-artifacts', { teamId: 't', list: 'shared' });
    await post('team-artifacts', { teamId: 't', list: 'mine', before: '17.x' });
    expect(calls).toEqual([['team-artifacts', ['t', 'shared', undefined]], ['team-artifacts', ['t', 'mine', '17.x']]]);
    calls.length = 0;
    expect((await post('team-artifacts', { teamId: 't', list: 'everyone' })).status).toBe(400);
    expect((await post('team-artifacts', { teamId: 't', list: 'all' })).status).toBe(400);
    expect((await post('team-artifacts', { teamId: 't', list: 'mine', before: 7 })).status).toBe(400);
    expect(calls).toEqual([]);
  });

  it('forwards a platform request and a view by their fields, refusing malformed ones before the host', async () => {
    calls.length = 0;
    await post('team-api', { method: 'PATCH', path: 'teams/t/artifacts/a', body: { title: 'x' } });
    await post('team-api', { method: 'GET', path: 'teams/t/artifacts', query: 'list=all' });
    await post('artifact-view', { teamId: 't', artifactId: 'a', version: 2, parent: 'http://127.0.0.1:1/' });
    expect(calls).toEqual([['team-api', ['PATCH', 'teams/t/artifacts/a', '', { title: 'x' }]], ['team-api', ['GET', 'teams/t/artifacts', 'list=all', undefined]],
      ['artifact-view', ['t', 'a', 2, 'http://127.0.0.1:1/']]]);
    calls.length = 0;
    expect((await post('team-api', { method: 7, path: 'teams/t' })).status).toBe(400);
    expect((await post('team-api', { method: 'GET', path: 'x'.repeat(401) })).status).toBe(400);
    expect((await post('artifact-view', { teamId: 't', artifactId: 'a', version: 0 })).status).toBe(400);
    expect((await post('artifact-view', { teamId: 't', version: 1 })).status).toBe(400);
    expect(calls).toEqual([]);
    await post('knowledge-files', { teamId: 't', documentId: 'd' });
    await post('knowledge-copy', { teamId: 't', documentId: 'd' });
    expect(calls).toEqual([['knowledge-files', ['t', 'd']], ['knowledge-copy', ['t', 'd']]]);
    calls.length = 0;
    expect((await post('knowledge-files', { teamId: 't' })).status).toBe(400);
    expect((await post('knowledge-copy', { documentId: 'd' })).status).toBe(400);
    expect(calls).toEqual([]);
  });

  it('uploads an attachment as bytes, named in the query, and words a refusal by its code', async () => {
    calls.length = 0;
    const attach = (query: string, body: BodyInit | null, headers: Record<string, string> = {}) => routes.get(`${ROUTE_PREFIX}/knowledge-attach`)!.fetch(new Request(
      `http://dsh.local${ROUTE_PREFIX}/knowledge-attach?${query}`, { method: 'POST', headers: { 'content-type': 'application/octet-stream', ...headers }, body }));
    const ok = await attach('team=t&document=d&name=a%20b.png', new Uint8Array([1, 2, 3]));
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ name: 'a b.png', contentType: 'image/png', size: 3 });
    const taken = await attach('team=t&document=d&name=taken.png', new Uint8Array([1]));
    expect(taken.status).toBe(400);
    expect((await taken.json()).code).toBe('knowledge_name_taken');
    expect(calls).toEqual([['knowledge-attach', ['t', 'd', 'a b.png', 3]], ['knowledge-attach', ['t', 'd', 'taken.png', 1]]]);
    calls.length = 0;
    for (const query of ['team=t&document=d&name=', 'team=t&document=d&name=a%2Fb.png', 'team=t&document=d&name=a%00.png', 'document=d&name=a.png', 'team=t&name=a.png'])
      expect((await attach(query, new Uint8Array([1]))).status).toBe(400);
    expect((await attach('team=t&document=d&name=a.png', null)).status).toBe(400);
    expect((await attach('team=t&document=d&name=a.png', new Uint8Array([1]), { 'content-length': String(21 << 20) })).status).toBe(400);
    expect((await attach('team=t&document=d&name=a.png', new Uint8Array((20 << 20) + 1))).status).toBe(400);
    expect(calls).toEqual([]);
  });

  it('passes the session through, and none when it is missing', async () => {
    calls.length = 0;
    await post('state', { sessionId: 's1' });
    await post('state', {});
    expect(calls).toEqual([['state', ['s1']], ['state', [undefined]]]);
  });

  it('installs only with the exact version the member confirmed', async () => {
    calls.length = 0;
    const missing = await post('install', { id: 'lint' });
    expect(missing.status).toBe(400);
    expect(calls).toEqual([]);
    expect(await (await post('install', { id: 'lint', version: '2.3.1' })).json()).toEqual({ message: 'installed' });
    expect(calls).toEqual([['install', ['lint', '2.3.1']]]);
  });

  it('uninstalls a team plugin or a profile-only one, and names the package either way', async () => {
    calls.length = 0;
    expect((await post('uninstall-plugin', { teamId: 't1', id: 'lint' })).status).toBe(400);
    expect(await (await post('uninstall-plugin', { teamId: 't1', id: 'lint', name: '@acme/lint' })).json()).toEqual({ message: 'uninstalled' });
    expect(await (await post('uninstall-plugin', { teamId: null, id: null, name: 'local-only' })).json()).toEqual({ message: 'uninstalled' });
    expect(calls).toEqual([['uninstall', ['t1', 'lint', '@acme/lint']], ['uninstall', [null, null, 'local-only']]]);
  });

  it('prepares and publishes a local package by identity, never a browser-supplied path', async () => {
    calls.length = 0;
    await post('prepare-share', { teamId: 'team', name: '@example/local', version: '1.2.3', directory: '/ignored' });
    await post('share-plugin', { previewId: 'preview', teamId: 'team', name: 'Local', description: 'Description', baseVersion: 0 });
    await post('discard-share', { previewId: 'preview' });
    expect(calls).toEqual([
      ['prepare-share', ['team', '@example/local', '1.2.3']],
      ['share-plugin', [{ previewId: 'preview', teamId: 'team', name: 'Local', description: 'Description', baseVersion: 0 }]],
      ['discard-share', ['preview']],
    ]);
    calls.length = 0;
    expect((await post('share-plugin', { previewId: 'preview', teamId: 'team', name: 'Local', description: '', baseVersion: -1 })).status).toBe(400);
    expect((await post('share-plugin', { previewId: 'preview', teamId: 'team', name: 'Local', description: 'x'.repeat(1001), baseVersion: 0 })).status).toBe(400);
    expect(calls).toEqual([]);
  });

  it('prepares and publishes a local skill by its folder\'s name, never a browser-supplied path', async () => {
    calls.length = 0;
    await post('prepare-skill-share', { teamId: 'team', localId: 'release-notes', folder: '/etc', path: '/etc' });
    await post('share-skill', { previewId: 'skill-preview', teamId: 'team', name: 'Release notes', baseVersion: 0 });
    await post('discard-skill-share', { previewId: 'skill-preview' });
    expect(calls).toEqual([
      ['prepare-skill-share', ['team', 'release-notes']],
      ['share-skill', [{ previewId: 'skill-preview', teamId: 'team', name: 'Release notes', baseVersion: 0 }]],
      ['discard-skill-share', ['skill-preview']],
    ]);
    calls.length = 0;
    expect((await post('prepare-skill-share', { teamId: 'team', folder: '/etc' })).status).toBe(400);
    expect((await post('share-skill', { previewId: 'skill-preview', teamId: 'team', name: 'x', baseVersion: -1 })).status).toBe(400);
    expect(calls).toEqual([]);
  });

  it('publishes an MCP template only in the template\'s shape, keeping no extra field', async () => {
    const data = { serverName: 'tracker', transport: 'streamable-http', url: 'https://mcp.example.com/mcp', headers: { Authorization: 'Bearer ${credential:TOKEN}' }, credentials: [{ ref: 'TOKEN', label: 'API token' }], description: '' };
    calls.length = 0;
    await post('share-mcp', { teamId: 'team', name: 'Tracker', data: { ...data, command: 'rm' }, baseVersion: 0 });
    expect(calls).toEqual([['share-mcp', [{ teamId: 'team', name: 'Tracker', data, baseVersion: 0 }]]]);
    calls.length = 0;
    for (const bad of [{ ...data, transport: 'stdio' }, { ...data, headers: { Authorization: 1 } }, { ...data, credentials: [{ ref: 'TOKEN' }] }, null])
      expect((await post('share-mcp', { teamId: 'team', name: 'Tracker', data: bad, baseVersion: 0 })).status).toBe(400);
    expect(calls).toEqual([]);
  });

  it('validates preset publication', async () => {
    calls.length = 0;
    await post('prepare-preset-share', { teamId: 'team', localId: 'reviewer' });
    await post('share-preset', { previewId: 'preset-preview', teamId: 'team', name: 'Reviewer', description: '', baseVersion: 0 });
    await post('discard-preset-share', { previewId: 'preset-preview' });
    expect(calls).toEqual([
      ['prepare-preset-share', ['team', 'reviewer']],
      ['share-preset', [{ previewId: 'preset-preview', teamId: 'team', name: 'Reviewer', description: '', baseVersion: 0 }]],
      ['discard-preset-share', ['preset-preview']],
    ]);
    calls.length = 0;
    expect((await post('share-preset', { previewId: 'preset-preview', teamId: 'team', name: 'Reviewer', description: '', baseVersion: -1 })).status).toBe(400);
    expect(calls).toEqual([]);
  });

  it('answers a failure as 400 with the message the panel shows', async () => {
    const response = await post('sync');
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Sync failed' });
    expect((await post('authorize', '{not json')).status).toBe(400);
    expect((await post('use', { sessionId: 's1' })).status).toBe(400);
  });

  it('sets a server, or goes back to the default with null, and refuses an empty one', async () => {
    calls.length = 0;
    await post('server', { server: 'http://localhost:3800' });
    await post('server', { server: null });
    expect(calls).toEqual([['server', ['http://localhost:3800']], ['server', [null]]]);
    expect((await post('server', { server: ' ' })).status).toBe(400);
  });

  it('sets a team’s default workspace with the path exactly as given', async () => {
    calls.length = 0;
    await post('workspace', { teamId: 'team', path: '/work/name ' });
    expect(calls).toEqual([['workspace', ['team', '/work/name ']]]);
    expect((await post('workspace', { teamId: 'team' })).status).toBe(400);
    expect((await post('workspace', { path: '/work' })).status).toBe(400);
    expect(calls).toHaveLength(1);
  });

  it('never caches an answer', async () => {
    expect((await post('login')).headers.get('cache-control')).toBe('no-store');
  });
  it('words its own refusals in the panel’s language, and only inside its requests', async () => {
    locale = 'zh-CN';
    expect(await (await post('state', '{')).json()).toEqual({ error: '请求格式无效。' });
    expect(await (await post('authorize', {})).json()).toEqual({ error: '缺少授权码。' });
    expect(say('request.invalid')).toBe('The request could not be read.');
    locale = 'en';
    expect(await (await post('state', '{')).json()).toEqual({ error: 'The request could not be read.' });
    expect(await (await post('authorize', {})).json()).toEqual({ error: 'Authorization code is missing.' });
  });
  it('uses the browser-resolved locale for host messages', async () => {
    locale = 'en';
    const response = await routes.get(`${ROUTE_PREFIX}/update-profile`)!.fetch(new Request(`http://dsh.local${ROUTE_PREFIX}/update-profile`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-teamwork-locale': 'zh' }, body: JSON.stringify({ locale: 'invalid' }),
    }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: '请选择 English 或简体中文。' });
  });
});
