import { afterEach, expect, it, vi } from 'vitest';
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import type { UserMessage } from '@deepseek-ai/dsh-llm';
import { installSkillTurns } from '../src/skill-turn.js';

function setup() {
  const listeners = new Map<string, (...args: any[]) => any>();
  const ctx = {
    on: (name: string, fn: (...args: any[]) => any) => listeners.set(name, fn),
    effect: (fn: () => () => void) => listeners.set('dispose', fn()),
  } as unknown as Context;
  const emit = (name: string, ...args: any[]) => listeners.get(name)!(...args);
  const sent: UserMessage[] = [];
  const agent = { status: 'idle', session: {}, inbox: { nextStep: [], nextTurn: [] }, followup: (m: UserMessage) => sent.push(m) } as unknown as Agent;
  const valid = vi.fn(() => true), onActivate = vi.fn(), onEnd = vi.fn();
  const turns = installSkillTurns<string>(ctx, { instructions: 'only this turn', valid, onActivate, onEnd, timeoutMs: 1000 });
  const abort = new AbortController();
  const submit = () => turns.submit(agent, 'draft', 'team');
  const claim = (message = sent[0]) => emit('agent/inbox/claimed', { agent, message, turn: 7 });
  const step = (messages = sent, next = async () => ({ kind: 'enter', messages })) =>
    emit('agent/pre-step', { agent, turn: 7, messages, signal: abort.signal }, next);
  return { turns, agent, emit, sent, step, claim, submit, abort, valid, onActivate, onEnd };
}

afterEach(() => vi.useRealTimers());

it('binds one host-minted message to its claimed turn and injects exactly once', async () => {
  const { turns, agent, emit, sent, step, claim, submit, onActivate, onEnd } = setup();
  expect(submit()).toBe(sent[0].id);
  expect(turns.current(agent)).toBeUndefined();
  expect(submit).toThrow('busy');
  claim(structuredClone(sent[0]));
  expect(turns.current(agent)).toBeUndefined();
  expect((await step()).messages).toMatchObject([sent[0], { source: { kind: 'skill-invocation', name: 'teamwork' } }]);
  expect(turns.current(agent)).toBe('team');
  expect(turns.current({ ...agent } as Agent)).toBeUndefined();
  expect((await step([])).messages).toEqual([]);
  expect(onActivate).toHaveBeenCalledTimes(1);
  const event = { type: 'turn/end', data: { turn: 7, reason: { kind: 'complete' } } };
  emit('session/event', {}, event);
  expect(turns.current(agent)).toBe('team');
  emit('session/event', agent.session, event);
  expect(turns.current(agent)).toBeUndefined();
  expect(await step()).toEqual({kind:'reject'});
  expect(onEnd).toHaveBeenCalledTimes(1);
});

it('does not replay a marked skill submission as plain chat on another runtime', async () => {
  const first = setup();
  first.submit();
  const restarted = setup();
  expect(await restarted.step(structuredClone(first.sent))).toEqual({kind:'reject'});
  expect(restarted.onActivate).not.toHaveBeenCalled();
  first.emit('dispose');
});

it.each(['wrong id', 'edited', 'extra claim', 'missing claim', 'mixed step'])('does not authorize %s', async reason => {
  const { turns, agent, sent, step, submit, claim, onActivate } = setup();
  submit();
  if (reason === 'wrong id') claim({ ...sent[0], id: 'different' as UserMessage['id'] });
  else if (reason === 'edited') claim({ ...sent[0], content: [{ type: 'text', text: 'changed' }] });
  else if (reason !== 'missing claim') claim();
  if (reason === 'extra claim') claim();
  await step(reason === 'mixed step' ? [...sent, ...sent] : sent);
  expect(onActivate).not.toHaveBeenCalled();
  expect(turns.current(agent)).toBeUndefined();
});

it.each(['cancel', 'expire', 'steer', 'dispose', 'invalid', 'error'])('withdraws on %s', async reason => {
  vi.useFakeTimers();
  const { turns, agent, emit, step, submit, claim, valid, abort, onEnd } = setup();
  submit(); claim(); await step();
  if (reason === 'cancel') abort.abort();
  if (reason === 'expire') vi.advanceTimersByTime(1001);
  if (reason === 'steer') claim();
  if (reason === 'dispose') emit('dispose');
  if (reason === 'invalid') valid.mockReturnValue(false);
  if (reason === 'error') emit('agent/error', { agent });
  expect(turns.current(agent)).toBeUndefined();
  expect(onEnd).toHaveBeenCalledTimes(1);
});

it('handles rejection, discard, and cancellation during the waterfall', async () => {
  const { turns, agent, emit, step, sent, submit, claim, abort, onActivate } = setup();
  submit(); emit('agent/inbox/discarded', { agent, message: sent.shift() });
  submit(); claim();
  expect((await step(sent, async () => ({ kind: 'reject', messages: [] }))).kind).toBe('reject');
  sent.shift(); submit(); claim();
  expect((await step(sent, async () => { abort.abort(); return { kind: 'enter', messages: sent }; })).kind).toBe('reject');
  expect(onActivate).not.toHaveBeenCalled();
  expect(turns.current(agent)).toBeUndefined();
});

it('does not submit on invalid binding, existing queue or send failure', () => {
  const { turns, agent, submit, valid } = setup();
  valid.mockReturnValueOnce(false);
  expect(submit).toThrow('not_authorized');
  expect(() => turns.submit({ ...agent, inbox: { nextStep: [1] } } as unknown as Agent, 'x', 't')).toThrow('busy');
  const broken = { ...agent, followup() { throw new Error('offline'); } } as Agent;
  expect(() => turns.submit(broken, 'x', 't')).toThrow('offline');
  expect(turns.current(broken)).toBeUndefined();
});
