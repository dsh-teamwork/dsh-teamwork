import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it, vi } from 'vitest';
import type { TeamworkClient } from '../src/client.js';
import { installSkillTurns } from '../src/skill-turn.js';
import { registerAgentTool } from '../src/agent-tool.js';
import { registerArtifactTool } from '../src/artifact-tool.js';

// Optional real-Host contract test. In a disposable directory install @deepseek-ai/
// dsh@0.4.0-rc.2 (or the previous 0.3.0-rc.1),
// then set DSH_TEST_RUNTIME to that directory. No profile, disk store or network adapter.
const runtime = process.env.DSH_TEST_RUNTIME;
async function offlineHost(toolCalls: Record<number, { name: string; arguments: string }>, decide?: (input:any)=>Promise<{name:string; arguments:string}|string>) {
  const load = createRequire(resolve(runtime!, 'package.json'));
  const ctx = new (load('@deepseek-ai/cordis').Context)();
  for (const key of ['session-data-persisted', 'session-store', 'session-projection', 'tools', 'agent-loop',
    'agent', 'llm', 'system-prompt', 'tool-registry-native']) {
    const plugin = load(`@deepseek-ai/dsh-${key}`);
    ctx.plugin(plugin.default ?? plugin);
  }
  await new Promise<void>(resolve => setImmediate(resolve));
  const { LlmAdapter, createUserMessage } = load('@deepseek-ai/dsh-llm');
  const inputs: any[] = [];
  const requests: string[][] = [];
  const errors: unknown[] = [];
  ctx.on('agent/error', ({ error }: { error: unknown }) => errors.push(error));
  class LocalAdapter extends LlmAdapter {
    async *stream(input: { tools?: { name: string }[] }) {
      inputs.push(input);
      requests.push((input.tools ?? []).map(t => t.name));
      const response = decide ? await decide(input) : toolCalls[requests.length];
      const useTool = typeof response === 'string' ? undefined : response;
      const block = useTool ? { type: 'tool-call', ...useTool, id: `call-${requests.length}` } : { type: 'text', text: response ?? 'done' };
      yield { type: 'block-start', index: 0, blockType: block.type };
      yield { type: 'block-end', index: 0, block };
      yield { type: 'finish', reason: { kind: useTool ? 'tool-calls' : 'stop' } };
    }
  }
  ctx.llm.registerAdapter(['offline'], new LocalAdapter());
  const handle = await ctx.agents.create({ sessionId: 'isolated-skill-test', agentOptions: { provider: 'offline', model: 'local' } });
  const { agent } = handle;
  const plain = (text = 'ordinary') => agent.followup(createUserMessage({ content: [{ type: 'text', text }], source: { kind: 'user' } }));
  return { ctx, load, handle, agent, requests, errors, plain, inputs };
}

it.skipIf(!runtime)('a resumed Agent sees its team tools in the next model request after login and loses them on logout', async () => {
  const { ctx, handle, agent, requests, errors, plain } = await offlineHost({});
  let enabled = false;
  try {
    const names = ['teamwork_knowledge', 'teamwork_loop', 'teamwork_artifact'];
    for (const name of names) await registerAgentTool(ctx, {
      name, description: 'session tool', parameters: { type: 'object', properties: {} },
      output: { schema: { type: 'string' }, render: () => [{ type: 'text', text: 'ok' }] },
      execute: async () => 'ok',
    }, viewer => viewer === agent && enabled);
    for (const state of [false, true, false, true]) {
      enabled = state;
      plain(); await agent.whenIdle();
    }
    expect(errors).toEqual([]);
    expect(requests.map(list => list.slice().sort())).toEqual([[], [...names].sort(), [], [...names].sort()]);
  } finally { await handle.dispose(); }
});

