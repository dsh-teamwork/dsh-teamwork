import { sessionAllowed } from './remote-workspaces.js';
const obj = (v) => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const ids = (v, ok) => Array.isArray(v) ? v.filter((s) => typeof s === 'string' && ok(s)) : [];
/** Only one root target, accepting both the host address contract and the older direct sessionId. */
export function rootSession(request) {
    if (['subagent', 'subagentAddress', 'target'].some(k => k in request))
        return;
    if (!('address' in request))
        return typeof request.sessionId === 'string' ? request.sessionId : undefined;
    const address = obj(request.address);
    if ('sessionId' in request || address.kind !== 'session' || typeof address.sessionId !== 'string' || Object.keys(address).some(k => k !== 'kind' && k !== 'sessionId'))
        return;
    return address.sessionId;
}
export function streamGrant(endpoint, payload, policy) {
    const args = obj(obj(payload).args), req = obj(args.request);
    const id = rootSession(req);
    if (endpoint === 'session/searchStream')
        return { kind: 'search', filtered: false }; // Bridge validates the strict payload.
    if (endpoint === 'session/follow' && id && sessionAllowed(policy, id))
        return { kind: 'session', id };
    if (Object.keys(args).length || Object.keys(obj(payload)).some(k => k !== 'args'))
        return;
    if (endpoint === '$events')
        return { kind: 'events', events: new Map() };
    if (endpoint === 'workspace/follow')
        return { kind: 'workspace', seen: new Set() };
}
const emitSession = new Set(['api-session/activity', 'api-session/error', 'api-session/status', 'api-session/removed']);
/** Host-generated messages only. A correlation is minted only when the allowed interaction was actually forwarded. */
export function visibleFrame(p, g, input, delegate) {
    const f = obj(input), v = obj(f.value);
    if (g.kind === 'session')
        return sessionAllowed(p, g.id) ? f : undefined;
    if (f.type === 'end' || f.type === 'error')
        return f.type === 'end' ? { type: 'end', streamId: f.streamId } : { type: 'error', streamId: f.streamId, error: { code: 'stream_closed', message: 'stream_closed', details: {} } };
    if (f.type !== 'item')
        return;
    let value;
    const sid = (id) => sessionAllowed(p, id), wid = (id) => p.allowed.has(id);
    if (g.kind === 'search') {
        if (v.type === 'matches' && Array.isArray(v.items)) {
            const items = v.items.filter(row => sessionAllowed(p, obj(row).sessionId));
            if (items.length !== v.items.length)
                g.filtered = true;
            if (items.length)
                value = { type: 'matches', items };
        }
        else if (v.type === 'done') {
            const state = obj(v.progress).state;
            value = { type: 'done', available: v.available === true, complete: v.complete === true, hasMore: !g.filtered && v.hasMore === true,
                ...(typeof state === 'string' ? { progress: { state } } : {}) };
        }
    }
    else if (g.kind === 'events') {
        if (v.type === 'ready' && typeof v.clientId === 'string') {
            g.client = v.clientId;
            g.events.clear();
            value = { type: 'ready', clientId: v.clientId, host: { home: '' } };
        }
        else if (v.type === 'waterfall' && g.client && typeof v.eventId === 'string') {
            if ((v.event === 'approval/request' || v.event === 'user-questions/request') && typeof v.agentId === 'string' && sid(v.agentId)) {
                g.events.set(v.eventId, v.agentId);
                value = v;
            }
            else
                delegate(g.client, v.eventId);
        }
        else if (v.type === 'cancel' && typeof v.eventId === 'string' && g.events.delete(v.eventId))
            value = { type: 'cancel', eventId: v.eventId };
        else if (v.type === 'emit' && Array.isArray(v.args) && typeof v.event === 'string' && sessionAllowed(p, v.event === 'api-session/added' ? obj(v.args[0]).sessionId : emitSession.has(v.event) ? v.args[0] : undefined))
            value = v;
    }
    else {
        const row = (r) => { const w = obj(r); if (typeof w.workspaceId !== 'string' || !wid(w.workspaceId))
            return; g.seen.add(w.workspaceId); return { workspaceId: w.workspaceId, title: w.title, path: w.path, createdAt: w.createdAt, updatedAt: w.updatedAt, sessionIds: ids(w.sessionIds, sid) }; };
        if (v.type === 'baseline' || v.type === 'replace') {
            g.seen.clear();
            const b = obj(v.value);
            value = { type: v.type, value: { items: Array.isArray(b.items) ? b.items.map(row).filter(Boolean) : [], archivedSessionIds: ids(b.archivedSessionIds, sid), pinnedSessionIds: ids(b.pinnedSessionIds, sid) } };
        }
        else if (v.type === 'upsert') {
            const w = row(v.workspace);
            if (w)
                value = { type: 'upsert', workspace: w };
        }
        else if (v.type === 'remove' && typeof v.workspaceId === 'string' && g.seen.delete(v.workspaceId))
            value = { type: 'remove', workspaceId: v.workspaceId };
        else if (v.type === 'order')
            value = { type: 'order', workspaceIds: ids(v.workspaceIds, wid) };
        else if (v.type === 'archived')
            value = { type: 'archived', archivedSessionIds: ids(v.archivedSessionIds, sid) };
        else if (v.type === 'pinned')
            value = { type: 'pinned', pinnedSessionIds: ids(v.pinnedSessionIds, sid) };
    }
    return value === undefined ? undefined : { type: 'item', streamId: f.streamId, value };
}
export function takeInteraction(streams, p, body) {
    const args = obj(obj(body).args);
    if (typeof args.clientId !== 'string' || typeof args.eventId !== 'string')
        return false;
    for (const g of streams)
        if (g.kind === 'events' && g.client === args.clientId && sessionAllowed(p, g.events.get(args.eventId)))
            return g.events.delete(args.eventId);
    return false;
}
//# sourceMappingURL=workspace-feeds.js.map