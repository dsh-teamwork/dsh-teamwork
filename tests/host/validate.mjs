import { syncTeams, panelClient, assertNoKnowledgeCopy, assertTeamTools, knowledge } from './account.mjs';
import { reportResult } from './result.mjs';
import { readFile, mkdir, rename, stat } from 'node:fs/promises';
import { basename, join } from 'node:path';
import assert from 'node:assert/strict';

// Signing in and out are the panel's and `teamwork dsh`'s, not `/teamwork`'s: the tests reach them as `teamwork dsh` does.
const { call: socketCall } = await import(new URL('../../lib/dsh-commands.js', import.meta.url));
const { controlSocketPath } = await import(new URL('../../lib/control-socket.js', import.meta.url));
const teamworkRoute = (route, body) => socketCall(controlSocketPath(process.env.DSH_TEAMWORK_TEST_CACHE), route, body);
export const inject = ['dshTeamwork', 'agents', 'commands', 'pluginManager', 'workspaceRegistry', 'connection', 'webServer', 'profileContext', 'tools'];
export function apply(ctx) {
 const timer = setTimeout(async () => {
  try {
   const cache = process.env.DSH_TEAMWORK_TEST_CACHE;
   const snapshot = JSON.parse(await readFile(process.env.DSH_TEAMWORK_TEST_SNAPSHOT, 'utf8'));
   assert.equal(ctx.dshTeamwork.list(), undefined, 'Corrupt cache must not prevent host startup or authenticate');
   await syncTeams(ctx, [snapshot]);
   const folder = w => w.defaultEnvironmentId === undefined ? w.path : ctx.workspaceRegistry.environments.mainDirectory(w.defaultEnvironmentId);
   const teamDir = ctx.workspaceRegistry.list().find(w => w.title === snapshot.teamName);
   // A new team folder takes the team's own name; only a name already taken gets the id suffix (0.33.0).
   assert.equal(basename(folder(teamDir)), snapshot.teamName);
   const teamPath = folder(teamDir);
   await syncTeams(ctx,[{...snapshot,teamName:'Renamed team'}]);
   assert.equal(ctx.workspaceRegistry.list().find(w=>w.id===teamDir.id)?.title,'Renamed team');
   assert.equal(folder(ctx.workspaceRegistry.list().find(w=>w.id===teamDir.id)),teamPath);
   await teamDir.setTitle('My team folder'); await syncTeams(ctx,[snapshot]);
   assert.equal(ctx.workspaceRegistry.list().find(w=>w.id===teamDir.id)?.title,'My team folder');
   // Desktop's proxy removes Origin and Sec-Fetch-Site and adds its local session cookie.
   // Exercise its forwarded request shape over the listener rather than calling route handlers directly.
   const desktop = await panelClient(ctx, {desktop:true}), browser = await panelClient(ctx, {headers:{'x-teamwork-locale':'en'}});
   const access = async (client, route, change = {}) => {
     const response = await client(route, change), body = await response.json();
     assert.equal(response.status, 200, JSON.stringify(body)); return body;
   };
   const sample = join(process.env.DSH_TEAMWORK_TEST_CWD, 'desktop-workspace'); await mkdir(sample);
   const workspace = await ctx.workspaceRegistry.create(sample, 'Desktop workspace');
   const initial = await access(browser, 'access');
   assert.equal(initial.teams.find(t=>t.id===snapshot.teamId)?.enabled, true);
   const desktopProfile = process.env.DSH_TEAMWORK_TEST_PROFILE === 'desktop';
   assert.equal(ctx.profileContext.name, process.env.DSH_TEAMWORK_TEST_PROFILE);
   const trustedRemote = process.env.DSH_TEAMWORK_TEST_TRUSTED_REMOTE === 'true';
   // Native Web marks every request it forwards; the marked Desktop shape is refused in every profile.
   const relayed = await panelClient(ctx, {desktop:true, headers:{'x-teamwork-remote-web':'1'}});
   for (const [route,body] of [['access',{}],['set-access',{teamId:snapshot.teamId,enabled:false}],['owner-pin',{pin:null}]]) {
     const denied = await relayed(route, body); assert.equal(denied.status,403);
     assert.match((await denied.json()).error, /local browser|本机浏览器/);
   }
   // `teamwork dsh access` reaches the same settings through the owner-only control socket, in every profile, even
   // where the Desktop window is refused because a remote authority is trusted.
   assert.equal((await teamworkRoute('set-access', {teamId:snapshot.teamId, enabled:false})).teams.find(t=>t.id===snapshot.teamId)?.enabled, false);
   assert.equal((await access(browser, 'access')).teams.find(t=>t.id===snapshot.teamId)?.enabled, false);
   await teamworkRoute('set-access', {teamId:snapshot.teamId, enabled:true});
   assert.deepEqual(await teamworkRoute('access', {}), initial);
   if (!desktopProfile || trustedRemote) {
     if (trustedRemote) assert.equal(ctx.connection.allowsRemoteAuthorities, true);
     for (const [route,body] of [['access',{}],['set-access',{teamId:snapshot.teamId,enabled:false}],['set-access',{mode:'selected',workspaceIds:[workspace.id]}],['owner-pin',{pin:null}],['native-web',{enabled:false}]]) {
       const denied = await desktop(route, body); assert.equal(denied.status,403);
       assert.match((await denied.json()).error, /local browser|本机浏览器/);
     }
     assert.deepEqual(await access(browser, 'access'), initial);
     if (trustedRemote) { await reportResult({passed:true,checks:['desktop trusting a remote authority refuses desktop access, both changes, the PIN and native Web with a local-browser instruction', 'teamwork dsh access switches a team through the control socket']}); return; }
   }
   const owner = desktopProfile ? desktop : browser;
   for (const [route,body] of [['owner-pin',{pin:null}],['native-web',{enabled:false}]]) await access(owner, route, body);
   await access(owner, 'set-access', {teamId:snapshot.teamId, enabled:false});
   const disabledAccess = await access(browser, 'access');
   assert.equal(disabledAccess.teams.find(t=>t.id===snapshot.teamId)?.enabled, false);
   await access(owner, 'set-access', {mode:'selected', workspaceIds:[workspace.id]});
   const selected = await access(browser, 'access');
   assert.deepEqual(selected.teams, disabledAccess.teams);
   assert.equal(selected.remote.mode, 'selected'); assert.deepEqual(selected.remote.workspaceIds, [workspace.id]);
   await access(owner, 'set-access', {teamId:snapshot.teamId, enabled:true});
   await access(owner, 'set-access', {mode:initial.remote.mode, workspaceIds:initial.remote.workspaceIds});
   assert.deepEqual(await access(browser, 'access'), initial);
   if (desktopProfile) {
     await reportResult({passed:true, checks:['desktop profile confirmed', 'desktop-forwarded team switch read back in browser', 'desktop-forwarded selected workspace scope read back in browser', 'desktop-forwarded settings restored']}); return;
   }
   // A session in the team's workspace works for that team (platform ADR 0112) and keeps the host's model.
   const id = `teamwork-host-${process.pid}`;
   await ctx.agents.create({ sessionId: id, meta: { cwd: teamPath } });
   const agent = ctx.agents.get(id);
   assert.deepEqual(ctx.commands.list(agent).map(c => c.name).filter(name => /^teamwork(?:-|$)/.test(name)), ['teamwork']);
   const hostModel = agent.model.current();
   assert.notEqual(hostModel?.provider, 'teamwork-platform-host-smoke');
   assertTeamTools(ctx,agent,true);
   const run = await knowledge(ctx,agent,snapshot,'local');
   const plainId = `teamwork-plain-${process.pid}`;
   await ctx.agents.create({sessionId:plainId,meta:{cwd:sample}});
   const plain = ctx.agents.get(plainId);
   assertTeamTools(ctx,plain,false);
   await assert.rejects(run({action:'read',documentId:'renewal',teamId:snapshot.teamId},plain), /no team|尚未属于任何团队/);
   const {spaces} = await run({action:'tree'});
   assert.equal(spaces[0].documents[0].title,'Renewal guide');
   await assertNoKnowledgeCopy(0);
   assert.match((await run({action:'read',documentId:'renewal'})).text,/Online revision 1\./);
   await assertNoKnowledgeCopy(1);
   // The panel confirms a specific package version, never a bare configuration ID.
   const refuse = async (route, body, expected) => {
     const response = await browser(route, body), result = await response.json();
     assert.equal(response.status, 400, JSON.stringify(result));
     assert.match(result.error, expected);
   };
   const pin = {id:'fixture', version:snapshot.configs[0].data.version};
   await refuse('install',{id:pin.id},/version/i);
   assert.equal(ctx.get('teamworkFixture'), undefined, 'An unpinned install must not run code');
   snapshot.configs[0].data.version = '2.0.0';
   await syncTeams(ctx, [snapshot]);
   await refuse('install',pin,/team plugin ID|version/);
   assert.equal(ctx.get('teamworkFixture'), undefined, 'A stale pin must not run code');
   snapshot.configs[0].data.version = '1.0.0';
   await syncTeams(ctx, [snapshot]);
   const install = await access(browser,'install',pin);
   const bundle = (await ctx.pluginManager.listBundles()).find(b => b.name === '@teamwork-test/fixture');
   assert(bundle, 'Installed bundle absent');
   if (!install.message.includes('Restart')) assert.equal(ctx.get('teamworkFixture')?.version, '1.0.0');
   await refuse('install',pin,/already installed/);
   const originalPlugins = await ctx.pluginManager.listPlugins();
   await refuse('install',{id:'override',version:'1.0.0'},/not enabled/);
   const disabled = (await ctx.pluginManager.listBundles()).find(b => b.name === '@teamwork-test/override');
   assert(disabled?.installed); assert.equal(disabled.enabled, false);
   assert.equal(ctx.get('teamworkOverride'), undefined, 'Override bundle code must never run');
   const afterPlugins = await ctx.pluginManager.listPlugins();
   for (const before of originalPlugins) { const after = afterPlugins.find(p => p.entryId === before.entryId); assert.equal(after?.enabled, before.enabled, `Changed local plugin ${before.entryId}`); }
   await refuse('use',{sessionId:id,id:pin.id},/team model ID/);
   assert.deepEqual(agent.model.current(), hostModel);
   const movedPath=join(process.env.DSH_TEAMWORK_TEST_CWD,'moved team'); await rename(teamPath,movedPath);
   const moved=await ctx.workspaceRegistry.create(movedPath,'Moved team folder'); await syncTeams(ctx,[snapshot]);
   await assert.rejects(stat(teamPath),{code:'ENOENT'});
   const change={teamId:snapshot.teamId,relocatedId:moved.id};
   assert.equal((await relayed('set-access',change)).status,403);
   const warning=(await teamworkRoute('access')).teams.find(t=>t.id===snapshot.teamId).relocated;
   assert.deepEqual(warning.candidates,[{id:moved.id,path:movedPath}]);
   const repaired=await teamworkRoute('set-access',change);
   assert.ok(!repaired.teams.find(t=>t.id===snapshot.teamId).relocated);
   assert.equal((await teamworkRoute('state')).teams.find(t=>t.id===snapshot.teamId).workspace,movedPath);
   const login = await teamworkRoute('login', {});
   const callback = new URL(login.url).searchParams.get('redirect_uri');
   assert.match(callback ?? '', /^http:\/\/127\.0\.0\.1:\d+\/callback$/, 'Login must listen on loopback inside the real host');
   assert.equal((await fetch(`${callback}?code=not-a-code`)).status, 400, 'A wrong code must be refused by the listener');
   await teamworkRoute('logout', {});
   assert((await ctx.pluginManager.listBundles()).some(b => b.name === '@teamwork-test/fixture'), 'Logout must not uninstall a user-approved plugin');
   await reportResult({ passed: true, checks: ['corrupt cache startup recovery', 'real DSH load', `${ctx.profileContext.name} team switch`, `${ctx.profileContext.name} selected workspace scope`, 'loopback sign-in listener', 'single team command', 'team workspace session', 'native knowledge isolation', 'session model kept', 'exact version required', 'stale version confirmation rejected', 'package installation', 'duplicate install protection', 'configuration-overriding bundle blocked before activation', 'only team models are used', 'logout cleanup', 'installed plugin preserved after logout'] });
  } catch (error) { await reportResult({ passed: false, error: String(error), stack: error.stack }); }
 }, 3000);
 ctx.effect(() => () => clearTimeout(timer));
}
