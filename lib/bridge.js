import { resolveSessionAttachment, wireAttachment } from './session-attachment.js';
/**
 * The phone's side of this DSH (the server's
 * `docs/tech/relay.md`, "The allow-list"). The relay hands this
 * plugin a confirmed pairing's `call` and `mux` frames; the bridge checks each
 * against the allow-list and replays it against DSH's own Remote API on
 * loopback, as an answering identity of that pairing's own, then sends the
 * answer back. Nothing off the list touches DSH.
 *
 * - A `call` is one unary method. Its `body` is the call's `payload`; the
 *   bridge wraps it itself, so the method it checked is the method that runs.
 * - A `mux` frame is one frame of DSH's `/api/remote.mux`. An `open` must name
 *   an allowed stream; `item`, `end` and `cancel` are accepted only for a
 *   stream that pairing opened. Each pairing has its own loopback mux.
 * - Whatever goes back fits one message of the encrypted channel
 *   (`fitFrame`): a frame too large for it would close the channel.
 *
 * A cloud computer (the server's premium ADR 0051) is reached by the server,
 * not the relay: its streams go straight to DSH's mux, and its unary calls to
 * this bridge through `bridgeRoute`, behind DSH's own sign-in.
 */
import { z } from 'zod';
import { createTurnHistory } from './turn-history.js';
import { phoneFailure, PhoneSessionError } from './phone-session.js';
import { PRESET_NAME } from './phone-permission.js';
import { commandCatalog, executeCommand } from './phone-commands.js';
import { AttachmentReader, changeDiff, changeSummary, listDirectory, readDocument, readText, searchFiles, statFile } from './phone-files.js';
import { PhoneUploads, uploadLimits, uploadSchemas } from './phone-uploads.js';
import { MAX_MESSAGE } from './secure-channel.js';
import { ROUTE_PREFIX } from './panel.js';
/** DSH's current goal and its native CAS lifecycle, passed on unchanged. */
const GOAL_CALLS = new Set([
    'goals/get', 'goals/edit', 'goals/pause', 'goals/resume', 'goals/clear',
]);
/** DSH's automation tasks, passed on unchanged (the server's ADR 0066). */
const SCHEDULE_CALLS = new Set([
    'schedule/catalog', 'schedule/history', 'schedule/create', 'schedule/edit', 'schedule/run',
]);
const SKILL_CALLS = new Set(['teamwork/skillContext', 'teamwork/selectSkillTeam', 'teamwork/invokeSkill', 'teamwork/skillStatus', 'teamwork/crossTeamTask']);
export const COMPOSER_CALLS = [...SKILL_CALLS, 'teamwork/commandCatalog', 'teamwork/executeCommand'];
export const REFERENCE_CALLS = new Set(['fileReferences/list', 'sessionReferenceResolver/candidates']);
const referenceQuery = z.object({ args: z.object({ agentId: z.string().min(1).max(256), query: z.string().max(4096) }).strict() }).strict();
/** Unary methods a phone may call. A test holds this list. */
export const ALLOWED_CALLS = new Set([
    'session/list', 'session/search', 'session/create', 'session/prompt', 'session/state', 'session/page', 'session/events', 'session/cancel',
    'session/modelCatalog', 'teamwork/configuration', 'teamwork/selectModel', 'teamwork/selectPermission',
    'teamwork/listFiles', 'teamwork/searchFiles', 'teamwork/readFile', 'teamwork/readDocument', 'teamwork/readAttachment', 'teamwork/statFile',
    'teamwork/changes', 'teamwork/changeDiff', 'teamwork/turnIndex', 'teamwork/sessionWindow',
    'teamwork/uploadStart', 'teamwork/uploadChunk', 'teamwork/uploadFinish', 'teamwork/uploadCancel',
    'userQuestions/answer',
    '$events/result',
    ...Object.keys(sessionActionSchemas()),
    ...GOAL_CALLS,
    ...COMPOSER_CALLS,
    ...REFERENCE_CALLS,
    ...SCHEDULE_CALLS,
    // A team's catalogue as this computer has it, read only (the server's ADR 0103).
    'teamwork/catalogue',
]);
/** Streams a phone may open on the mux. A test holds this list. */
export const ALLOWED_STREAMS = new Set(['session/follow', 'session/searchStream', 'workspace/follow', '$events']);
const MUX_PATH = '/api/remote.mux';
const SESSION_SEARCH = z.object({ query: z.string().trim().min(1).max(500) }).strict();
const SEARCH_PAYLOAD = z.object({ args: z.object({ request: SESSION_SEARCH.extend({
            archived: z.enum(['exclude', 'include', 'only']).optional(),
        }) }).strict() }).strict();
const SEARCH_FRAME = z.discriminatedUnion('type', [
    z.object({ type: z.literal('matches'), items: z.array(z.object({ sessionId: z.string(), snippet: z.string() })) }),
    z.object({ type: z.literal('done'), hasMore: z.boolean(), available: z.boolean(), complete: z.boolean() }),
]);
/**
 * What a phone may do to a session from its list, as DSH's own sidebar does: rename it, pin it, archive it. Each is
 * DSH's own call, passed on only with exactly these fields, so `stopActivity` never reaches `archiveSession` and a
 * running session's archive is refused (`workspace/session-active`) rather than stopping its work.
 */
