import { coldAttachment } from './cold-attachment.mjs';
import { syncTeams, panelClient } from './account.mjs';
import { reportResult } from './result.mjs';
import {readFile, writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
export const inject = ['tools','credentials','dshTeamwork','llm','agents','agentPresets','commands','connection','webServer','sessionPersistence','sessionQuery','attachments'];
export function apply(ctx) {
  const timer = setTimeout(async()=>{
    try {
      const snapshot = JSON.parse(await readFile(process.env.DSH_TEAMWORK_TEST_SNAPSHOT,'utf8'));
      const preset = snapshot.configs[0];
      preset.data.description='Team code review'; preset.data.instructions='Provide a diff'; preset.data.requiredTools=[]; preset.data.optionalTools=['missing-optional-fixture'];
      const save = async()=>{await syncTeams(ctx,[snapshot]);};
      await save();
      const id=`preset-${process.pid}`, agentPreset='team:host-smoke:review';
      await ctx.agents.create({sessionId:id,meta:{cwd:process.env.DSH_TEAMWORK_TEST_CWD,agentPreset},setup:async child=>{await ctx.agentPresets.mount(child,agentPreset);}});
      const create=async(key,preset)=>{ const sessionId=`${key}-${process.pid}`; await ctx.agents.create({sessionId,meta:{cwd:process.env.DSH_TEAMWORK_TEST_CWD,agentPreset:preset},setup:async child=>{await ctx.agentPresets.mount(child,preset);}}); return ctx.agents.get(sessionId); };
      let agent=ctx.agents.get(id);
      await coldAttachment(ctx, agent.session.header);
      const execute = text=>ctx.commands.execute(agent,text,[],new AbortController().signal);
      let info=await execute('/teamwork-cli info');assert.equal(info.result.kind,'success');assert.match(info.result.text,/Team code review/);assert.match(info.result.text,/Optional tool missing-optional-fixture: missing/);
      const running=await create('running-v1',agentPreset);
      running.session.append('turn/start',{turn:1});
      running.session.append('turn/end',{turn:1,reason:{kind:'aborted',reason:{kind:'user'}}});
      preset.version=2; preset.name='Review v2'; preset.data.systemPrompt='new prompt'; preset.data.requiredTools=['read','write','edit','bash','glob','web_fetch']; await save();
      assert.equal(ctx.agentPresets.serviceFor(agent,'teamworkPreset').version,1,'native session keeps its old generation');
      assert.equal((await execute('/teamwork-cli info')).result.kind,'success','published preset updates do not interrupt existing sessions');
      assert.equal((await execute('/teamwork-cli use review')).result.kind,'success','explicit selection may upgrade a blank session');
      assert.equal(ctx.agentPresets.serviceFor(agent,'teamworkPreset').version,2);
      agent.session.append('turn/start',{turn:1});
      const locked=await execute('/teamwork-cli use review');assert.equal(locked.result.kind,'error');assert.match(locked.result.text,/This session has started/);
      const created=await execute('/teamwork-cli new review');assert.equal(created.result.kind,'success',created.result.text);
      const newId=created.result.text.match(/Created session ([a-z0-9-]+)/)[1];
      const fresh=ctx.agents.get(newId);assert.equal(ctx.agentPresets.serviceFor(fresh,'teamworkPreset').version,2);
      // A preset names no model (platform ADR 0079): the new session keeps the one it was created from.
      assert.deepEqual(fresh.model.current(),agent.model.current());assert.notEqual(fresh.model.current()?.model,'review');
      const hostTools=(await ctx.commands.execute(fresh,'/teamwork-cli tools',[],new AbortController().signal)).result.text;
      for(const tool of ['read','write','edit','bash','glob','web_fetch'])assert.match(hostTools,new RegExp(`^${tool} · `,'m'),`Team preset session lacks the host tool ${tool}`);
      preset.version=3; preset.data.requiredTools=['missing-required-fixture']; await save();
      const missing=await ctx.commands.execute(fresh,'/teamwork-cli use review',[],new AbortController().signal);
      assert.equal(missing.result.kind,'error');
      assert.equal(ctx.agentPresets.serviceFor(fresh,'teamworkPreset').version,2,'Failed selection must leave existing preset intact');

      // A preset depends on no plugin (platform ADR 0105): the team's plugins are listed on their own, and none blocks a preset.
      preset.version=4;preset.data.requiredTools=[];await save();agent=await create('current-v4',agentPreset);
      const teamPlugins=await execute('/teamwork-cli plugins');assert.equal(teamPlugins.result.kind,'success');assert.match(teamPlugins.result.text,/not installed/);assert.match(teamPlugins.result.text,/teamwork-cli install fixture/);
      assert.equal((await ctx.commands.execute(fresh,'/teamwork-cli use review',[],new AbortController().signal)).result.kind,'success');
      // The session runs on a team model it chose itself; a preset never chose one for it.
      snapshot.configs.push({id:'m1',kind:'model',modelId:'m1', name:'Flash',version:1,data:{provider:'deepseek',model:'deepseek-chat',contextWindow:131072}});await save();
      assert.equal((await execute('/teamwork-cli use m1')).result.kind,'success');
      assert.equal((await ctx.commands.execute(running,'/teamwork-cli use m1',[],new AbortController().signal)).result.kind,'success','started v1 session keeps team access after multiple updates');
      assert.equal(ctx.agentPresets.serviceFor(running,'teamworkPreset').version,1);
      const overview=await execute('/teamwork-cli session');assert.equal(overview.result.kind,'success');assert.match(overview.result.text,/Session: /);assert.match(overview.result.text,/teamwork-platform/);

      agent.session.append('turn/start',{turn:1});
      agent.session.append('turn/end',{turn:1,reason:{kind:'aborted',reason:{kind:'user'}}});
      assert.match((await execute('/teamwork-cli session')).result.text,/cancelled/);
      assert.match((await execute('/teamwork-cli retry')).result.text,/retry confirm/);

      const cancelled=await execute('/teamwork-cli cancel');assert.equal(cancelled.result.kind,'success');assert.match(cancelled.result.text,/nothing is rolled back/);
      // Team connectors: attached in the team's preset sessions only, by the token in DSH's credential store, and
      // attached anew when the member connects again.
      const server=process.env.DSH_TEAMWORK_TEST_SERVER, test=(path,body)=>fetch(server+path,{method:body?'POST':'GET',headers:{authorization:'Bearer host-token'},...(body?{body:JSON.stringify(body)}:{})}).then(r=>r.json());
      await test('/__test/connectors',{connectedAt:'2026-12-14T00:00:00Z'}); await save();
      const teamSession=await create('connector-team',agentPreset), ownSession=await create('connector-own',ctx.agentPresets.config.default);
      const tools=async a=>(await ctx.commands.execute(a,'/teamwork-cli tools',[],new AbortController().signal)).result.text;
      const waitFor=async(check,what)=>{for(let i=0;i<100;i++){if(await check())return;await new Promise(r=>setTimeout(r,100));}throw new Error(`Timed out waiting for ${what}`);};
      await waitFor(async()=>/mcp__stub__echo/.test(await tools(teamSession)),'the connector\'s tool in a team session');
      assert.doesNotMatch(await tools(ownSession),/mcp__stub__echo/,'a session on DSH\'s own preset has no team connector');
      assert.equal((await ctx.credentials.resolve('TEAMWORK_TOKEN'))?.value,'host-token');
      const sessionsBefore=(await test("/__test/connector-sessions")).sessions;
      await test('/__test/connectors',{connectedAt:'2026-12-15T00:00:00Z'}); await save();
      await waitFor(async()=>(await test("/__test/connector-sessions")).sessions>sessionsBefore,'the connector attached anew');
      // A connector tool its server does not mark read-only waits for the member's approval; a read-only one runs.
      const asked=[], answer=ctx.on('approval/request',request=>{asked.push(request.toolName);return 'rejected';},true);
      const call=async name=>(await ctx.tools.execute({calls:[{type:'tool-call',id:`call-${name}`,name,arguments:JSON.stringify({text:'hi'})}],signal:new AbortController().signal,agent:teamSession})).results[0];
      teamSession.session.append('turn/start',{turn:1});
      await waitFor(async()=>/mcp__stub__peek/.test(await tools(teamSession)),'the reattached connector\'s tools');
      const peek=await call('mcp__stub__peek');
      assert.deepEqual(asked,[],'a read-only connector tool asks nothing');assert.match(JSON.stringify(peek),/peek: hi/);
      const echo=await call('mcp__stub__echo');
      assert.deepEqual(asked,['mcp__stub__echo'],'a connector tool not marked read-only asks the member');assert.doesNotMatch(JSON.stringify(echo),/echo: hi/);
      teamSession.session.append('turn/end',{turn:1,reason:{kind:'aborted',reason:{kind:'user'}}});answer();
      const beta={teamId:'second-team',teamName:'Second team',role:'member',configs:[{id:'beta-review',kind:'preset',name:'Review',version:1,data:{}},{id:'beta-model',kind:'model',modelId:'beta-model',name:'Beta model',version:1,data:{provider:'deepseek',model:'deepseek-chat',contextWindow:131072}}]};
      await syncTeams(ctx,[snapshot,beta]);
      const betaPreset='team:second-team:beta-review';

      const web=await panelClient(ctx); const native=await web('native-web',{enabled:true}); assert.equal(native.status,200,JSON.stringify(await native.json())); assert.equal((await web('native-web',{enabled:false})).status,200);
      const betaAgent=await create('beta',betaPreset), personal=await create('personal',ctx.agentPresets.config.default);
      for(const current of [agent,personal]) {
        const list=(await ctx.commands.execute(current,'/teamwork-cli list',[],new AbortController().signal)).result;
        assert.equal(list.kind,'success');assert.match(list.text,/beta-model/);assert.match(list.text,/m1/);assert.doesNotMatch(list.text,/beta-review/);
      }
      const use=async(a,key)=>(await ctx.commands.execute(a,`/teamwork-cli use ${key}`,[],new AbortController().signal)).result.kind;
      assert.equal(await use(personal,'m1'),'success'); assert.equal(await use(agent,'beta-model'),'success'); assert.equal(await use(betaAgent,'m1'),'success'); assert.equal(await use(betaAgent,'beta-model'),'success');
      const panel=await panelClient(ctx), edit=()=>panel('team-api',{method:'PATCH',path:'teams/host-smoke/knowledge/documents/example',body:{title:'Person edit'}});
      const editResponse=await edit(); assert.equal(editResponse.status,200); assert.equal((await editResponse.json()).status,200);
      const widened=await panel('set-access',{mode:'all',workspaceIds:[]}); assert.equal(widened.status,200);
      const cross=await create('cross-team-send',agentPreset);
      assert.equal(await use(cross,'beta-model'),'success');
      const choice={provider:'teamwork-platform-second-team',model:'beta-model'};
      const send=async()=>(await ctx.commands.execute(cross,'/teamwork-cli continue Say OK',[],new AbortController().signal)).result;
      assert.equal((await send()).kind,'success');await cross.whenIdle();
      const count=async()=>(await(await fetch(process.env.DSH_TEAMWORK_TEST_SERVER+'/__test/beta-calls',{headers:{authorization:'Bearer host-token'}})).json()).calls;
      const delivered=await count();assert.ok(delivered>=1,'the A preset actually called B through the local fixture gateway');
      assert.equal((await panel('set-access',{teamId:'second-team',enabled:false})).status,200);
      assert.ok(!ctx.llm.listProviders().some(p=>p.id===choice.provider));
      const refused=await send();assert.equal(refused.kind,'error');assert.match(refused.text,/model is no longer available/i);
      assert.equal(await count(),delivered);assert.deepEqual(cross.model.current(),choice);
      assert.equal((await panel('set-access',{teamId:'second-team',enabled:true})).status,200);
      const before=await widened.json(); assert.equal(before.remote.mode,'all'); assert.equal(before.teams.length,2);
      assert.ok(before.teams.every(t=>!('mode' in t)),'the remote scope is not repeated per team');
      const disabled=await panel('set-access',{teamId:'host-smoke',enabled:false});assert.equal(disabled.status,200);
      const after=await disabled.json(); assert.equal(after.remote.mode,'all'); assert.equal(after.teams.find(t=>t.id==='host-smoke').enabled,false);
      assert.equal(await use(agent,'m1'),'error','old team session cannot reuse a disabled model'); assert.equal(await use(personal,'m1'),'error'); assert.equal((await edit()).status,400,'person panel also obeys team switch'); assert.equal(await use(betaAgent,'beta-model'),'success');
      await reportResult({passed:true,checks:['native scoped preset details','optional tool warning','existing generation preserved','old preset remains usable until explicitly reselected','new session mounts latest version','started session locked','new session uses latest preset','team preset composes the host default tools','obsolete generation refuses selection without mutation','session tool inventory','missing plugin installation guidance','session overview and login readiness','personal and cross-team model selections use enabled models','member panel edits without a preset','disabled team blocks old session and panel without affecting second team','durable cancellation outcome and explicit retry','native cancellation command','team connectors only in team preset sessions','token by reference in the credential store','reconnected connector attached anew','connector write tools wait for approval']});
    } catch(error) {await reportResult({passed:false,error:String(error),stack:error.stack});}
  },3000);
  ctx.effect(()=>()=>clearTimeout(timer));
}