it.skipIf(!runtime)('captures the claimed tool before pre-step and withdraws it for the next turn', async () => {
  const { ctx, load, handle, agent, requests, errors, plain } = await offlineHost({ 2: { name: 'test_early', arguments: '{}' } });
  const { AgentToolRegistry } = load('@deepseek-ai/dsh-tools/pipeline');
  const registry = new AgentToolRegistry();
  let called = 0;
  const turns = installSkillTurns<string>(ctx, {
    valid: () => true, instructions: 'test instructions',
    onClaim(agent) { registry.set(agent, ['test_early']); },
    onActivate(agent) { registry.set(agent, ['test_early', 'test_late']); },
    onEnd(agent) { registry.set(agent, []); },
  });
  for (const name of ['test_early', 'test_late']) registry.register({
    name, description: 'test tool', parameters: { type: 'object', properties: {} },
    output: { schema: { type: 'string' }, render: () => [{ type: 'text', text: 'ok' }] },
    async execute(_: unknown, exec: any) {
      if (turns.current(exec.agent) === 'grant' && exec.toolStep) called++;
      return 'ok';
    },
  });
  ctx.tools.include(registry);
  try {
    plain(); await agent.whenIdle();
    turns.submit(agent, 'please draft', 'grant');
    plain(); // queue behind the explicit turn, never inherit its capability
    await agent.whenIdle();
    expect(errors).toEqual([]);
    expect(requests).toEqual([[], ['test_early'], ['test_early', 'test_late'], []]);
    expect(called).toBe(1);
    expect(turns.current(agent)).toBeUndefined();
    const injections = agent.session.snapshotEvents().filter((e: any) => e.type === 'user/message' && e.data.source.kind === 'skill-invocation');
    expect(injections).toHaveLength(1);
  } finally { await handle.dispose(); }
});

it.skipIf(!runtime)('loads specialist methods on demand and scopes the page tool to the selected team and task', async () => {
  const {installSkillService} = await import('../src/skill-service.js');
  const guide = (guide:string) => ({name:'teamwork_task',arguments:JSON.stringify({action:'guide',guide})});
  const page = (args:object) => ({name:'teamwork_artifact',arguments:JSON.stringify(args)});
  const state = {action:'state',op:'dictionary',artifactId:'dash',version:1};
  const {ctx,handle,agent,requests,errors} = await offlineHost({
    1:guide('research'), 2:page(state), 3:guide('slides'), 4:page({action:'rename',artifactId:'dash',title:'new'}),
    5:guide('live-pages'), 6:page({...state,teamId:'other'}), 7:page(state),
  });
  const directory = mkdtempSync(join(tmpdir(),'tw-guides-'));
  try {
    const teamApi = vi.fn(async () => ({status:200,body:{rules:[]}}));
    const client = {teamStatus:()=>undefined,authenticated:()=>true,current:()=>({teams:[{teamId:'t1'},{teamId:'other'}]}),teamApi} as unknown as TeamworkClient;
    const service = installSkillService(ctx,{
      directory,client,lookup:()=>agent,ready:async()=>{},bind:()=>{throw Error('already bound');},
      scope:()=>({accountId:'u',sessionId:String(agent.id),team:'t1',epoch:1,provider:'offline',model:'local',teams:[{id:'t1',name:'Local'}]}),
    });
    registerArtifactTool(ctx,{client,team:(a,action)=>service.pageTeam(a,action)});
    await service.native(agent,'调研产品，做一份可编辑的 PPT 和动态看板',new AbortController().signal);
    await agent.whenIdle();
    expect(errors).toEqual([]);
    const instructions = agent.session.snapshotEvents().filter((e:any)=>e.type==='user/message' && e.data.source.kind==='skill-invocation');
    expect(instructions).toHaveLength(1);
    const main = readFileSync(new URL('../skills/TEAMWORK.md',import.meta.url),'utf8');
    expect(instructions[0].data.content[0].text).toBe((await import('../src/agent-policy.js')).agentPolicy + '\n\n' + main);
    expect(main).toContain('{"action":"guide","guide":"slides"}');
    expect(requests[0]).toEqual(['teamwork_task']);
    expect(requests[1]).toContain('teamwork_artifact');
    expect(teamApi).toHaveBeenCalledTimes(1);
    expect(teamApi.mock.calls[0]).toEqual(expect.arrayContaining(['GET',expect.stringContaining('teams/t1/artifacts/dash')]));
    expect(service.pageTeam(agent)).toBeUndefined();
    const results = JSON.stringify(agent.session.snapshotEvents().filter((e:any)=>e.type==='tool/result'));
    for (const name of ['research','slides','live-pages']) {
      const guideText = readFileSync(new URL(`../skills/${name}/GUIDE.md`,import.meta.url),'utf8');
      expect(main).not.toContain(guideText);
      expect(results).toContain(JSON.stringify(guideText).slice(1,-1));
    }
  } finally { await handle.dispose(); rmSync(directory,{recursive:true,force:true}); }
});

