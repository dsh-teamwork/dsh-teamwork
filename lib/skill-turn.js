import { randomUUID } from 'node:crypto';
import { createUserMessage } from '@deepseek-ai/dsh-llm';
/** Only an authenticated, root-session user action may call submit. Neither slash text,
 * session history nor a model-supplied identifier can create a live grant. */
export function installSkillTurns(ctx, options) {
    const entries = new Map();
    let disposed = false;
    function valid(agent, payload) {
        try {
            return !disposed && options.valid(agent, payload) === true;
        }
        catch {
            return false;
        }
    }
    function end(agent, entry, reason) {
        if (entries.get(agent) !== entry)
            return;
        entries.delete(agent);
        entry.cleanup();
        options.onEnd?.(agent, entry.payload, reason);
    }
    function revoke(agent, reason = 'revoked') {
        const entry = entries.get(agent);
        if (entry)
            end(agent, entry, reason);
    }
    function submit(agent, prompt, payload, team) {
        if (!prompt.trim())
            throw new Error('invalid_prompt');
        if (disposed || !options.instructions.trim() || !agent.inbox || typeof agent.followup !== 'function')
            throw new Error('unsupported');
        if (!valid(agent, payload))
            throw new Error('not_authorized');
        if (entries.has(agent) || agent.status !== 'idle' || agent.inbox.nextStep.length || agent.inbox.nextTurn.length)
            throw new Error('busy');
        // A negative marker only: a durable inbox replay after restart must not fall through to ordinary chat.
        // It can never grant authority; only a live entry with the exact message ID can do so.
        // Persist a display snapshot, never the grant, instructions or current binding.
        const message = createUserMessage({
            source: { kind: 'user', rpcId: `teamwork-skill:${randomUUID()}` },
            ...(team && { teamwork: { id: team.id, name: team.name, icon: team.icon ?? null } }),
            content: [{ type: 'text', text: prompt }],
        });
        const abort = () => end(agent, entry, 'cancelled');
        const entry = {
            payload, messageId: message.id, prompt, active: false, abort,
            cleanup() { clearTimeout(timeout); entry.signal?.removeEventListener('abort', abort); },
        };
        const timeout = setTimeout(() => end(agent, entry, 'expired'), options.timeoutMs ?? 30 * 60_000);
        timeout.unref?.();
        entries.set(agent, entry);
        try {
            agent.followup(message);
        }
        catch (error) {
            end(agent, entry, 'submit_failed');
            throw error;
        }
        return message.id;
    }
    function claimed(agent) {
        const entry = entries.get(agent);
        if (entry?.turn === undefined)
            return;
        if (entry.signal?.aborted || !valid(agent, entry.payload)) {
            end(agent, entry, 'revoked');
            return;
        }
        return entry.payload;
    }
    function current(agent) {
        return entries.get(agent)?.active ? claimed(agent) : undefined;
    }
    function matches(entry, message) {
        const block = message.content[0];
        return message.id === entry.messageId && message.source.kind === 'user' && message.content.length === 1 &&
            block.type === 'text' && block.text === entry.prompt;
    }
    ctx.on('agent/inbox/claimed', ({ agent, message, turn }) => {
        const entry = entries.get(agent);
        if (!entry)
            return;
        if (entry.turn !== undefined || !matches(entry, message))
            return end(agent, entry, 'mixed_input');
        if (!valid(agent, entry.payload))
            return end(agent, entry, 'revoked');
        entry.turn = turn;
        try {
            options.onClaim?.(agent, entry.payload, turn);
        }
        catch (error) {
            end(agent, entry, 'error');
            throw error;
        }
    });
    ctx.on('agent/inbox/discarded', ({ agent, message }) => {
        const entry = entries.get(agent);
        if (entry?.messageId === message.id)
            end(agent, entry, 'discarded');
    });
    ctx.on('agent/pre-step', async ({ agent, messages, turn, signal }, next) => {
        const entry = entries.get(agent);
        const marked = messages.some(({ source }) => source.kind === 'user' && 'rpcId' in source &&
            typeof source.rpcId === 'string' && source.rpcId.startsWith('teamwork-skill:'));
        if (!entry)
            return marked ? { kind: 'reject' } : next();
        const first = !entry.active;
        if (entry.turn !== turn || (first ? messages.length !== 1 || !matches(entry, messages[0]) : messages.length !== 0)) {
            end(agent, entry, 'mixed_input');
            return marked ? { kind: 'reject' } : next();
        }
        if (first) {
            entry.signal = signal;
            signal.addEventListener('abort', entry.abort, { once: true });
        }
        try {
            const decision = await next();
            if (decision.kind === 'reject') {
                end(agent, entry, 'rejected');
                return decision;
            }
            const users = decision.messages.filter(m => m.source.kind === 'user');
            if (entries.get(agent) !== entry || signal.aborted || entry.signal !== signal || !valid(agent, entry.payload) ||
                (first ? users.length !== 1 || !matches(entry, users[0]) : users.length !== 0)) {
                end(agent, entry, 'revoked');
                return { kind: 'reject' };
            }
            if (!first)
                return decision;
            const instructions = createUserMessage({
                // dsh-skill augments MessageSourceMap in the Host, not in this plugin's dependency graph.
                source: { kind: 'skill-invocation', name: 'teamwork', form: 'instructions' },
                content: [{ type: 'text', text: options.instructions }],
            });
            entry.active = true;
            options.onActivate?.(agent, entry.payload, turn);
            if (entries.get(agent) !== entry)
                return { kind: 'reject' };
            return { ...decision, messages: [...decision.messages, instructions] };
        }
        catch (error) {
            end(agent, entry, 'error');
            throw error;
        }
    });
    ctx.on('session/event', (session, event) => {
        if (event.type !== 'turn/end')
            return;
        for (const [agent, entry] of entries) {
            if (agent.session === session && entry.turn === event.data.turn)
                end(agent, entry, event.data.reason.kind);
        }
    });
    ctx.on('agent/error', ({ agent }) => revoke(agent, 'error'));
    ctx.on('agent/disposed', ({ agent }) => revoke(agent, 'disposed'));
    ctx.on('agent/status', ({ agent, status }) => { if (status === 'idle')
        revoke(agent, 'idle'); });
    ctx.effect(() => () => {
        disposed = true;
        for (const agent of entries.keys())
            revoke(agent, 'disposed');
    });
    return { submit, current, claimed, revoke };
}
//# sourceMappingURL=skill-turn.js.map