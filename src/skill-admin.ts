/**
 * The administrator's actions of `/teamwork`'s task (platform docs/tech/session-team.md, "Administration in
 * /teamwork"): offered only while the session's team reads the member as its administrator, and refused by the server
 * for anyone else. Every change is shown to the member exactly as it will be sent and runs only once they approve it in
 * DSH (src/skill-approval.ts). Left to the console: providers and their keys, member passwords, gateway keys,
 * granting or revoking administration, the team's name and icon, and deleting the team.
 */
import { z } from 'zod';

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,32}$/);
const time = z.string().datetime({ offset: true });
const version = z.number().int().min(0).safe();
const tokens = z.number().int().min(1).max(10_000_000);

/** Reads: what an administrator looks at before changing anything. */
const reads = [
  z.strictObject({ action: z.literal('admin_members') }),
  z.strictObject({ action: z.literal('admin_member_activity'), userId: id, cursor: z.string().min(1).max(200).optional() }),
  z.strictObject({ action: z.literal('admin_join_requests') }),
  z.strictObject({ action: z.literal('admin_invites') }),
  z.strictObject({ action: z.literal('admin_usage'), since: time.optional(), until: time.optional(), userId: id.optional(),
    configId: id.optional(), timezone: z.string().min(1).max(64).optional() }),
  z.strictObject({ action: z.literal('admin_budgets') }),
  z.strictObject({ action: z.literal('admin_models') }),
  z.strictObject({ action: z.literal('admin_catalogue') }),
  z.strictObject({ action: z.literal('admin_history'), configId: id.optional(), offset: z.number().int().min(0).max(100_000).optional() }),
] as const;

/** Changes: each approved by the member, as previewed. */
const changes = [
  z.strictObject({ action: z.literal('admin_decide_join'), requestId: id, decision: z.enum(['approve', 'reject']) }),
  z.strictObject({ action: z.literal('admin_create_invite') }),
  z.strictObject({ action: z.literal('admin_revoke_invite'), inviteId: id }),
  z.strictObject({ action: z.literal('admin_remove_member'), userId: id }),
  z.strictObject({ action: z.literal('admin_set_budget'), scope: z.enum(['team', 'member', 'default_member', 'provider']),
    subjectId: z.string().max(100).default(''), period: z.enum(['day', 'month']), timezone: z.string().min(1).max(64),
    revision: version, enabled: z.boolean(), notify: z.enum(['admins', 'owner', 'both', 'none']),
    points: z.union([z.string().regex(/^\d+(\.\d+)?$/), z.number().nonnegative().transform(String)]).nullable() }),
  z.strictObject({ action: z.literal('admin_update_model'), configId: id, baseVersion: z.number().int().min(1).safe(),
    name: z.string().trim().min(1).max(120).optional(), contextWindow: tokens.optional(), maxTokens: tokens.optional(),
    vision: z.boolean().optional(), reasoningEfforts: z.array(z.enum(['minimal', 'low', 'medium', 'high', 'xhigh', 'max'])).max(6).optional() }),
  z.strictObject({ action: z.literal('admin_delete_config'), configId: id }),
  z.strictObject({ action: z.literal('admin_recommend'), configId: id, version }),
  z.strictObject({ action: z.literal('admin_restore'), historyId: id, baseVersion: version, note: z.string().trim().min(1).max(2000) }),
] as const;

export const adminSchemas = [...reads, ...changes] as const;
export const adminChangeSchemas = changes;
export type AdminArgs = z.infer<(typeof adminSchemas)[number]>;
type AdminChange = z.infer<(typeof changes)[number]>;
export const adminActions = adminSchemas.map(schema => schema.shape.action.value);
const changing = new Set<string>(changes.map(schema => schema.shape.action.value));
export const isAdminAction = (action: unknown) => typeof action === 'string' && action.startsWith('admin_');
export const isAdminArgs = (args: { action: string }): args is AdminArgs => isAdminAction(args.action);
export const isAdminChange = (action: unknown): boolean => typeof action === 'string' && changing.has(action);

