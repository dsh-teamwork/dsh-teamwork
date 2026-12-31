import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { skillAction, skillActionParameters, type SkillActionContext } from '../src/skill-actions.js';
import { SkillReceipts } from '../src/skill-receipts.js';

const update = { action: 'knowledge_update', documentId: 'doc1', baseVersion: 3, content: 'new text', note: 'edit' };
const publish = { action: 'artifact_create', title: 'Report', content: '<svg/>', kind: 'svg', note: 'report' };
const draft = { action: 'loop_draft_request', title: 'Check', kind: 'review', body: 'Please review', to: ['@Alice'] };
const member = { name: 'A', handle: 'alice', userId: 'u1', email: 'private@example.com' };
const doc = { id: 'doc1', title: 'Doc', text: 'old', version: 3 };
const ok = (body: unknown) => ({ status: 200, body });

function fixture(root: string) {
  const client = {
    endpoint: 'https://team.example', authenticated: () => true, current: () => ({ teams: [{ teamId: 'team1' }] }),
    teamStatus: (teamId: string) => ({ teamId, access: 'read', capabilities: { cloudDsh: false, artifactState: true }, runtime: { environment: 'local' } }),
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
    expect(JSON.parse(await call({ action: 'team_members', query: 'A' })).members).toEqual([
      { name: 'A', handle: 'alice' }, { name: 'A', handle: 'alex' },
    ]);
    expect(client.teamApi).toHaveBeenCalledWith('GET', 'teams/team1', '', undefined,
      expect.objectContaining({ actor: 'agent', sessionId: 's1' }), expect.any(AbortSignal));
  });

  it('reports the bound team only and distinguishes page data from cloud admission', async () => {
    const { call } = fixture(root);
    expect(JSON.parse(await call({ action: 'team_status' }))).toMatchObject({ teamId: 'team1', access: 'read', capabilities: { cloudDsh: false, artifactState: true } });
    await expect(call({ action: 'team_status', teamId: 'other' })).rejects.toThrow();
    expect(skillActionParameters(true).properties.version.description).toMatch(/knowledge_read.*admin_recommendation_set/);
  });

  it('lists spaces and searches and reads only online knowledge for this team', async () => {
    const { client, call } = fixture(root);
    client.teamApi.mockResolvedValueOnce(ok({ spaces: [{ id: 'space', name: 'Tech', canEdit: true, canManage: false, description: 'Systems', documents: [doc] }] }))
      .mockResolvedValueOnce(ok({ results: [{ ...doc, heading: 'Release Notes', snippet: 'match' }], total: 15, next: 'cursor' }))
      .mockResolvedValueOnce(ok({ ...doc, currentVersion: 5, archived: true, canEdit: false }));
    expect(await call({ action: 'knowledge_tree' })).not.toContain('documents');
    const found = await call({ action: 'knowledge_search', query: 'x&team=2', before: 'a+b' });
    expect(JSON.parse(found)).toMatchObject({ total: 15, next: 'cursor', teamId: 'team1' });
    expect(found).toContain('match');
    expect(JSON.parse(found).results[0].citation).toBe('knowledge:doc1@3#release-notes');
    expect(found).not.toContain('old');
    expect(client.teamApi.mock.calls[1]?.[2]).toBe('q=x%26team%3D2&before=a%2Bb');
    expect(JSON.parse(await call({ action: 'knowledge_read', documentId: doc.id, version: 3 }))).toMatchObject({
      ...doc, citation: 'knowledge:doc1@3', currentVersion: 5, archived: true, canEdit: false, url: 'https://team.example/teams/team1/knowledge/doc1?version=3',
    });
  });

  it('skips filtered pages with no matches and preserves the cursor of the matching page', async () => {
    const { client, call } = fixture(root);
    client.teamApi.mockResolvedValueOnce(ok({ artifacts: [{ id: 'a', title: 'One', kind: 'svg', currentVersion: 1, sharing: 'team' }], next: 'next' }))
      .mockResolvedValueOnce(ok({ artifacts: [{ id: 'b', title: 'Two', kind: 'svg', currentVersion: 1, sharing: 'team' }], next: 'end' }));
    expect(JSON.parse(await call({ action: 'artifact_list', query: 'Two', list: 'shared', before: '1' })))
      .toMatchObject({ artifacts: [{ id: 'b', citation: 'artifact:b@1', url: 'https://team.example/teams/team1/artifacts/b' }], next: 'end', list: 'shared', teamId: 'team1' });
    expect(client.teamApi.mock.calls[0]?.[2]).toBe('list=shared&before=1');
    expect(client.teamApi.mock.calls[1]?.[2]).toBe('list=shared&before=next');
  });

  it('never accepts alternate bindings, raw paths, arbitrary writes or personal actions', async () => {
    const { client, call } = fixture(root);
    expect(skillActionParameters(false).properties.action.enum).not.toContain('loop_send');
    for (const input of [{ action: 'team_members', teamId: 'other' }, { action: 'artifact_list', list: 'all' },
      { action: 'knowledge_read', documentId: '..' }, { action: 'knowledge_delete' }, { action: 'loop_send' },
      { ...draft, everyone: true }, { ...publish, directory: '.' }, { ...publish, stepId: 'retry' },
      { ...update, approved: true }, { ...update, attachments: [] }, { ...update, baseVersion: 1.2 }]) {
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
    ctx.approved = true;
    client.teamApi.mockResolvedValueOnce(ok({ ...doc, version: 4 }));
    await expect(call(update)).rejects.toThrow('version_conflict');
    expect(client.proposeKnowledge).not.toHaveBeenCalled();
  });

  it('updates an online document once, retains the base version and can replay the receipt after a successful update', async () => {
    const { client, ctx, call } = fixture(root);
    ctx.approved = true;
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
    const { client, ctx, call } = fixture(root);
    const create = { action: 'knowledge_create', spaceId: 'x', title: 'New', note: 'create', content: 'body' };
    await expect(call(create)).rejects.toThrow('approval_required');
    ctx.approved = true;
    expect(await call(create)).toContain('proposal p2');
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
    expect(await call({ action: 'loop_draft_reply', loopId: 'l1', body: 'ok' })).toContain('d2');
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

  describe('administrator actions', () => {
    const asAdmin = (client: ReturnType<typeof fixture>['client'], role = 'admin') => {
      client.current = () => ({ teams: [{ teamId: 'team1', role }] }) as never;
    };
    const model = { id: 'm1', kind: 'model', name: 'Fast', version: 2, modelId: 'fast', data: { provider: 'p', model: 'x', contextWindow: 1000 } };

    it('are offered and run only for an administrator, and never for a member', async () => {
      const { client, call } = fixture(root);
      expect(skillActionParameters(false).properties.action.enum.some((a: string) => a.startsWith('admin_'))).toBe(false);
      expect(skillActionParameters(false).properties).not.toHaveProperty('scope');
      expect(skillActionParameters(true).properties.action.enum).toEqual(expect.arrayContaining(['admin_member_list', 'admin_budget_set', 'admin_history_restore']));
      asAdmin(client, 'member');
      await expect(call({ action: 'admin_member_list' })).rejects.toThrow('administrator');
      await expect(call({ action: 'admin_member_remove', userId: 'u1' })).rejects.toThrow('administrator');
      expect(client.teamApi).not.toHaveBeenCalled();
    });

    it('read the roster without addresses and the providers without keys', async () => {
      const { client, call } = fixture(root);
      asAdmin(client);
      client.teamApi.mockResolvedValueOnce(ok({ role: 'admin', members: [{ ...member, role: 'member' }] }));
      const roster = await call({ action: 'admin_member_list' });
      expect(JSON.parse(roster)).toEqual({ role: 'admin', members: [{ userId: 'u1', handle: 'alice', name: 'A', role: 'member' }] });
      expect(roster).not.toContain('private@example.com');
      client.teamApi.mockResolvedValueOnce(ok([model, { ...model, id: 'p1', kind: 'preset' }]))
        .mockResolvedValueOnce(ok([{ id: 'pr', name: 'p', baseUrl: 'https://api.example', updatedAt: 'now', key: 'sk-secret' }]));
      const models = await call({ action: 'admin_model_list' });
      expect(JSON.parse(models).models.map((m: { id: string }) => m.id)).toEqual(['m1']);
      expect(models).not.toContain('sk-secret');
    });

    it('change nothing without the member\'s approval of these exact arguments', async () => {
      const { client, call } = fixture(root);
      asAdmin(client);
      for (const input of [{ action: 'admin_member_remove', userId: 'u1' }, { action: 'admin_invite_create' },
        { action: 'admin_join_request_decide', requestId: 'j1', decision: 'approve' }, { action: 'admin_recommendation_clear', configId: 'c1' },
        { action: 'admin_member_remove', userId: 'u1', approved: true }]) {
        await expect(call(input)).rejects.toThrow();
      }
      expect(client.teamApi).not.toHaveBeenCalled();
    });

    it('separates recommendation actions without granting a second change to the same target', async () => {
      const { client, ctx, call } = fixture(root);
      asAdmin(client);
      ctx.approved = true;
      const set = { action: 'admin_recommendation_set', configId: 'c1' };
      const clear = { action: 'admin_recommendation_clear', configId: 'c1' };
      await expect(call({ ...set, version: 0 })).rejects.toThrow();
      await expect(call({ ...clear, version: 1 })).rejects.toThrow();
      expect(client.teamApi).not.toHaveBeenCalled();
      await call({ ...set, version: 3 });
      await expect(call(clear)).rejects.toThrow('request_conflict');
      await call({ ...clear, configId: 'c2' });
      expect(client.teamApi.mock.calls.map(args => args[3])).toEqual([{ version: 3 }, { version: 0 }]);
    });

    it('show an invitation link once and never repeat an approved change in the same task', async () => {
      const { client, ctx, call } = fixture(root);
      asAdmin(client);
      ctx.approved = true;
      client.teamApi.mockResolvedValueOnce({ status: 201, body: { id: 'i1', inviterId: 'u0', expiresAt: '2026-12-19T00:00:00Z', usedAt: null, token: 'tok' } });
      expect(await call({ action: 'admin_invite_create' })).toContain('https://team.example/teams?invite=tok');
      const again = await call({ action: 'admin_invite_create' });
      expect(again).toContain('not repeated');
      expect(again).not.toContain('tok');
      client.teamApi.mockResolvedValueOnce({ status: 204, body: {} }).mockResolvedValueOnce({ status: 204, body: {} });
      await call({ action: 'admin_join_request_decide', requestId: 'j1', decision: 'approve' });
      await call({ action: 'admin_join_request_decide', requestId: 'j2', decision: 'reject' });
      await expect(call({ action: 'admin_join_request_decide', requestId: 'j1', decision: 'reject' })).rejects.toThrow('request_conflict');
      expect(client.teamApi.mock.calls.map(([method, path]) => `${method} ${path}`)).toEqual([
        'POST teams/team1/invites', 'POST teams/team1/join-requests/j1/approve', 'POST teams/team1/join-requests/j2/reject']);
    });

    it('change a model from the version read, keeping the fields not named', async () => {
      const { client, ctx, call } = fixture(root);
      asAdmin(client);
      ctx.approved = true;
      client.teamApi.mockResolvedValueOnce(ok([model]));
      await expect(call({ action: 'admin_model_update', configId: 'm1', baseVersion: 1, maxTokens: 500 })).rejects.toThrow('version_conflict');
      client.teamApi.mockResolvedValueOnce(ok([model])).mockResolvedValueOnce(ok({ ...model, version: 3 }));
      expect(await call({ action: 'admin_model_update', configId: 'm1', baseVersion: 2, maxTokens: 500 })).toContain('version 3');
      expect(client.teamApi.mock.calls.at(-1)?.slice(0, 4)).toEqual(['PATCH', 'teams/team1/configs/m1', '',
        { kind: 'model', name: 'Fast', data: { provider: 'p', model: 'x', contextWindow: 1000, maxTokens: 500 }, version: 2 }]);
    });

    it('report the server\'s refusal by its code', async () => {
      const { client, ctx, call } = fixture(root);
      asAdmin(client);
      ctx.approved = true;
      client.teamApi.mockResolvedValueOnce({ status: 409, body: { code: 'budget_revision_conflict' } });
      const budget = { action: 'admin_budget_set', scope: 'team', period: 'month', timezone: 'UTC', revision: 1, enabled: true, notify: 'admins', points: '100' };
      expect(await call(budget)).toContain('unknown');
      client.teamApi.mockResolvedValueOnce({ status: 403, body: { error: 'forbidden' } });
      await expect(call({ action: 'admin_usage_read' })).rejects.toThrow('403 forbidden');
    });
  });
});
