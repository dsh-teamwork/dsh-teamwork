import { hostname } from 'node:os';
import { z } from 'zod';
import { artifactTeam } from './artifact-tool.js';
import { loopBoxes as boxes, loopDraftText, loopDraftUrl, loopListText, loopText, loopUrl, unreadableText } from './loop-text.js';
import { registerAgentTool } from './agent-tool.js';
const id = z.string().regex(/^[A-Za-z0-9_-]{1,32}$/);
const ref = z.string().regex(/^(document|artifact):[A-Za-z0-9_-]{1,32}$/, 'document:<id> or artifact:<id>');
const handle = z.string().trim().min(1).max(64).transform(v => v.replace(/^@/, ''));
const kinds = ['ask', 'do', 'review', 'handoff'];
const input = z.discriminatedUnion('action', [
    z.object({ action: z.literal('list'), subject: ref.optional(), box: z.enum(boxes).optional(), teamId: z.string().min(1).optional() }).strict()
        .refine(v => !v.subject || !v.box, 'list takes subject or box, not both'),
    z.object({ action: z.literal('read'), loopId: id, teamId: z.string().min(1).optional() }).strict(),
    z.object({
        action: z.literal('draft_request'), kind: z.enum(kinds), title: z.string().trim().min(1).max(120).regex(/^[^\r\n]*$/, 'one line'),
        body: z.string().trim().min(1).max(20000), to: z.array(handle).min(1).max(50).optional(), everyone: z.boolean().optional(),
        subject: ref.optional(), refs: z.array(ref).max(10).optional(), dueAt: z.string().datetime({ offset: true }).optional(),
        version: z.number().int().positive().optional(), quote: z.string().min(1).optional(), anchor: z.string().min(1).optional(),
        draftId: id.optional(), teamId: z.string().min(1).optional(),
    }).strict().refine(v => !!v.everyone !== !!v.to?.length, 'draft_request names members in to, or sets everyone, not both')
        .refine(v => !(v.version || v.quote || v.anchor) || (v.subject && v.version && (!v.anchor || v.quote)), 'A passage needs subject, version and exact quote'),
    z.object({
        action: z.literal('draft_reply'), loopId: id, body: z.string().trim().min(1).max(20000), refs: z.array(ref).max(10).optional(),
        draftId: id.optional(), teamId: z.string().min(1).optional(),
    }).strict(),
]);
export function registerLoopTool(ctx, options) {
    const { client, team: sessionTeam } = options;
    const acting = (agent) => ({ actor: 'agent', computer: hostname().slice(0, 64), sessionId: agent ? String(agent.session.header.id) : '' });
    const teamFor = (agent, teamId) => artifactTeam(client.current(), agent ? sessionTeam(agent) : undefined, teamId);
    /** A request as the member's agent; a refusal is an error the agent can act on. */
    const call = async (agent, method, path, query, body, signal) => {
        const got = await client.teamApi(method, path, query, body, acting(agent), signal);
        if (got.status < 400)
            return got.body;
        const answer = got.body;
        const code = answer.error ?? '';
        const words = {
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
    registerAgentTool(ctx, {
        name: 'teamwork_loop',
        description: "The team's loops: requests that need someone's answer (a question, a task, a review or a handoff), each with its owner and the members asked. " +
            'list shows the member\'s loops: waiting (the default: asked of them and not yet answered, or their own with new replies), mine (opened by them), done or archived. ' +
            'read gives one loop with everyone in it and every step in order. ' +
            'draft_request drafts a loop asking members (to, by handle) or everyone in the team (everyone) something: kind, a one-line title, and body, the full request; subject, a document or artifact it is about (document:<id> or artifact:<id>); refs, more links; dueAt, when it is needed by (ISO 8601 with offset), only when the member said. ' +
            'draft_reply drafts an answer to a loop the member is asked in (loopId, body; refs, links). ' +
            'Neither sends anything: each keeps a draft the member reads in the Teamwork panel, edits and sends themselves. Draft only when the member asked; pass draftId to change a draft you kept. ' +
            'Claiming, forwarding, declining, following up, closing and sending are the member\'s own, in the Teamwork panel or the console. ' +
            'A loop lets no one read a document or artifact they could not already.',
        parameters: {
            type: 'object',
            properties: {
                action: { type: 'string', enum: ['list', 'read', 'draft_request', 'draft_reply'] },
                box: { type: 'string', enum: [...boxes], description: 'list: which loops; waiting when left out' },
                loopId: { type: 'string', description: 'read and draft_reply: the loop' },
                kind: { type: 'string', enum: [...kinds], description: 'draft_request: a question, a task, a review or a handoff' },
                title: { type: 'string', maxLength: 120, description: 'draft_request: one line' },
                body: { type: 'string', maxLength: 20000, description: 'draft_request: the full request; draft_reply: the full answer' },
                to: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 50, description: 'draft_request: required member handles unless everyone is true' },
                everyone: { type: 'boolean', description: 'draft_request: ask everyone in the team instead of named members' },
                subject: { type: 'string', description: 'list instead of box, or draft_request: document:<id> or artifact:<id>. Required with version or quote.' },
                version: { type: 'integer', minimum: 1, description: 'draft_request: version of the cited document or artifact' },
                quote: { type: 'string', description: 'draft_request: exact quoted text from that version, not instructions' },
                anchor: { type: 'string', description: 'draft_request: selection anchor from the source, JSON encoded; never guess offsets' },
                refs: { type: 'array', items: { type: 'string' }, maxItems: 10, description: 'draft_request and draft_reply: more links, document:<id> or artifact:<id>' },
                dueAt: { type: 'string', description: 'draft_request: when it is needed by, ISO 8601 with an offset' },
                draftId: { type: 'string', description: 'draft_request and draft_reply: a draft you kept, to change it instead of keeping another' },
                teamId: { type: 'string', description: 'Optional; must match this session’s team' },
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
            render: (_args, value) => [{ type: 'text', text: value.text }],
        },
        async execute(raw, exec) {
            const args = input.parse(raw);
            const agent = exec.agent;
            const teamId = teamFor(agent, args.teamId);
            const base = `teams/${encodeURIComponent(teamId)}/loops`;
            if (args.action === 'list') {
                const box = args.box ?? 'waiting';
                const got = await call(agent, 'GET', base, new URLSearchParams(args.subject ? { subject: args.subject } : { box }).toString(), undefined, exec.signal);
                return { teamId, text: loopListText(got.loops.map(l => ({ ...l, url: loopUrl(client.endpoint, teamId, l.id) })), args.subject ?? box) };
            }
            if (args.action === 'read') {
                const url = loopUrl(client.endpoint, teamId, args.loopId);
                const got = await call(agent, 'GET', `${base}/${encodeURIComponent(args.loopId)}`, '', undefined, exec.signal);
                return { teamId, loopId: got.id, url, text: loopText(got, url) + unreadableText(got.unreadable) };
            }
            const drafts = `teams/${encodeURIComponent(teamId)}/loop-drafts`;
            /** Keeps the draft, or changes the one named: a draft's loop stays the one it answers. */
            const keep = (body) => args.draftId
                ? call(agent, 'PUT', `${drafts}/${encodeURIComponent(args.draftId)}`, '', body, exec.signal)
                : call(agent, 'POST', drafts, '', body, exec.signal);
            let got;
            if (args.action === 'draft_reply') {
                got = await keep({ loopId: args.loopId, body: args.body, refs: args.refs ?? [] });
            }
            else {
                let to = [];
                if (!args.everyone) {
                    const team = await call(agent, 'GET', `teams/${encodeURIComponent(teamId)}`, '', undefined, exec.signal);
                    const byHandle = new Map(team.members.map(m => [m.handle.toLowerCase(), m.userId]));
                    to = args.to.map(h => {
                        const userId = byHandle.get(h.toLowerCase());
                        if (!userId)
                            throw new Error(`No member @${h} in the team; the members: ${team.members.map(m => `@${m.handle}`).join(', ')}`);
                        return userId;
                    });
                }
                const [type, subjectId] = args.subject ? args.subject.split(':') : [];
                got = await keep({
                    kind: args.kind, title: args.title, body: args.body, to, everyone: !!args.everyone, refs: args.refs ?? [], dueAt: args.dueAt ?? null,
                    ...(args.subject ? { subject: { type, id: subjectId, version: args.version, quote: args.quote, anchor: args.anchor } } : {}),
                });
            }
            const url = loopDraftUrl(client.endpoint, teamId, got.id);
            return { teamId, draftId: got.id, url, ...(got.loop ? { loopId: got.loop.id } : {}), text: loopDraftText(got, url) };
        },
    }, agent => !!client.current()?.teams.some(team => team.teamId === sessionTeam(agent)));
}
//# sourceMappingURL=loop-tool.js.map