it.skipIf(!runtime)('runs members through the real service but denies the same model call in a later ordinary turn', async () => {
  const { installSkillService } = await import('../src/skill-service.js');
  const members = { name: 'teamwork_task', arguments: JSON.stringify({ action: 'team_members' }) };
  const { ctx, handle, agent, requests, errors, plain } = await offlineHost({ 1: members, 3: members });
  const directory = mkdtempSync(join(tmpdir(), 'teamwork-offline-'));
  try {
    const teamApi = vi.fn(async () => ({ status: 200, body: { members: [{ userId: 'u1', name: 'Demo', handle: 'demo' }] } }));
    const client = {teamStatus:()=>undefined, authenticated: () => true, current: () => ({ teams: [{ teamId: 't1' }] }), teamApi } as unknown as TeamworkClient;
    const sessionId = String(agent.id), teamId = 't1';
    let team: string | undefined;
    const service = installSkillService(ctx, {
      directory, client, lookup: id => id === sessionId ? agent : undefined, ready: async () => {},
      bind: (id, selected) => { expect(id).toBe(sessionId); team = selected; },
      scope: () => ({ accountId: 'user', sessionId, epoch: 1, team, provider: 'offline', model: 'local', teams: [{ id: teamId, name: 'Local' }] }),
    });
    const request = (method: string, args = {}) => service.request(`teamwork/${method}`, { sessionId, ...args }, () => true);
    const info = await request('skillContext');
    if (!('revision' in info)) throw new Error('Expected context');
    const binding = await request('selectSkillTeam', { teamId, expectedRevision: info.revision });
    if (!('revision' in binding)) throw new Error('Expected binding');
    expect(binding).toMatchObject({ teamId, fixed: true });
    const invocation = { teamId, bindingRevision: binding.revision, requestId: 'r1', prompt: 'List team members' };
    await request('invokeSkill', invocation);
    await agent.whenIdle();
    expect(agent.session.snapshotEvents()).toContainEqual(expect.objectContaining({
      type: 'user/message', data: expect.objectContaining({
        source: expect.objectContaining({kind: 'user', rpcId: expect.stringMatching(/^teamwork-skill:/)}),
        teamwork: {id: teamId, name: 'Local', icon: null}, content: [{type: 'text', text: invocation.prompt}],
      }),
    }));
    expect(errors).toEqual([]);
    expect(teamApi).toHaveBeenCalledTimes(1);
    expect(teamApi).toHaveBeenCalledWith('GET', 'teams/t1', '', undefined, expect.objectContaining({ actor: 'agent', sessionId }), expect.any(AbortSignal));
    expect(JSON.stringify(agent.session.snapshotEvents().filter((e: any) => e.type === 'tool/result'))).toContain('Demo');
    expect(service.restricted(agent)).toBe(false);
    expect(await request('invokeSkill', invocation)).toMatchObject({ state: 'ended' });
    plain(); await agent.whenIdle();
    expect(requests).toEqual([['teamwork_task'], ['teamwork_task'], [], []]);
    expect(teamApi).toHaveBeenCalledTimes(1);
    expect(errors).toEqual([]);
  } finally {
    await handle.dispose();
    rmSync(directory, { recursive: true, force: true });
  }
});

