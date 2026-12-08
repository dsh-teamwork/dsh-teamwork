import { expect, test } from 'vitest';
import { loopApprovalText, loopListText, loopNeedsApproval, registerLoopTool } from '../src/loop-tool.js';

/** The tool and its approval gate over a client whose platform answers `answer`. */
function loops(answer: (method: string, path: string, query: string, body: unknown) => { status: number; body: unknown }) {
  const asked: unknown[][] = [];
  const client = {
    endpoint: 'https://t.example', current: () => ({ teams: [{ teamId: 'a', teamName: 'A' }] }),
    teamApi: async (method: string, path: string, query: string, body: unknown, acting: unknown) => { asked.push([method, path, query, body, acting]); return answer(method, path, query, body); },
  };
  let tool: any, gate: any;
  registerLoopTool({ on: (_: string, f: unknown) => { gate = f; return () => {}; }, effect: (f: () => unknown) => f(), tools: { register: (t: unknown) => { tool = t; return () => {}; } } } as never, { client: client as never, preset: () => undefined });
  const exec = { agent: { session: { header: { id: 's1', cwd: '/tmp' } } }, signal: new AbortController().signal };
  return { tool, gate, exec, asked };
}

const ada = { id: 'u_ada', name: 'Ada', handle: 'ada', image: null };
const detail = {
  id: 'l1', kind: 'review', title: 'Check the Q4 deck', audience: 'members', state: 'pending', owner: ada, role: 'owner', myState: null,
  progress: { replied: 0, total: 1 }, updatedAt: '2026-12-08T00:00:00Z', participants: [], events: [], unreadable: null,
};

test('opening a loop and replying in one wait for the member, whatever the policy allows, with the full text', async () => {
  const { gate, exec } = loops((_m, path) => path === 'teams/a/loops/l1' ? { status: 200, body: { ...detail, title: 'Q4 deck' } } : { status: 404, body: {} });
  const allow = async () => ({ kind: 'allow' });
  const open = await gate({ name: 'teamwork_loop', arguments: { action: 'open', kind: 'review', title: 'Check the Q4 deck', body: 'Is slide 3 right?', to: ['@bo'], refs: ['artifact:p1'] }, ...exec }, allow);
  expect(open.kind).toBe('ask');
  expect(open.displayReason.en).toContain('"Check the Q4 deck" for @bo');
  expect(open.displayReason.en).toContain('Is slide 3 right?');
  expect(open.displayReason.en).toContain('artifact:p1');
  expect(open.displayReason['zh-CN']).toContain('Is slide 3 right?');
  const reply = await gate({ name: 'teamwork_loop', arguments: { action: 'reply', loopId: 'l1', body: 'Slide 3 is wrong.' }, ...exec }, allow);
  expect(reply.displayReason.en).toContain('"Q4 deck"');
  expect(reply.displayReason.en).toContain('Slide 3 is wrong.');
  // Reading needs no approval, and a refusal stands.
  expect(await gate({ name: 'teamwork_loop', arguments: { action: 'list' }, ...exec }, allow)).toEqual({ kind: 'allow' });
  expect(await gate({ name: 'teamwork_loop', arguments: { action: 'reply', loopId: 'l1', body: 'x' }, ...exec }, async () => ({ kind: 'deny' }))).toEqual({ kind: 'deny' });
  // There is no action for the member's own steps.
  expect(loopNeedsApproval({ action: 'complete', loopId: 'l1' })).toBeNull();
  expect(loopApprovalText({ action: 'open', kind: 'ask', title: 't', body: 'b', everyone: true }, 't').en).toContain('everyone in the team');
});

test('an agent opens a loop for members by handle and replies, as the member\'s agent from this computer', async () => {
  const { tool, exec, asked } = loops((method, path) =>
    method === 'GET' && path === 'teams/a' ? { status: 200, body: { members: [{ userId: 'u_bo', handle: 'bo' }] } }
    : method === 'POST' && path === 'teams/a/loops' ? { status: 201, body: { ...detail, unreadable: [{ ref: 'artifact:p1', people: [{ id: 'u_bo', name: null, handle: 'bo', image: null }] }] } }
    : method === 'POST' && path === 'teams/a/loops/l1/reply' ? { status: 200, body: { ...detail, unreadable: null } }
    : { status: 404, body: { error: 'loop_not_found' } });
  const opened = await tool.execute({ action: 'open', kind: 'review', title: 'Check the Q4 deck', body: 'Is slide 3 right?', to: ['@BO'], subject: 'artifact:p1' }, exec);
  expect(asked[1].slice(0, 4)).toEqual(['POST', 'teams/a/loops', '', { kind: 'review', title: 'Check the Q4 deck', body: 'Is slide 3 right?', to: ['u_bo'], everyone: false, refs: [], subject: { type: 'artifact', id: 'p1' } }]);
  expect(asked[1][4]).toMatchObject({ actor: 'agent', sessionId: 's1' });
  expect(opened).toMatchObject({ teamId: 'a', loopId: 'l1', url: 'https://t.example/teams/a/loops/l1' });
  expect(opened.text).toContain('artifact:p1 (@bo)');
  await expect(tool.execute({ action: 'open', kind: 'ask', title: 't', body: 'b', to: ['nobody'] }, exec)).rejects.toThrow(/No member @nobody/);
  await expect(tool.execute({ action: 'open', kind: 'ask', title: 't', body: 'b', to: ['bo'], everyone: true }, exec)).rejects.toThrow();
  expect((await tool.execute({ action: 'reply', loopId: 'l1', body: 'Yes.' }, exec)).text).toContain('Replied in loop l1');
  await expect(tool.execute({ action: 'read', loopId: 'l9' }, exec)).rejects.toThrow(/not one the member is in/);
});

test('a list says what the member is in each loop and what it waits for', () => {
  expect(loopListText([], 'waiting')).toBe('Nothing waits for the member.');
  expect(loopListText([{ ...detail, role: 'responder', myState: 'in_progress', progress: { replied: 1, total: 3 } }] as never, 'waiting'))
    .toBe('- loop l1: review "Check the Q4 deck" from Ada (@ada), pending; the member is its responder (in_progress); 1 of 3 replied');
});