function sessionActionSchemas() {
    const sessionId = z.string().min(1).max(256);
    const named = z.object({ sessionId }).strict();
    return {
        'session/rename': z.object({ sessionId, title: z.string().min(1).max(500) }).strict(),
        'session/updateQueue': z.object({ sessionId, itemId: z.string().min(1).max(256), action: z.discriminatedUnion('kind', [
                z.object({ kind: z.literal('remove') }).strict(),
                z.object({ kind: z.literal('steer') }).strict(),
                z.object({ kind: z.literal('edit'), content: z.object({ type: z.literal('text'), text: z.string().max(1024 * 1024) }).strict().array().min(1).max(100) }).strict(),
            ]) }).strict(),
        'workspace/pinSession': named,
        'workspace/unpinSession': named,
        'workspace/archiveSession': named,
        'workspace/unarchiveSession': named,
    };
}
const SESSION_ACTIONS = sessionActionSchemas();
/** Reading a session's files under its working directory, and what its turns changed (src/phone-files.ts). */
const FILE_CALLS = new Set([
    'teamwork/listFiles', 'teamwork/searchFiles', 'teamwork/readFile', 'teamwork/readDocument', 'teamwork/statFile',
    'teamwork/changes', 'teamwork/changeDiff',
]);
/**
 * Each workspace's registered parent folders, root first. A Windows path compares with either separator and in any
 * case, as Windows itself compares it; any other path compares exactly. The paths never leave this computer.
 */
