import { streamGrant, takeInteraction, visibleFrame } from './workspace-feeds.js';
import { scheduleLocation, taskVisible, visibleModelCatalog } from './workspace-catalogs.js';
import { Bridge } from './bridge.js';
import { creationWorkspace, sessionAllowed } from './remote-workspaces.js';
const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) ? v : {};
const denied = () => ({ status: 403, body: { error: 'workspace_not_allowed' } });
const scoped = new Set(['session/prompt', 'session/state', 'session/page', 'session/cancel', 'session/rename', 'session/updateQueue',
    'workspace/pinSession', 'workspace/unpinSession', 'workspace/archiveSession', 'workspace/unarchiveSession',
    'teamwork/selectModel', 'teamwork/selectPermission', 'teamwork/listFiles', 'teamwork/searchFiles', 'teamwork/readFile',
    'teamwork/readDocument', 'teamwork/readAttachment', 'teamwork/statFile', 'teamwork/changes', 'teamwork/changeDiff', 'teamwork/uploadStart',
    'teamwork/uploadChunk', 'teamwork/uploadCancel', 'teamwork/uploadFinish']);
const goals = new Set(['goals/get', 'goals/edit', 'goals/resume', 'goals/pause', 'goals/clear']);
function admitted(policy, method, body) {
    const args = object(object(body).args), req = object(args.request);
    if (method === 'schedule/create')
        return scheduleLocation(policy, req.target);
    if (method === 'session/modelCatalog')
        return req.sessionId === undefined || sessionAllowed(policy, req.sessionId);
    if (method === 'schedule/catalog')
        return true;
    if (method === 'userQuestions/answer')
        return sessionAllowed(policy, args.agent);
    if (method === 'session/create')
        return !!creationWorkspace(policy, req);
    if (method === 'teamwork/configuration')
        return req.sessionId === undefined || sessionAllowed(policy, req.sessionId);
    if (['session/list', 'session/search', 'teamwork/catalogue'].includes(method))
        return true;
    if (goals.has(method))
        return sessionAllowed(policy, args.agentId);
    // Parent/subagent addresses are not workspace registry identities. Do not forward a second target.
    return scoped.has(method) && Object.keys(req).every(k => !['address', 'subagent', 'subagentAddress', 'target'].includes(k)) && sessionAllowed(policy, req.sessionId);
}
/** The relay and the cloud unary route both dispatch through answer(). Sessionless global APIs are not workspace-authorized. */
export class WorkspaceBridge extends Bridge {
    grants;
    modelTeam;
    policy;
    epoch = 0;
    relaySend;
    constructor(options) {
        const grants = new Map();
        let delegate;
        super({ ...options, send(frame) {
                const f = object(frame), m = object(f.body);
                if (f.t === 'mux' && typeof f.pairingId === 'string' && typeof m.streamId === 'string') {
                    const streams = grants.get(f.pairingId), id = streams?.get(m.streamId);
                    if (m.type === 'end' || m.type === 'error')
                        streams?.delete(m.streamId);
                    const policy = options.remoteWorkspaces();
                    if (policy) {
                        if (!id)
                            return;
                        const pair = f.pairingId;
                        const body = visibleFrame(policy, id, m, (client, event) => delegate(pair, client, event));
                        if (body !== undefined)
                            options.send({ ...f, body });
                        return;
                    }
                }
                options.send(frame);
            } });
        delegate = (pair, clientId, eventId) => { void super.answer(pair, eventId, '$events/result', { args: { clientId, eventId, outcome: { kind: 'next' } } }); };
        this.modelTeam = options.modelTeam;
        this.grants = grants;
        this.policy = options.remoteWorkspaces;
        this.relaySend = options.send;
    }
    async answer(pairing, id, method, body) {
        const policy = this.policy(), epoch = this.epoch;
        if (!policy) {
            const answer = await super.answer(pairing, id, method, body);
            return this.epoch === epoch && this.policy() === undefined ? answer : denied();
        }
        const req0 = object(object(body).args), req = object(req0.request);
        if (method === '$events/result') {
            if (!takeInteraction(this.grants.get(pairing)?.values() ?? [], policy, body))
                return denied();
            return super.answer(pairing, id, method, body);
        }
        // The native run endpoint only takes an ID, then resolves its mutable target inside a later host transaction.
        // A catalog lookup here would not authorize the target that actually receives the reminder.
        if (method === 'schedule/run')
            return denied();
        if (method === 'schedule/history' || method === 'schedule/edit') {
            const cat = await super.answer(pairing, id, 'schedule/catalog', { args: {} });
            const entries = object(object(cat.body).result).value, snap = this.policy();
            const entry = Array.isArray(entries) && entries.find(e => object(e).id === req.id);
            if (!snap || this.epoch !== epoch || !entry || !taskVisible(snap, entry))
                return denied();
            if (method === 'schedule/edit') {
                const updated = object(entry).updatedAt, patch = object(req.patch);
                if (typeof updated !== 'string' || (req.expectedUpdatedAt !== undefined && req.expectedUpdatedAt !== updated) || (patch.target !== undefined && !scheduleLocation(snap, patch.target)))
                    return denied();
                body = { args: { request: { ...req, expectedUpdatedAt: updated } } };
            }
            const answer = await super.answer(pairing, id, method, body), latest = this.policy();
            if (!latest || this.epoch !== epoch || !taskVisible(latest, entry))
                return denied();
            const result = object(object(answer.body).result), v = object(result.value);
            if (!result.ok)
                return denied();
            if (method === 'schedule/history' && Array.isArray(v.records)) {
                const records = v.records.filter(r => sessionAllowed(latest, object(r).targetSessionId));
                return { status: answer.status, body: { result: { ok: true, value: { ...v, records, nextBefore: records.length === v.records.length ? v.nextBefore : undefined } } } };
            }
            return v.target && !taskVisible(latest, v) ? denied() : answer;
        }
        if (!admitted(policy, method, body))
            return denied();
        if (method === 'session/create') {
            const req = object(object(object(body).args).request);
            // Never forward a reusable blank session id or a second folder supplied by the caller.
            body = { args: { request: { workspaceId: creationWorkspace(policy, req), ...(typeof req.agentPreset === 'string' ? { agentPreset: req.agentPreset } : {}) } } };
        }
        const response = await super.answer(pairing, id, method, method === 'session/modelCatalog' ? { args: {} } : body);
        const now = this.policy();
        if (this.epoch !== epoch || !now || !admitted(now, method, body))
            return denied();
        const raw = object(object(response.body).result), v = object(raw.value);
        const filtered = (value) => ({ status: response.status, body: { result: { ok: true, value } } });
        if (method === 'schedule/catalog')
            return raw.ok && Array.isArray(raw.value) ? filtered(raw.value.filter(e => taskVisible(now, e))) : denied();
        if (method === 'schedule/create')
            return raw.ok && taskVisible(now, raw.value) ? response : denied();
        if (method === 'session/modelCatalog') {
            const value = visibleModelCatalog(raw.value, typeof req.sessionId === 'string' ? this.modelTeam?.(req.sessionId) : undefined);
            return raw.ok && value ? filtered(value) : denied();
        }
        if (method.startsWith('workspace/')) {
            const field = method === 'workspace/archiveSession' || method === 'workspace/unarchiveSession' ? 'archivedSessionIds' : 'pinnedSessionIds', values = v[field];
            return raw.ok && Array.isArray(values) ? filtered({ [field]: values.filter(s => sessionAllowed(now, s)) }) : denied();
        }
        if (method !== 'session/list' && method !== 'session/search')
            return response;
        const result = object(object(response.body).result), value = object(result.value);
        if (!result.ok || !Array.isArray(value.items))
            return denied();
        const items = value.items.filter(row => sessionAllowed(now, object(row).sessionId)).map(row => {
            const mark = object(object(row).teamwork), w = object(mark.workspace);
            return Array.isArray(w.ancestors) ? { ...object(row), teamwork: { ...mark, workspace: { ...w, ancestors: w.ancestors.filter(a => now.allowed.has(String(object(a).id))) } } } : row;
        });
        return { status: response.status, body: { result: { ok: true, value: { items, ...(method === 'session/search' ? { hasMore: value.hasMore === true && items.length === value.items.length } : {}) } } } };
    }
    handle(frame) {
        if (frame.t !== 'mux') {
            if (frame.t !== 'call')
                this.grants.delete(frame.pairingId);
            return super.handle(frame);
        }
        const policy = this.policy();
        if (!policy)
            return super.handle(frame);
        const message = object(frame.body), stream = message.streamId;
        if (typeof stream !== 'string')
            return;
        const streams = this.grants.get(frame.pairingId) ?? new Map();
        if (message.type === 'open') {
            const grant = streamGrant(message.endpoint, message.payload, policy);
            if (streams.has(stream) || !grant) {
                this.relaySend({ t: 'mux', pairingId: frame.pairingId, body: { type: 'error', streamId: stream, error: { code: 'workspace_not_allowed', message: 'workspace_not_allowed', details: {} } } });
                return;
            }
            this.grants.set(frame.pairingId, streams);
            streams.set(stream, grant);
        }
        else if (!streams.has(stream) || message.type === 'item')
            return;
        if (message.type === 'cancel')
            streams.delete(stream);
        super.handle(frame);
    }
    dropAll() { this.epoch++; this.grants.clear(); super.dropAll(); }
}
//# sourceMappingURL=workspace-bridge.js.map