import { CITATION_GUIDE } from './citations.js';
/** Explicit Teamwork invocations. No model-visible argument, saved binding or message text grants access. */
import { agentPolicy } from './agent-policy.js';
import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { capabilitySummary } from './client.js';
import { PhoneSessionError } from './phone-session.js';
import { guide, noteFolderParameter, taskNoteActions } from './work-notes.js';
import { isTeamAdmin, skillAction, skillActionParameters } from './skill-actions.js';
import { SkillBindings } from './skill-binding.js';
import { SkillReceipts } from './skill-receipts.js';
import { installSkillTurns } from './skill-turn.js';
import { panelLocale } from './messages.js';
import { askSkillApproval, needsApproval } from './skill-approval.js';
import { crossTeamPanel } from './skill-cross-team.js';
const instructionsFile = new URL('../skills/TEAMWORK.md', import.meta.url);
const id = z.string().min(1).max(256);
const session = z.object({ sessionId: id }).strict();
const select = session.extend({ teamId: id, expectedRevision: id });
const status = session.extend({ requestId: id });
const retiredAccount = /^(?:status|login|authorize|sync|logout|pin)(?:\s|$)/i;
const invoke = status.extend({ teamId: id, bindingRevision: id, skill: z.literal('teamwork').optional(),
    prompt: z.string().max(1024 * 1024).refine(s => !!s.trim() && !retiredAccount.test(s.trimStart())), attachments: z.tuple([]).optional() });