function workspaceAncestors(workspaces) {
    const paths = workspaces.map(({ path }) => {
        if (!path)
            return undefined;
        const windows = /^[A-Za-z]:[/\\]/.test(path) || path.startsWith('\\\\');
        return (windows ? path.replaceAll('\\', '/').toLowerCase() : path).replace(/\/+$/, '');
    });
    const byPath = new Map(paths.map((path, index) => [path, index]));
    return paths.map((path) => {
        const ancestors = [];
        while (path?.includes('/')) {
            path = path.slice(0, path.lastIndexOf('/'));
            const index = byPath.get(path);
            if (index !== undefined) {
                const { id, title } = workspaces[index];
                ancestors.unshift({ id, title, index });
            }
        }
        return ancestors;
    });
}
const callSchema = z.object({ t: z.literal('call'), pairingId: z.string(), id: z.string(), method: z.string(), body: z.unknown() });
const muxSchema = z.object({ t: z.literal('mux'), pairingId: z.string(), body: z.unknown() });
const endSchema = z.object({ t: z.enum(['detach', 'revoked']), pairingId: z.string() });
/** A frame the relay passes to the bridge. */
export const forwardedSchema = z.union([callSchema, muxSchema, endSchema]);
const clientMuxSchema = z.discriminatedUnion('type', [
    z.object({ type: z.literal('open'), streamId: z.string().min(1), endpoint: z.string(), payload: z.unknown() }),
    z.object({ type: z.literal('item'), streamId: z.string().min(1), value: z.unknown().optional() }),
    z.object({ type: z.literal('end'), streamId: z.string().min(1) }),
    z.object({ type: z.literal('cancel'), streamId: z.string().min(1) }),
]);
const serverMuxSchema = z.object({ type: z.string(), streamId: z.string() }).loose();
export class Bridge {
    options;
    history = createTurnHistory();
    links = new Map();
    uploads = new PhoneUploads();
    promptCalls = new Map();
    attachments;
    constructor(options) {
        this.options = options;
        if (options.attachments)
            this.attachments = new AttachmentReader(options.attachments);
    }
    handle(frame) {
        if (frame.t === 'call')
            return void this.call(frame);
        if (frame.t === 'mux')
            return this.mux(frame.pairingId, frame.body);
        this.drop(frame.pairingId);
    }
    /** The relay connection ended: every phone is gone with it. */
    dropAll() {
        for (const pairingId of [...this.links.keys()])
            this.drop(pairingId);
    }
    link(pairingId) {
        let link = this.links.get(pairingId);
        if (!link)
            this.links.set(pairingId, link = { queued: [], streams: new Set(), admissions: new Map() });
        return link;
    }
    forgetPreview(pairingId) { const link = this.links.get(pairingId); if (link)
        link.preview = undefined; }
    /** WorkspaceBridge rechecks scope after asynchronous model readiness. */
    composerAllowed(_sessionId) { return true; }
    drop(pairingId) {
        const link = this.links.get(pairingId);
        if (!link)
            return;
        this.links.delete(pairingId);
        for (const admission of link.admissions.values())
            admission.controller.abort();
        for (const search of link.searches ?? [])
            search.abort();
        this.uploads.drop(pairingId);
        link.mux?.close(1000, 'phone left');
    }
    async call(frame) {
        const { status, body } = await this.answer(frame.pairingId, frame.id, frame.method, frame.body);
        const result = { t: 'result', pairingId: frame.pairingId, id: frame.id, status, body };
        this.options.send(fitFrame(result) ?? { ...result, status: 502, body: { error: 'too_large' } });
    }
    /**
     * One unary call under `pairingId`, through the allow-list, and its answer: what the relay's `result` carries, and
     * what a cloud computer's server reads from `POST /api/teamwork/bridge` (`bridgeRoute`).
     */
    async answer(pairingId, id, method, body, signal) {
        const frame = { pairingId, id, method, body };
        let output;
        const answered = new Promise((resolve) => { output = (status, body) => resolve({ status, body }); });
        void this.run(frame, output, signal);
        return answered;
    }
    async run(frame, output, signal) {
        const candidate = frame.body?.args?.request;
        const identity = frame.method === 'session/prompt' ? z.object({ sessionId: z.string().min(1).max(256), requestId: z.string().min(1).max(256) }).safeParse(candidate) : null;
        const key = identity?.success ? JSON.stringify([frame.pairingId, identity.data.sessionId, identity.data.requestId]) : null;
        const existing = key ? this.promptCalls.get(key) : undefined;
        if (existing) {
            const result = await existing;
            return output(result.status, result.body);
        }
        let finish;
        if (key)
            this.promptCalls.set(key, new Promise(resolve => { finish = resolve; }));
        const answer = (status, body) => {
            if (key) {
                finish?.({ status, body });
                this.promptCalls.delete(key);
            }
            return output(status, body);
        };
        if (!ALLOWED_CALLS.has(frame.method))
            return answer(403, { error: 'method_not_allowed' });
        const origin = this.origin();
        if (!origin)
            return answer(503, { error: 'no_web_server' });
        const link = this.link(frame.pairingId);
        const send = async (method, body, signal) => {
            const cookie = await this.cookie(link, origin);
            signal?.throwIfAborted();
            if (this.links.get(frame.pairingId) !== link)
                throw new PhoneSessionError('not_found');
            return this.fetchHost(`${origin}/api/${method}`, {
                method: 'POST',
                headers: { 'content-type': 'application/json', cookie }, signal,
                body: JSON.stringify({ type: 'client-request', rpcId: frame.id, method, payload: body }),
                redirect: 'manual',
            });
        };
        const post = async (method = frame.method, body = frame.body, requestSignal = signal) => {
            // Keep the paired client contract across DSH route renames (including internal window reads).
            if (method === 'session/page')
                method = 'session/events';
            const fallback = method === 'session/events' ? 'session/page'
                : method === 'session/modelCatalog' ? 'models/catalog' : undefined;
            let renewed = false;
            for (;;) {
                const response = await send(method, body, requestSignal);
                if (response.status === 401 && !renewed) {
                    link.cookie = undefined;
                    renewed = true;
                }
                else if (response.status === 404 && fallback && method !== fallback) {
                    method = fallback;
                }
                else
                    return response;
                await response.body?.cancel().catch(() => { });
            }
        };
        const admit = async (sessionId) => {
            const read = async (requestSignal) => {
                const response = await post('session/state', { args: { request: { sessionId } } }, requestSignal);
                const body = await response.json();
                return response.ok && body.result?.ok ? undefined : { status: response.status, body };
            };
            // Cloud HTTP callers share a synthetic pairing, not a connection identity.
            if (frame.pairingId === CLOUD_PAIRING || !(REFERENCE_CALLS.has(frame.method) || frame.method === 'teamwork/skillContext'))
                return read(signal);
            signal?.throwIfAborted();
            const key = JSON.stringify([origin, sessionId]);
            let pending = link.admissions.get(key);
            if (!pending) {
                const controller = new AbortController();
                const result = read(controller.signal).finally(() => {
                    if (link.admissions.get(key)?.controller === controller)
                        link.admissions.delete(key);
                });
                link.admissions.set(key, pending = { controller, result, readers: 0 });
            }
            pending.readers++;
            let cancel;
            try {
                if (!signal)
                    return await pending.result;
                const stopped = new Promise((_, reject) => {
                    cancel = () => reject(signal.reason);
                    signal.addEventListener('abort', cancel, { once: true });
                });
                return await Promise.race([pending.result, stopped]);
            }
            finally {
                if (cancel)
                    signal?.removeEventListener('abort', cancel);
                if (--pending.readers === 0 && link.admissions.get(key) === pending) {
                    link.admissions.delete(key);
                    pending.controller.abort();
                }
            }
        };
        try {
            const operations = this.options.session;
            const request = frame.body?.args?.request;
            if (REFERENCE_CALLS.has(frame.method)) {
                const query = referenceQuery.safeParse(frame.body);
                if (!query.success)
                    throw new PhoneSessionError('invalid_request');
                const { agentId } = query.data.args;
                const denied = await admit(agentId);
                if (denied)
                    return answer(denied.status, denied.body);
                if (!this.composerAllowed(agentId))
                    return answer(403, { error: 'workspace_not_allowed' });
                const response = await post(frame.method, query.data);
                if (response.status === 404)
                    return answer(503, { error: 'configuration_unsupported' });
                return answer(response.status, parseJson(await response.text()));
            }
            if (Object.hasOwn(SESSION_ACTIONS, frame.method) && !SESSION_ACTIONS[frame.method].safeParse(request).success)
                throw new PhoneSessionError('invalid_request');
            if (frame.method === 'session/search') {
                const input = SESSION_SEARCH.safeParse(request);
                if (!input.success)
                    throw new PhoneSessionError('invalid_request');
                const response = await post(frame.method, { args: { request: input.data } });
                if (response.status !== 404)
                    return answer(response.status, parseJson(await response.text()));
                await response.body?.cancel().catch(() => { });
                const value = await this.legacySearch(frame.pairingId, link, origin, input.data.query, signal);
                return answer(200, { type: 'client-response', rpcId: frame.id, result: { ok: true, value } });
            }
            if (Object.hasOwn(uploadSchemas, frame.method)) {
                if (!operations)
                    return answer(503, { error: 'configuration_unsupported' });
                const input = uploadSchemas[frame.method].safeParse(request);
                if (!input.success)
                    throw new PhoneSessionError('invalid_upload');
                const data = input.data;
                let value;
                if ('name' in data) {
                    const admission = await post('session/state', { args: { request: { sessionId: data.sessionId } } });
                    const body = await admission.json();
                    if (!admission.ok || !body.result?.ok)
                        return answer(admission.status, body);
                    const cookie = await this.cookie(link, origin);
                    if (this.links.get(frame.pairingId) !== link)
                        throw new PhoneSessionError('not_found');
                    value = this.uploads.start(frame.pairingId, data, async (stream, signal) => {
                        const query = new URLSearchParams({ sessionId: data.sessionId, name: data.name });
                        const response = await this.fetchHost(`${origin}/api/session/uploadFileBinary?${query}`, {
                            method: 'POST', headers: { cookie, 'content-type': 'application/octet-stream' },
                            body: stream, signal, redirect: 'manual', ...{ duplex: 'half' },
                        });
                        const result = await response.json();
                        if (!response.ok || !result.ok)
                            throw new PhoneSessionError('upload_failed');
                        return result.value;
                    });
                }
                else if (frame.method === 'teamwork/uploadChunk') {
                    const chunk = data;
                    value = await this.uploads.chunk(frame.pairingId, chunk.sessionId, chunk.uploadId, chunk.offset, chunk.data);
                }
                else if (frame.method === 'teamwork/uploadFinish')
                    value = await this.uploads.finish(frame.pairingId, data.sessionId, data.uploadId);
                else {
                    this.uploads.cancel(frame.pairingId, data.sessionId, data.uploadId);
                    value = {};
                }
                return answer(200, { result: { ok: true, value } });
            }
            if (frame.method.startsWith('teamwork/')) {
                if (!operations)
                    return answer(503, { error: 'configuration_unsupported' });
                const sessionId = z.string().min(1).max(256);
                const id = z.string().min(1).max(64);
                const schemas = {
                    'teamwork/turnIndex': z.object({ sessionId, startTurn: z.number().int().nonnegative(), limit: z.number().int().min(1).max(50) }).strict(),
                    'teamwork/sessionWindow': z.object({ sessionId, anchorSeq: z.number().int().nonnegative(), before: z.number().int().min(0).max(50), after: z.number().int().min(0).max(50) }).strict(),
                    'teamwork/commandCatalog': commandCatalog,
                    'teamwork/executeCommand': executeCommand,
                    'teamwork/configuration': z.object({ sessionId: sessionId.optional() }).strict(),
                    'teamwork/selectPermission': z.object({ sessionId, preset: z.string().regex(PRESET_NAME), offerId: z.string().uuid().optional() }).strict(),
                    'teamwork/listFiles': z.object({ sessionId, path: z.string().max(4096) }).strict(),
                    'teamwork/searchFiles': z.object({ sessionId, query: z.string().min(1).max(200) }).strict(),
                    'teamwork/readDocument': z.object({
                        sessionId, path: z.string().min(1).max(4096), offset: z.number().int().nonnegative(),
                        version: z.string().max(128).optional(),
                    }).strict(),
                    'teamwork/readAttachment': z.object({
                        sessionId, offset: z.number().int().nonnegative(),
                        attachment: wireAttachment,
                    }).strict(),
                    'teamwork/readFile': z.object({
                        sessionId, path: z.string().min(1).max(4096), offset: z.number().int().nonnegative().optional(),
                        version: z.string().max(128).optional(),
                    }).strict(),
                    'teamwork/statFile': z.object({ sessionId, path: z.string().min(1).max(4096) }).strict(),
                    'teamwork/changes': z.object({ sessionId, seq: z.number().int().nonnegative() }).strict(),
                    'teamwork/changeDiff': z.object({ sessionId, seq: z.number().int().nonnegative(), index: z.number().int().nonnegative().max(10_000) }).strict(),
                    'teamwork/catalogue': z.object({ teamId: id }).strict(),
                };
                // The skill service validates its full strict request after session admission.
                const schema = SKILL_CALLS.has(frame.method) ? z.object({ sessionId }) : schemas[frame.method]
                    ?? z.object({ sessionId, provider: z.string().min(1), model: z.string().min(1), reasoningEffort: z.string().optional() }).strict();
                const input = schema.safeParse(request);
                if (!input.success)
                    throw new PhoneSessionError('invalid_request');
                await this.cookie(link, origin);
                if (input.data.sessionId) {
                    const denied = await admit(input.data.sessionId);
                    if (denied)
                        return answer(denied.status, denied.body);
                }
                if (this.links.get(frame.pairingId) !== link)
                    throw new PhoneSessionError('not_found');
                if (frame.method === 'teamwork/turnIndex' || frame.method === 'teamwork/sessionWindow') {
                    const id = input.data.sessionId;
                    const query = this.options.sessionHistory?.();
                    if (!query)
                        return answer(503, { error: 'configuration_unsupported' });
                    const readPage = async (beforeSeq, maxMessages) => {
                        const address = { kind: 'session', sessionId: id };
                        const response = await post('session/events', { args: { request: { address, beforeSeq, maxMessages } } });
                        const reply = await response.json();
                        if (!response.ok || !reply.result?.ok)
                            throw new PhoneSessionError('unavailable');
                        return reply.result.value;
                    };
                    try {
                        let value;
                        if (frame.method === 'teamwork/turnIndex') {
                            // State access alone does not grant permission to inspect event bodies.
                            await readPage(1, 1);
                            const { startTurn, limit } = input.data;
                            value = await this.history.index(query, id, startTurn, limit, signal);
                        }
                        else {
                            const { anchorSeq, before, after } = input.data;
                            value = await this.history.window(readPage, id, anchorSeq, before, after, signal);
                        }
                        if (signal?.aborted || this.links.get(frame.pairingId) !== link)
                            throw new PhoneSessionError('not_found');
                        return answer(200, { result: { ok: true, value } });
                    }
                    catch (error) {
                        throw error instanceof PhoneSessionError ? error : new PhoneSessionError('unavailable');
                    }
                }
                if (COMPOSER_CALLS.includes(frame.method)) {
                    const id = input.data.sessionId;
                    const admitted = () => !signal?.aborted && this.links.get(frame.pairingId) === link && this.composerAllowed(id);
                    if (!admitted())
                        throw new PhoneSessionError('not_found');
                    try {
                        let value;
                        if (SKILL_CALLS.has(frame.method)) {
                            if (!operations.skillRequest)
                                throw new PhoneSessionError('unavailable');
                            value = await operations.skillRequest(frame.method, request, admitted, frame.pairingId, signal);
                        }
                        else {
                            if (!operations.commands)
                                throw new PhoneSessionError('unavailable');
                            value = frame.method === 'teamwork/commandCatalog' ? operations.commands.catalog(frame.pairingId, id)
                                : await operations.commands.execute(frame.pairingId, input.data, () => operations.check(id), admitted, signal);
                        }
                        if (!admitted())
                            throw new PhoneSessionError('not_found');
                        return answer(200, { result: { ok: true, value } });
                    }
                    catch (error) {
                        // Native failures may contain message text, paths or credentials.
                        throw error instanceof PhoneSessionError ? error : new PhoneSessionError('unavailable');
                    }
                }
                if (frame.method === 'teamwork/readAttachment') {
                    if (!this.attachments)
                        return answer(503, { error: 'configuration_unsupported' });
                    const claimed = input.data.attachment;
                    const session = input.data.sessionId, offset = input.data.offset;
                    const key = JSON.stringify([claimed.kind, claimed.attachmentId, claimed.bytes, claimed.kind === 'image' ? claimed.mediaType : null]);
                    const prior = link.preview;
                    const owned = offset > 0 && prior?.session === session && prior.key === key ? prior.owned
                        : await resolveSessionAttachment(this.options.sessionHistory?.(), session, claimed);
                    if (!owned || this.links.get(frame.pairingId) !== link)
                        throw new PhoneSessionError('not_found');
                    const value = await this.attachments.read(owned, input.data.offset).catch((error) => {
                        throw error instanceof PhoneSessionError ? error : new PhoneSessionError('not_found');
                    });
                    if (this.links.get(frame.pairingId) !== link)
                        throw new PhoneSessionError('not_found');
                    link.preview = offset + Buffer.byteLength(value.data, 'base64') < value.size ? { session, key, owned } : undefined;
                    return answer(200, { result: { ok: true, value } });
                }
                // A session's files, read only and under its working directory (src/phone-files.ts).
                if (FILE_CALLS.has(frame.method)) {
                    const root = await operations.fileRoot(input.data.sessionId);
                    const { sessionId: id, path, offset, version, seq, index } = input.data;
                    const read = frame.method === 'teamwork/listFiles' ? listDirectory(root, path)
                        : frame.method === 'teamwork/searchFiles' ? searchFiles(root, input.data.query)
                            : frame.method === 'teamwork/readDocument' ? readDocument(root, path, offset, version, operations.officeKit?.())
                                : frame.method === 'teamwork/statFile' ? statFile(root, path)
                                    : frame.method === 'teamwork/changes' ? Promise.resolve().then(() => changeSummary(operations.workspaceChanges?.(), id, seq))
                                        : frame.method === 'teamwork/changeDiff' ? changeDiff(operations.workspaceChanges?.(), root, id, seq, index)
                                            : readText(root, path, offset ?? 0, version);
                    // A file the system will not open (no permission, gone meanwhile) is one the member cannot reach.
                    const value = await read.catch((error) => { throw error instanceof PhoneSessionError ? error : new PhoneSessionError('not_found'); });
                    return answer(200, { result: { ok: true, value } });
                }
                // A team's catalogue as this computer has it, for a computer's settings page on the web console (the server's
                // ADR 0098), read only: installing and removing stay in the panel (ADR 0103).
                if (frame.method === 'teamwork/catalogue') {
                    if (!operations.catalogue)
                        return answer(503, { error: 'configuration_unsupported' });
                    const value = await operations.catalogue(input.data.teamId);
                    return answer(200, { result: { ok: true, value } });
                }
                const value = frame.method === 'teamwork/configuration'
                    ? { ...await operations.configuration(input.data.sessionId), uploads: uploadLimits }
                    : frame.method === 'teamwork/selectPermission'
                        ? await operations.selectPermission(input.data)
                        : await operations.selectModel(input.data);
                return answer(200, { result: { ok: true, value } });
            }
            let uploaded = [];
            let forwarded = frame.body;
            let promptSession;
            if (frame.method === 'session/prompt' && operations) {
                const input = z.object({ sessionId: z.string().min(1) }).safeParse(request);
                if (!input.success)
                    throw new PhoneSessionError('invalid_request');
                const admission = await post('session/state', { args: { request: { sessionId: input.data.sessionId } } });
                const body = await admission.json();
                if (!admission.ok || !body.result?.ok)
                    return answer(admission.status, body);
                if (this.links.get(frame.pairingId) !== link)
                    throw new PhoneSessionError('not_found');
                promptSession = input.data.sessionId;
                const prompt = request;
                if (prompt.requestId && await operations.accepted(promptSession, prompt.requestId)) {
                    return answer(200, { result: { ok: true } });
                }
                await operations.check(promptSession);
                if (Array.isArray(prompt.content)) {
                    uploaded = this.uploads.validate(frame.pairingId, promptSession, prompt.content);
                    const content = this.uploads.resolveImages(prompt.content, uploaded);
                    if (content.some(part => typeof part === 'object' && part !== null && 'type' in part && part.type === 'image')) {
                        await operations.checkImages?.(promptSession);
                    }
                    const body = frame.body;
                    forwarded = { ...body, args: { ...body.args, request: { ...body.args.request, content } } };
                }
            }
            // A phone or the console names a folder; DSH files a session under a workspace only when it is named by id, so a
            // folder that is a workspace goes as that workspace, and the session is listed there instead of under Ungrouped.
            const created = frame.method === 'session/create' ? request : undefined;
            const workspaceId = typeof created?.cwd === 'string' && created.workspaceId === undefined ? this.options.workspaceAt?.(created.cwd) : undefined;
            const response = workspaceId
                ? await post(frame.method, { ...frame.body, args: { ...frame.body.args, request: { ...Object.fromEntries(Object.entries(created).filter(([key]) => key !== 'cwd')), workspaceId } } })
                : await post(frame.method, forwarded);
            const text = await response.text();
            if (promptSession && response.ok && parseJson(text)?.result?.ok) {
                for (const id of uploaded)
                    this.uploads.cancel(frame.pairingId, promptSession, id);
            }
            const body = text ? parseJson(text) : null;
            answer(response.status, frame.method === 'session/list' && response.ok ? this.marked(body) : body);
        }
        catch (error) {
            if (error instanceof PhoneSessionError)
                return answer(200, phoneFailure(error));
            if (signal?.aborted)
                return answer(499, { error: 'request_cancelled' });
            if (error instanceof HostTransportError) {
                link.cookie = undefined;
                this.options.log?.('A phone request could not reach DSH', error.cause ?? error);
                return answer(502, { error: 'dsh_unreachable' });
            }
            this.options.log?.('A remote DSH operation failed', error);
            answer(200, phoneFailure(new PhoneSessionError('unavailable')));
        }
    }
    /**
     * A `session/list` answer with each item's place in DSH's sidebar, as `teamwork: { pinned, archived, workspace }`:
     * its pin and archive marks, and the workspace that lists it (`index` among the workspaces, `position` among its
     * sessions, both DSH's own order) or null when DSH lists it under Ungrouped.
     */
    marked(body) {
        const marks = this.options.marks?.();
        const wire = body;
        const items = wire?.result?.value?.items;
        if (!marks || !wire?.result?.ok || !Array.isArray(items))
            return body;
        const pinned = new Set(marks.pinned), archived = new Set(marks.archived);
        // DSH lists a session under the first workspace that accounts it, as its sidebar does.
        const ancestors = workspaceAncestors(marks.workspaces);
        const workspaces = new Map();
        marks.workspaces.forEach(({ id, title, sessionIds }, index) => sessionIds.forEach((sessionId, position) => {
            if (!workspaces.has(sessionId))
                workspaces.set(sessionId, { id, title, index, position, ...(ancestors[index]?.length ? { ancestors: ancestors[index] } : {}) });
        }));
        const mark = (item) => {
            const id = item?.sessionId;
            return typeof id === 'string'
                ? { ...item, teamwork: { pinned: pinned.has(id), archived: archived.has(id), workspace: workspaces.get(id) ?? null } }
                : item;
        };
        return { ...wire, result: { ...wire.result, value: { ...wire.result.value, items: items.map(mark) } } };
    }
    /** An old client expects one response. Keep the authenticated host stream private so no
     * batch goes to the relay before WorkspaceBridge has filtered the complete reply. */
    async legacySearch(pair, link, origin, query, signal) {
        const cookie = await this.cookie(link, origin);
        const searches = link.searches ??= new Set();
        if (this.links.get(pair) !== link || searches.size >= 4)
            throw new PhoneSessionError('unavailable');
        const controller = new AbortController();
        searches.add(controller);
        const cancel = () => controller.abort();
        const timer = setTimeout(cancel, 15_000);
        signal?.addEventListener('abort', cancel, { once: true });
        let socket;
        try {
            signal?.throwIfAborted();
            const mux = socket = this.hostSocket(origin, cookie);
            const items = [];
            return await new Promise((resolve, reject) => {
                const fail = () => reject(new PhoneSessionError('unavailable'));
                controller.signal.addEventListener('abort', fail, { once: true });
                mux.addEventListener('error', fail);
                mux.addEventListener('close', fail);
                mux.addEventListener('open', () => {
                    if (controller.signal.aborted)
                        return;
                    mux.send(JSON.stringify({ type: 'open', streamId: 'search', endpoint: 'session/searchStream',
                        payload: { args: { request: { query, archived: 'include' } } } }));
                });
                mux.addEventListener('message', event => {
                    const message = serverMuxSchema.safeParse(parseJson(String(event.data)));
                    if (!message.success || message.data.streamId !== 'search' || message.data.type !== 'item')
                        return fail();
                    const frame = SEARCH_FRAME.safeParse(message.data.value);
                    if (!frame.success)
                        return fail();
                    if (frame.data.type === 'done') {
                        if (!frame.data.available)
                            return fail();
                        return resolve({ items, hasMore: frame.data.hasMore });
                    }
                    if (items.length + frame.data.items.length > 20)
                        return fail();
                    items.push(...frame.data.items);
                });
            });
        }
        finally {
            clearTimeout(timer);
            signal?.removeEventListener('abort', cancel);
            searches.delete(controller);
            socket?.close();
        }
    }
    hostSocket(origin, cookie) {
        // Node's WebSocket accepts headers as a non-standard option.
        const Socket = this.options.WebSocket ?? globalThis.WebSocket;
        return new Socket(origin.replace(/^http/, 'ws') + MUX_PATH, { headers: { cookie, origin } });
    }
    mux(pairingId, body) {
        const parsed = clientMuxSchema.safeParse(body);
        if (!parsed.success)
            return;
        const link = this.link(pairingId), message = parsed.data;
        if (message.type === 'open') {
            if (!ALLOWED_STREAMS.has(message.endpoint))
                return this.fail(pairingId, message.streamId, 'stream_not_allowed');
            if (link.streams.has(message.streamId))
                return this.fail(pairingId, message.streamId, 'stream_exists');
            if (message.endpoint === 'session/searchStream') {
                const payload = SEARCH_PAYLOAD.safeParse(message.payload);
                if (!payload.success)
                    return this.fail(pairingId, message.streamId, 'invalid_request');
                message.payload = payload.data;
            }
            link.streams.add(message.streamId);
        }
        else if (!link.streams.has(message.streamId)) {
            // Not a stream this pairing opened: it reaches nothing.
            return;
        }
        if (message.type === 'cancel')
            link.streams.delete(message.streamId);
        const text = JSON.stringify(message);
        if (link.mux?.readyState === 1)
            link.mux.send(text);
        else {
            link.queued.push(text);
            if (!link.mux)
                void this.openMux(pairingId, link);
        }
    }
    async openMux(pairingId, link) {
        const origin = this.origin();
        const Socket = this.options.WebSocket ?? globalThis.WebSocket;
        if (!origin || !Socket)
            return this.closeStreams(pairingId, link, 'no_web_server');
        let cookie;
        try {
            cookie = await this.cookie(link, origin);
        }
        catch (error) {
            link.cookie = undefined;
            this.options.log?.('Could not sign DSH in for the phone', error);
            return this.closeStreams(pairingId, link, 'dsh_unreachable');
        }
        if (this.links.get(pairingId) !== link || link.mux)
            return;
        const mux = this.hostSocket(origin, cookie);
        link.mux = mux;
        mux.addEventListener('open', () => {
            for (const text of link.queued.splice(0))
                mux.send(text);
        });
        mux.addEventListener('message', (event) => {
            if (this.links.get(pairingId) !== link || link.mux !== mux)
                return;
            const message = serverMuxSchema.safeParse(parseJson(String(event.data)));
            if (!message.success)
                return;
            if (message.data.type === 'end' || message.data.type === 'error')
                link.streams.delete(message.data.streamId);
            this.deliver(pairingId, link, message.data);
        });
        mux.addEventListener('close', () => {
            if (link.mux !== mux)
                return;
            link.mux = undefined;
            if (this.links.get(pairingId) === link)
                this.closeStreams(pairingId, link, 'dsh_closed');
        });
    }
    /**
     * Passes one of DSH's mux frames to the phone, made to fit the channel. One
     * that cannot fit ends its stream at both ends instead: a stream with a
     * frame missing would show the phone a different session.
     */
    deliver(pairingId, link, body) {
        const whole = { t: 'mux', pairingId, body };
        const opening = body.value?.type === 'snapshot';
        const frame = fitFrame(opening ? newestRecords(whole, SNAPSHOT_BYTES) : whole);
        if (frame)
            return this.options.send(frame);
        link.streams.delete(body.streamId);
        if (link.mux?.readyState === 1)
            link.mux.send(JSON.stringify({ type: 'cancel', streamId: body.streamId }));
        this.fail(pairingId, body.streamId, 'too_large');
    }
    /** Every open stream of a pairing ends, as DSH itself would end it. */
    closeStreams(pairingId, link, code) {
        link.queued = [];
        for (const streamId of link.streams)
            this.fail(pairingId, streamId, code);
        link.streams.clear();
    }
    fail(pairingId, streamId, code) {
        this.options.send({ t: 'mux', pairingId, body: { type: 'error', streamId, error: { code, message: code, details: {} } } });
    }
    origin() {
        const launch = this.options.launchUrl();
        return launch ? new URL(launch).origin : undefined;
    }
    /** Mark only failed transport calls, never failures in a plugin operation using the same request. */
    async fetchHost(url, init) {
        try {
            return await (this.options.request ?? fetch)(url, init);
        }
        catch (error) {
            if (init.signal?.aborted)
                throw error;
            throw new HostTransportError('DSH request failed', { cause: error });
        }
    }
    /** `/connect` with DSH's launch token and `interactions=answer`: an identity that may answer questions and approvals. */
    cookie(link, origin) {
        link.cookie ??= (async () => {
            const token = new URL(this.options.launchUrl()).searchParams.get('token');
            if (!token)
                throw new HostTransportError('DSH gave no launch token');
            const response = await this.fetchHost(`${origin}/connect?token=${encodeURIComponent(token)}&interactions=answer`, { redirect: 'manual' });
            const cookie = response.headers.getSetCookie().map(c => c.split(';')[0]).join('; ');
            if (!cookie)
                throw new HostTransportError(`DSH refused the launch token (${response.status})`);
            return cookie;
        })();
        const pending = link.cookie;
        pending.catch(() => { if (link.cookie === pending)
            link.cookie = undefined; });
        return pending;
    }
}
class HostTransportError extends Error {
}
function parseJson(text) {
    try {
        return JSON.parse(text);
    }
    catch {
        return undefined;
    }
}
/** What a frame may take of the channel's message, leaving room for nothing else; JSON as the channel encodes it. */
const FRAME_BYTES = MAX_MESSAGE;
/**
 * What a follow's opening snapshot may take: what the screen shows first, sent ahead of everything else over a link
 * that may cross an ocean. Older records stay one "Show earlier messages" (`session/page`) away.
 */