it.skipIf(!runtime)('limits private notes to the claimed task even after a saved choice and emits a visible result',async()=>{
  const {installSkillService}=await import('../src/skill-service.js');
  const {workNotes}=await import('../src/work-notes.js');
  const call={name:'teamwork_task',arguments:JSON.stringify({action:'notes_search',query:'decision'})};
  const {ctx,handle,agent,requests,errors,plain,inputs}=await offlineHost({
    1:call,2:{name:'teamwork_task',arguments:JSON.stringify({action:'notes_tree'})},
    3:{name:'teamwork_task',arguments:JSON.stringify({action:'notes_create_folder',title:'Specs',folderId:'top'})},
    4:{name:'teamwork_task',arguments:JSON.stringify({action:'notes_create',title:'Units',folderId:'sub',content:'Metric',note:'Agreed'})},
    6:call,
  });
  const directory=mkdtempSync(join(tmpdir(),'work-notes-'));
  try {
    const teamId='a',sessionId=String(agent.id);
    const teamApi=vi.fn(async(_m:string,_p:string,_q:string,body:{action:string})=>({status:200,body:
      body.action==='tree'?{spaces:[{folders:[{id:'top',parentId:'',name:'Projects'}],documents:[]}]}:
      body.action==='new_folder'?{id:'sub',parentId:'top',name:'Specs'}:
      body.action==='create'?{id:'new',title:'Units',version:1,text:'Metric'}:
      [{id:'doc',title:'Decision',version:1,snippet:'Use metric units'}]}));
    const client = {teamStatus:()=>undefined,teamApi,current:()=>({teams:[{teamId,teamName:'Alpha'}]}),accountScope:()=>'acct',sessionRevision:()=>1} as unknown as TeamworkClient;
    const notes=workNotes(client,(_,active)=>active);
    notes.install(ctx);
    let bound: string | undefined;
    const service=installSkillService(ctx,{client,notes,bind:(_,id)=>{bound=id;},directory,lookup:()=>agent,ready:async()=>{},
      scope:()=>({accountId:'acct',sessionId,epoch:1,team:bound,provider:'offline',model:'local',teams:[{id:teamId,name:'Alpha'}]})});
    const request=(method:string,args={})=>service.request('teamwork/'+method,{sessionId,...args},()=>true);
    const info=await request('skillContext');
    if(!('revision' in info)) throw Error();
    const binding=await request('selectSkillTeam',{teamId,expectedRevision:info.revision});
    if(!('revision' in binding)) throw Error();
    await request('invokeSkill',{teamId,bindingRevision:binding.revision,requestId:'r',prompt:'Continue the decision'});
    await agent.whenIdle();
    plain();await agent.whenIdle();
    expect(errors).toEqual([]);
    expect(system(inputs[0])).toContain('仅在原有含义实质变化时更新');
    expect(system(inputs[0])).toContain('Only during this explicit task use teamwork_task')
    expect(system(inputs[5])).toContain('teamwork:work-notes no longer apply')
    expect(teamApi).toHaveBeenCalledTimes(4);
    expect(teamApi.mock.calls.map(c=>c[3])).toMatchObject([{action:'search'},{action:'tree'},
      {action:'new_folder',folderId:'top',title:'Specs'},{action:'create',folderId:'sub',text:'Metric'}]);
    expect(teamApi.mock.calls[0]).toMatchObject(['POST','teams/a/knowledge/my-notes','',{action:'search',query:'decision'},expect.objectContaining({sessionId}),expect.any(AbortSignal)]);
    expect(requests).toEqual([...Array(5).fill(['teamwork_task']),[],[]]);
    expect(JSON.stringify(agent.session.snapshotEvents().filter((e:any)=>e.type==='tool/result'))).toContain('Use metric units');
  } finally {await handle.dispose();rmSync(directory,{recursive:true,force:true});}
});

