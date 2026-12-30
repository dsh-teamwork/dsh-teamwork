import { VerificationWaits } from './verification-waits.js';
import { rootSession, streamGrant, takeInteraction, visibleFrame } from './workspace-feeds.js';
import { scheduleLocation, taskVisible, visibleModelCatalog } from './workspace-catalogs.js';
import { parseSessionReferenceText } from '@deepseek-ai/dsh-session-reference';
import { Bridge, COMPOSER_CALLS, REFERENCE_CALLS, SNAPSHOT_BYTES } from './bridge.js';
import { creationWorkspace, sessionAllowed } from './remote-workspaces.js';
const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) ? v : {};
const stopped = (why, dispatched = false) => why === 'denied' ? denied() : why === 'cancelled' ? { status: 499, body: { error: 'request_cancelled' } } :
    { status: 503, body: { error: 'team_verification_pending', retryable: !dispatched } };
const denied = () => ({ status: 403, body: { error: 'workspace_not_allowed' } });
const scoped = new Set(['session/prompt', 'session/state', 'session/page', 'session/events', 'session/cancel', 'session/rename', 'session/updateQueue',
    'teamwork/turnIndex', 'teamwork/sessionWindow',
    'workspace/pinSession', 'workspace/unpinSession', 'workspace/archiveSession', 'workspace/unarchiveSession',
    'teamwork/selectModel', 'teamwork/selectPermission', 'teamwork/listFiles', 'teamwork/searchFiles', 'teamwork/readFile',
    'teamwork/readDocument', 'teamwork/readAttachment', 'teamwork/statFile', 'teamwork/changes', 'teamwork/changeDiff', 'teamwork/uploadStart',
    'teamwork/uploadChunk', 'teamwork/uploadCancel', 'teamwork/uploadFinish', ...COMPOSER_CALLS]);