export const SNAPSHOT_BYTES = 256 * 1024;
const bytes = (value) => Buffer.byteLength(JSON.stringify(value));
/** The longest a string stays when a frame is too large, tried in turn; ids and names are far shorter. */
const STRING_CAPS = [64 * 1024, 16 * 1024, 4 * 1024, 1024];
/**
 * A frame for the phone that fits one message of the encrypted channel, or
 * undefined when nothing can make it fit. A frame that fits is passed as it
 * is. A larger one has its long strings (a tool's output, a file written) cut
 * short, which the phone shows only in part anyway; a follow's opening
 * snapshot then keeps its newest records and says it has more, which
 * `session/page` reads back.
 */
export function fitFrame(frame, limit = FRAME_BYTES) {
    // Most frames (a stream's deltas) are far below the limit: a bound proves it without serialising them twice.
    if (sizeBound(frame, limit) <= limit || bytes(frame) <= limit)
        return frame;
    // The current whole-list task state is not transcript output: never shorten one of its entries to fit history.
    const todos = currentTodos(frame);
    let short = frame;
    for (const cap of STRING_CAPS) {
        short = shorten(frame, cap, todos);
        if (bytes(short) <= limit)
            return short;
    }
    // A window of history: a follow's snapshot, or a call's `session/page`.
    const body = short.body;
    const history = body?.value?.type === 'snapshot' ? body.value : body?.result?.value;
    if (!body || !Array.isArray(history?.records))
        return undefined;
    const records = history.records;
    let over = bytes(short) - limit;
    let first = 0;
    // Each record dropped takes its JSON and the comma before the next.
    while (over > 0 && first < records.length)
        over -= bytes(records[first++]) + 1;
    if (over > 0)
        return undefined;
    const kept = { ...history, records: records.slice(first), hasMore: true };
    return { ...short, body: history === body.value ? { ...body, value: kept } : { ...body, result: { ...body.result, value: kept } } };
}
/** The authoritative task array in a follow snapshot or a live todo/write, whose strings must stay whole. */
function currentTodos(frame) {
    const value = frame.body?.value;
    const todos = value?.type === 'snapshot' ? value.projections?.values?.todos
        : value?.type === 'event' && value.event?.type === 'todo/write' ? value.event.data?.todos : undefined;
    return Array.isArray(todos) ? todos : undefined;
}
/**
 * A follow's opening snapshot within `limit`. A tool's output, which the phone shows only in part, is shortened first;
 * then the oldest records go, whole, and it says it has more, which `session/page` reads back. What the member and the
 * agent said stays whole, unless the newest record alone does not fit, which only then is shortened.
 */
