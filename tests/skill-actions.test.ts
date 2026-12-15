import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { skillAction, skillActionParameters, type SkillActionContext } from '../src/skill-actions.js';
import { SkillReceipts } from '../src/skill-receipts.js';

const update = { action: 'knowledge_update', documentId: 'doc1', baseVersion: 3, content: 'new text', note: 'edit' };
const publish = { action: 'artifact_publish', title: 'Report', content: '<svg/>', kind: 'svg', note: 'report' };
const draft = { action: 'loop_draft', title: 'Check', kind: 'review', body: 'Please review', to: ['@Alice'] };
const member = { name: 'A', handle: 'alice', userId: 'u1', email: 'private@example.com' };
const doc = { id: 'doc1', title: 'Doc', text: 'old', version: 3 };
const ok = (body: unknown) => ({ status: 200, body });

function fixture(root: string) {
  const client = {
    endpoint: 'https://team.example', authenticated: () => true, current: () => ({ teams: [{ teamId: 'team1' }] }),
    teamApi: vi.fn(async (..._args: unknown[]) => ok({ members: [member] })),
    proposeKnowledge: vi.fn(async () => ({ state: 'accepted', id: 'p1', documentId: 'doc1', version: 4 })),
    proposeNewKnowledge: vi.fn(async () => ({ state: 'pending', id: 'p2', documentId: '', version: 0 })),
    publishArtifact: vi.fn(async () => ({ id: 'a1', teamId: 'team1', version: 1 })),
  };
  const ctx: SkillActionContext = {
    client: client as unknown as SkillActionContext['client'], agent: { session: { header: { id: 's1' } } } as SkillActionContext['agent'],
    accountId: 'account', teamId: 'team1', requestId: 'req', receipts: new SkillReceipts(root), valid: () => true,
  };
  return { client, ctx, call: (input: unknown) => skillAction(ctx, input) };
}

