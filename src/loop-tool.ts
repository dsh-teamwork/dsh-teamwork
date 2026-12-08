/**
 * `teamwork_loop`: the agent's part in a team's loops, requests that need someone's answer (docs/tech/loops.md and ADR
 * 0094 in the platform repository). It lists the member's loops, reads one, and keeps a draft of a loop to open or of
 * a reply. A draft reaches nobody: the member reads it in the Teamwork panel or the console, changes what they like,
 * and sends it or throws it away, and the server refuses every step from an agent (`loop_needs_person`). So drafting
 * needs no approval, and the panel shows a new draft at once. A draft records the agent, its computer and its
 * session, which the loop keeps once it is sent (platform ADR 0090).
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
    subject: ref.optional(), refs: z.array(ref).max(10).optional(), dueAt: z.string().datetime({ offset: true }).optional(),
    draftId: id.optional(), teamId: z.string().min(1).optional(),
  }).strict().refine(v => !!v.everyone !== !!v.to?.length, 'open names members in to, or sets everyone, not both'),
  z.object({
    action: z.literal('reply'), loopId: id, body: z.string().trim().min(1).max(20000), refs: z.array(ref).max(10).optional(),
    draftId: id.optional(), teamId: z.string().min(1).optional(),
  }).strict(),
]);
export type LoopInput = z.infer<typeof input>;

type Person = { id: string; name: string | null; handle: string };
type Summary = {
  id: string; kind: string; title: string; audience: string; state: string; owner: Person; role: string | null; myState: string | null;
  dueAt: string | null; brief: string | null; progress: { replied: number; total: number }; updatedAt: string;
};
type Detail = Summary & {
  participants: { person: Person; role: string; state: string }[];
  events: { type: string; by: Person; body: string; to: Person | null; refs: string[]; actor: string; createdAt: string }[];
  unreadable: { ref: string; people: Person[] }[] | null;
};
type Draft = { id: string; loop: Summary | null; title: string; to: Person[]; everyone: boolean; unreadable: { ref: string; people: Person[] }[] };

const who = (p: Person) => p.name ? `${p.name} (@${p.handle})` : `@${p.handle}`;

/** Where a member opens a loop in the console. */
export function loopUrl(server: string, teamId: string, loopId: string) {
  return `${server}/teams/${encodeURIComponent(teamId)}/loops/${encodeURIComponent(loopId)}`;
}

/** Where a member reads and sends a draft in the console. */
export function loopDraftUrl(server: string, teamId: string, draftId: string) {
  return `${server}/teams/${encodeURIComponent(teamId)}/loops/drafts/${encodeURIComponent(draftId)}`;
}

/** What the agent is told once a draft is kept: that nothing was sent, and where the member sends it. */
export function loopDraftText(d: Draft, url: string) {
  const what = d.loop ? `a reply to loop ${d.loop.id} "${d.loop.title}"` : `a loop "${d.title}" to ${d.everyone ? 'everyone in the team' : d.to.map(who).join(', ')}`;
  return `Kept draft ${d.id}: ${what}. Nothing was sent: the member reads it in the Teamwork panel, changes what they like and sends it, ` +
    `or throws it away. Tell them it is waiting there (${url}); to change it, draft again with draftId ${d.id}.${unreadableText(d.unreadable)}`;
}

