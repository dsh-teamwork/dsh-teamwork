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
  const ctx = {on:vi.fn(), effect:(setup:()=>()=>void) => cleanup.push(setup()),
    tools:{ include:() => () => {} }} as unknown as Context;
  const followup = vi.fn();
  const agent = {id:'s',session:{header:{id:'s'}},status:'idle',inbox:{nextStep:[],nextTurn:[]},followup} as unknown as Agent;
  const state = { accountId:'acct',epoch:1,sessionId:'s',preset:'default',provider:'local',model:'demo',
    fixedTeam:fixed?'a':undefined, teams:[{id:'a',name:'A'},{id:'b',name:'B'}] };
  const ready = vi.fn(async () => {});
  const client = { endpoint:'https://example.test', authenticated:()=>true, current:()=>({teams:state.teams.map(t=>({teamId:t.id}))}),
    teamApi:vi.fn(), proposeNewKnowledge:vi.fn(), publishArtifact:vi.fn() };
  const service = installSkillService(ctx,{directory,client:client as unknown as TeamworkClient,lookup:id=>id==='s'?agent:undefined,scope:()=>state,ready});
  const native = (task:string) => service.native(agent,task,new AbortController().signal);
  const request = (method:string, body:object={}, check=()=>true) => service.request('teamwork/'+method,{sessionId:'s',...body},check);
  const panel = (data:object,pairing='phone') => service.request('teamwork/crossTeamTask',{sessionId:'s',...data},()=>true,pairing);
  return {request,native,ready,state,followup,panel,client,agent};
}

it('reads only the explicitly selected destination without granting the model cross-team access', async () => {
  const {request,panel,client,ready,followup,agent,state} = setup(true);
  const context = await request('skillContext');
  if (!('revision' in context)) throw Error();
  expect(context.crossTeams).toEqual([{id:'b',name:'B'}]);
  const data = {teamId:'b',bindingRevision:context.revision,requestId:randomUUID(),prompt:'plan'};
  const query = {...data,operation:'knowledge_search'};
  client.teamApi.mockResolvedValue({status:200,body:{results:[{id:'doc',title:'Plan',version:1}]}});
  expect(await panel(query)).toEqual({text:'Plan · doc\n'});
  expect(client.teamApi.mock.calls[0].slice(0,3)).toEqual(['GET','teams/b/knowledge/search','q=plan']);
  expect(client.teamApi.mock.calls[0][4].sessionId).not.toBe('s');
  expect(ready).not.toHaveBeenCalled();
  await expect(request('invokeSkill',data)).rejects.toThrow('preset_changed');
  await expect(request('selectSkillTeam',{teamId:'b',expectedRevision:context.revision})).rejects.toThrow('invalid_request');
  await expect(panel({...query,teamId:'a'})).rejects.toThrow('preset_changed');
  await expect(panel({...query,operation:'loop_reply'})).rejects.toThrow('invalid_request');
  agent.inbox.nextTurn.push({} as never);
  await expect(panel(query)).rejects.toThrow('busy');
  agent.inbox.nextTurn.pop();
  state.teams.pop();
  await expect(panel(query)).rejects.toThrow('preset_changed');
  expect(followup).not.toHaveBeenCalled();
  expect(client.teamApi).toHaveBeenCalledTimes(1);
});

it.each(['knowledge_create','artifact_publish'])('binds %s approval to the exact payload, pairing and live preset', async operation => {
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

it('reserves legacy commands, prompts for disclosure, consumes a selection once, and sends only the task',async()=>{
  const {native,followup}=setup();
  for (const term of ['members','retry confirm','install abc confirm','authorize secret','LOGIN secret']) {
    const result = await native(term);
    expect(result).toContain('/teamwork-cli help');
    expect(result).not.toContain('secret');
  }
  const choice = await native('Find the report');
  expect(choice).toContain('local/demo');
  const code = choice.match(/B: \/teamwork (@[a-f0-9]+)/)![1];
  expect(await native(`${code} authorize secret`)).toContain('/teamwork-cli help');
  expect(followup).not.toHaveBeenCalled();
  expect(await native(`${code} Find the report`)).toContain('submitted');
  expect(await native(`${code} Find the report`)).toContain('expired');
  expect(followup).toHaveBeenCalledTimes(1);
  expect(followup).toHaveBeenCalledWith(expect.objectContaining({teamwork:{id:'b',name:'B',icon:null},content:[{type:'text',text:'Find the report'}]}));
});

it('will not reinterpret a selection after a model change',async()=>{
  const {native,state,followup}=setup();
  const code = (await native('')).match(/A: \/teamwork (@[a-f0-9]+)/)![1];
  state.model = 'another';
  await expect(native(`${code} find notes`)).rejects.toThrow('preset_changed');
  expect(followup).not.toHaveBeenCalled();
});

it('pins the preset and deduplicates concurrent submissions, not different payloads',async()=>{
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