describe('explicit Teamwork action facade', () => {
  let root: string;
  beforeEach(async () => { root = await mkdtemp(join(tmpdir(), 'skill-action-')); });
  afterEach(async () => { await rm(root, { force: true, recursive: true }); });

  it('filters the member list, shows ambiguous names, omits profile details and uses the Agent origin', async () => {
    const { client, call } = fixture(root);
    client.teamApi.mockResolvedValueOnce(ok({ members: [member, { ...member, handle: 'alex', userId: 'u2' }] }));
    expect(JSON.parse(await call({ action: 'members', query: 'A' })).members).toEqual([
      { name: 'A', handle: 'alice' }, { name: 'A', handle: 'alex' },
    ]);
    expect(client.teamApi).toHaveBeenCalledWith('GET', 'teams/team1', '', undefined,
      expect.objectContaining({ actor: 'agent', sessionId: 's1' }), expect.any(AbortSignal));
  });

  it('lists spaces and searches and reads only online knowledge for this team', async () => {
    const { client, call } = fixture(root);
    client.teamApi.mockResolvedValueOnce(ok({ spaces: [{ id: 'space', name: 'Tech', canEdit: true, documents: [doc] }] }))
      .mockResolvedValueOnce(ok({ results: [{ ...doc, snippet: 'match' }] })).mockResolvedValueOnce(ok(doc));
    expect(await call({ action: 'knowledge_spaces' })).not.toContain('documents');
    const found = await call({ action: 'knowledge_search', query: 'x&team=2' });
    expect(found).toContain('match');
    expect(found).not.toContain('old');
    expect(client.teamApi.mock.calls[1]?.[2]).toBe('q=x%26team%3D2');
    expect(JSON.parse(await call({ action: 'knowledge_read', documentId: doc.id }))).toMatchObject(doc);
  });

  it('allows only visible artifact lists, filters the current page and preserves the cursor', async () => {
    const { client, call } = fixture(root);
    client.teamApi.mockResolvedValueOnce(ok({ artifacts: [{ id: 'a', title: 'One', kind: 'svg', currentVersion: 1, sharing: 'team' }], next: 'next' }));
    expect(JSON.parse(await call({ action: 'artifact_list', query: 'Two', list: 'shared', before: '1' })))
      .toEqual({ artifacts: [], next: 'next', list: 'shared' });
    expect(client.teamApi.mock.calls[0]?.[2]).toBe('list=shared&before=1');
  });

  it('never accepts alternate bindings, raw paths, arbitrary writes or personal actions', async () => {
    const { client, call } = fixture(root);
    expect(skillActionParameters.properties.action.enum).not.toContain('loop_send');
    for (const input of [{ action: 'members', teamId: 'other' }, { action: 'artifact_list', list: 'all' },
      { action: 'knowledge_read', documentId: '..' }, { action: 'knowledge_delete' }, { action: 'loop_send' },
      { ...draft, everyone: true }, { ...publish, directory: '.' }, { ...publish, stepId: 'retry' },
      { ...update, approvedUpdate: true }, { ...update, attachments: [] }, { ...update, baseVersion: 1.2 }]) {
      await expect(call(input)).rejects.toThrow();
    }
    expect(client.teamApi).not.toHaveBeenCalled();
    expect(client.publishArtifact).not.toHaveBeenCalled();
    expect(client.proposeKnowledge).not.toHaveBeenCalled();
  });

  it('does not issue an update without Host approval and rejects changed versions before POST', async () => {
    const { client, ctx, call } = fixture(root);
    await expect(call(update)).rejects.toThrow('approval_required');
    expect(client.teamApi).not.toHaveBeenCalled();
    ctx.approvedUpdate = true;
    client.teamApi.mockResolvedValueOnce(ok({ ...doc, version: 4 }));
    await expect(call(update)).rejects.toThrow('version_conflict');
    expect(client.proposeKnowledge).not.toHaveBeenCalled();
  });

  it('updates an online document once, retains the base version and can replay the receipt after a successful update', async () => {
    const { client, ctx, call } = fixture(root);
    ctx.approvedUpdate = true;
    client.teamApi.mockResolvedValueOnce(ok(doc));
    expect(await call(update)).toContain('version 4');
    expect(await call(update)).toContain('version 4');
    expect(client.proposeKnowledge).toHaveBeenCalledTimes(1);
    expect(client.proposeKnowledge).toHaveBeenCalledWith('team1', 'doc1',
      expect.objectContaining({ baseVersion: 3, text: 'new text', sessionId: 's1' }), expect.any(AbortSignal));
    expect(client.teamApi).toHaveBeenCalledTimes(1);
    await expect(call({ ...update, content: 'changed' })).rejects.toThrow('request_conflict');
  });

  it('distinguishes a pending proposal from a saved document and private publication from sharing', async () => {
    const { client, call } = fixture(root);
    expect(await call({ action: 'knowledge_create', spaceId: 'x', title: 'New', note: 'create', content: 'body' })).toContain('proposal p2');
    expect(await call(publish)).toContain('not shared');
    expect(await call(publish)).toContain('a1');
    expect(client.publishArtifact).toHaveBeenCalledTimes(1);
  });

  it('reads loops and creates unsent drafts for exact handles or replies only', async () => {
    const { client, call } = fixture(root);
    client.teamApi.mockResolvedValueOnce(ok({ loops: [] })).mockResolvedValueOnce(ok({
      id: 'l1', owner: { handle: 'bob' }, title: 'Review', progress: { replied: 0, total: 1 }, events: [], participants: [], unreadable: null,
    }));
    expect(await call({ action: 'loop_list' })).toContain('Nothing');
    expect(await call({ action: 'loop_read', loopId: 'l1' })).toContain('Review');
    await expect(call({ ...draft, to: ['unknown'] })).rejects.toThrow('unambiguous');
    client.teamApi.mockResolvedValueOnce(ok({ members: [member] })).mockResolvedValueOnce(ok({ id: 'd1' })).mockResolvedValueOnce(ok({ id: 'd2' }));
    expect(await call(draft)).toContain('Nothing was sent');
    expect(await call({ action: 'loop_reply', loopId: 'l1', body: 'ok' })).toContain('d2');
    const posts = client.teamApi.mock.calls.filter(([method]) => method === 'POST');
    expect(posts.map(post => post[1])).toEqual(['teams/team1/loop-drafts', 'teams/team1/loop-drafts']);
    expect(posts[0]?.[3]).toMatchObject({ to: ['u1'], everyone: false });
    expect(posts[1]?.[3]).toEqual({ loopId: 'l1', body: 'ok', refs: [] });
  });

  it('stops on revocation between member lookup and write, or when team is not enabled', async () => {
    const { ctx, client, call } = fixture(root);
    client.teamApi.mockImplementationOnce(async () => { ctx.valid = () => false; return ok({ members: [member] }); });
    await expect(call(draft)).rejects.toThrow('expired');
    ctx.valid = () => true;
    ctx.teamId = 'other';
    await expect(call(publish)).rejects.toThrow('unavailable');
    expect(client.teamApi).toHaveBeenCalledTimes(1);
    expect(client.publishArtifact).not.toHaveBeenCalled();
  });

  it('never retries a lost write response', async () => {
    const { client, call } = fixture(root);
    client.publishArtifact.mockRejectedValueOnce(new Error('connection lost'));
    expect(await call(publish)).toContain('unknown');
    expect(await call(publish)).toContain('unknown');
    expect(client.publishArtifact).toHaveBeenCalledTimes(1);
  });
});
