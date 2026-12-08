/**
 * `teamwork_loop`: the agent's part in a team's loops, requests that need someone's answer (docs/tech/loops.md and ADR
 * 0093 in the platform repository). It lists the member's loops, reads one, opens one and replies in one; every other
 * step (claiming, forwarding, declining, following up, closing) is the member's own, in the panel or the console, and
 * the server refuses it from an agent (`loop_needs_person`). Opening and replying reach other people, so each waits
 * for the member to approve the full text in DSH whatever any other policy allows (`loopNeedsApproval`); a refusal
 * stands. Each is recorded as the member's agent's, from which computer and session (platform ADR 0090).
 */
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import { hostname } from 'node:os';
import { z } from 'zod';
import type { TeamworkClient } from './client.js';
import { artifactTeam } from './artifact-tool.js';
import type { PresetContext } from './preset-context.js';

const id = z.string().regex(/^[A-Za-z0-9_-]{1,32}$/);
const ref = z.string().regex(/^(document|artifact):[A-Za-z0-9_-]{1,32}$/, 'document:<id> or artifact:<id>');
const handle = z.string().trim().min(1).max(64).transform(v => v.replace(/^@/, ''));
const kinds = ['ask', 'do', 'review', 'handoff'] as const;
const boxes = ['waiting', 'mine', 'done', 'all'] as const;

const input = z.discriminatedUnion('action', [
  z.object({ action: z.literal('list'), box: z.enum(boxes).default('waiting'), teamId: z.string().min(1).optional() }).strict(),
  z.object({ action: z.literal('read'), loopId: id, teamId: z.string().min(1).optional() }).strict(),
  z.object({
    action: z.literal('open'), kind: z.enum(kinds), title: z.string().trim().min(1).max(120).regex(/^[^\r\n]*$/, 'one line'),
    body: z.string().trim().min(1).max(20000), to: z.array(handle).min(1).max(50).optional(), everyone: z.boolean().optional(),
    subject: ref.optional(), refs: z.array(ref).max(10).optional(), teamId: z.string().min(1).optional(),
  }).strict().refine(v => !!v.everyone !== !!v.to?.length, 'open names members in to, or sets everyone, not both'),
  z.object({ action: z.literal('reply'), loopId: id, body: z.string().trim().min(1).max(20000), refs: z.array(ref).max(10).optional(), teamId: z.string().min(1).optional() }).strict(),
]);
export type LoopInput = z.infer<typeof input>;

type Person = { id: string; name: string | null; handle: string };
type Summary = {
  id: string; kind: string; title: string; audience: string; state: string; owner: Person; role: string | null; myState: string | null;
  progress: { replied: number; total: number }; updatedAt: string;
};
type Detail = Summary & {
  participants: { person: Person; role: string; state: string }[];
  events: { type: string; by: Person; body: string; to: Person | null; refs: string[]; actor: string; createdAt: string }[];
  unreadable: { ref: string; people: Person[] }[] | null;
};

const who = (p: Person) => p.name ? `${p.name} (@${p.handle})` : `@${p.handle}`;

/** Whether a call waits for the member's approval: opening a loop and replying in one, each of which others read. */
export function loopNeedsApproval(raw: unknown): Extract<LoopInput, { action: 'open' | 'reply' }> | null {
  const v = input.safeParse(raw);
  if (!v.success || (v.data.action !== 'open' && v.data.action !== 'reply')) return null;
  return v.data;
}

/** The words of the approval DSH shows the member, in English and Chinese, with the full text that would be sent. */
export function loopApprovalText(ask: NonNullable<ReturnType<typeof loopNeedsApproval>>, title: string) {
  const links = ask.refs?.length || (ask.action === 'open' && ask.subject)
    ? { en: `\n\nLinks: ${[...(ask.action === 'open' && ask.subject ? [ask.subject] : []), ...(ask.refs ?? [])].join(', ')}. A loop lets no one read what they could not already.`,
        zh: `\n\n链接：${[...(ask.action === 'open' && ask.subject ? [ask.subject] : []), ...(ask.refs ?? [])].join('、')}。协作事项不会让任何人读到原本读不到的内容。` }
    : { en: '', zh: '' };
  if (ask.action === 'reply') return {
    en: `Let the agent reply in the loop "${title}"? Everyone in the loop reads:\n\n${ask.body}${links.en}`,
    'zh-CN': `允许智能体在协作事项“${title}”里回复？事项里的每个人都会看到：\n\n${ask.body}${links.zh}`,
  };
  const kind = { ask: ['a question', '提问'], do: ['a task', '任务'], review: ['a review', '审阅'], handoff: ['a handoff', '交接'] }[ask.kind];
  const whom = ask.everyone ? { en: 'everyone in the team', zh: '全队' } : { en: ask.to!.map(h => `@${h}`).join(', '), zh: ask.to!.map(h => `@${h}`).join('、') };
  return {
    en: `Let the agent open ${kind[0]} "${ask.title}" for ${whom.en}? They read:\n\n${ask.body}${links.en}`,
    'zh-CN': `允许智能体向${whom.zh}发起${kind[1]}“${ask.title}”？他们会看到：\n\n${ask.body}${links.zh}`,
  };
}