/** The flat parameters these actions add to `teamwork_task` for an administrator. */
export const adminParameters = {
  userId: { type: 'string', description: 'admin_member_activity, admin_remove_member, admin_usage: a member\'s userId from admin_members' },
  cursor: { type: 'string', description: 'admin_member_activity: next page' },
  since: { type: 'string', description: 'admin_usage: ISO 8601 start (default 30 days before until)' },
  until: { type: 'string', description: 'admin_usage: ISO 8601 end (default now)' },
  timezone: { type: 'string', description: 'admin_usage, admin_set_budget: IANA zone, e.g. Asia/Shanghai' },
  configId: { type: 'string', description: 'A model, preset, plugin, skill or MCP server id from admin_models or admin_catalogue' },
  offset: { type: 'integer', minimum: 0, description: 'admin_history: next page' },
  requestId: { type: 'string', description: 'admin_decide_join: an application from admin_join_requests' },
  decision: { type: 'string', enum: ['approve', 'reject'], description: 'admin_decide_join' },
  inviteId: { type: 'string', description: 'admin_revoke_invite: from admin_invites' },
  scope: { type: 'string', enum: ['team', 'member', 'default_member', 'provider'], description: 'admin_set_budget: whose spend it limits' },
  subjectId: { type: 'string', description: "admin_set_budget: the member's userId for member, a provider's name for provider, empty otherwise" },
  period: { type: 'string', enum: ['day', 'month'], description: 'admin_set_budget' },
  revision: { type: 'integer', minimum: 0, description: "admin_set_budget: the policy's revision from admin_budgets, 0 for a new one" },
  enabled: { type: 'boolean', description: 'admin_set_budget' },
  notify: { type: 'string', enum: ['admins', 'owner', 'both', 'none'], description: 'admin_set_budget: owner and both only for member budgets' },
  points: { type: ['string', 'null'], description: 'admin_set_budget: the points limit as a decimal string, or null for none' },
  baseVersion: { type: 'integer', minimum: 0, description: 'knowledge_update: version from knowledge_read; admin_update_model: the version admin_models shows; admin_restore: the current version, or 0 for a deleted item' },
  name: { type: 'string', maxLength: 120, description: "admin_update_model: the model's new display name" },
  contextWindow: { type: 'integer', minimum: 1, description: 'admin_update_model' },
  maxTokens: { type: 'integer', minimum: 1, description: 'admin_update_model' },
  vision: { type: 'boolean', description: 'admin_update_model' },
  reasoningEfforts: { type: 'array', items: { type: 'string', enum: ['minimal', 'low', 'medium', 'high', 'xhigh', 'max'] }, description: 'admin_update_model' },
  version: { type: 'integer', minimum: 0, description: 'admin_recommend: the version to recommend; 0 clears the recommendation' },
  historyId: { type: 'string', description: 'admin_restore: a history entry id from admin_history' },
} as const;

/** What the member approves: one plain sentence and the exact request, in both languages the product speaks. */
export function adminPreview(args: AdminChange): { en: string; zh: string; detail: string } {
  const detail = JSON.stringify(args, null, 2);
  switch (args.action) {
    case 'admin_decide_join': return args.decision === 'approve'
      ? { en: `Approve join request ${args.requestId}?`, zh: `批准入队申请 ${args.requestId}？`, detail }
      : { en: `Reject join request ${args.requestId}?`, zh: `拒绝入队申请 ${args.requestId}？`, detail };
    case 'admin_create_invite': return { en: 'Create a single-use invitation link, good for a day?', zh: '创建一个一天内有效、只能用一次的邀请链接？', detail };
    case 'admin_revoke_invite': return { en: `Revoke invitation ${args.inviteId}?`, zh: `撤销邀请 ${args.inviteId}？`, detail };
    case 'admin_remove_member': return { en: `Remove member ${args.userId} from the team?`, zh: `将成员 ${args.userId} 移出团队？`, detail };
    case 'admin_set_budget': return { en: `Save this ${args.period} budget for ${args.scope}${args.subjectId ? ` ${args.subjectId}` : ''}?`,
      zh: `保存这条${args.period === 'day' ? '每日' : '每月'}预算（${args.scope}${args.subjectId ? ` ${args.subjectId}` : ''}）？`, detail };
    case 'admin_update_model': return { en: `Change model ${args.configId} from version ${args.baseVersion}?`, zh: `修改模型 ${args.configId}（基于版本 ${args.baseVersion}）？`, detail };
    case 'admin_delete_config': return { en: `Delete or withdraw ${args.configId} from the team?`, zh: `从团队删除或撤下 ${args.configId}？`, detail };
    case 'admin_recommend': return args.version === 0
      ? { en: `Clear the recommendation of ${args.configId}?`, zh: `取消对 ${args.configId} 的推荐？`, detail }
      : { en: `Recommend ${args.configId} at version ${args.version}?`, zh: `推荐 ${args.configId} 的版本 ${args.version}？`, detail };
    case 'admin_restore': return { en: `Restore history entry ${args.historyId} as a new version?`, zh: `将历史记录 ${args.historyId} 恢复为新版本？`, detail };
  }
}