const hash = (...parts) => createHash('sha256').update(JSON.stringify(parts)).digest('hex');
/** An omitted action checks tool visibility; dispatch always checks the individual page operation. */
export function allowsPageAction(page, action) {
    return !!page && (action === undefined || ['list', 'read', 'open', 'create', 'update', 'edit'].includes(action) ||
        (action === 'state' && page === 'live'));
}
export function installSkillService(ctx, options) {
    const bindings = new SkillBindings(options.bind);
    const receipts = new SkillReceipts(join(options.directory, 'writes'));
    const requests = join(options.directory, 'requests');
    const live = new Map();
    const panel = crossTeamPanel(options.client, new SkillReceipts(join(options.directory, 'panel-writes')), bindings);
    const tools = new Map();
    const valid = (agent, grant) => {
        if (options.lookup(String(agent.id)) !== agent)
            return false;
        const scope = options.scope(agent);
        return scope.accountId === grant.accountId && bindings.accepts(scope, grant.teamId, grant.revision);
    };
    const turns = installSkillTurns(ctx, {
        get instructions() {
            const instructions = readFileSync(instructionsFile, 'utf8');
            return instructions.trim() ? `${agentPolicy}\n\n${instructions}` : '';
        }, valid,
        onClaim(agent, grant) { tools.set(agent, definition(agent, grant)); },
        onActivate(_agent, grant) { grant.state = 'running'; },
        onEnd(agent, grant) {
            if (live.get(agent) !== grant)
                return;
            grant.state = 'ended';
            grant.lifetime.abort();
            live.delete(agent);
            tools.delete(agent);
            try {
                const file = join(requests, hash(grant.accountId, String(agent.id), grant.requestId));
                const previous = JSON.parse(readFileSync(file, 'utf8'));
                if (previous.invocationId === grant.invocationId)
                    writeFileSync(file, JSON.stringify({ ...previous, ended: true }), { mode: 0o600 });
            }
            catch { /* A missing terminal receipt stays unknown. Never replay the write. */ }
        },
    });
    const noteTools = new WeakSet();
    function definition(agent, grant, withNotes = options.notes?.team(agent, grant.teamId) === grant.teamId) {
        const schema = skillActionParameters(isTeamAdmin(options.client, grant.teamId));
        const properties = schema.properties;
        const tool = {
            name: 'teamwork_task', description: `Work in the selected team for this explicit Teamwork request only. ${CITATION_GUIDE} ${capabilitySummary(options.client.teamStatus(grant.teamId))}` + (withNotes ? ' For notes_* only: ' + guide + ' Prefix every note action with notes_ (for example, notes_search).' : ''),
            parameters: withNotes ? { ...schema, properties: { ...properties, folderId: noteFolderParameter,
                    action: { ...properties.action, description: properties.action.description + ' Private notes_* permit proactive writes only for confirmed, necessary, durable decisions or preferences. Skip logs and equivalent updates.', enum: [...properties.action.enum, ...taskNoteActions] } } } : schema,
            output: { schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false },
                render: (_args, value) => [{ type: 'text', text: value.text }] },
            async execute(input, exec) {
                const allowed = () => !exec.signal.aborted && exec.agent === agent && exec.toolStep?.agent === agent &&
                    exec.toolStep.declares(tool) && turns.current(agent) === grant;
                if (!allowed())
                    throw new Error('No active Teamwork request');
                const signal = AbortSignal.any([exec.signal, grant.lifetime.signal]);
                const args = structuredClone(input);
                const action = args?.action;
                if (withNotes && options.notes && typeof action === 'string' && taskNoteActions.includes(action)) {
                    const text = await options.notes.run(agent, { ...args, action: action.slice(6) }, signal, { teamId: grant.teamId, requestId: grant.requestId, receipts, valid: allowed });
                    return { text };
                }
                const approved = needsApproval(args) && await askSkillApproval(ctx, agent, grant.teamId, args, signal);
                if (!allowed())
                    throw new Error('The Teamwork request ended');
                const text = await skillAction({ client: options.client, agent, teamId: grant.teamId, accountId: grant.accountId,
                    requestId: grant.requestId, receipts, valid: allowed, approved, signal,
                    onGuide(name) { if (name === 'live-pages')
                        grant.page = 'live';
                    else
                        grant.page ??= 'content'; },
                }, args);
                if (!allowed())
                    throw new Error('The Teamwork request ended');
                return { text };
            },
        };
        // DSH captures declarations and assembles the system prompt after the
        // inbox claim, before pre-step authorizes the first execution.
        if (withNotes)
            noteTools.add(tool);
        if (withNotes)
            options.notes?.bindTask(tool, candidate => candidate === agent && turns.claimed(agent) === grant && tools.get(agent) === tool &&
                options.notes?.team(agent, grant.teamId) === grant.teamId);
        return tool;
    }
    function offered(agent) {
        const tool = tools.get(agent);
        if (!tool)
            return;
        const grant = turns.claimed(agent);
        if (!grant)
            return;
        if (noteTools.has(tool) && options.notes?.team(agent, grant.teamId) !== grant.teamId) {
            // Revocation also removes the notes_* schema from subsequent model steps.
            const reduced = definition(agent, grant, false);
            tools.set(agent, reduced);
            return reduced;
        }
        return tool;
    }
    ctx.effect(() => ctx.tools.include({
        get(name, scope) { return name === 'teamwork_task' ? offered(scope) : undefined; },
        getAll(scope) { const tool = offered(scope); return tool ? [tool] : []; },
    }));
    function pageTeam(agent, action) {
        const grant = turns.current(agent);
        return grant && allowsPageAction(grant.page, action) ? grant.teamId : undefined;
    }
    ctx.on('tools/pre-execute', async (exec, next) => {
        const agent = exec.agent;
        const grant = agent && turns.current(agent);
        if (exec.name !== 'teamwork_task') {
            if (agent && exec.name === 'teamwork_artifact' && pageTeam(agent, exec.arguments?.action))
                return next();
            if (grant && exec.name.startsWith('teamwork_'))
                return { kind: 'deny', reason: 'Use the restricted Teamwork task tool' };
            return next();
        }
        const tool = agent && tools.get(agent);
        if (!agent || !grant || !tool || !exec.toolStep?.declares(tool) || exec.toolStep.agent !== agent) {
            return { kind: 'deny', reason: 'No active Teamwork request' };
        }
        return next();
    });
    function requestFile(scope, requestId) {
        return join(requests, hash(scope.accountId, scope.sessionId, requestId));
    }
    function prior(agent, scope, requestId, digest) {
        let saved;
        try {
            saved = JSON.parse(readFileSync(requestFile(scope, requestId), 'utf8'));
        }
        catch (error) {
            if (error.code === 'ENOENT')
                return;
            throw error;
        }
        if (typeof saved.invocationId !== 'string' || (digest && saved.digest !== digest))
            throw new PhoneSessionError('invalid_request');
        const current = live.get(agent);
        return { invocationId: saved.invocationId, state: current?.invocationId === saved.invocationId ? current.state : saved.ended ? 'ended' : 'unknown' };
    }
    async function request(method, raw, admitted, pairingId, signal) {
        if (method === 'teamwork/crossTeamTask') {
            if (!pairingId)
                throw new PhoneSessionError('not_found');
            return panel(raw, pairingId, id => {
                const agent = options.lookup(id);
                if (!agent || !admitted() || signal?.aborted)
                    throw new PhoneSessionError('not_found');
                if (live.has(agent) || agent.status !== 'idle' || agent.inbox.nextStep.length || agent.inbox.nextTurn.length)
                    throw new PhoneSessionError('busy');
                return { agent, scope: options.scope(agent) };
            }, signal);
        }
        const schema = method === 'teamwork/skillContext' ? session : method === 'teamwork/selectSkillTeam' ? select :
            method === 'teamwork/invokeSkill' ? invoke : method === 'teamwork/skillStatus' ? status : undefined;
        const input = schema?.safeParse(raw);
        if (!input?.success)
            throw new PhoneSessionError('invalid_request');
        const { sessionId } = input.data;
        const agent = options.lookup(sessionId);
        if (!agent || !admitted())
            throw new PhoneSessionError('not_found');
        const scope = options.scope(agent);
        if (method === 'teamwork/skillContext')
            return bindings.context(scope);
        if (method === 'teamwork/selectSkillTeam') {
            const choice = select.parse(raw);
            if (live.has(agent) || agent.status !== 'idle')
                throw new PhoneSessionError('busy');
            return bindings.select(scope, choice.teamId, choice.expectedRevision);
        }
        if (method === 'teamwork/skillStatus') {
            const found = prior(agent, scope, status.parse(raw).requestId);
            if (!found)
                throw new PhoneSessionError('not_found');
            return found;
        }
        const action = invoke.parse(raw);
        options.checkNotesTeam?.(agent, action.teamId);
        const digest = hash(action.teamId, action.bindingRevision, action.prompt);
        const previous = prior(agent, scope, action.requestId, digest);
        if (previous)
            return previous;
        await options.ready(agent);
        if (!admitted() || options.lookup(sessionId) !== agent)
            throw new PhoneSessionError('not_found');
        const currentScope = options.scope(agent);
        const team = currentScope.teams.find(item => item.id === action.teamId);
        if (!bindings.accepts(currentScope, action.teamId, action.bindingRevision) || !team)
            throw new PhoneSessionError('preset_changed');
        const concurrent = prior(agent, scope, action.requestId, digest);
        if (concurrent)
            return concurrent;
        if (live.has(agent) || agent.status !== 'idle' || agent.inbox.nextStep.length || agent.inbox.nextTurn.length)
            throw new PhoneSessionError('busy');
        const grant = { invocationId: randomUUID(), accountId: scope.accountId, teamId: action.teamId,
            revision: action.bindingRevision, requestId: action.requestId, state: 'accepted', lifetime: new AbortController() };
        mkdirSync(requests, { recursive: true, mode: 0o700 });
        writeFileSync(requestFile(scope, action.requestId), JSON.stringify({ invocationId: grant.invocationId, digest }), { flag: 'wx', mode: 0o600 });
        live.set(agent, grant);
        try {
            turns.submit(agent, action.prompt, grant, team);
        }
        catch {
            live.delete(agent);
            throw new PhoneSessionError('unavailable');
        }
        return { invocationId: grant.invocationId, state: grant.state };
    }
    const choosing = new WeakSet();
    async function native(agent, raw, signal) {
        const sessionId = String(agent.id);
        const admitted = () => options.lookup(sessionId) === agent && !signal.aborted;
        const task = raw.trim();
        const zh = panelLocale() === 'zh-CN' || /\p{Script=Han}/u.test(task);
        if (/^@[\da-f]{10}(?:\s|$)/i.test(task))
            return zh ? '不再使用选择码，请直接输入 /teamwork 和问题。' : 'Enter /teamwork and your task without a selection code.';
        if (retiredAccount.test(task) || /^(members|knowledge|artifact|loop|list|info|new|use|install|plugins|tools|session|continue|cancel|retry|help)(?:\s+(?:confirm|\S+ confirm))?$/i.test(task)) {
            return zh ? '请在 /teamwork 后直接描述任务，例如：/teamwork 查找本周的项目周报。' : 'Describe your task after /teamwork, for example: /teamwork Find this week’s project report.';
        }
        if (!admitted())
            throw new PhoneSessionError('not_found');
        const scope = options.scope(agent);
        let context = bindings.context(scope);
        if (!context.fixed) {
            const busy = () => live.has(agent) || agent.status !== 'idle' || agent.inbox.nextStep.length || agent.inbox.nextTurn.length;
            if (choosing.has(agent) || busy())
                throw new PhoneSessionError('busy');
            const unavailable = zh ? '无法显示团队选项，请在目标团队的工作区新建会话。' : 'Team selection unavailable. Start a session in the team workspace.';
            const questions = ctx.get('userQuestions');
            if (!questions?.ask)
                return unavailable;
            const clean = (name) => name.replace(/\s+/g, ' ').trim();
            const provider = scope.teams.find(t => t.id === scope.modelTeamId);
            const model = provider ? (zh ? `${clean(provider.name)} 提供的 ${scope.model}` : `${scope.model} from ${clean(provider.name)}`) : context.modelLabel;
            const teams = context.teams.map(t => ({ id: t.id, name: clean(t.name) }));
            const matches = teams.filter(t => t.name && task.toLowerCase().includes(t.name.toLowerCase()));
            const suggested = matches.length === 1 ? matches[0] : undefined;
            const labels = new Map();
            const optionsList = teams.sort((a, b) => Number(b === suggested) - Number(a === suggested)).map(team => {
                const label = teams.some(t => t !== team && t.name === team.name) ? `${team.name} (${team.id})` : team.name;
                labels.set(label, team.id);
                return { label, ...(team === suggested ? { description: zh ? '问题中提到的团队' : 'Mentioned in your task' } : {}) };
            });
            if (labels.size !== teams.length || labels.has(''))
                return unavailable;
            const id = randomUUID();
            const question = zh ? `请选择当前会话所属的团队。绑定后不可更改，${model} 将处理该团队的数据。`
                : `Choose this session’s team. This cannot be changed. ${model} will process the team’s data.`;
            const cancelled = zh ? '已取消，未绑定团队。' : 'Cancelled. No team selected.';
            choosing.add(agent);
            let response;
            try {
                response = await questions.ask({ agent, signal, questions: [{ id, question, options: optionsList }] });
            }
            catch (error) {
                const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
                return signal.aborted || code === 'ASK_CANCELLED' || code === 'ASK_ABORTED' ? cancelled : unavailable;
            }
            finally {
                choosing.delete(agent);
            }
            const reply = z.object({ answers: z.tuple([z.object({ id: z.literal(id), selected: z.tuple([z.string()]), custom: z.literal('').optional() })]) }).safeParse(response);
            const selected = reply.success && labels.get(reply.data.answers[0].selected[0]);
            if (!selected || !admitted())
                return cancelled;
            if (busy())
                throw new PhoneSessionError('busy');
            const current = options.scope(agent);
            if (bindings.context(current).modelLabel !== context.modelLabel)
                throw new PhoneSessionError('preset_changed');
            context = bindings.select(current, selected, context.revision);
        }
        if (!task)
            return zh ? `当前会话所属团队：${context.teams[0].name}` : `Team: ${context.teams[0].name}`;
        await request('teamwork/invokeSkill', { sessionId, teamId: context.teamId, bindingRevision: context.revision,
            requestId: randomUUID(), prompt: task, attachments: [] }, admitted);
        return zh ? '已提交团队任务。' : 'Teamwork task submitted.';
    }
    return { request, native, pageTeam, restricted: (agent) => live.has(agent) };
}
//# sourceMappingURL=skill-service.js.map