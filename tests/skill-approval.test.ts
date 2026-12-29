import { describe, expect, it, vi } from 'vitest';
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import { askSkillApproval, needsApproval } from '../src/skill-approval.js';

type Card = { id: string; question: string; detail: string; intent: { approve: string; reject: string }; options: { label: string }[] };
type Request = { agent: Agent; questions: [Card]; signal: AbortSignal };
const accept = ({questions:[q]}:Request) => ({ answers:[{id:q.id,selected:[q.intent.approve]}] });
function setup() {
  const agent = { id:'s', session:{header:{}} } as unknown as Agent;
  const controller = new AbortController();
  const ask = vi.fn(async (request:Request):Promise<unknown> => accept(request));
  const policy = vi.fn(():string|undefined=>'ask');
  const live = vi.fn(():Agent|undefined=>agent);
  const services:Record<string, unknown> = {userQuestions:{ask},approval:{overrideOf:policy,config:{policy:'never'}}};
  const ctx = {get:(key:string)=>services[key],agents:{get:live}} as unknown as Context;
  const input = {action:'knowledge_update',documentId:'doc-1',baseVersion:7,note:'Corrected title',content:'# Full\n\nActual text'};
  const run = () => askSkillApproval(ctx,agent,'team-1',input,controller.signal);
  return {agent,controller,ask,policy,live,services,input,run};
}
describe('Teamwork document approval', () => {
  it('presents the entire replacement and exact target to the owner, with no timed or remembered grant', async () => {
    const {run,ask,agent,input,controller} = setup();
    expect(await run()).toBe(true);
    expect(ask).toHaveBeenCalledTimes(1);
    const request = ask.mock.calls[0]![0];
    expect(request.agent).toBe(agent);
    expect(request.signal).toBe(controller.signal);
    expect(request).not.toHaveProperty('wait');
    expect(request).not.toHaveProperty('timeout');
    const [q] = request.questions;
    expect(q.intent).toMatchObject({kind:'approval'});
    expect(q.intent.reject).toContain('取消');
    expect(q.intent).not.toHaveProperty('remember');
    expect(q.options.map(o=>o.label)).toEqual([q.intent.reject,q.intent.approve]);
    expect(q.question).toContain('team-1 / doc-1 · v7');
    expect(q.detail).toContain(input.note);
    expect(q.detail.endsWith(input.content)).toBe(true);
  });
  it('requires a fresh, exact single selection, never a stale receipt, text, skip or generic allow', async () => {
    const {run,ask} = setup();
    expect(await run()).toBe(true);
    const previous = accept(ask.mock.calls[0]![0]);
    for (const reply of [previous,'allowed-once',{pending:true},{answers:[]},null]) {
      ask.mockResolvedValueOnce(reply);
      expect(await run()).toBe(false);
    }
    for (const variant of ['reject','skip','custom','multiple','duplicate']) {
      ask.mockImplementationOnce(async request=>{
        const [q]=request.questions;
        const item={id:q.id,selected:variant==='reject'?[q.intent.reject]:variant==='skip'?[]:
          variant==='multiple'?[q.intent.approve,q.intent.reject]:[q.intent.approve],...(variant==='custom'?{custom:'yes'}:{})};
        return {answers:variant==='duplicate'?[item,item]:[item]};
      });
      expect(await run()).toBe(false);
    }
  });
  it('fails closed when unsupported, denied by policy, cancelled or not fully reviewable', async () => {
    for (const variant of ['never','default-never','no-policy','no-ui','aborted','invalid','oversize']) {
      const {run,ask,policy,controller,services,input}=setup();
      if (variant==='never') policy.mockReturnValue('never');
      if (variant==='default-never') policy.mockReturnValue(undefined);
      if (variant==='no-policy') delete services.approval;
      if (variant==='no-ui') delete services.userQuestions;
      if (variant==='aborted') controller.abort();
      if (variant==='invalid') input.action='knowledge_create';
      if (variant==='oversize') input.content='x'.repeat(1<<20);
      expect(await run()).toBe(false);
      expect(ask).not.toHaveBeenCalled();
    }
  });
  it('rejects a lost channel, late answer, revoked policy, replacement agent or changed edit',async()=>{
    for (const variant of ['throw','abort','revoke','replace','mutate']) {
      const {run,ask,controller,policy,live,input}=setup();
      ask.mockImplementationOnce(async request=>{
        if (variant==='throw') throw Error('provider disconnected');
        if (variant==='abort') controller.abort();
        if (variant==='revoke') policy.mockReturnValue('never');
        if (variant==='replace') live.mockReturnValue(undefined);
        if (variant==='mutate') input.content='not reviewed';
        return accept(request);
      });
      expect(await run()).toBe(false);
    }
  });
  it('shows an administrator\'s change exactly as it will be sent, and asks for nothing it does not change', async () => {
    const {ask,services,agent,controller} = setup();
    const ctx = {get:(key:string)=>services[key],agents:{get:()=>agent}} as unknown as Context;
    const removal = {action:'admin_member_remove',userId:'u1'};
    expect(needsApproval(removal)).toBe(true);
    expect(needsApproval({action:'admin_member_list'})).toBe(false);
    expect(await askSkillApproval(ctx,agent,'team-1',removal,controller.signal)).toBe(true);
    const [q] = ask.mock.calls[0]![0].questions;
    expect(q.question).toContain('u1');
    expect(q.question).toContain('team-1');
    expect(JSON.parse(q.detail)).toEqual(removal);
    for (const input of [{action:'admin_member_list'},{...removal,userId:'../x'},{...removal,extra:true}]) {
      expect(await askSkillApproval(ctx,agent,'team-1',input,controller.signal)).toBe(false);
    }
    expect(ask).toHaveBeenCalledTimes(1);
  });
});