export interface AdminCalls {
  /** A request to `teams/{teamId}{path}`; throws on a refusal, with the server's reason. */
  send(method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, params?: Record<string, string>, body?: unknown): Promise<unknown>;
  /**
   * Runs a change at most once per task, action and target (src/skill-receipts.ts), returning what its first run
   * reports. `preflight` reads before the change is claimed, so a refusal there leaves the change free to try again.
   */
  once(target: string, change: () => Promise<string>, preflight?: () => Promise<void>): Promise<string>;
  /** The invitation address a token makes, in the console. */
  inviteUrl(token: string): string;
}

const person = z.object({ name: z.string().nullish(), handle: z.string().nullish() }).passthrough();
const team = z.object({ role: z.enum(['admin', 'member']), members: z.array(z.object({
  userId: z.string(), handle: z.string(), name: z.string().nullish(), role: z.enum(['admin', 'member']) }).passthrough()) });
const config = z.object({ id: z.string(), kind: z.string(), name: z.string(), version: z.number(), modelId: z.string().optional(),
  data: z.record(z.string(), z.unknown()), recommendedVersion: z.number().optional(), assetOwnerId: z.string().optional() }).passthrough();
const provider = z.object({ id: z.string(), name: z.string(), baseUrl: z.string(), updatedAt: z.string() });

