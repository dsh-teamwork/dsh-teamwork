import { mkdtempSync, rmSync } from 'node:fs';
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
  const agent = {id:'s',status:'idle',inbox:{nextStep:[],nextTurn:[]},followup} as unknown as Agent;
  const state = { accountId:'acct',epoch:1,sessionId:'s',preset:'default',provider:'local',model:'demo',
    fixedTeam:fixed?'a':undefined, teams:[{id:'a',name:'A'},{id:'b',name:'B'}] };
  const ready = vi.fn(async () => {});
  const service = installSkillService(ctx,{directory,client:{} as TeamworkClient,lookup:id=>id==='s'?agent:undefined,scope:()=>state,ready});
  const native = (task:string) => service.native(agent,task,new AbortController().signal);
  const request = (method:string, body:object={}, check=()=>true) => service.request('teamwork/'+method,{sessionId:'s',...body},check);
  return {request,native,ready,state,followup};
}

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
  expect(followup).toHaveBeenCalledWith(expect.objectContaining({content:[{type:'text',text:'Find the report'}]}));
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