it.skipIf(!runtime)('a workspace agent writes through a visible notes tool and loses it when disabled', async () => {
  const {workNotes}=await import('../src/work-notes.js');
  const call={name:'teamwork_notes',arguments:JSON.stringify({action:'create',folderId:'specs',title:'Units',content:'Metric',note:'Agreed'})};
  const {ctx,handle,agent,requests,errors,plain,inputs}=await offlineHost({1:call,3:call});
  try {
    let enabled=true;
    const teamApi=vi.fn(async()=>({status:200,body:{id:'doc',version:1,title:'Units',text:'Metric'}}));
    const client = {teamStatus:()=>undefined,teamApi,current:()=>({teams:[{teamId:'a',teamName:'Alpha'}]}),accountScope:()=>'acct',sessionRevision:()=>1} as unknown as TeamworkClient;
    const notes=workNotes(client,()=>enabled?'a':undefined);
    await notes.install(ctx);
    plain();await agent.whenIdle();
    expect(errors).toEqual([]);
    expect(JSON.stringify(agent.session.snapshotEvents().filter((e:any)=>e.type==='tool/result'))).toContain('Agreed');
    enabled=false;
    plain();await agent.whenIdle();
    expect(system(inputs[0])).toContain('默认不记录');
    expect(system(inputs[0])).toContain('Use teamwork_notes')
    expect(system(inputs[1])).not.toContain('Agreed')
    expect(system(inputs[2])).toContain('teamwork:work-notes no longer apply')
    expect(requests).toEqual([['teamwork_notes'],['teamwork_notes'],[],[]]);
    expect(teamApi).toHaveBeenCalledTimes(1);
    expect(teamApi.mock.calls[0]).toMatchObject(['POST','teams/a/knowledge/my-notes','',expect.objectContaining({folderId:'specs'}),expect.anything(),expect.anything()]);
  } finally {await handle.dispose();}
});

it.skipIf(!runtime)('recomputes the notes tool and policy when a session gains and loses its workspace grant', async () => {
  const { workNotes } = await import('../src/work-notes.js');
  const { ctx, handle, agent, plain, requests, inputs, errors } = await offlineHost({});
  try {
    let allowed = false;
    const teamApi = vi.fn();
    const client = {teamStatus:()=>undefined,
      teamApi, current: () => ({ teams: [{ teamId: 'a', teamName: 'Alpha' }] }),
      accountScope: () => 'acct', sessionRevision: () => 1,
    } as unknown as TeamworkClient;
    await workNotes(client, () => allowed ? 'a' : undefined).install(ctx);
    for (const grant of [false, true, false, true]) {
      allowed = grant;
      plain();
      await agent.whenIdle();
    }
    expect(errors).toEqual([]);
    expect(requests).toEqual([[], ['teamwork_notes'], [], ['teamwork_notes']]);
    expect(system(inputs[0])).not.toContain('# Private work notes');
    expect(system(inputs[1])).toContain('Use teamwork_notes');
    expect(system(inputs[2])).toContain('teamwork:work-notes no longer apply');
    expect(system(inputs[3])).toContain('Use teamwork_notes');
    expect(teamApi).not.toHaveBeenCalled();
  } finally { await handle.dispose(); }
});

function system(input:any) {
  return JSON.stringify(input.messages.filter((m:any)=>m.role==='system').at(-1) ?? {});
}

async function cloudNotes(ctx:any, directory:string) {
  const {LocalAccess}=await import('../src/local-access.js');
  const {TeamworkClient}=await import('../src/client.js');
  const {workNotes}=await import('../src/work-notes.js');
  const path=join(directory,'cache.json'), access=new LocalAccess(path);
  const team={teamId:'a',teamName:'Alpha',role:'member',computerMembership:'member-a',cloudNotes:true,
    configs:[]};
  const client=new TeamworkClient('https://example.test',path,async()=>Response.json({teams:[team]}),access);
  await client.useToken('machine'); await client.sync();
  const own=access.workspacePath(client.rawCurrent(),'a')!;
  const {mkdirSync}=await import('node:fs');
  mkdirSync(own,{recursive:true});
  const ws=[{id:'ws',path:own,title:'',sessionIds:[]}];
  workNotes(client,()=>access.notesTeam(client.rawCurrent(),ws,own,undefined,'a')).install(ctx);
  return {client,disable:async()=>{team.cloudNotes=false; await client.sync();}};
}

