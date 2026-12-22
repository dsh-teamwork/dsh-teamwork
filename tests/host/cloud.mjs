import { syncTeams, panelClient } from './account.mjs';
// On a cloud computer (tokenFile) a session whose model cannot be called there answers with the team's first model,
// and the bridge route its server calls passes a computer's automation tasks to DSH's own Schedule (the server's ADR 0066).
import { reportResult } from './result.mjs';
import { launchUrl } from './launch.mjs';
import { join } from 'node:path';
import { readFile, stat, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
export const inject = ['dshTeamwork', 'agents', 'connection', 'webServer', 'systemPrompt'];
export function apply(ctx) {
  const timer = setTimeout(async () => {
    try {
      const snapshot = JSON.parse(await readFile(process.env.DSH_TEAMWORK_TEST_SNAPSHOT, 'utf8'));
      snapshot.configs.unshift({ id: 'm1', kind: 'model', modelId:'m1', name: 'Team model', version: 1, data: { provider: 'deepseek', model: 'deepseek-chat', contextWindow: 131072 } });
      await syncTeams(ctx,[snapshot], {computer:true});
      await ctx.agents.create({ sessionId: 'plain-' + process.pid, meta: { cwd: process.env.DSH_TEAMWORK_TEST_CWD } });
      const agent = ctx.agents.get('plain-' + process.pid);
      assert.notEqual(agent.model.current()?.provider,'teamwork-platform-host-smoke');
      // A missing local key does not give a personal session a team model.
      await ctx.agents.create({ sessionId: 'keyless-' + process.pid, meta: { cwd: process.env.DSH_TEAMWORK_TEST_CWD }, agentOptions: { provider: 'deepseek-official', model: 'deepseek-flash' } });
      const keyless = ctx.agents.get('keyless-' + process.pid);
      assert.notEqual(keyless.model.current()?.provider,'teamwork-platform-host-smoke');
      await automationTasks(ctx,snapshot);
      await reportResult({ passed: true, checks: ['personal cloud sessions never borrow team models', 'remote creation and old session denied outside team workspace',
        'same-team renewal survives one configs 503 without refetching knowledge or losing its team', 'scoped schedule operations and revocation of files, old sessions and task history'] });
    } catch (error) { await reportResult({ passed: false, error: String(error), stack: error.stack }); }
  }, 3000);
  ctx.effect(() => () => clearTimeout(timer));
}

/** Drives DSH's Schedule through `POST /api/teamwork/bridge`, as a cloud computer's server does, behind DSH's own sign-in. */
async function automationTasks(ctx,snapshot) {
  const origin = ctx.webServer.getOrigin();
  const token = new URL(launchUrl(ctx, ctx.webServer)).searchParams.get('token');
  const entered = await fetch(`${origin}/connect?token=${encodeURIComponent(token)}`, { redirect: 'manual' });
  const cookie = entered.headers.getSetCookie().map(c => c.split(';')[0]).join('; ');
  let n = 0;
  const call = async (method, request) => {
    const response = await fetch(`${origin}/api/teamwork/bridge`, { method: 'POST', headers: { 'content-type': 'application/json', cookie, origin }, body: JSON.stringify({ id: `c${++n}`, method, body: { args: request === undefined ? {} : { request } } }) });
    return response.json();
  };
  const value = (answer) => { assert.equal(answer.status, 200, JSON.stringify(answer)); assert.equal(answer.body.result?.ok, true, JSON.stringify(answer)); return answer.body.result.value; };
  assert.equal((await call('session/create', {cwd:process.env.DSH_TEAMWORK_TEST_CWD})).status,403);
  assert.equal((await call('session/state',{sessionId:'plain-'+process.pid})).status,403);
  const panel=await panelClient(ctx);
  const {directories,teamDirectories}=value(await call('teamwork/configuration',{}));
  const own=teamDirectories['host-smoke']; assert.ok(own && directories.includes(own),'cloud platform account gets its own team workspace');
  const {sessionId}=value(await call('session/create',{cwd:own}));
  const until = async (check) => {
    for (let i=0;i<100;i++) { if(await check()) return; await new Promise(done=>setTimeout(done,100)); }
    assert.fail('timed out waiting for the supervisor credential transition');
  };
  // A session in the team's workspace works for that team (platform ADR 0112): its knowledge section names the team.
  const trial='renewal-team-'+process.pid;
  await ctx.agents.create({sessionId:trial,meta:{cwd:own}});
  const teamProvider='teamwork-platform-host-smoke';
  const model=value(await call('session/modelCatalog',{})).groups.find(g=>g.id===teamProvider).models[0].id;
  const testSession=value(await call('session/create',{cwd:own})).sessionId;
  value(await call('teamwork/selectModel',{sessionId:testSession,provider:teamProvider,model}));
  const prompt=requestId=>call('session/prompt',{sessionId:testSession,requestId,mode:'queue',content:[{type:'text',text:'Fixture prompt'}]});
  value(await prompt('regression-enabled-model'));
  await syncTeams(ctx,[{...snapshot,configs:snapshot.configs.filter(c=>c.kind!=='model')}],{computer:true});
  assert.ok(!value(await call('session/modelCatalog',{})).groups.some(group=>group.id===teamProvider));
  const blocked=await prompt('regression-withdrawn-model');
  assert.equal(blocked.status,200);assert.equal(blocked.body.result.error.code,'teamwork/model_unavailable');
  assert.equal(blocked.body.result.error.details.code,'access.modelTeam');assert.ok(blocked.body.result.error.message);
  assert.equal(ctx.agents.get(testSession).model.current()?.model,model,'withdrawal does not switch the selected model');
  await syncTeams(ctx,[snapshot],{computer:true});
  const mounted=async()=>{
    const assembly=await ctx.systemPrompt.assemble({scope:ctx.agents.get(trial)});
    return assembly.sections.find(section=>section.name==='teamwork:knowledge')?.text;
  };
  await until(async()=>/Host smoke/.test(await mounted()??''));const original=await mounted();
  const doc=join(process.env.DSH_TEAMWORK_TEST_CWD,'teamwork-knowledge','Host smoke','Handbook','Renewal.md');
  const installed=await stat(doc); assert.match(await readFile(doc,'utf8'),/Committed knowledge/);
  let confirmedTeam=snapshot.teamId;
  const rotate = async (token,team,onVerifying) => {
    const control = process.env.DSH_TEAMWORK_TEST_SERVER+'/__test/rotation';
    assert.equal((await fetch(control,{method:'POST',body:JSON.stringify({token,teams:[team],failOnce:!!onVerifying})})).status,200);
    await writeFile(join(process.env.DSH_TEAMWORK_TEST_CWD,'token'),token);
    await until(async ()=>(await (await fetch(control)).json()).observed);
    let settled=false; const waiting=call('session/state',{sessionId}).finally(()=>{settled=true;});
    try { await onVerifying?.(); await new Promise(done=>setTimeout(done,40)); assert.equal(settled,false,'new calls wait without being dispatched during verification'); }
    finally { await fetch(control,{method:'DELETE'}); }
    assert.equal((await waiting).status,confirmedTeam===team.teamId && team.teamId===snapshot.teamId?200:403,'waiting calls cannot cross a change of team');
    // A returning team's directory is already registered before access reconciliation
    // invalidates in-flight requests. The next knowledge sync starts after that boundary.
    if (confirmedTeam !== team.teamId) await until(async () => (await (await fetch(control)).json()).postRotationKnowledge);
    confirmedTeam=team.teamId;
    await until(async ()=>{
      const reply=await call('teamwork/configuration',{});
      return reply.status===200 && !!reply.body.result?.value?.teamDirectories?.[team.teamId];
    });
  };
  // Keep an older ConfigSync flight inside KnowledgeSync while the supervisor replaces its credential.
  const hold=process.env.DSH_TEAMWORK_TEST_SERVER+'/__test/hold-knowledge';
  await fetch(hold,{method:'POST'});
  let completed=false;
  const previous=ctx.dshTeamwork.sync().finally(()=>{completed=true;});
  await until(async ()=>(await (await fetch(hold)).json()).observed);
  await rotate('renewed-computer-token',snapshot,async()=>{
    const progress=await (await fetch(process.env.DSH_TEAMWORK_TEST_SERVER+'/__test/rotation')).json();assert.equal(progress.failed,true);assert.equal(progress.documentFetches,1);
    assert.notEqual(await mounted(),undefined,'the session keeps its team while the credential is verified');assert.equal((await stat(doc)).ino,installed.ino);
    await fetch(hold,{method:'DELETE'});
    await new Promise(done=>setTimeout(done,40));
    assert.equal(completed,false,'old knowledge results wait for identity verification, without blocking it');
  });
  await previous;assert.equal(await mounted(),original);assert.equal((await stat(doc)).ino,installed.ino);
  assert.equal((await (await fetch(process.env.DSH_TEAMWORK_TEST_SERVER+'/__test/rotation')).json()).documentFetches,1);
  assert.equal(value(await call('teamwork/configuration',{})).teamDirectories[snapshot.teamId],own);
  value(await call('session/state',{sessionId}));
  await rotate('different-team-token',{...snapshot,teamId:'other-cloud-team',teamName:'Other cloud team',configs:[]});
  assert.equal((await call('session/state',{sessionId})).status,403);
  assert.equal((await call('session/create',{cwd:own})).status,403);
  await rotate('restored-computer-token',snapshot);
  value(await call('session/state',{sessionId}));
  const created = value(await call('schedule/create', { title: 'Host check', prompt: 'Report the build.', timing: { kind: 'at', at: new Date(Date.now() + 3600_000).toISOString() }, target: { kind: 'session', sessionId } }));
  assert.equal(created.status, 'active');
  assert.ok(value(await call('schedule/catalog')).some(task => task.id === created.id));
  assert.equal((await call('schedule/run',{id:created.id})).status,403,'immediate unscopeable schedule delivery is not forwarded');
  const paused=value(await call('schedule/edit',{id:created.id,action:'update',patch:{active:false},expectedUpdatedAt:created.updatedAt}));
  assert.equal(paused.status,'paused');
  assert.deepEqual(value(await call('schedule/history',{id:created.id,limit:10})).records,[]);
  assert.equal((await panel('set-access',{mode:'all',workspaceIds:[]})).status,400,'a valid personal DSH scope cannot widen a managed computer');
  assert.equal((await panel('set-access',{teamId:'host-smoke',mode:'all',workspaceIds:[]})).status,400);
  await syncTeams(ctx,[],{computer:true});
  assert.equal((await call('session/state',{sessionId})).status,403);
  assert.equal((await call('teamwork/listFiles',{sessionId,path:'.'})).status,403);
  assert.ok(!value(await call('schedule/catalog')).some(t=>t.id===created.id));
  assert.equal((await call('schedule/history',{id:created.id,limit:10})).status,403);
  await syncTeams(ctx,[snapshot],{computer:true});
  assert.equal(value(await call('schedule/edit',{id:created.id,action:'delete'})).deleted,true);
  // DSH's other Schedule methods stay off the list.
  assert.equal((await call('schedule/list')).status, 403);
}