const goals = new Set(['goals/get', 'goals/edit', 'goals/resume', 'goals/pause', 'goals/clear']);
function admitted(policy, method, body) {
    const args = object(object(body).args), req = object(args.request);
    if (method === 'session/page' || method === 'session/events')
        return sessionAllowed(policy, rootSession(req));
    if (method === 'schedule/create')
        return scheduleLocation(policy, req.target);
    if (method === 'session/modelCatalog')
        return true;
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
    if (goals.has(method) || REFERENCE_CALLS.has(method))
        return sessionAllowed(policy, args.agentId);
    // DSH resolves pasted references as well as picker selections, including bare canonical URIs.
    if (method === 'teamwork/invokeSkill' && !referencesAllowed(policy, req.prompt))
        return false;
    if (method === 'teamwork/executeCommand' && !referencesAllowed(policy, req.rawInput))
        return false;
    if (method === 'session/prompt' && !referencesAllowed(policy, req.content))
        return false;
    if (method === 'session/updateQueue' && !referencesAllowed(policy, object(req.action).content))
        return false;
    // Parent/subagent addresses are not workspace registry identities. Do not forward a second target.
    return scoped.has(method) && Object.keys(req).every(k => !['address', 'subagent', 'subagentAddress', 'target'].includes(k)) && sessionAllowed(policy, req.sessionId);
}
function referencesAllowed(policy, content) {
    const blocks = Array.isArray(content) ? content : [content];
    return blocks.every(block => {
        const text = typeof block === 'string' ? block : object(block).text;
        if (typeof text !== 'string' || !text.includes('dsh-session:'))
            return true;
        try {
            return parseSessionReferenceText(text).references.every(ref => sessionAllowed(policy, ref.sessionId));
        }
        catch {
            return false;
        }
    });
}
/** The relay and the cloud unary route both dispatch through answer(). Sessionless global APIs are not workspace-authorized. */
export class WorkspaceBridge extends Bridge {
    gate;
    grants;
    policy;
    epoch = 0;
    relaySend;
    hold;
    waits;
    constructor(gate) {
        super({ ...gate, send: frame => this.publish(frame) });
        this.gate = gate;
        this.waits = new VerificationWaits(() => !!gate.teamVerificationPending?.(), s => gate.awaitTeamVerification?.(s) ?? Promise.resolve(false));
        this.grants = new Map();
        this.policy = gate.remoteWorkspaces;
        this.relaySend = gate.send;
    }
    async verified() {
        while (this.gate.teamVerificationPending?.()) {
            try {
                if (!await this.gate.awaitTeamVerification?.())
                    return false;
            }
            catch {
                return false;
            }
        }
        return true;
    }
    composerAllowed(sessionId) {
        const policy = this.policy();
        return !this.gate.teamVerificationPending?.() && (!policy || sessionAllowed(policy, sessionId));
    }
    signalEnd(pair, stream, reopen = false) {
        this.relaySend({ t: 'mux', pairingId: pair, body: reopen ? { type: 'end', streamId: stream } :
                { type: 'error', streamId: stream, error: { code: 'workspace_not_allowed', message: 'workspace_not_allowed', details: {} } } });
    }
    cancelHost(pair, stream) { super.handle({ t: 'mux', pairingId: pair, body: { type: 'cancel', streamId: stream } }); }
    publish(frame) {
        const f = object(frame), m = object(f.body), pair = f.pairingId, stream = m.streamId;
        if (f.t !== 'mux' || typeof pair !== 'string' || typeof stream !== 'string')
            return this.relaySend(frame);
        const grant = this.grants.get(pair)?.get(stream);
        if (this.gate.teamVerificationPending?.() || this.hold) {
            if (!grant)
                return;
            let held = this.hold;
            if (!held) {
                this.hold = held = { frames: [], bytes: 0, reopen: new Map() };
                void this.drain(held);
            }
            if (held.reopen.has(grant))
                return;
            const bytes = Buffer.byteLength(JSON.stringify(f));
            // The mux has no pause/credit API. If the bounded hold fills, end this stream cleanly so the client
            // reloads its authoritative snapshot, instead of ever displaying a delta after a missing frame.
            if (held.bytes + bytes > 4 * SNAPSHOT_BYTES || held.frames.length >= 1024) {
                held.frames = held.frames.filter(row => { if (row.grant !== grant)
                    return true; held.bytes -= row.bytes; return false; });
                held.reopen.set(grant, { pair, stream });
                this.cancelHost(pair, stream);
                return;
            }
            held.frames.push({ pair, stream, grant, frame: f, bytes });
            held.bytes += bytes;
            return;
        }
        this.forwardMux(pair, stream, grant, f);
    }
    forwardMux(pair, stream, grant, frame) {
        const policy = this.policy(), m = object(frame.body);
        if (m.type === 'end' || m.type === 'error')
            this.grants.get(pair)?.delete(stream);
        if (!policy) {
            if (!grant)
                return this.relaySend(frame);
            this.grants.get(pair)?.delete(stream);
            this.cancelHost(pair, stream);
            this.signalEnd(pair, stream);
            return;
        }
        if (!grant)
            return;
        if (grant.kind === 'session' && !sessionAllowed(policy, grant.id)) {
            this.grants.get(pair)?.delete(stream);
            this.cancelHost(pair, stream);
            this.signalEnd(pair, stream);
            return;
        }
        const body = visibleFrame(policy, grant, m, (clientId, eventId) => { void super.answer(pair, eventId, '$events/result', { args: { clientId, eventId, outcome: { kind: 'next' } } }); });
        if (body !== undefined)
            this.relaySend({ ...frame, body });
    }
    async drain(held) {
        const verified = await this.verified();
        if (this.hold !== held)
            return;
        if (verified && this.gate.teamVerificationPending?.()) {
            void this.drain(held);
            return;
        }
        this.hold = undefined;
        if (!verified) {
            this.dropAll();
            return;
        }
        for (const { pair, stream, grant, frame } of held.frames)
            if (this.grants.get(pair)?.get(stream) === grant)
                this.publish(frame);
        for (const [grant, { pair, stream }] of held.reopen)
            if (this.grants.get(pair)?.get(stream) === grant) {
                this.grants.get(pair)?.delete(stream);
                this.signalEnd(pair, stream, true);
            }
    }
    async answer(pairing, id, method, body, signal) {
        const req = object(object(object(body).args).request), session = typeof req.sessionId === 'string' ? req.sessionId : undefined;
        if (method === 'session/cancel' && session)
            this.waits.cancel(e => e.pair === pairing && e.promptSession === session);
        if (signal?.aborted)
            return stopped('cancelled');
        if (this.gate.teamVerificationPending?.()) {
            const epoch = this.epoch;
            return this.waits.wait({ pair: pairing, ...(method === 'session/prompt' ? { promptSession: session } : {}) }, body, signal, () => this.epoch === epoch ? this.authorizedAnswer(pairing, id, method, body, signal) : denied(), why => stopped(why));
        }
        return this.authorizedAnswer(pairing, id, method, body, signal);
    }
    async authorizedAnswer(pairing, id, method, body, signal) {
        const resume = async () => this.waits.wait({ pair: pairing }, null, signal, () => undefined, why => why);
        const policy = this.policy(), epoch = this.epoch;
        if (method === 'session/modelCatalog') {
            if (policy && !admitted(policy, method, body))
                return denied();
            const answer = await super.answer(pairing, id, method, { args: {} }, signal);
            if (this.gate.teamVerificationPending?.()) {
                const why = await resume();
                if (why)
                    return stopped(why, true);
                return denied();
            }
            const now = this.policy();
            if (this.epoch !== epoch || !!now !== !!policy || (now && !admitted(now, method, body)))
                return denied();
            const raw = object(object(answer.body).result);
            if (!raw.ok)
                return answer;
            const value = visibleModelCatalog(raw.value, this.gate.allowedModel);
            return value ? { status: answer.status, body: { result: { ok: true, value } } } : denied();
        }
        if (!policy) {
            const answer = await super.answer(pairing, id, method, body, signal);
            if (this.gate.teamVerificationPending?.()) {
                const why = await resume();
                if (why)
                    return stopped(why, true);
            }
            return this.epoch === epoch && this.policy() === undefined ? answer : denied();
        }
        const req0 = object(object(body).args), req = object(req0.request);
        if (method === '$events/result') {
            if (!takeInteraction(this.grants.get(pairing)?.values() ?? [], policy, body))
                return denied();
            const answer = await super.answer(pairing, id, method, body, signal);
            if (this.gate.teamVerificationPending?.()) {
                const why = await resume();
                if (why)
                    return stopped(why, true);
            }
            return this.epoch === epoch && !signal?.aborted ? answer : denied();
        }
        // The native run endpoint only takes an ID, then resolves its mutable target inside a later host transaction.
        // A catalog lookup here would not authorize the target that actually receives the reminder.
        if (method === 'schedule/run')
            return denied();
        if (method === 'schedule/history' || method === 'schedule/edit') {
            const cat = await super.answer(pairing, id, 'schedule/catalog', { args: {} }, signal);
            if (this.gate.teamVerificationPending?.()) {
                const why = await resume();
                if (why)
                    return stopped(why);
            }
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
            const answer = await super.answer(pairing, id, method, body, signal);
            if (this.gate.teamVerificationPending?.()) {
                const why = await resume();
                if (why)
                    return stopped(why, true);
            }
            const latest = this.policy();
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
        if (!admitted(policy, method, body)) {
            if (method === 'teamwork/readAttachment')
                this.forgetPreview(pairing);
            return denied();
        }
        if (method === 'session/create') {
            const req = object(object(object(body).args).request);
            // Never forward a reusable blank session id or a second folder supplied by the caller.
            body = { args: { request: { workspaceId: creationWorkspace(policy, req), ...(typeof req.agentPreset === 'string' ? { agentPreset: req.agentPreset } : {}) } } };
        }
        const response = await super.answer(pairing, id, method, body, signal);
        if (this.gate.teamVerificationPending?.()) {
            const why = await resume();
            if (why)
                return stopped(why, true);
        }
        const now = this.policy();
        if (this.epoch !== epoch || !now || !admitted(now, method, body))
            return denied();
        const raw = object(object(response.body).result), v = object(raw.value);
        const filtered = (value) => ({ status: response.status, body: { result: { ok: true, value } } });
        if (method === 'sessionReferenceResolver/candidates' && raw.ok) {
            return Array.isArray(raw.value) ? filtered(raw.value.filter(row => sessionAllowed(now, object(row).sessionId))) : denied();
        }
        if (method === 'schedule/catalog')
            return raw.ok && Array.isArray(raw.value) ? filtered(raw.value.filter(e => taskVisible(now, e))) : denied();
        if (method === 'schedule/create')
            return raw.ok && taskVisible(now, raw.value) ? response : denied();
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
            if (frame.t !== 'call') {
                this.waits.cancel(e => e.pair === frame.pairingId);
                this.grants.delete(frame.pairingId);
            }
            return super.handle(frame);
        }
        const policy = this.policy();
        const message = object(frame.body), stream = message.streamId;
        if (typeof stream !== 'string')
            return;
        if (this.waits.hasStream(frame.pairingId, stream)) {
            if (message.type === 'cancel' || message.type === 'end')
                this.waits.cancel(e => e.pair === frame.pairingId && e.stream === stream);
            return;
        }
        if (this.gate.teamVerificationPending?.() && message.type === 'open') {
            const pair = frame.pairingId, epoch = this.epoch;
            if (this.grants.get(pair)?.has(stream))
                return;
            void this.waits.wait({ pair, stream }, frame.body, undefined, () => {
                if (this.epoch === epoch)
                    this.handle(frame);
                else
                    this.signalEnd(pair, stream);
            }, why => {
                if (why === 'retry')
                    this.relaySend({ t: 'mux', pairingId: pair, body: { type: 'error', streamId: stream, error: { code: 'dsh_unreachable', message: 'team_verification_pending', details: { retryable: true } } } });
                else if (why === 'denied')
                    this.signalEnd(pair, stream);
            });
            return;
        }
        if (!policy)
            return super.handle(frame);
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
    dropAll() {
        this.epoch++;
        this.hold = undefined;
        this.waits.cancel(() => true, 'denied');
        for (const [pair, streams] of this.grants)
            for (const stream of streams.keys())
                this.signalEnd(pair, stream);
        this.grants.clear();
        super.dropAll();
    }
}
//# sourceMappingURL=workspace-bridge.js.map