/** Where a member opens a loop in the console. */
export function loopUrl(server: string, teamId: string, loopId: string) {
  return `${server}/teams/${encodeURIComponent(teamId)}/loops/${encodeURIComponent(loopId)}`;
}

/** A list as the agent reads it: one line a loop, with what the member is in it and what it waits for. */
export function loopListText(loops: Summary[], box: string) {
  if (!loops.length) return box === 'waiting' ? 'Nothing waits for the member.' : 'No loops.';
  return loops.map(l => `- loop ${l.id}: ${l.kind} "${l.title}" from ${who(l.owner)}, ${l.state}` +
    `${l.role ? `; the member is its ${l.role}${l.myState && l.role !== 'owner' ? ` (${l.myState})` : ''}` : ''}; ${l.progress.replied} of ${l.progress.total} replied`).join('\n');
}

/** A loop as the agent reads it: who is in it, and every step in order with its full text. */
export function loopText(l: Detail, url: string) {
  const lines = [
    `Loop ${l.id}: ${l.kind} "${l.title}" from ${who(l.owner)}, ${l.state}, ${l.audience === 'everyone' ? 'to everyone in the team' : 'to named members'}; ${l.progress.replied} of ${l.progress.total} replied. ${url}`,
    `People: ${l.participants.map(p => `${who(p.person)} ${p.role}${p.role === 'owner' ? '' : ` (${p.state})`}`).join('; ')}`,
    '',
    ...l.events.map(e => `[${e.createdAt}] ${who(e.by)}${e.actor === 'agent' ? "'s agent" : ''} ${e.type}${e.to ? ` to ${who(e.to)}` : ''}` +
      `${e.refs.length ? ` (links: ${e.refs.join(', ')})` : ''}${e.body ? `:\n${e.body}` : ''}`),
  ];
  return lines.join('\n');
}

function unreadableText(list: Detail['unreadable']) {
  if (!list?.length) return '';
  return ` Some people in it cannot read a link, and the loop does not let them: ${list.map(u => `${u.ref} (${u.people.map(who).join(', ')})`).join('; ')}. Tell the member, who may share it with them.`;
}

export interface LoopToolOptions {
  client: TeamworkClient;
  preset: (agent: Agent) => PresetContext | undefined;
}

