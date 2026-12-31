import { artifactCitation, documentCitation, documentReferences } from './citations.js';
import { hostname } from 'node:os';
import { z } from 'zod';
import { artifactFiles } from './artifact-tool.js';
import { guides, teamworkGuide } from './bundled-skills.js';
import { artifactUrl, knowledgeDocumentUrl, knowledgeProposalUrl, knowledgeSpaceUrl } from './console-links.js';
import { folderName, folderNameField } from './knowledge-text.js';
import { newDocumentText, proposalText, teamStatus } from './knowledge-tool.js';
import { loopBoxes, loopDraftUrl, loopListText, loopText, loopUrl, unreadableText } from './loop-text.js';
import { adminAction, adminActions, adminParameters, adminSchemas, isAdminAction, isAdminArgs } from './skill-admin.js';
import { skillPayloadHash } from './skill-receipts.js';
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,32}$/);
const title = z.string().trim().min(1).max(120).regex(/^[^\r\n]+$/);
const query = z.string().trim().min(1).max(100);
const note = z.string().trim().min(1).max(200);
const body = z.string().trim().min(1).max(20000);
const refs = z.array(z.string().regex(/^(document|artifact):[A-Za-z0-9_-]{1,32}$/)).max(10).default([]);
export const knowledgeCreation = z.strictObject({ action: z.literal('knowledge_create'), spaceId: id, title, content: z.string().min(1).max(1 << 20),
    note, folders: z.array(folderName).max(32).default([]) });
const argsSchema = z.discriminatedUnion('action', [
    z.strictObject({ action: z.literal('team_status') }),
    z.strictObject({ action: z.literal('guide'), guide: z.enum(guides) }),
    z.strictObject({ action: z.literal('team_members'), query: query.optional() }),
    z.strictObject({ action: z.literal('knowledge_tree') }),
    z.strictObject({ action: z.literal('knowledge_search'), query, before: z.string().min(1).max(64).optional() }),
    z.strictObject({ action: z.literal('knowledge_read'), documentId: id, version: z.number().int().positive().safe().optional() }),
    z.strictObject({ action: z.literal('knowledge_update'), documentId: id, baseVersion: z.number().int().positive().safe(),
        content: z.string().min(1).max(1 << 20), note }),
    knowledgeCreation,
    z.strictObject({ action: z.literal('artifact_list'), list: z.enum(['mine', 'shared']).default('mine'),
        before: z.string().min(1).max(100).optional(), query: query.optional() }),
    z.strictObject({ action: z.literal('artifact_create'), title, kind: z.enum(['html', 'svg']), content: z.string().min(1).max(32 << 20), note }),
    z.strictObject({ action: z.literal('loop_list'), box: z.enum(loopBoxes).default('waiting') }),
    z.strictObject({ action: z.literal('loop_read'), loopId: id }),
    z.strictObject({ action: z.literal('loop_draft_request'), title, body, kind: z.enum(['ask', 'do', 'review', 'handoff']),
        to: z.array(z.string().trim().min(1).max(64)).min(1).max(50), refs }),
    z.strictObject({ action: z.literal('loop_draft_reply'), loopId: id, body, refs }),
    ...adminSchemas,
]);
const memberActions = argsSchema.options.map(option => option.shape.action.value).filter(action => !isAdminAction(action));
/** The team's role for this member, as the signed-in snapshot reads it; the server still decides every request. */
export const isTeamAdmin = (client, teamId) => client.current()?.teams.find(team => team.teamId === teamId)?.role === 'admin';
// A flat parameter list for providers without discriminated unions. Execution is strict per action above.
// An administrator's list adds the admin_ actions and their fields; a member never sees them.
export const skillActionParameters = (admin) => ({
    type: 'object',
    properties: {
        action: { type: 'string', enum: admin ? [...memberActions, ...adminActions] : memberActions,
            description: 'Read only unless explicitly asked to create, edit, publish or draft. One write per action and target per task. Knowledge writes and admin_ changes require the member\'s approval. No sharing or sending.' },
        guide: { type: 'string', enum: [...guides], description: 'For action guide: live-pages for dashboards or data updates, research for sourced reports, slides for decks. Load only the methods needed.' },
        query: { type: 'string', minLength: 1, maxLength: 100, description: 'Required for knowledge_search; optional member or artifact title filter.' },
        documentId: { type: 'string', description: 'knowledge_read and knowledge_update' },
        baseVersion: { type: 'integer', minimum: 1, description: 'knowledge_update: version from knowledge_read; submit complete replacement Markdown in content.' },
        spaceId: { type: 'string', description: 'knowledge_create: choose from knowledge_tree' },
        folders: { type: 'array', maxItems: 32, items: folderNameField, description: 'knowledge_create: existing folder names, root first' },
        title: { type: 'string', maxLength: 120, description: 'knowledge_create, artifact_create, loop_draft_request' },
        content: { type: 'string', minLength: 1, description: 'knowledge_create and knowledge_update: full Markdown; artifact_create: complete inline HTML or SVG (private to its author).' },
        note: { type: 'string', maxLength: 200, description: 'Required for knowledge_create, knowledge_update and artifact_create.' },
        list: { type: 'string', enum: ['mine', 'shared'], description: 'artifact_list defaults to mine; query shared separately.' },
        before: { type: 'string', description: 'artifact_list and knowledge_search: repeat the same list and query with next as before until next is null.' },
        kind: { type: 'string', enum: ['html', 'svg', 'ask', 'do', 'review', 'handoff'], description: 'artifact_create: html/svg; loop_draft_request: ask/do/review/handoff' },
        box: { type: 'string', enum: [...loopBoxes], description: 'loop_list defaults to waiting' },
        loopId: { type: 'string', description: 'loop_read and loop_draft_reply' },
        body: { type: 'string', maxLength: 20000, description: 'loop_draft_request or loop_draft_reply: unsent draft text' },
        to: { type: 'array', minItems: 1, maxItems: 50, items: { type: 'string' }, description: 'loop_draft_request: exact handles from team_members' },
        refs: { type: 'array', maxItems: 10, items: { type: 'string' }, description: 'loop_draft_request or loop_draft_reply: document:<id> or artifact:<id>, does not grant access' },
        ...(admin ? adminParameters : {}),
        version: { type: 'integer', minimum: 1, description: 'knowledge_read: cited version (1 or higher), otherwise latest.' + (admin ? ` ${adminParameters.version.description}` : '') },
    },
    required: ['action'], additionalProperties: false,
});
const memberList = z.object({ members: z.array(z.object({ userId: id, handle: z.string(), name: z.string().nullish() })) });
const spaces = z.object({ spaces: z.array(z.object({ id, name: z.string(), description: z.string(), canManage: z.boolean(), canEdit: z.boolean() })) });
const docs = z.object({ total: z.number().int().nonnegative(), next: z.string().nullable(), results: z.array(z.object({
        id, title: z.string(), version: z.number(), snippet: z.string().nullish(), heading: z.string().nullish(), spaceId: id.optional(), updatedAt: z.string().optional(),
    })) });