export function newestRecords(frame, limit) {
    const fits = (value) => sizeBound(value, limit) <= limit || bytes(value) <= limit;
    if (fits(frame))
        return frame;
    const body = frame.body;
    const history = body?.value;
    if (!body || !history || !Array.isArray(history.records))
        return frame;
    const framed = (records, hasMore) => ({ ...frame, body: { ...body, value: { ...history, records, hasMore } } });
    const tool = (record) => String(record?.event?.type ?? '').startsWith('tool/');
    let records = history.records;
    for (const cap of STRING_CAPS) {
        if (fits(framed(records, history.hasMore)))
            return framed(records, history.hasMore);
        records = history.records.map((record) => (tool(record) ? shorten(record, cap) : record));
    }
    let over = bytes(framed(records, true)) - limit;
    let first = 0;
    // Each record dropped takes its JSON and the comma before the next; the newest always stays.
    while (over > 0 && first < records.length - 1)
        over -= bytes(records[first++]) + 1;
    const kept = framed(records.slice(first), first > 0 ? true : history.hasMore);
    return fits(kept) ? kept : fitFrame(kept, limit) ?? kept;
}
/**
 * An upper bound on `value`'s JSON in UTF-8 bytes, without building it: every UTF-16 unit of a string is counted at
 * six bytes (`\u0000`, the longest escape), and an undefined property as if it were written. It gives up, returning
 * Infinity, as soon as the bound passes `stop`, or at anything but plain JSON data.
 */