export function registerLoopTool(ctx: Context, options: LoopToolOptions) {
  const { client, preset } = options;
  const acting = (agent: Agent | undefined) => ({ actor: 'agent' as const, computer: hostname().slice(0, 64), sessionId: agent ? String(agent.session.header.id) : '' });
  const teamFor = (agent: Agent | undefined, teamId: string | undefined) => artifactTeam(client.current(), agent ? preset(agent)?.teamId : undefined, teamId);
  /** A request as the member's agent; a refusal is an error the agent can act on. */
  const call = async <T>(agent: Agent | undefined, method: 'GET' | 'POST', path: string, query: string, body: unknown, signal: AbortSignal | undefined): Promise<T> => {
    const got = await client.teamApi(method, path, query, body, acting(agent), signal);
    if (got.status < 400) return got.body as T;
    const answer = got.body as { error?: string; issues?: { message: string }[] };
    const code = answer.error ?? '';
    const words: Record<string, string> = {
      loop_not_found: 'That loop is not one the member is in or may see in this team',
      loop_not_participant: 'The member is not asked in that loop, so their agent cannot reply in it',
      loop_state_changed: 'The loop is closed, or the member has already answered or declined it',
      loop_needs_person: 'Only the member can do that, in the panel or the console',
      loop_rate_limited: 'The member has opened 50 loops in the last hour; wait before opening another',
    };
    const issues = (answer.issues ?? []).map(i => i.message).join('; ');
    throw new Error(`Not done: ${words[code] ?? `the server refused (${got.status}${code ? ` ${code}` : ''})${issues ? `: ${issues}` : ''}`}`);
  };

  ctx.on('tools/pre-execute', async (exec, next) => {
    if (exec.name !== 'teamwork_loop') return next();
    const ask = loopNeedsApproval(exec.arguments);
    const policy = await next();
    if (!ask || policy.kind === 'deny' || policy.kind === 'cancel') return policy;
    let title = ask.action === 'open' ? ask.title : ask.loopId;
    if (ask.action === 'reply') try {
      const teamId = teamFor(exec.agent, ask.teamId);
      const got = await client.teamApi('GET', `teams/${encodeURIComponent(teamId)}/loops/${encodeURIComponent(ask.loopId)}`, '', undefined, { actor: 'agent' }, exec.signal);
      if (got.status === 200 && typeof (got.body as { title?: unknown }).title === 'string') title = (got.body as { title: string }).title;
    } catch { /* the approval names the loop by its id */ }
    const words = loopApprovalText(ask, title);
    return { kind: 'ask' as const, reason: words.en, displayReason: words };
  });

  ctx.effect(() =>
    ctx.tools.register({
      name: 'teamwork_loop',
      description:
        "The team's loops: requests that need someone's answer (a question, a task, a review or a handoff), each with its owner and the members asked. " +
        'list shows the member\'s loops: waiting (the default: asked of them and not yet answered, or their own with new replies), mine (opened by them), done or all. ' +
        'read gives one loop with everyone in it and every step in order. ' +
        'open asks members (to, by handle) or everyone in the team (everyone) something: kind, a one-line title, and body, the full request; subject, a document or artifact it is about (document:<id> or artifact:<id>), and refs, more links. ' +
        'reply answers a loop the member is asked in (loopId, body; refs, links). ' +
        'Opening and replying wait for the member to approve the full text; open or reply only when the member asked, and draft the text with them first. ' +
        'Claiming, forwarding, declining, following up and closing are the member\'s own, in the Teamwork panel or the console. ' +
        'A loop lets no one read a document or artifact they could not already.',
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['list', 'read', 'open', 'reply'] },
          box: { type: 'string', enum: [...boxes], description: 'list: which loops; waiting when left out' },
          loopId: { type: 'string', description: 'read and reply: the loop' },
          kind: { type: 'string', enum: [...kinds], description: 'open: a question, a task, a review or a handoff' },
          title: { type: 'string', maxLength: 120, description: 'open: one line' },
          body: { type: 'string', maxLength: 20000, description: 'open: the full request; reply: the full answer' },
          to: { type: 'array', items: { type: 'string' }, maxItems: 50, description: 'open: the members asked, by handle' },
          everyone: { type: 'boolean', description: 'open: ask everyone in the team instead of named members' },
          subject: { type: 'string', description: 'open: document:<id> or artifact:<id> the loop is about' },
          refs: { type: 'array', items: { type: 'string' }, maxItems: 10, description: 'open and reply: more links, document:<id> or artifact:<id>' },
          teamId: { type: 'string', description: "Only when asked to choose: one of the member's teams" },
        },
        required: ['action'],
        additionalProperties: false,
      },
      output: {
        schema: {
          type: 'object',
          properties: { teamId: { type: 'string' }, text: { type: 'string' }, loopId: { type: 'string' }, url: { type: 'string' } },
          required: ['teamId', 'text'],
          additionalProperties: false,
        },
        render: (_args, value) => [{ type: 'text', text: (value as { text: string }).text }],
      },
      async execute(raw, exec) {
        const args = input.parse(raw);
        const agent = exec.agent;
        const teamId = teamFor(agent, args.teamId);
        const base = `teams/${encodeURIComponent(teamId)}/loops`;
        if (args.action === 'list') {
          const got = await call<{ loops: Summary[] }>(agent, 'GET', base, new URLSearchParams({ box: args.box }).toString(), undefined, exec.signal);
          return { teamId, text: loopListText(got.loops, args.box) };
        }
        if (args.action === 'read') {
          const url = loopUrl(client.endpoint, teamId, args.loopId);
          const got = await call<Detail>(agent, 'GET', `${base}/${encodeURIComponent(args.loopId)}`, '', undefined, exec.signal);
          return { teamId, loopId: got.id, url, text: loopText(got, url) + unreadableText(got.unreadable) };
        }
        if (args.action === 'reply') {
          const got = await call<Detail>(agent, 'POST', `${base}/${encodeURIComponent(args.loopId)}/reply`, '', { body: args.body, refs: args.refs ?? [] }, exec.signal);
          const url = loopUrl(client.endpoint, teamId, got.id);
          return { teamId, loopId: got.id, url, text: `Replied in loop ${got.id} "${got.title}"; ${who(got.owner)} sees it in their waiting list. ${url}${unreadableText(got.unreadable)}` };
        }
        let to: string[] = [];
        if (!args.everyone) {
          const team = await call<{ members: { userId: string; handle: string }[] }>(agent, 'GET', `teams/${encodeURIComponent(teamId)}`, '', undefined, exec.signal);
          const byHandle = new Map(team.members.map(m => [m.handle.toLowerCase(), m.userId]));
          to = args.to!.map(h => {
            const userId = byHandle.get(h.toLowerCase());
            if (!userId) throw new Error(`No member @${h} in the team; the members: ${team.members.map(m => `@${m.handle}`).join(', ')}`);
            return userId;
          });
        }
        const [type, subjectId] = args.subject ? args.subject.split(':') : [];
        const got = await call<Detail>(agent, 'POST', base, '', {
          kind: args.kind, title: args.title, body: args.body, to, everyone: !!args.everyone, refs: args.refs ?? [],
          ...(args.subject ? { subject: { type, id: subjectId } } : {}),
        }, exec.signal);
        const url = loopUrl(client.endpoint, teamId, got.id);
        return { teamId, loopId: got.id, url, text: `Opened loop ${got.id} "${got.title}"; it is in the waiting list of everyone asked. Give the member its link: ${url}.${unreadableText(got.unreadable)}` };
      },
    }),
  );
}