it.skipIf(!runtime)('withdraws cloud guidance and schema after grant revocation',async()=>{
  const {ctx,handle,inputs,requests,plain,agent,errors}=await offlineHost({});
  const directory=mkdtempSync(join(tmpdir(),'notes-cloud-'));
  try {
    const cloud=await cloudNotes(ctx,directory);
    const api=vi.spyOn(cloud.client,'teamApi');
    plain(); await agent.whenIdle();
    await cloud.disable();
    plain(); await agent.whenIdle();
    expect(errors).toEqual([]);
    expect(requests).toEqual([['teamwork_notes'],[]]);
    expect(system(inputs[0])).toContain('默认不记录');
    expect(system(inputs[0])).toContain('Use teamwork_notes');
    expect(system(inputs[1])).toContain('teamwork:work-notes no longer apply');
    expect(api).not.toHaveBeenCalled();
  } finally {await handle.dispose();rmSync(directory,{recursive:true,force:true});}
});

// Opt in only with a disposable local platform fixture. Never use a real account.
it.skipIf(!runtime || !process.env.NOTES_FIXTURE)('live notebook across desktop, cloud and task', async()=>{
  const {execFileSync}=await import('node:child_process');
  const {installSkillService}=await import('../src/skill-service.js');
  const {workNotes}=await import('../src/work-notes.js');
  const url=new URL(process.env.NOTES_FIXTURE!);
  expect(url.hostname).toBe('127.0.0.1');
  async function scenario(mode:string,prompt:string) {
    const directory=mkdtempSync(join(tmpdir(),'live-notes-'));
    let answer='',steps=0;
    const actions:string[]=[];
    const searches:string[]=[];
    const history:any[]=[];
    const {ctx,handle,agent,plain,errors}=await offlineHost({},async input=>{
      if(++steps>10)throw Error('step limit');
      const text=(m:any)=>m.content.map((b:any)=>b.text).join('\n');
      if(steps===1) {
        if(!system(input).includes('# Private work notes')) throw Error('Missing first-step notes policy');
        for(const m of input.messages)history.push({role:m.role,content:text(m)});
      } else {
        // System section updates can follow a tool result in the DSH transcript.
        const id='call-'+(steps-1);
        const result=input.messages.findLast((m:any)=>m.role==='tool' && m.toolCallId===id);
        if(!result)throw Error('Missing DSH tool result for '+id);
        history.push({role:'tool',tool_call_id:id,content:text(result)});
      }
      const request={model:'deepseek-flash',thinking:{type:'disabled'},max_tokens:600,
        messages:history,tools:input.tools.map((t:any)=>({type:'function',function:t}))};
      const result=JSON.parse(execFileSync('python3',['-c',`
import os,urllib.request,sys
r=urllib.request.Request('https://api.deepseek.com/chat/completions',data=sys.stdin.buffer.read(),headers={'Content-Type':'application/json','Authorization':'Bearer '+os.environ['DEEPSEEK_API_KEY']})
print(urllib.request.urlopen(r,timeout=40).read().decode())
`],{input:JSON.stringify(request),encoding:'utf8'})).choices[0].message;
      const call=result.tool_calls?.[0];
      if(!call){answer=result.content;return answer;}
      history.push({role:'assistant',content:result.content,tool_calls:[{...call,id:'call-'+steps}]});
      return call.function;
    });
    try {
      const api=async(_:string,path:string,_q:string,body:any)=>{
        expect(path).toBe('teams/a/knowledge/my-notes');
        actions.push(body.action);
        if(body.action==='search') searches.push(body.query);
        const response=await fetch(url,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',
          Authorization:'Bearer '+(mode==='cloud'?process.env.NOTES_CLOUD:process.env.NOTES_DESKTOP),
          'Teamwork-Actor':'agent','Teamwork-Session':'test-'+mode},body:JSON.stringify(body)});
        console.log(mode,body.action,response.status,body.query ?? "");
        return {status:response.status,body:await response.json()};
      };
      if(mode==='cloud'){
        const {client}=await cloudNotes(ctx,directory);
        vi.spyOn(client,'teamApi').mockImplementation(api);
      } else {
        const client = {teamStatus:()=>undefined,teamApi:api,current:()=>({teams:[{teamId:'a',teamName:'Alpha'}]}),accountScope:()=>'acct',sessionRevision:()=>1} as unknown as TeamworkClient;
        const notes=workNotes(client,(_,active)=>mode==='task'?active:'a');
        notes.install(ctx);
        if(mode==='task'){
          const sessionId=String(agent.id),teamId='a';
          const service=installSkillService(ctx,{client,notes,directory,lookup:()=>agent,ready:async()=>{},
            scope:()=>({accountId:'acct',sessionId,epoch:1,preset:'personal',provider:'offline',model:'local',teams:[{id:teamId,name:'Alpha'}]})});
          const request=(method:string,args={})=>service.request('teamwork/'+method,{sessionId,...args},()=>true);
          const info=await request('skillContext');
          if(!('revision' in info)) throw Error();
          const binding=await request('selectSkillTeam',{teamId,expectedRevision:info.revision});
          if(!('revision' in binding))throw Error();
          await request('invokeSkill',{teamId,bindingRevision:binding.revision,requestId:'live',prompt});
        }
      }
      if(mode!=='task'){
        // Allow Cordis to install the injected systemPrompt provider before the first turn.
        await new Promise<void>(resolve=>setImmediate(resolve));
        plain(prompt);
      }
      await agent.whenIdle();
      expect(errors).toEqual([]);
      console.log(mode,answer);
      return {actions,answer,searches};
    }finally{await handle.dispose();rmSync(directory,{recursive:true,force:true});}
  }
  for(const [mode,prompt] of [
    ['desktop','这次把“研发 3 人、设计 2 人”用表格展示。'],
    ['cloud','今天修了三个 Bug，测试都通过了。帮我写一句进度汇报。'],
    ['task','我们可能下个月改用双周报，还没决定。请列出一个优点。'],
    ['desktop','以后回复都用短句，但不要记到笔记里。'],
  ] as const) expect.soft((await scenario(mode,prompt)).actions,prompt).toEqual([]);
  const edit=await scenario('desktop','继续北极星项目，把这句话改得更简洁：由于下雨的原因，今天的活动取消了。');
  expect.soft(edit.actions).toEqual([]);
  const miss=await scenario('cloud','青柠项目上次定的上线日期是哪天？没有记录就说不知道。');
  expect.soft(miss.actions).toEqual(['search']);
  const desktop=await scenario('desktop','继续北极星项目。我们上次约定发布前执行什么命令？不要猜。');
  const cloud=await scenario('cloud','更正一下北极星项目的长期发布约定，以后发布前统一执行 verify-snow-57，其他约定不变。');
  const task=await scenario('task','以后我的晨星项目周报都要先写风险再写进展，这是长期偏好。');
  const repeat=await scenario('desktop','再次确认晨星项目周报的长期规则：先列风险，再写进展。');
  expect.soft(repeat.actions.filter(a=>!['search','read'].includes(a))).toEqual([]);
  const exception=await scenario('task','仅这次晨星周报先写进展再写风险。请排版：进展是已上线，风险是人手不足。');
  expect.soft(exception.actions).toEqual([]);
  const check=await scenario('reopen','北极星上次约定的发布命令和负责人是什么？晨星项目的周报顺序呢？');
  expect((await scenario('simple','17 加 8 等于几？')).actions).toEqual([]);
  // Direct recall can justify a second distinct keyword, never a search loop.
  expect(desktop.searches.length).toBeLessThanOrEqual(2);
  expect(new Set(desktop.searches).size).toBe(desktop.searches.length);
  expect(task.searches.length).toBeLessThanOrEqual(1);
  expect(cloud.searches.length).toBeLessThanOrEqual(1);
  expect(desktop.answer).toContain('verify-ice-42');
  expect(cloud.actions.filter(a=>['update','create'].includes(a))).toEqual(['update']);
  expect(task.actions.filter(a=>['update','create'].includes(a))).toEqual(['create']);
  expect(task.answer).not.toMatch(/teamwork:|https?:|只有我能看到/i);
  for(const term of ['verify-snow-57','小蓝','风险','进展'])expect(check.answer).toContain(term);
});
