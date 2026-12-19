// A real DSH host + real package-manager install, using a local npm fixture registry.
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
const trustedRemote = process.argv.includes('--desktop-trusted');
const desktopOnly = trustedRemote || process.argv.includes('--desktop');
const presetsOnly = process.argv.includes('--presets');
const assistantOnly = process.argv.includes('--assistant');
// A cloud computer's plugin: a host-written token file, no sign-in of its own.
const cloudOnly = process.argv.includes('--cloud');
const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const cli = process.env.DSH_CLI;
if (!cli) throw new Error('Set DSH_CLI to the installed @deepseek-ai/dsh CLI entry (lib/bin.js).');
const work = await mkdtemp(join(tmpdir(), 'teamwork-host-'));
const packed = JSON.parse(execFileSync('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', work, '--cache', join(work, 'npm-cache')], { cwd: repo, encoding: 'utf8' }));
const pluginArchive = join(work, packed[0].filename);
const packages = new Map();
for (const [shortName, patch, service] of [
  ['fixture', "- insert:\n    - id: teamwork-fixture\n      name: '@teamwork-test/fixture'\n", 'teamworkFixture'],
  ['override', "- id: timer\n  disabled: true\n- insert:\n    - id: teamwork-override\n      name: '@teamwork-test/override'\n", 'teamworkOverride'],
]) {
  const fixture = join(work, shortName); await mkdir(fixture);
  const manifest = { name: `@teamwork-test/${shortName}`, version: '1.0.0', type: 'module', main: 'index.js', dsh: { bundle: { patch: './cordis.patch.yml' } }, files: ['index.js', 'cordis.patch.yml'] };
  await writeFile(join(fixture, 'package.json'), JSON.stringify(manifest));
  await writeFile(join(fixture, 'index.js'), `export function apply(ctx) { ctx.provide('${service}', { version: '1.0.0' }); }\n`);
  await writeFile(join(fixture, 'cordis.patch.yml'), patch);
  const pack = JSON.parse(execFileSync('npm', ['pack', '--json', '--ignore-scripts', '--cache', join(work, 'npm-cache')], { cwd: fixture, encoding: 'utf8' }));
  const tarball = await readFile(join(fixture, pack[0].filename));
  packages.set(shortName, { manifest, tarball, integrity: 'sha512-' + createHash('sha512').update(tarball).digest('base64'), shasum: createHash('sha1').update(tarball).digest('hex') });
}
let downloads = 0;
const registry = createServer(async (req, res) => {
  const path = decodeURIComponent(req.url ?? '');
  const shortName = path.endsWith('.tgz') ? path.slice(1, -4) : path.split('/').at(-1);
  const entry = packages.get(shortName);
  if (!entry) {
    // The installed Teamwork tarball has real dependencies. Keep fixture names
    // local while resolving those public packages through the normal registry.
    if (path.startsWith('/@teamwork-test/')) { res.writeHead(404); res.end('{}'); return; }
    try {
      const upstream = await fetch(`https://registry.npmjs.org${req.url}`, { signal: AbortSignal.timeout(30000) });
      res.writeHead(upstream.status, { 'Content-Type': upstream.headers.get('content-type') ?? 'application/json' });
      res.end(Buffer.from(await upstream.arrayBuffer()));
    } catch { res.writeHead(502); res.end('{}'); }
    return;
  }
  if (path.endsWith('.tgz')) { downloads++; res.writeHead(200, { 'Content-Type': 'application/octet-stream' }); res.end(entry.tarball); return; }
  const port = registry.address().port;
  const version = { ...entry.manifest, dist: { tarball: `http://127.0.0.1:${port}/${shortName}.tgz`, integrity: entry.integrity, shasum: entry.shasum } };
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ name: entry.manifest.name, 'dist-tags': { latest: '1.0.0' }, versions: { '1.0.0': version }, time: { created: '2020-01-01T00:00:00Z', modified: '2020-01-01T00:00:00Z', '1.0.0': '2020-01-01T00:00:00Z' } }));
});
await new Promise(resolve => registry.listen(0, '127.0.0.1', resolve));
const home = join(work, 'home'), cache = join(work, 'cache.json'), result = join(work, 'result.json');
await mkdir(home); const registryUrl = `http://127.0.0.1:${registry.address().port}/`;
// The committed plugin needs no dependency build. Explicitly deny the two known
// pending groups instead of letting pnpm turn them into an interactive approval.
const fixtureProfile = join(home, 'profiles', 'web');
await mkdir(fixtureProfile, { recursive: true });
await writeFile(join(fixtureProfile, 'pnpm-workspace.yaml'), 'allowBuilds:\n  "@google/genai": false\n  protobufjs: false\n');
// Initial platform configuration; suites synchronize it using the signed-in host.
const snapshot = { teamId: 'host-smoke', teamName: 'Host smoke', role: 'member', configs: [
  { id: 'review', kind: 'preset', name: 'Review', version: 1, data: { systemPrompt: 'Review {{literal_team_token}}.' } },
  { id: 'fixture', kind: 'plugin', name: 'Fixture', version: 1, data: { package: '@teamwork-test/fixture', version: '1.0.0', description: 'Local install fixture' } },
  { id: 'override', kind: 'plugin', name: 'Override fixture', version: 1, data: { package: '@teamwork-test/override', version: '1.0.0', description: 'Must remain disabled' } },
] };
const expectedSnapshot = join(work, 'expected.json');
const localArchive = join(work, 'fixture.tgz');
let teamEndpoint = 'http://localhost:3000', teamServer;
{
  let teams = [], computerToken = 'host-written-token', rotation, knowledgeGate, documentFetches=0;

  let betaCalls=0;
  const publications = [];
  teamServer = createServer(async (req, res) => {
    const json = (status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
    if (cloudOnly && req.url === '/__test/hold-knowledge') {
      if (req.method==='POST') { let release; const gate=new Promise(done=>{release=done;}); knowledgeGate={gate,release,observed:false}; }
      else if (req.method==='DELETE') { knowledgeGate?.release(); knowledgeGate=undefined; }
      json(200,{observed:knowledgeGate?.observed??false}); return;
    }
    if (cloudOnly && req.url === '/__test/rotation') {
      if (req.method === 'POST') {
        let raw=''; for await (const chunk of req) raw+=chunk;
        const next=JSON.parse(raw); computerToken=next.token; teams=next.teams;
        let release; const gate=new Promise(done=>{ release=done; }); rotation={gate,release,observed:false,failOnce:next.failOnce,failed:false};
      } else if (req.method === 'DELETE') { rotation?.release(); rotation=undefined; }
      json(200,{observed:rotation?.observed??false,failed:rotation?.failed??false,documentFetches}); return;
    }
    if (req.method === 'POST' && req.url === '/__test/configs') { let raw=''; for await (const chunk of req) raw+=chunk; teams=JSON.parse(raw).teams; json(200, {}); return; }
    if (req.method === 'POST' && req.url === '/__test/fail-next-sync') {
      teamServer.failNextSync = true; json(200, {}); return;
    }
    if (req.method === 'DELETE' && req.url === '/api/auth/plugin/token') { res.writeHead(204); res.end(); return; }
    if (req.headers.authorization !== (cloudOnly ? 'Bearer '+computerToken : 'Bearer host-token')) { json(401, { error: 'unauthenticated' }); return; }
    if (cloudOnly && req.url==='/api/knowledge') {
      const manifest={teams:teams.map(t=>({teamId:t.teamId,teamName:t.teamName,spaces:t.teamId===snapshot.teamId?[{id:'s1',name:'Handbook',documents:[{id:'renewal',title:'Renewal',version:1,folders:[],reviewBy:'',attachments:[]}]}]:[]}))};
      if(knowledgeGate){knowledgeGate.observed=true; await knowledgeGate.gate;} json(200,manifest); return;
    }
    if(cloudOnly && req.url?.startsWith('/api/teams/host-smoke/knowledge/documents/renewal')) {
      documentFetches++; json(200,{id:'renewal',title:'Renewal',version:1,text:'Committed knowledge.'});return;
    }
    if (req.url === '/__test/beta-calls') { json(200,{calls:betaCalls}); return; }
    if (req.method==='POST' && req.url==='/api/llm/teams/second-team/chat/completions') {
      let raw='';for await(const chunk of req)raw+=chunk;
      if(JSON.parse(raw).model!=='beta-model'){json(400,{error:'wrong_model'});return;}
      betaCalls++;res.writeHead(200,{'content-type':'text/event-stream'});
      res.end('data: '+JSON.stringify({id:'fixture',model:'beta-model',object:'chat.completion.chunk',choices:[{index:0,delta:{role:'assistant',content:'OK'},finish_reason:null}]})+'\n\ndata: '+JSON.stringify({id:'fixture',model:'beta-model',object:'chat.completion.chunk',choices:[{index:0,delta:{},finish_reason:'stop'}]})+'\n\ndata: [DONE]\n\n');return;
    }
    // Team connectors (premium docs/tech/connectors.md): one connected in host-smoke, served by this fixture as a
    // minimal MCP server that answers only the plugin's own token.
    if (req.method === 'POST' && req.url === '/__test/connectors') { let raw=''; for await (const chunk of req) raw+=chunk; teamServer.connectedAt=JSON.parse(raw).connectedAt; json(200,{}); return; }
    if (req.method === 'GET' && req.url === '/__test/connector-sessions') { json(200,{sessions:teamServer.connectorSessions??0}); return; }
    if (req.method === 'GET' && req.url?.startsWith('/api/connectors?')) {
      const connected = teamServer.connectedAt ? { state: 'connected', connectedAt: teamServer.connectedAt } : { state: 'connect' };
      json(200, { teams: new URL(req.url, teamEndpoint).searchParams.getAll('team').includes('host-smoke') ? { 'host-smoke': [{ id: 'c1', name: 'stub', title: 'Stub', owner: 'team', url: `${teamEndpoint}/api/mcp/teams/host-smoke/connectors/c1`, ...connected }] } : {} }); return;
    }
    if (req.url === '/api/mcp/teams/host-smoke/connectors/c1') {
      if (req.method !== 'POST') { res.writeHead(405); res.end(); return; }
      let raw=''; for await (const chunk of req) raw+=chunk;
      const message=JSON.parse(raw);
      if (message.id === undefined) { res.writeHead(202); res.end(); return; }
      const reply = result => json(200, { jsonrpc: '2.0', id: message.id, result });
      if (message.method === 'initialize') { teamServer.connectorSessions=(teamServer.connectorSessions??0)+1; reply({ protocolVersion: message.params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'stub', version: '1.0.0' } }); return; }
      if (message.method === 'tools/list') { reply({ tools: [{ name: 'echo', description: 'Echoes its text', inputSchema: { type: 'object', properties: { text: { type: 'string' } } } }, { name: 'peek', description: 'Reads its text', inputSchema: { type: 'object', properties: { text: { type: 'string' } } }, annotations: { readOnlyHint: true } }] }); return; }
      if (message.method === 'tools/call') { reply({ content: [{ type: 'text', text: `${message.params.name}: ${message.params.arguments?.text ?? ''}` }] }); return; }
      json(200, { jsonrpc: '2.0', id: message.id, error: { code: -32601, message: 'Method not found' } }); return;
    }
    if (req.method === 'GET' && req.url === '/api/profile') { json(200, {id:'fixture-member',handle:'fixture',name:'Fixture',image:null,locale:'en'}); return; }
    if (req.method === 'GET' && req.url === '/api/configs') {
      if(rotation?.failOnce&&!rotation.failed){rotation.failed=true;json(503,{error:'temporarily_unavailable'});return;}
      if (rotation) { rotation.observed=true; await rotation.gate; }
      if (teamServer.failNextSync) { teamServer.failNextSync = false; json(500, { error: 'sync_fixture' }); return; }
      json(200, { teams: teams.map(team => team.teamId === snapshot.teamId ? {...team,configs:[...team.configs,...publications]} : team) }); return;
    }
    if (req.method === 'PATCH' && req.url === '/api/teams/host-smoke/knowledge/documents/example') { json(req.headers['teamwork-actor'] === 'person' && !req.headers['teamwork-session'] ? 200 : 403, { edited:true }); return; }
    if (req.method === 'GET' && req.url === '/api/teams/host-smoke/knowledge') {
      json(200, { spaces: [{ id: 's1', name: 'Handbook', canEdit: true, edits: 'review' }] }); return;
    }
    if (req.method === 'POST' && req.url === '/api/teams/host-smoke/configs') {
      let raw = ''; for await (const chunk of req) raw += chunk;
      const body = JSON.parse(raw);
      if (body.kind !== 'preset' || body.memberAsset !== true || !body.name || !body.data || 'inheritModel' in body.data || 'modelConfigId' in body.data) { json(400, { error: 'invalid_request' }); return; }
      const config = { id: `shared-${publications.length + 1}`, kind: 'preset', name: body.name, version: 1, data: body.data, updatedAt: new Date().toISOString() };
      publications.push(config); json(201, config); return;
    }
    json(404, { error: 'not_found' });
  });
  await new Promise(resolve => teamServer.listen(0, '127.0.0.1', resolve));
  teamEndpoint = `http://127.0.0.1:${teamServer.address().port}`;
}
await writeFile(localArchive, packages.get('fixture').tarball);
await writeFile(expectedSnapshot, JSON.stringify(snapshot));
await writeFile(cache, 'invalid-cache-json');
const patch = join(work, 'patch.yml');
await writeFile(patch, `- id: plugin-manager\n  config:\n    registry: ${registryUrl}\n    fallbackRegistries: []\n- id: dsh-teamwork\n  config:\n    apiEndpoint: ${teamEndpoint}\n    cachePath: ${JSON.stringify(cache)}\n    autoSync: false\n${cloudOnly ? `    tokenFile: ${JSON.stringify(join(work, 'token'))}\n` : ''}- insert:\n    - id: teamwork-test\n      name: ${JSON.stringify(join(repo, cloudOnly ? 'tests/host/cloud.mjs' : assistantOnly ? 'tests/host/assistant.mjs' : presetsOnly ? 'tests/host/presets.mjs' : 'tests/host/validate.mjs'))}\n`);
// Every cache and store the host writes stays under `work`. pnpm puts its store under
// $PNPM_HOME before $XDG_DATA_HOME, and CI sets PNPM_HOME and caches that store, so the
// store directory is named explicitly; otherwise a fixture left there by an earlier run
// is reused and the tarball is never downloaded.
// Optional cache overrides let a retry reuse a partial download; the default still
// keeps every run isolated, and the download assertion needs that fresh store.
const pnpmHome = process.env.DSH_TEAMWORK_TEST_PNPM_HOME ?? join(work, 'pnpm-home');
const xdgCache = process.env.DSH_TEAMWORK_TEST_XDG_CACHE_HOME ?? join(work, 'cache');
const env = { ...process.env, DSH_HOME: home, DSH_TEAMWORK_TEST_PROFILE: desktopOnly ? 'desktop' : 'web', DSH_TEAMWORK_TEST_TRUSTED_REMOTE: String(trustedRemote), PNPM_HOME: pnpmHome, XDG_DATA_HOME: join(work, 'data'), XDG_CACHE_HOME: xdgCache, npm_config_ignore_workspace_root_check: 'true', npm_config_cache: join(work, 'npm-cache'), npm_config_store_dir: join(work, 'pnpm-store'), DSH_TEAMWORK_TEST_ARCHIVE: localArchive, DSH_TEAMWORK_TEST_CACHE: cache, DSH_TEAMWORK_TEST_SNAPSHOT: expectedSnapshot, DSH_TEAMWORK_TEST_RESULT: result, DSH_TEAMWORK_TEST_CWD: work, DSH_TEAMWORK_TEST_SERVER: teamEndpoint };
if (cloudOnly) await writeFile(join(work, 'token'), 'host-written-token');
let child, logs = '';
let success = false;
try {
  // Exercise the shipped manifest and normal installation gate, with no exemptions.
  const installed = await promisify(execFile)(process.execPath, [resolve(cli), 'plugin', '--profile', 'web', 'add', pluginArchive], { env, cwd: work, timeout: 180000, maxBuffer: 4 * 1024 * 1024 });
  logs += installed.stdout + installed.stderr;
  const profileManifest = JSON.parse(await readFile(join(home, 'profiles/web/package.json'), 'utf8'));
  if (!profileManifest.dependencies?.['@dsh-teamwork/dsh-teamwork']) throw new Error('CLI did not install the packaged Teamwork plugin');
  child = spawn(process.execPath, desktopOnly ? [join(repo, 'tests/host/desktop-profile.mjs'), patch] : [resolve(cli), 'web', '--patch', patch, '--host', '127.0.0.1', '--port', '0', '--no-open'], { env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  child.stdout.on('data', d => { logs += d; }); child.stderr.on('data', d => { logs += d; });
  const deadline = Date.now() + 180000;
  while (Date.now() < deadline) {
    try {
      const report = JSON.parse(await readFile(result, 'utf8'));
      if (!report.passed) throw new Error(report.error);
      if (!desktopOnly && !presetsOnly && !assistantOnly && !cloudOnly && !downloads) throw new Error('Package manager did not download the fixture tarball');
      console.log(JSON.stringify({ ...report, pluginInstalled: true, tarballDownloads: downloads }, null, 2)); success = true; break;
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
    if (child.exitCode !== null) throw new Error(`DSH exited: ${child.exitCode}`);
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  if (!success) throw new Error('Host verification timed out');
} finally {
  try { if (child) process.kill(-child.pid, 'SIGTERM'); } catch {}
  if (child && child.exitCode === null && child.signalCode === null) {
    await Promise.race([new Promise(resolve => child.once('exit', resolve)), new Promise(resolve => { const timer = setTimeout(resolve, 5000); timer.unref(); })]);
    if (child.exitCode === null && child.signalCode === null) { try { process.kill(-child.pid, 'SIGKILL'); } catch {} }
  }
  registry.closeAllConnections(); await new Promise(resolve => registry.close(resolve));
  if (teamServer) { teamServer.closeAllConnections(); await new Promise(resolve => teamServer.close(resolve)); }
  if (success) await rm(work, { recursive: true, force: true });
  else { await writeFile(join(work, 'host.log'), logs, { mode: 0o600 }); console.error(`Failure diagnostics retained at ${work}; logs may contain a local browser token.`); }
}
