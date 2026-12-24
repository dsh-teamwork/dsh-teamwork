import { mkdtempSync, rmSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import type { Agent } from '@deepseek-ai/dsh-agent';
import type { Context } from '@deepseek-ai/cordis';
import type { TeamworkClient } from '../src/client.js';
import { installSkillService } from '../src/skill-service.js';

const cleanup: (() => void)[] = [];
afterEach(() => { while (cleanup.length) cleanup.pop()!(); });

function setup(fixed = false) {
  const directory = mkdtempSync(join(tmpdir(), 'tw-entry-'));
  cleanup.push(() => rmSync(directory, {recursive:true,force:true}));
  const ask = vi.fn(async ({questions}: {questions:{id:string;question:string;options:{label:string}[]}[]}) =>
    ({answers:[{id:questions[0]!.id,selected:['B']}]}));
  const ctx = {get:(name:string)=>name==='userQuestions'?{ask}:undefined,on:vi.fn(), effect:(setup:()=>()=>void) => cleanup.push(setup()),
    tools:{ include:() => () => {} }} as unknown as Context;
  const followup = vi.fn();
  const agent = {id:'s',session:{header:{id:'s'}},status:'idle',inbox:{nextStep:[],nextTurn:[]},followup} as unknown as Agent;
  const state: {accountId:string;epoch:number;sessionId:string;provider:string;model:string;team?:string;teams:{id:string;name:string}[]} =
    { accountId:'acct',epoch:1,sessionId:'s',provider:'local',model:'demo', team:fixed?'a':undefined, teams:[{id:'a',name:'A'},{id:'b',name:'B'}] };
  const bind = vi.fn((_session:string, team:string) => { if (state.team && state.team !== team) throw Error('bound'); state.team = team; });
  const ready = vi.fn(async () => {});
  const client = { teamStatus:()=>undefined, endpoint:'https://example.test', authenticated:()=>true, current:()=>({teams:state.teams.map(t=>({teamId:t.id}))}),
    teamApi:vi.fn(), proposeNewKnowledge:vi.fn(), publishArtifact:vi.fn() };
  const service = installSkillService(ctx,{directory,client:client as unknown as TeamworkClient,lookup:id=>id==='s'?agent:undefined,scope:()=>state,bind,ready});
  const native = (task:string) => service.native(agent,task,new AbortController().signal);
  const request = (method:string, body:object={}, check=()=>true) => service.request('teamwork/'+method,{sessionId:'s',...body},check);
  const panel = (data:object,pairing='phone') => service.request('teamwork/crossTeamTask',{sessionId:'s',...data},()=>true,pairing);
  return {ask,request,native,ready,state,followup,panel,client,agent,bind};
}

it('reads only the explicitly selected destination without granting the model cross-team access', async () => {
  const {request,panel,client,ready,followup,agent,state} = setup(true);
  const context = await request('skillContext');
  if (!('revision' in context)) throw Error();
  expect(context.crossTeams).toEqual([{id:'b',name:'B'}]);
  const data = {teamId:'b',bindingRevision:context.revision,requestId:randomUUID(),prompt:'plan'};
  const query = {...data,operation:'knowledge_search'};
  client.teamApi.mockResolvedValue({status:200,body:{results:[{id:'doc',title:'Plan',version:1}],total:2,next:'more'}});
  expect(await panel(query)).toEqual({text:'1 / 2\nPlan · doc\nhttps://example.test/teams/b/knowledge/doc'});
  expect(client.teamApi.mock.calls[0].slice(0,3)).toEqual(['GET','teams/b/knowledge/search','q=plan']);
  expect(client.teamApi.mock.calls[0][4].sessionId).not.toBe('s');
  expect(ready).not.toHaveBeenCalled();
  await expect(request('invokeSkill',data)).rejects.toThrow('preset_changed');
  await expect(request('selectSkillTeam',{teamId:'b',expectedRevision:context.revision})).rejects.toThrow('invalid_request');
  await expect(panel({...query,teamId:'a'})).rejects.toThrow('preset_changed');
  await expect(panel({...query,operation:'loop_draft_reply'})).rejects.toThrow('invalid_request');
  agent.inbox.nextTurn.push({} as never);
  await expect(panel(query)).rejects.toThrow('busy');
  agent.inbox.nextTurn.pop();
  state.teams.pop();
  await expect(panel(query)).rejects.toThrow('preset_changed');
  expect(followup).not.toHaveBeenCalled();
  expect(client.teamApi).toHaveBeenCalledTimes(1);
});

it.each(['knowledge_create','artifact_create'])('binds %s approval to the exact payload, pairing and live session team', async operation => {
  const {request,panel,client,state,followup} = setup(true);
  const context = await request('skillContext');
  if (!('revision' in context)) throw Error();
  const data = {teamId:'b',bindingRevision:context.revision,requestId:randomUUID(),prompt:'<p>Hi</p>',operation,title:'Doc',
    ...(operation==='knowledge_create'?{spaceId:'space'}:{})};
  const preview = await panel(data);
  if (!('confirmation' in preview)) throw Error();
  const confirmed = {...data,confirmation:preview.confirmation};
  client.publishArtifact.mockResolvedValue({teamId:'b',id:'new',version:1});
  client.proposeNewKnowledge.mockResolvedValue({state:'accepted',documentId:'new',version:1});
  const write = operation==='knowledge_create'?client.proposeNewKnowledge:client.publishArtifact;
  await expect(panel({...confirmed,prompt:'changed'})).rejects.toThrow('invalid_request');
  await expect(panel(confirmed,'other')).rejects.toThrow('invalid_request');
  expect(write).not.toHaveBeenCalled();
  await panel(confirmed);
  await expect(panel(confirmed)).rejects.toThrow('invalid_request');
  expect(write.mock.calls[0][0]).toBe('b');
  expect(write.mock.calls[0][1].sessionId).not.toBe('s');
  const again = await panel(data);
  if (!('confirmation' in again)) throw Error();
  await panel({...data,confirmation:again.confirmation});
  state.epoch++;
  await expect(panel(data)).rejects.toThrow('preset_changed');
  expect(write).toHaveBeenCalledTimes(1);
  expect(followup).not.toHaveBeenCalled();
});

it('reserves legacy commands, asks an unbound session for its team, binds it once, and sends only the task',async()=>{
  const {native,followup,bind,request}=setup();
  for (const term of ['members','retry confirm','install abc confirm','authorize secret','LOGIN secret']) {
    const result = await native(term);
    expect(result).toContain('Describe your task after /teamwork');
    expect(result).not.toContain('secret');
  }
  expect(await native('List the reports')).toContain('submitted');
  expect(followup).toHaveBeenCalledTimes(1);
  expect(followup).toHaveBeenCalledWith(expect.objectContaining({teamwork:{id:'b',name:'B',icon:null},content:[{type:'text',text:'List the reports'}]}));
  expect(bind).toHaveBeenCalledTimes(1); expect(bind).toHaveBeenCalledWith('s','b');
  // Bound now: no question, and no other team on offer.
  expect(await native('')).toContain('Team: B');
  const context = await request('skillContext');
  if (!('revision' in context)) throw Error();
  expect(context).toMatchObject({teamId:'b',fixed:true,requiresDisclosure:false,teams:[{id:'b',name:'B'}]});
  // The task still runs, so the session refuses any change; tests/skill-binding.test.ts pins the refusal once idle.
  await expect(request('selectSkillTeam',{teamId:'a',expectedRevision:context.revision})).rejects.toThrow('busy');
  expect(bind).toHaveBeenCalledTimes(1);
});

it('will not reinterpret a selection after the teams on offer change',async()=>{
  const {native,state,followup}=setup();
  const result = native('find notes');
  state.teams = [{id:'a',name:'Renamed'},{id:'b',name:'B'}];
  await expect(result).rejects.toThrow('preset_changed');
  expect(followup).not.toHaveBeenCalled();
});

it('pins the session team and deduplicates concurrent submissions, not different payloads',async()=>{
  const {request,followup}=setup(true);
  const context = await request('skillContext');
  if (!('revision' in context)) throw Error('Expected context');
  expect(context.teams).toEqual([{id:'a',name:'A'}]);
  const data = {teamId:'a',requestId:'r',bindingRevision:context.revision,prompt:'Find notes'};
  await expect(request('invokeSkill',{...data,prompt:'  LOGIN secret'})).rejects.toThrow('invalid_request');
  const [first,second] = await Promise.all([request('invokeSkill',data),request('invokeSkill',data)]);
  expect(first).toEqual(second);
  expect(followup).toHaveBeenCalledTimes(1);
  await expect(request('invokeSkill',{...data,prompt:'Changed'})).rejects.toThrow('invalid_request');
  await expect(request('invokeSkill',{...data,attachments:['unknown']})).rejects.toThrow('invalid_request');
  await expect(request('invokeSkill',{...data,approved:true})).rejects.toThrow('invalid_request');
});

it('re-checks the pairing and membership after async readiness',async()=>{
  const {request,ready,state,followup}=setup(true);
  const context = await request('skillContext');
  if (!('revision' in context)) throw Error('Expected context');
  const data = {teamId:'a',requestId:'r',bindingRevision:context.revision,prompt:'Find notes'};
  let admitted = true;
  ready.mockImplementationOnce(async () => { admitted = false; });
  await expect(request('invokeSkill',data,()=>admitted)).rejects.toThrow('not_found');
  ready.mockImplementationOnce(async () => { state.teams = []; });
  await expect(request('invokeSkill',data)).rejects.toThrow('preset_unavailable');
  expect(followup).not.toHaveBeenCalled();
});


it('shows the mentioned team first but honors the actual selection, including a bare command',async()=>{
  const {ask,native,state,bind,followup}=setup();
  state.teams = [{id:'a',name:'Demo'},{id:'b',name:'MAGA'}];
  Object.assign(state,{provider:'teamwork-platform-a',modelTeamId:'a'});
  ask.mockImplementationOnce(async ({questions})=>({answers:[{id:questions[0]!.id,selected:[]}]}));
  await native('MAGA有哪些权限');
  expect(ask.mock.calls[0]![0].questions[0]).toMatchObject({question:expect.stringContaining('Demo 提供的 demo'),options:[{label:'MAGA'},{label:'Demo'}]});
  expect(bind).not.toHaveBeenCalled();
  ask.mockImplementationOnce(async ({questions})=>({answers:[{id:questions[0]!.id,selected:['Demo']}]}));
  await native('');
  expect(bind).toHaveBeenCalledWith('s','a');
  expect(followup).not.toHaveBeenCalled();
});

it('rejects stale, custom, ambiguous or cancelled answers and old selection codes',async()=>{
  const {ask,native,bind,followup}=setup();
  await native('@0123456789 find notes');
  expect(ask).not.toHaveBeenCalled();
  for (const code of ['ASK_CANCELLED','ASK_ABORTED']) {
    ask.mockRejectedValueOnce(Object.assign(new Error(),{code}));
    expect(await native('MAGA有哪些权限')).toContain('已取消');
  }
  ask.mockRejectedValueOnce({code:'NO_PROVIDER'});
  expect(await native('MAGA有哪些权限')).toContain('无法显示');
  for (const change of [{id:'stale'},{custom:'A'},{selected:['A','B']},{selected:[]}]) {
    ask.mockImplementationOnce(async ({questions})=>({answers:[{id:questions[0]!.id,selected:['B'],...change}]}));
    await native('find notes');
  }
  expect(bind).not.toHaveBeenCalled();
  expect(followup).not.toHaveBeenCalled();
});

it('does not bind if the model changes while a choice is pending or answer a second picker',async()=>{
  const {native,state,bind,followup,ask}=setup();
  const pending = native('find notes');
  const second = native('find more');
  state.model = 'another';
  await expect(second).rejects.toThrow('busy');
  await expect(pending).rejects.toThrow('preset_changed');
  expect(ask).toHaveBeenCalledTimes(1);
  expect(bind).not.toHaveBeenCalled();
  expect(followup).not.toHaveBeenCalled();
});