/** A list as the agent reads it: one line a loop, with what the member is in it and what it waits for. */
export function loopListText(loops: Summary[], box: string) {
  if (!loops.length) return box === 'waiting' ? 'Nothing waits for the member.' : 'No loops.';
  return loops.map(l => `- loop ${l.id}: ${l.kind} "${l.title}" from ${who(l.owner)}, ${l.state}` +
    `${l.role ? `; the member is its ${l.role}${l.myState && l.role !== 'owner' ? ` (${l.myState})` : ''}` : ''}; ${l.progress.replied} of ${l.progress.total} replied` +
    `${l.dueAt ? `; due ${l.dueAt}` : ''}`).join('\n');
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

function unreadableText(list: Draft['unreadable'] | null) {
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
  const call = async <T>(agent: Agent | undefined, method: 'GET' | 'POST' | 'PUT', path: string, query: string, body: unknown, signal: AbortSignal | undefined): Promise<T> => {
    const got = await client.teamApi(method, path, query, body, acting(agent), signal);
    if (got.status < 400) return got.body as T;
    const answer = got.body as { error?: string; issues?: { message: string }[] };
    const code = answer.error ?? '';
    const words: Record<string, string> = {
      loop_not_found: 'That loop is not one the member is in or may see in this team',
      loop_not_participant: 'The member is not asked in that loop, so their agent cannot draft a reply to it',
      loop_draft_not_found: 'That draft is not one of the member\'s; it may have been sent or thrown away',
      loop_drafts_full: 'The member has 50 drafts waiting; ask them to send or throw some away first',
      loop_state_changed: 'The loop is closed, or the member has already answered or declined it',
      loop_needs_person: 'Only the member can do that, in the panel or the console',
      loop_rate_limited: 'The member has opened 50 loops in the last hour; wait before opening another',
    };
    const issues = (answer.issues ?? []).map(i => i.message).join('; ');
    throw new Error(`Not done: ${words[code] ?? `the server refused (${got.status}${code ? ` ${code}` : ''})${issues ? `: ${issues}` : ''}`}`);
  };

  ctx.effect(() =>
    ctx.tools.register({
      name: 'teamwork_loop',
      description:
        "The team's loops: requests that need someone's answer (a question, a task, a review or a handoff), each with its owner and the members asked. " +
        'list shows the member\'s loops: waiting (the default: asked of them and not yet answered, or their own with new replies), mine (opened by them), done or all. ' +
        'read gives one loop with everyone in it and every step in order. ' +
        'open drafts a loop asking members (to, by handle) or everyone in the team (everyone) something: kind, a one-line title, and body, the full request; subject, a document or artifact it is about (document:<id> or artifact:<id>); refs, more links; dueAt, when it is needed by (ISO 8601 with offset), only when the member said. ' +
        'reply drafts an answer to a loop the member is asked in (loopId, body; refs, links). ' +
        'Neither sends anything: each keeps a draft the member reads in the Teamwork panel, edits and sends themselves. Draft only when the member asked; pass draftId to change a draft you kept. ' +
        'Claiming, forwarding, declining, following up, closing and sending are the member\'s own, in the Teamwork panel or the console. ' +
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
          dueAt: { type: 'string', description: 'open: when it is needed by, ISO 8601 with an offset' },
          draftId: { type: 'string', description: 'open and reply: a draft you kept, to change it instead of keeping another' },
          teamId: { type: 'string', description: "Only when asked to choose: one of the member's teams" },
        },
        required: ['action'],
        additionalProperties: false,
      },
      output: {
        schema: {
          type: 'object',
          properties: { teamId: { type: 'string' }, text: { type: 'string' }, loopId: { type: 'string' }, draftId: { type: 'string' }, url: { type: 'string' } },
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
        const drafts = `teams/${encodeURIComponent(teamId)}/loop-drafts`;
        /** Keeps the draft, or changes the one named: a draft's loop stays the one it answers. */
        const keep = (body: Record<string, unknown>) => args.draftId
          ? call<Draft>(agent, 'PUT', `${drafts}/${encodeURIComponent(args.draftId)}`, '', body, exec.signal)
          : call<Draft>(agent, 'POST', drafts, '', body, exec.signal);
        let got: Draft;
        if (args.action === 'reply') {
          got = await keep({ loopId: args.loopId, body: args.body, refs: args.refs ?? [] });
        } else {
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
          got = await keep({
            kind: args.kind, title: args.title, body: args.body, to, everyone: !!args.everyone, refs: args.refs ?? [], dueAt: args.dueAt ?? null,
            ...(args.subject ? { subject: { type, id: subjectId } } : {}),
          });
        }
        const url = loopDraftUrl(client.endpoint, teamId, got.id);
        return { teamId, draftId: got.id, url, ...(got.loop ? { loopId: got.loop.id } : {}), text: loopDraftText(got, url) };
      },
    }),
  );
}
