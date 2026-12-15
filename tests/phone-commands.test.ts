import { describe, expect, it, vi } from 'vitest';
import { executeCommand, phoneCommands } from '../src/phone-commands.js';
import { PhoneSessionError } from '../src/phone-session.js';

const builtins = [
  { name:'compact', definitionId:'@deepseek-ai/dsh-command-compact' },
  { name:'goal', definitionId:'@deepseek-ai/dsh-command-goal' },
  { name:'plan', definitionId:'@deepseek-ai/dsh-plan-mode' },
];
function fixture() {
  const agent = { status:'idle', inbox:{ nextTurn:[] as unknown[], nextStep:[] as unknown[] } };
  const list = vi.fn(() => builtins);
  const execute = vi.fn(async ():Promise<{result:{kind:'success'|'error';text:string}}|undefined> => ({result:{kind:'success', text:'private objective'}}));
  const lookup = vi.fn(() => agent);
  const api = phoneCommands(() => ({list,execute}), lookup);
  const catalog = api.catalog('p','s');
  const request = { sessionId:'s', ticket:catalog.ticket, name:'goal' as const, rawInput:'  secret\nline' };
  const check = vi.fn(async () => {});
  const admitted = vi.fn(() => true);
  const run = () => api.execute('p',request,check,admitted);
  return {api,agent,catalog,execute,list,request,lookup,check,admitted,run};
}

describe('paired native commands', () => {
  it('exposes only the effective first-party subset, not aliases or 0.2 names without ids', () => {
    const {api,agent,list,catalog} = fixture();
    expect(catalog.commands).toEqual(['compact','plan','goal']);
    list.mockReturnValue([
      {name:'plan',definitionId:'shadow'}, {name:'permission',definitionId:'@deepseek-ai/dsh-permission-presets'},
      {name:'arbitrary',definitionId:builtins[0]!.definitionId}, builtins[1]!,
    ]);
    expect(api.catalog('p','s').commands).toEqual(['goal']);
    for (const old of [undefined, {list:()=>[{name:'goal'}], execute:async()=>undefined}]) {
      expect(phoneCommands(() => old, () => agent).catalog('p','s').commands).toEqual([]);
    }
  });
  it('accepts only unambiguous grammar, especially no goal CAS bypass or attachments', () => {
    const {request} = fixture();
    for (const rawInput of ['', ' ', '\tPAUSE ', ' Clear', ' reSUME', ' edit', ' eDit\nnew']) {
      expect(executeCommand.safeParse({...request,rawInput}).success).toBe(false);
    }
    for (const patch of [{name:'compact'}, {name:'plan',rawInput:'off'}, {name:'plan off'}, {name:'export'},
      {rawInput:' '.repeat(65536)+'x'}, {attachments:['id']}, {agentId:'other'}]) {
      expect(executeCommand.safeParse({...request,...patch}).success).toBe(false);
    }
    for (const patch of [{name:'compact',rawInput:''}, {name:'plan',rawInput:''}, {name:'plan',rawInput:' off'},
      {name:'plan',rawInput:' task'}, {rawInput:' editability'}, {rawInput:' pause after work'}]) {
      expect(executeCommand.safeParse({...request,...patch}).success).toBe(true);
    }
  });
  it('checks again after async readiness and rejects a newly shadowed descriptor', async () => {
    const {run,list,execute,check} = fixture();
    check.mockImplementationOnce(async () => {list.mockReturnValue([{name:'goal',definitionId:'plugin'}]);});
    await expect(run()).rejects.toMatchObject({code:'unavailable'});
    expect(execute).not.toHaveBeenCalled();
  });
  it('checks liveness, activity, queued messages and authorization immediately before invocation', async () => {
    for (const scenario of ['busy','inbox','revoked','replaced','readiness']) {
      const {run,agent,execute,check,admitted,lookup} = fixture();
      if (scenario === 'busy') agent.status='running';
      if (scenario === 'inbox') agent.inbox.nextTurn.push('pending');
      if (scenario === 'revoked') admitted.mockReturnValue(false);
      if (scenario === 'replaced') lookup.mockReturnValue({...agent});
      if (scenario === 'readiness') check.mockRejectedValue(new PhoneSessionError('missing_tools'));
      await expect(run()).rejects.toBeInstanceOf(PhoneSessionError);
      expect(execute).not.toHaveBeenCalled();
    }
  });
  it('does not replay work across concurrent or later attempts, and never returns the goal text', async () => {
    const {api,run,agent,execute,request,check,admitted} = fixture();
    const outcome = {name:'goal',kind:'success'};
    expect(await Promise.all([run(),run()])).toEqual([outcome,outcome]);
    expect(await run()).toEqual(outcome);
    await expect(api.execute('p',{...request,rawInput:' changed'},check,admitted)).rejects.toMatchObject({code:'invalid_request'});
    expect(execute).toHaveBeenCalledWith(agent,'/goal  secret\nline',[],expect.any(AbortSignal));
    expect(execute).toHaveBeenCalledTimes(1);
    expect(check).toHaveBeenCalledTimes(1);
  });
  it('rejects tickets across devices, sessions, expiry and restarts', async () => {
    const {api,request,check,admitted,run,execute} = fixture();
    await expect(api.execute('q',request,check,admitted)).rejects.toMatchObject({code:'unavailable'});
    await expect(api.execute('p',{...request,sessionId:'other'},check,admitted)).rejects.toMatchObject({code:'unavailable'});
    await expect(fixture().api.execute('p',request,check,admitted)).rejects.toMatchObject({code:'unavailable'});
    const now = vi.spyOn(Date,'now').mockReturnValue(Date.now()+600001);
    try { await expect(run()).rejects.toMatchObject({code:'unavailable'}); } finally { now.mockRestore(); }
    expect(execute).not.toHaveBeenCalled();
  });
  it('sanitizes native failures including a thrown settlement, keeps the same failed receipt, and distinguishes no history', async () => {
    const {api,request,run,execute,check,admitted} = fixture();
    execute.mockRejectedValueOnce(new Error('private path'));
    for(let i=0;i<2;i++) await expect(run()).rejects.toThrow(/^unavailable$/);
    expect(execute).toHaveBeenCalledTimes(1);
    execute.mockResolvedValueOnce({result:{kind:'error',text:'secret'}});
    await expect(api.execute('p',{...request,ticket:api.catalog('p','s').ticket},check,admitted)).resolves.toEqual({name:'goal',kind:'error'});
    execute.mockResolvedValueOnce({result:{kind:'success',text:'No compactable history yet.'}});
    await expect(api.execute('p',{...request,name:'compact',rawInput:'',ticket:api.catalog('p','s').ticket},check,admitted)).resolves.toEqual({name:'compact',kind:'success',noHistory:true});
  });
});