/** Runs one administrator action; `approved` is true only when the member approved these exact arguments. */
export async function adminAction(calls: AdminCalls, args: AdminArgs, approved: boolean): Promise<string> {
  if (isAdminChange(args.action) && !approved) throw new Error('approval_required');
  const get = (path: string, params: Record<string, string> = {}) => calls.send('GET', path, params);
  const defined = (values: Record<string, string | number | undefined>) =>
    Object.fromEntries(Object.entries(values).filter((entry): entry is [string, string | number] => entry[1] !== undefined).map(([k, v]) => [k, String(v)]));
  switch (args.action) {
    case 'admin_members': {
      // Never the members' addresses: the console shows those to the admin.
      const read = team.parse(await get(''));
      return JSON.stringify({ role: read.role, members: read.members.map(({ userId, handle, name, role }) => ({ userId, handle, name: name ?? null, role })) });
    }
    case 'admin_member_activity': return JSON.stringify(await get(`/members/${args.userId}/activity`, defined({ cursor: args.cursor })));
    case 'admin_join_requests': {
      const pending = z.array(z.object({ id: z.string(), status: z.string(), submittedAt: z.string(), applicant: person, inviter: person.nullable() }).passthrough())
        .parse(await get('/join-requests'));
      return JSON.stringify(pending.map(({ id, status, submittedAt, applicant, inviter }) => ({ id, status, submittedAt,
        applicant: { name: applicant.name ?? null, handle: applicant.handle ?? null }, inviter: inviter && { name: inviter.name ?? null, handle: inviter.handle ?? null } })));
    }
    case 'admin_invites': return JSON.stringify(await get('/invites'));
    case 'admin_usage': return JSON.stringify(await get('/usage/stats', defined({ since: args.since, until: args.until, userId: args.userId, configId: args.configId, timezone: args.timezone })));
    case 'admin_budgets': {
      const [budgets, notices] = await Promise.all([get('/budgets'), get('/budgets/notices')]);
      return JSON.stringify({ budgets, notices });
    }
    case 'admin_models': {
      const [configs, providers] = await Promise.all([get('/configs'), get('/providers')]);
      // A provider's address and name; its key never leaves the server.
      return JSON.stringify({ models: z.array(config).parse(configs).filter(c => c.kind === 'model')
        .map(({ id, name, version, modelId, data }) => ({ id, name, version, modelId, data })),
      providers: z.array(provider).parse(providers) });
    }
    case 'admin_catalogue': {
      const [configs, catalogue] = await Promise.all([get('/configs'), get('/catalogue')]);
      // How many members have each preset and plugin on a computer.
      const users = z.object({ users: z.record(z.string(), z.number()) }).passthrough().parse(catalogue).users;
      return JSON.stringify(z.array(config).parse(configs).filter(c => c.kind !== 'model').map(({ id, kind, name, version, recommendedVersion, assetOwnerId }) => ({
        id, kind, name, version, recommendedVersion: recommendedVersion ?? null, owner: assetOwnerId ?? null, members: users[id] ?? 0,
      })));
    }
    case 'admin_history': return JSON.stringify(await get('/history', defined({ configId: args.configId, offset: args.offset })));
    case 'admin_decide_join': return calls.once(args.requestId, async () => {
      await calls.send('POST', `/join-requests/${args.requestId}/${args.decision}`);
      return args.decision === 'approve' ? `Approved join request ${args.requestId}.` : `Rejected join request ${args.requestId}.`;
    });
    case 'admin_create_invite': return calls.once('invite', async () => {
      const invite = z.object({ id: z.string(), token: z.string().min(1), expiresAt: z.string() }).parse(await calls.send('POST', '/invites', {}, {}));
      return `Created invitation ${invite.id}, single use, until ${invite.expiresAt}: ${calls.inviteUrl(invite.token)}\n` +
        'Give this link to the person yourself; it is shown once. Whoever accepts it still waits for an administrator to approve.';
    });
    case 'admin_revoke_invite': return calls.once(args.inviteId, async () => {
      await calls.send('DELETE', `/invites/${args.inviteId}`);
      return `Revoked invitation ${args.inviteId}; an application made with it is rejected.`;
    });
    case 'admin_remove_member': return calls.once(args.userId, async () => {
      await calls.send('DELETE', `/members/${args.userId}`);
      return `Removed member ${args.userId} from the team.`;
    });
    case 'admin_set_budget': return calls.once(args.scope, async () => {
      const { action: _, ...policy } = args;
      // Token limits stay unset: a budget here limits points, as the console's form does by default.
      const saved = await calls.send('PUT', '/budgets', {}, { ...policy, input: null, output: null, total: null });
      return `Saved the budget: ${JSON.stringify(saved)}`;
    });
    case 'admin_update_model': {
      let current: z.infer<typeof config> | undefined;
      return calls.once(args.configId, async () => {
        if (!current) throw new Error('Model not read');
        const { action: _a, configId: _c, baseVersion: _b, name, ...data } = args;
        // The server refuses a version other than the one read here, so nothing changed since is overwritten.
        const saved = config.parse(await calls.send('PATCH', `/configs/${args.configId}`, {}, {
          kind: 'model', name: name ?? current.name, data: { ...current.data, ...data }, version: args.baseVersion }));
        return `Saved model ${saved.id} as version ${saved.version}.`;
      }, async () => {
        current = z.array(config).parse(await get('/configs')).find(c => c.id === args.configId);
        if (current?.kind !== 'model') throw new Error('not_found: no such model in this team');
        if (current.version !== args.baseVersion) throw new Error('version_conflict: read admin_models again');
      });
    }
    case 'admin_delete_config': return calls.once(args.configId, async () => {
      await calls.send('DELETE', `/configs/${args.configId}`);
      return `Deleted or withdrew ${args.configId}. Computers that installed a withdrawn item keep it until its member removes it.`;
    });
    case 'admin_recommend': return calls.once(args.configId, async () => {
      await calls.send('PUT', `/recommendations/${args.configId}`, {}, { version: args.version });
      return args.version === 0 ? `Cleared the recommendation of ${args.configId}.` : `Recommended ${args.configId} at version ${args.version}; nothing was installed.`;
    });
    case 'admin_restore': return calls.once(args.historyId, async () => {
      const saved = config.parse(await calls.send('POST', `/history/${args.historyId}/restore`, {}, { baseVersion: args.baseVersion, note: args.note }));
      return `Restored ${saved.id} as version ${saved.version}.`;
    });
  }
}
