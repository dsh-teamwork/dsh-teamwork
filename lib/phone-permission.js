/**
 * A session's permission preset as a phone or the console sees and switches it (DSH's own `/permission`, from
 * `@deepseek-ai/dsh-permission-presets`): the presets DSH offers, the session's current one, and which of them a
 * remote device may pick. A preset that leaves the workspace's sandbox or skips approval is `risky`: a client confirms
 * it once.
 */
import { randomUUID } from 'node:crypto';
import { indexSessions } from './session-index.js';
/** A preset name as `/permission` takes it: one word, so nothing more can ride on the command line. */
export const PRESET_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
export function riskyPreset(presets, name) {
    try {
        const spec = presets.resolve(name);
        return spec.sandbox === 'danger-full-access' || spec.approval === 'never';
    }
    catch {
        return true;
    }
}
export function phonePermissions(presets, session, fullAccessOffer) {
    const catalog = presets.catalog();
    return {
        ...(fullAccessOffer && { fullAccessOffer }),
        current: session === undefined ? null : presets.current(session),
        defaultPreset: catalog.defaultPreset,
        options: catalog.options.map((option) => {
            const risky = riskyPreset(presets, option.value);
            return { id: option.value, name: option.name, ...(option.description ? { description: option.description } : {}), risky };
        }),
    };
}
const full = 'danger-full-access';
// DSH logs tool/call before dispatch and approval/asked before its waterfall. Pair by call id
// and name, not the human-readable reason. Retained session events survive a host restart.
const escalations = indexSessions(() => ({ calls: new Map(), asked: new Set() }), (state, event) => {
    if (event.type === 'tool/call') {
        const call = event.data;
        state.calls.delete(call.callId);
        state.asked.delete(call.callId);
        try {
            const args = typeof call.arguments === 'string' ? JSON.parse(call.arguments) : call.arguments;
            if (args?.sandbox_permissions === full)
                state.calls.set(call.callId, call.name);
        }
        catch { /* Malformed arguments cannot qualify. */ }
    }
    if (event.type === 'approval/asked') {
        const ask = event.data;
        if (!ask.callId)
            return;
        if (state.calls.get(ask.callId) === ask.toolName)
            state.asked.add(ask.callId);
        else
            state.asked.delete(ask.callId);
    }
});
async function repeatedEscalation({ agent, callId, toolName }) {
    if (!callId)
        return false;
    const { calls, asked } = await escalations(agent.session);
    return asked.size > 1 && asked.has(callId) && calls.get(callId) === toolName;
}
/** One per live session, never per connection. No offer survives settlement, cancellation or use. */
export class FullAccessOffers {
    sessions = new WeakMap();
    async track(request, next) {
        const session = request.agent.session;
        const pending = this.sessions.get(session) ?? new Map();
        this.sessions.set(session, pending);
        const { signal } = request;
        pending.set(request, undefined);
        const clear = () => { pending.delete(request); };
        signal?.addEventListener('abort', clear, { once: true });
        try {
            // An unreadable history must not offer elevated access or block ordinary approval.
            if (!signal?.aborted && await repeatedEscalation(request).catch(() => false) && !signal?.aborted)
                pending.set(request, randomUUID());
            return await next();
        }
        finally {
            clear();
            signal?.removeEventListener('abort', clear);
        }
    }
    offer(session, presets) {
        const pending = this.sessions.get(session);
        if (!presets.set || pending?.size !== 1)
            return;
        const [request, id] = pending.entries().next().value;
        if (!id || !request.callId || request.signal?.aborted || presets.current(session) === full)
            return;
        if (!presets.catalog().options.some(option => option.value === full))
            return;
        const spec = presets.resolve(full);
        if (spec.sandbox === full && spec.approval === 'never')
            return { id, callId: request.callId, preset: full };
    }
    consume(session, presets, preset, id) {
        const offer = this.offer(session, presets);
        if (!presets.set || !offer || offer.id !== id || offer.preset !== preset)
            return false;
        this.sessions.delete(session);
        // Do not yield to a cancellation or another answer between revalidation and the session write.
        presets.set(session, preset);
        return true;
    }
}
//# sourceMappingURL=phone-permission.js.map