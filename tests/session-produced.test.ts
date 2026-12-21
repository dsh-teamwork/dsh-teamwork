import { expect, test, vi } from 'vitest';
import { sessionProduced, sessionIndex } from '../src/session-index.js';

function log(events: {type: string; data?: unknown}[]) {
  return { get seq() { return events.length; }, readEvents: vi.fn(async (from: number, end: number) => events.slice(from, end)) };
}

test('a session counts each artifact it published once, and each knowledge change it sent', async () => {
  const result = (meta: unknown) => ({ type: 'tool/result', data: { turn: 1, step: 1, meta } });
  expect(await sessionProduced(log([
    result({ teamworkArtifact: { artifactId: 'a1', version: 1 } }),
    result({ teamworkArtifact: { artifactId: 'a1', version: 2 } }),
    result({ teamworkArtifact: { artifactId: 'a2', version: 1 } }),
    result({ teamworkKnowledgeProposal: { documentId: 'd1' } }),
    result({ teamworkKnowledgeProposal: { documentId: 'd1' } }),
    result(undefined),
    { type: 'tool/call', data: { name: 'teamwork_artifact' } },
  ]))).toEqual({ artifacts: 2, proposals: 2 });
  expect(await sessionProduced(log([]))).toEqual({ artifacts: 0, proposals: 0 });
});

test('phone and panel share paged history and only fetch new records', async () => {
  const events = Array(2050).fill({ type: 'turn/end' });
  const session = log(events);
  await Promise.all([sessionProduced(session), sessionIndex(session)]);
  await sessionProduced(session);
  expect(session.readEvents.mock.calls).toEqual([[0,1024],[1024,2048],[2048,2050]]);
  events.push({ type: 'user/message', data: {source:{kind:'user',rpcId:'x'}} }, { type:'user/message',data:{source:{kind:'schedule',rpcId:'y'}} });
  expect((await sessionIndex(session)).requests).toEqual(new Set(['x']));
  expect(session.readEvents).toHaveBeenLastCalledWith(2050,2052);
  expect((await sessionIndex(log([]))).requests.size).toBe(0);
});

test('older hosts also use bounded ranges and a failed read never advances the cursor', async () => {
  const snapshotEvents = vi.fn().mockReturnValueOnce([]).mockReturnValue([{type:'tool/result',data:{meta:{teamworkArtifact:{}}}}]);
  const session = {seq:1, snapshotEvents};
  await expect(sessionProduced(session)).rejects.toThrow('Incomplete session history');
  expect(await sessionProduced(session)).toEqual({artifacts:1,proposals:0});
  expect(snapshotEvents.mock.calls).toEqual([[0,1],[0,1]]);
});