export function sizeBound(value, stop) {
    let total = 0;
    const walk = (item) => {
        if (typeof item === 'string')
            total += 2 + 6 * item.length;
        else if (typeof item === 'number' || typeof item === 'bigint')
            total += 24;
        else if (item === null || item === undefined || typeof item === 'boolean')
            total += 9;
        else if (Array.isArray(item)) {
            total += 2 + item.length;
            for (const entry of item)
                if (!walk(entry))
                    return false;
        }
        else if (typeof item === 'object') {
            // Only a plain object's JSON is its own entries: a Date, a Buffer or anything with `toJSON` is measured exactly.
            const prototype = Object.getPrototypeOf(item);
            if ((prototype !== Object.prototype && prototype !== null) || typeof item.toJSON === 'function')
                return false;
            const entries = Object.entries(item);
            total += 2 + entries.length;
            for (const [key, entry] of entries) {
                total += 3 + 6 * key.length;
                if (!walk(entry))
                    return false;
            }
        }
        else
            total += 9;
        return total <= stop;
    };
    return walk(value) ? total : Infinity;
}
function shorten(value, cap, preserve) {
    if (preserve !== undefined && value === preserve)
        return value;
    // Pending input is editable data, not output: truncating it could silently overwrite the original on save.
    if (value && typeof value === 'object' && 'type' in value && value.type === 'agent/inbox/spliced')
        return value;
    if (typeof value === 'string') {
        if (value.length <= cap)
            return value;
        // Never end on half of a surrogate pair.
        const end = /[\uD800-\uDBFF]/.test(value[cap - 1]) ? cap - 1 : cap;
        return value.slice(0, end) + '…';
    }
    if (Array.isArray(value))
        return value.map(item => shorten(item, cap, preserve));
    if (value && typeof value === 'object')
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, key === 'inbox' ? item : shorten(item, cap, preserve)]));
    return value;
}
/** The pairing a cloud computer's server calls the bridge under: there is one, and no phone. */
export const CLOUD_PAIRING = 'cloud';
const routeCallSchema = z.object({ id: z.string().min(1).max(256), method: z.string().min(1).max(128), body: z.unknown() }).strict();
/**
 * `POST /api/teamwork/bridge` on DSH's own web server, registered only where a host provides the token (`tokenFile`):
 * a cloud computer's server makes the calls a phone makes through the relay, `{ id, method, body }` as a `call`
 * frame's, and reads `{ status, body }` as its `result`. DSH's sign-in guards it as it guards `/api/`.
 */
export function bridgeRoute(bridge) {
    return {
        path: `${ROUTE_PREFIX}/bridge`,
        methods: ['POST'],
        requestBody: 'buffered',
        async fetch(request) {
            const input = routeCallSchema.safeParse(parseJson(await request.text()));
            const answer = input.success ? await bridge.answer(CLOUD_PAIRING, input.data.id, input.data.method, input.data.body, request.signal) : { status: 400, body: { error: 'invalid_request' } };
            return new Response(JSON.stringify(answer), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
        },
    };
}
//# sourceMappingURL=bridge.js.map