const document = z.object({ id, title: z.string(), version: z.number(), text: z.string(), currentVersion: z.number().optional(),
    archived: z.boolean().optional(), canEdit: z.boolean().optional(), spaceId: id.optional(), updatedAt: z.string().optional() });
const artifacts = z.object({ artifacts: z.array(z.object({ id, title: z.string(), currentVersion: z.number(),
        kind: z.string(), sharing: z.string() })), next: z.string().nullish() });
export async function skillAction(ctx, input) {
    const { client, teamId, accountId, requestId, agent } = ctx;
    const sessionId = String(agent.session.header.id);
    const check = () => {
        if (!ctx.valid() || !accountId || !requestId || !sessionId || !client.authenticated() ||
            !client.current()?.teams.some(t => t.teamId === teamId))
            throw new Error('Teamwork task expired or team unavailable');
    };
    check();
    const parsed = argsSchema.safeParse(input);
    if (!parsed.success)
        throw new Error('Invalid or unsupported Teamwork action or fields');
    const args = parsed.data;
    const origin = { computer: hostname().slice(0, 64), sessionId: ctx.isolatedOrigin ?? sessionId };
    const base = `teams/${encodeURIComponent(id.parse(teamId))}`;
    const endpoint = client.endpoint;
    const timeout = AbortSignal.timeout(60_000);
    const signal = ctx.signal ? AbortSignal.any([timeout, ctx.signal]) : timeout;
    // Only literal routes and validated single-segment IDs reach this function. Never impersonate a person.
    const send = async (method, path, params = {}, draft) => {
        check();
        const res = await client.teamApi(method, base + path, new URLSearchParams(params).toString(), draft, { actor: 'agent', ...origin }, signal);
        check();
        if (res.status < 200 || res.status >= 300) {
            const code = res.body?.error;
            throw new Error(`Teamwork request refused (${res.status}${typeof code === 'string' ? ` ${code.slice(0, 64)}` : ''})`);
        }
        return res.body;
    };
    const call = (path, params = {}, draft) => send(draft === undefined ? 'GET' : 'POST', path, params, draft);
    const members = async () => memberList.parse(await call('')).members;
    // A logical slot is chosen by the Host, not a model-generated tool call ID. No second write with changed arguments.
    const claim = async (stepId, perform, preflight) => {
        check();
        const key = { accountId, teamId, sessionId, requestId, stepId, payloadHash: skillPayloadHash(JSON.stringify(args)) };
        if (preflight && !await ctx.receipts.status(key))
            await preflight();
        check();
        const result = await ctx.receipts.run(key, async () => {
            check();
            return perform();
        });
        check();
        return result;
    };
    const write = async (perform, preflight) => {
        const result = await claim(args.action, perform, preflight);
        check();
        if (result.state === 'unknown')
            return 'Outcome unknown. Do not repeat the write; ask the member to check Teamwork.';
        const ref = result.ref;
        // The isolated panel needs the team-qualified URL, not a chat-local reference.
        const citation = ctx.isolatedOrigin || !ref.version ? '' : ref.kind === 'artifact'
            ? artifactCitation(ref.id, ref.version).citation
            : ref.kind === 'document' ? documentCitation(ref.id, ref.version).citation : '';
        const suffix = citation ? '\ncitation: ' + citation : '';
        switch (ref.kind) {
            case 'folder': throw new Error('Unexpected private folder receipt');
            case 'artifact': return `Created private artifact ${ref.id} (not shared), version ${ref.version}: ${artifactUrl(endpoint, teamId, ref.id)}${suffix}`;
            case 'document': return `Saved document ${ref.id}, version ${ref.version}: ${knowledgeDocumentUrl(endpoint, teamId, ref.id)}${suffix}`;
            case 'proposal': return `Submitted proposal ${ref.id} for review, not a confirmed document: ${knowledgeProposalUrl(endpoint, teamId, ref.id)}`;
            case 'loopDraft': return `Kept draft ${ref.id}. Nothing was sent. The member reviews and sends it: ${loopDraftUrl(endpoint, teamId, ref.id)}`;
            case 'admin': return 'Already done earlier in this task; not repeated.';
        }
    };
    if (isAdminArgs(args)) {
        if (!isTeamAdmin(client, teamId))
            throw new Error('Only a team administrator can do this');
        return adminAction({
            send,
            inviteUrl: token => `${endpoint}/teams?invite=${encodeURIComponent(token)}`,
            // One change per action and target per task: a second, different change to the same target is refused.
            async once(target, change, preflight) {
                let text;
                // Both recommendation directions occupy the same per-task approval slot.
                const slot = args.action === 'admin_recommendation_clear' || args.action === 'admin_recommendation_set'
                    ? 'admin.recommendation' : args.action;
                const result = await claim(`${slot}:${target}`, async () => {
                    text = await change();
                    return { kind: 'admin', id: 'done' };
                }, preflight);
                if (result.state === 'unknown')
                    return 'Outcome unknown. Do not repeat the change; ask the member to check Teamwork.';
                return text ?? 'Already done earlier in this task; not repeated.';
            },
        }, args, ctx.approved === true);
    }
    switch (args.action) {
        case 'team_status': return JSON.stringify(teamStatus(client, teamId));
        case 'guide': {
            const text = teamworkGuide(args.guide);
            ctx.onGuide?.(args.guide);
            return text;
        }
        case 'team_members': {
            const needle = args.query?.replace(/^@/, '').toLowerCase() ?? '';
            const found = (await members()).filter(m => [m.name, m.handle].some(value => value?.toLowerCase().includes(needle)));
            check();
            return JSON.stringify({ members: found.slice(0, 100).map(({ handle, name }) => ({ handle, name })), more: found.length > 100 });
        }
        case 'knowledge_tree': return JSON.stringify({ teamId, spaces: spaces.parse(await call('/knowledge')).spaces.map(s => ({ ...s, url: knowledgeSpaceUrl(endpoint, teamId, s.id) })) });
        case 'knowledge_search': {
            const found = docs.parse(await call('/knowledge/search', { q: args.query, ...(args.before ? { before: args.before } : {}) }));
            return JSON.stringify({ teamId, ...found, results: found.results.map(d => ({ ...d, ...documentCitation(d.id, d.version, d.heading ?? undefined), url: knowledgeDocumentUrl(endpoint, teamId, d.id) })) });
        }
        case 'knowledge_read': {
            const d = document.parse(await call(`/knowledge/documents/${args.documentId}`, args.version ? { version: String(args.version) } : undefined));
            if (d.id !== args.documentId || args.version && d.version !== args.version)
                throw new Error('Unexpected document');
            return JSON.stringify({ teamId, ...d, ...documentReferences(d.id, d.version, d.text), url: knowledgeDocumentUrl(endpoint, teamId, d.id, args.version) });
        }
        case 'knowledge_create':
        case 'knowledge_update': {
            if (ctx.approved !== true)
                throw new Error('approval_required');
            const text = args.action === 'knowledge_create' ? await newDocumentText(undefined, args.content, undefined)
                : await proposalText(undefined, args.documentId, args.baseVersion, args.content, undefined);
            if (!text.trim())
                throw new Error('Empty knowledge document');
            return write(async () => {
                const p = args.action === 'knowledge_create' ? await client.proposeNewKnowledge(teamId, {
                    ...origin, spaceId: args.spaceId, folders: args.folders, title: args.title, note: args.note, text,
                }, signal) : await client.proposeKnowledge(teamId, args.documentId, { ...origin, baseVersion: args.baseVersion, note: args.note, text }, signal);
                if (args.action === 'knowledge_update' && p.documentId !== args.documentId)
                    throw new Error('Unexpected document');
                if (p.state === 'accepted')
                    return { kind: 'document', id: p.documentId, version: p.version };
                if (p.state === 'pending')
                    return { kind: 'proposal', id: p.id };
                throw new Error('Unexpected proposal state');
            }, args.action === 'knowledge_update' ? async () => {
                const current = document.parse(await call(`/knowledge/documents/${args.documentId}`));
                if (current.id !== args.documentId || current.version !== args.baseVersion)
                    throw new Error('version_conflict');
            } : undefined);
        }
        case 'artifact_list': {
            const needle = args.query?.toLowerCase();
            let before = args.before;
            for (;;) {
                const page = artifacts.parse(await call('/artifacts', { list: args.list, ...(before ? { before } : {}) }));
                const matches = page.artifacts.filter(a => !needle || a.title.toLowerCase().includes(needle));
                if (!needle || matches.length || !page.next)
                    return JSON.stringify({ teamId, list: args.list, next: page.next ?? null,
                        artifacts: matches.map(a => ({ ...a, ...artifactCitation(a.id, a.currentVersion), url: artifactUrl(endpoint, teamId, a.id) })) });
                before = page.next;
            }
        }
        case 'artifact_create': {
            // Inline content only: the directory path of artifactFiles is deliberately unreachable.
            const files = await artifactFiles(agent.session.header.cwd ?? '', args.kind, args.content, undefined);
            return write(async () => {
                const a = await client.publishArtifact(teamId, { ...origin, kind: args.kind, title: args.title, note: args.note }, files, signal);
                if (a.teamId !== teamId)
                    throw new Error('Unexpected artifact team');
                return { kind: 'artifact', id: a.id, version: a.version };
            });
        }
        case 'loop_list': {
            const page = await call('/loops', { box: args.box });
            return loopListText(page.loops.map(l => ({ ...l, url: loopUrl(endpoint, teamId, l.id) })), args.box);
        }
        case 'loop_read': {
            const loop = await call(`/loops/${args.loopId}`);
            if (loop.id !== args.loopId)
                throw new Error('Unexpected loop');
            return loopText(loop, loopUrl(endpoint, teamId, loop.id)) + unreadableText(loop.unreadable);
        }
        case 'loop_draft_request':
        case 'loop_draft_reply': {
            let draft = { body: args.body, refs: args.refs };
            if (args.action === 'loop_draft_reply')
                draft.loopId = args.loopId;
            else {
                const roster = await members();
                const to = args.to.map(handle => {
                    const matches = roster.filter(m => m.handle.toLowerCase() === handle.replace(/^@/, '').toLowerCase());
                    if (matches.length !== 1)
                        throw new Error('Choose an exact, unambiguous member handle');
                    return matches[0].userId;
                });
                draft = { ...draft, kind: args.kind, title: args.title, to: [...new Set(to)], everyone: false, dueAt: null };
            }
            return write(async () => {
                const saved = z.object({ id }).parse(await call('/loop-drafts', {}, draft));
                return { kind: 'loopDraft', id: saved.id };
            });
        }
    }
}
//# sourceMappingURL=skill-actions.js.map