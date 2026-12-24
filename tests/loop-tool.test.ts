import { expect, test } from 'vitest';
import { loopListText } from '../src/loop-text.js';
import { registerLoopTool } from '../src/loop-tool.js';

/** The tool over a client whose platform answers `answer`. */
function loops(answer: (method: string, path: string, query: string, body: unknown) => { status: number; body: unknown }) {
  const asked: unknown[][] = [];
  const client = {
    endpoint: 'https://t.example', current: () => ({ teams: [{ teamId: 'a', teamName: 'A' }] }),
    teamApi: async (method: string, path: string, query: string, body: unknown, acting: unknown) => { asked.push([method, path, query, body, acting]); return answer(method, path, query, body); },
  };
  let tool: any;
  registerLoopTool({ on: () => () => {}, effect: (f: () => unknown) => f(), tools: { register: (t: unknown) => { tool = t; return () => {}; } } } as never, { client: client as never, team: () => 'a' });
  const exec = { agent: { session: { header: { id: 's1', cwd: '/tmp' } } }, signal: new AbortController().signal };
  return { tool, exec, asked };
}

const ada = { id: 'u_ada', name: 'Ada', handle: 'ada', image: null };
const detail = {
  id: 'l1', kind: 'review', title: 'Check the Q4 deck', audience: 'members', state: 'pending', owner: ada, role: 'owner', myState: null,
  dueAt: null, brief: null, progress: { replied: 0, total: 1 }, updatedAt: '2026-12-08T00:00:00Z', participants: [], events: [], unreadable: null,
};

test('an agent keeps drafts by handle, sends nothing, and changes a draft it kept', async () => {
  const draft = { id: 'd1', loop: null, title: 'Check the Q4 deck', to: [{ id: 'u_bo', name: null, handle: 'bo', image: null }], everyone: false, unreadable: [] as unknown[] };
  const { tool, exec, asked } = loops((method, path) =>
    method === 'GET' && path === 'teams/a' ? { status: 200, body: { members: [{ userId: 'u_bo', handle: 'bo' }] } }
    : method === 'POST' && path === 'teams/a/loop-drafts' ? { status: 201, body: { ...draft, unreadable: [{ ref: 'artifact:p1', people: draft.to }] } }
    : method === 'PUT' && path === 'teams/a/loop-drafts/d1' ? { status: 200, body: { ...draft, loop: detail } }
    : { status: 404, body: { error: 'loop_not_found' } });
  const kept = await tool.execute({ action: 'draft_request', kind: 'review', title: 'Check the Q4 deck', body: 'Is slide 3 right?', to: ['@BO'], subject: 'artifact:p1', dueAt: '2026-12-11T18:00:00+08:00' }, exec);
  expect(asked[1].slice(0, 4)).toEqual(['POST', 'teams/a/loop-drafts', '', {
    kind: 'review', title: 'Check the Q4 deck', body: 'Is slide 3 right?', to: ['u_bo'], everyone: false, refs: [], dueAt: '2026-12-11T18:00:00+08:00', subject: { type: 'artifact', id: 'p1' },
  }]);
  expect(asked[1][4]).toMatchObject({ actor: 'agent', sessionId: 's1' });
  expect(kept).toMatchObject({ teamId: 'a', draftId: 'd1', url: 'https://t.example/teams/a/loops/drafts/d1' });
  expect(kept.text).toContain('Nothing was sent');
  expect(kept.text).toContain('artifact:p1 (@bo)');
  const passage = { version: 2, quote: 'abc', anchor: '{"start":5,"end":8}' };
  const args = { action: 'draft_request', kind: 'ask', title: 'Check', body: 'Correct?', to: ['bo'], subject: 'document:d', ...passage };
  await tool.execute(args, exec);
  expect(asked.at(-1)![3]).toMatchObject({ body: 'Correct?', subject: { type: 'document', id: 'd', ...passage } });
  await expect(tool.execute({ ...args, version: undefined }, exec)).rejects.toThrow();
  await expect(tool.execute({ action: 'draft_request', kind: 'ask', title: 't', body: 'b', to: ['nobody'] }, exec)).rejects.toThrow(/No member @nobody/);
  await expect(tool.execute({ action: 'draft_request', kind: 'ask', title: 't', body: 'b', to: ['bo'], everyone: true }, exec)).rejects.toThrow();
  const reply = await tool.execute({ action: 'draft_reply', loopId: 'l1', body: 'Yes.', draftId: 'd1' }, exec);
  expect(asked.at(-1)!.slice(0, 4)).toEqual(['PUT', 'teams/a/loop-drafts/d1', '', { loopId: 'l1', body: 'Yes.', refs: [] }]);
  expect(reply).toMatchObject({ loopId: 'l1', draftId: 'd1' });
  expect(reply.text).toContain('a reply to loop l1');
  await expect(tool.execute({ action: 'read', loopId: 'l9' }, exec)).rejects.toThrow(/not one the member is in/);
  // There is no action for the member's own steps.
  await expect(tool.execute({ action: 'complete', loopId: 'l1' }, exec)).rejects.toThrow();
});

test('lists link each loop and do not silently ignore a box filter', async () => {
  const { tool, exec, asked } = loops(() => ({ status: 200, body: { loops: [detail] } }));
  expect((await tool.execute({ action: 'list' }, exec)).text).toContain('https://t.example/teams/a/loops/l1');
  await expect(tool.execute({ action: 'list', box: 'mine', subject: 'artifact:p1' }, exec)).rejects.toThrow();
  expect(asked).toHaveLength(1);
});

test('a list says what the member is in each loop and what it waits for', () => {
  expect(loopListText([], 'waiting')).toBe('Nothing waits for the member.');
  expect(loopListText([{ ...detail, role: 'responder', myState: 'in_progress', progress: { replied: 1, total: 3 } }] as never, 'waiting'))
    .toBe('- loop l1: review "Check the Q4 deck" from Ada (@ada), pending; the member is its responder (in_progress); 1 of 3 replied');
});
