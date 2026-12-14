/**
 * The Teamwork sidebar panel's wire: what the browser half (`src/web/`) asks
 * the host half for, and the routes that answer it. The routes run the same
 * functions as the `/teamwork-cli` command, in the host process, so the platform
 * token stays here and never reaches the browser. DSH admits only its owner
 * peer to an exact route.
 *
 * This file is imported by both halves, so it imports nothing from the host:
 * `panelRoutes` is handed the host's words (`src/messages.ts`) by its caller.
 */
import { pickLocale } from './locale.js';
/** Only a loopback HTTP(S) origin can identify a local settings page. */
export function localPanelOrigin(url) {
    return (url.protocol === 'http:' || url.protocol === 'https:') && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
}
/** The largest attachment the platform stores, 20 MiB, and so the largest upload `knowledge-attach` reads. */
export const MAX_PANEL_ATTACHMENT = 20 << 20;
/** The knowledge copy's lines in `teamwork dsh status`. */
export function knowledgeLines(k) {
    const skipped = k.spaces.filter(space => !space.synced);
    return [
        `Knowledge: ${k.documents} document${k.documents === 1 ? '' : 's'}${k.lastSuccess ? `, last synced ${k.lastSuccess}` : ''}${skipped.length ? `; not syncing ${skipped.map(space => space.name).join(', ')}` : ''}`,
        ...(k.recovery ? [`Recovered knowledge files: ${k.recovery.directory}`] : []),
        ...(k.lastError ? [k.lastError] : []),
    ];
}
export const ROUTE_PREFIX = '/api/teamwork';
// The native Web tunnel sets it on the one request each tunnel carries, replacing any inbound value (src/web-relay.ts).
// Presence can only deny; it never grants access.
export const REMOTE_PANEL_HEADER = 'x-teamwork-remote-web';
// What only this computer's owner may change: access, the PIN, native Web and phones. A browser must send a loopback
// Origin on the listener's own protocol and port; a request with no Origin needs its carrier's word (`localCaller`).
const localManagement = new Set(['self-update', 'access', 'set-access', 'owner-pin', 'native-web', 'native-web-disconnect', 'pair-phone', 'decide-phone', 'revoke-phone']);
/** A request's body, read until it passes `most` bytes: then null, the rest left unread. */
async function readCapped(request, most) {
    const reader = request.body?.getReader();
    if (!reader)
        return new Uint8Array();
    const chunks = [];
    let size = 0;
    try {
        for (;;) {
            const part = await reader.read();
            if (part.done)
                break;
            size += part.value.length;
            if (size > most)
                return null;
            chunks.push(part.value);
        }
    }
    finally {
        await reader.cancel().catch(() => { });
    }
    const out = new Uint8Array(size);
    let at = 0;
    for (const chunk of chunks) {
        out.set(chunk, at);
        at += chunk.length;
    }
    return out;
}
const json = (value, status = 200) => new Response(JSON.stringify(value ?? null), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
/**
 * Whether a request with no Origin is DSH Desktop's own window: a Desktop profile whose listener is on loopback and
 * trusts no remote authority, reached under that listener's own Host. Connection has admitted it as the owner; native
 * Web, the one remote path onto such a listener, marks what it forwards and is refused before this is asked.
 */
export function desktopWindowRequest(request, listener, host) {
    return host.desktop && host.remoteAuthorities === false && !!listener && localPanelOrigin(listener) && request.headers.get('host') === listener.host;
}
export function panelRoutes(ops, voice, hostOrigin, localCaller) {
    const { say } = voice;
    const text = (value, field) => {
        if (typeof value !== 'string' || !value.trim())
            throw new Error(say('request.missing', { field: say(field) }));
        return value.trim();
    };
    /** What a request asks this computer to keep of an item; null takes it off. */
    const keepOf = (value) => {
        if (value === null)
            return null;
        const keep = value;
        if (keep?.mode === 'latest' && keep.version === undefined)
            return { mode: 'latest' };
        if (keep?.mode === 'pinned' && Number.isSafeInteger(keep.version) && keep.version >= 1)
            return { mode: 'pinned', version: keep.version };
        throw new Error(say('request.invalid'));
    };
    /** An MCP template as the panel sends it; its rules (an address, no literal secret) are the server's to check. */
    const mcpTemplate = (value) => {
        const data = value;
        const strings = (record) => !!record && typeof record === 'object' && Object.values(record).every(v => typeof v === 'string');
        if (!data || typeof data.serverName !== 'string' || data.transport !== 'streamable-http' || typeof data.url !== 'string' || typeof data.description !== 'string'
            || !strings(data.headers) || !Array.isArray(data.credentials)
            || !data.credentials.every(c => !!c && typeof c.ref === 'string' && typeof c.label === 'string' && (c.help === undefined || typeof c.help === 'string')))
            throw new Error(say('request.invalid'));
        return { serverName: data.serverName, transport: 'streamable-http', url: data.url, headers: data.headers,
            credentials: data.credentials.map(c => ({ ref: c.ref, label: c.label, ...(c.help ? { help: c.help } : {}) })), description: data.description };
    };
    const post = (name, handle) => ({
        path: `${ROUTE_PREFIX}/${name}`,
        methods: ['POST'],
        requestBody: 'buffered',
        fetch: (request) => {
            const locale = request.headers.get('x-teamwork-locale');
            return voice.speak(async () => {
                const origin = request.headers.get('origin');
                const site = request.headers.get('sec-fetch-site');
                if (localManagement.has(name) && request.headers.has(REMOTE_PANEL_HEADER))
                    return json({ error: say('request.localSettings') }, 403);
                const settings = localManagement.has(name);
                if (settings) {
                    // The Host's fetch dispatcher may normalize request.url. Trust its listening origin, not a forwarded header.
                    let local = false;
                    try {
                        const listener = hostOrigin?.();
                        const expected = new URL(listener ?? request.url);
                        if (origin === null) {
                            local = !site && localCaller?.(request, listener ? expected : null) === true;
                        }
                        else {
                            const actual = new URL(origin);
                            local = localPanelOrigin(actual) && localPanelOrigin(expected) && actual.origin === origin &&
                                (listener ? actual.protocol === expected.protocol && actual.port === expected.port : actual.origin === expected.origin);
                        }
                    }
                    catch { /* missing or malformed origins are never local authority */ }
                    if (!local)
                        return json({ error: say('request.localSettings') }, 403);
                }
                if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json'
                    || (site && site !== 'same-origin')
                    || (!settings && origin && site !== 'same-origin' && origin !== new URL(request.url).origin)) {
                    return json({ error: say('request.invalid') }, 403);
                }
                let body = {};
                try {
                    const raw = await request.text();
                    if (raw)
                        body = JSON.parse(raw);
                }
                catch {
                    return json({ error: say('request.invalid') }, 400);
                }
                try {
                    return json((await handle(body)) ?? {});
                }
                catch (error) {
                    return json({ error: error.message || say('request.failed') }, 400);
                }
            }, locale ? pickLocale(locale) : undefined);
        },
    });
    // A file to attach goes as its bytes, not as JSON: the team, document and name are the query. Its type is not one a
    // form may send, so another site's page cannot post one without the browser asking this DSH first.
    const attach = {
        path: `${ROUTE_PREFIX}/knowledge-attach`,
        methods: ['POST'],
        // Streamed, so a body past the limit is refused as it arrives rather than held whole first.
        requestBody: 'streaming',
        fetch: (request) => {
            const locale = request.headers.get('x-teamwork-locale');
            return voice.speak(async () => {
                const site = request.headers.get('sec-fetch-site');
                const origin = request.headers.get('origin');
                if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/octet-stream'
                    || (site && site !== 'same-origin')
                    || (origin && site !== 'same-origin' && origin !== new URL(request.url).origin)) {
                    return json({ error: say('request.invalid') }, 403);
                }
                try {
                    const query = new URL(request.url).searchParams;
                    const name = query.get('name') ?? '';
                    if (!name || name.length > 255 || /[/\\\u0000-\u001f]/.test(name))
                        throw new Error(say('request.invalid'));
                    const declared = Number(request.headers.get('content-length') ?? '0');
                    if (declared > MAX_PANEL_ATTACHMENT)
                        throw new Error(say('request.invalid'));
                    const bytes = await readCapped(request, MAX_PANEL_ATTACHMENT);
                    if (!bytes?.length)
                        throw new Error(say('request.invalid'));
                    return json(await ops.knowledgeAttach(text(query.get('team'), 'field.team'), text(query.get('document'), 'field.document'), name, bytes));
                }
                catch (error) {
                    // The platform's refusal code (`knowledge_name_taken`, `knowledge_team_full`, …), so the panel words it.
                    const code = typeof error.code === 'string' ? error.code : '';
                    return json({ error: error.message || say('request.failed'), ...(code ? { code } : {}) }, 400);
                }
            }, locale ? pickLocale(locale) : undefined);
        },
    };
    const session = (body) => (typeof body.sessionId === 'string' && body.sessionId ? body.sessionId : undefined);
    return [
        attach,
        post('state', (body) => ops.state(session(body))),
        post('access', () => ops.readAccess()),
        post('set-access', body => {
            if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 2)
                throw new Error(say('request.invalid'));
            if (typeof body.enabled === 'boolean' && 'teamId' in body)
                return ops.setAccess({ teamId: text(body.teamId, 'field.team'), enabled: body.enabled });
            if (typeof body.relocatedId === 'string' && 'teamId' in body)
                return ops.setAccess({ teamId: text(body.teamId, 'field.team'), relocatedId: body.relocatedId });
            const { mode, workspaceIds } = body;
            if ((mode !== 'team' && mode !== 'selected' && mode !== 'all') || !Array.isArray(workspaceIds)
                || workspaceIds.some(id => typeof id !== 'string' || !id.trim() || id.length > 256) || new Set(workspaceIds).size !== workspaceIds.length
                || (mode !== 'selected' && workspaceIds.length))
                throw new Error(say('request.invalid'));
            return ops.setAccess({ mode, workspaceIds });
        }),
        post('sidebar', body => { if (!ops.saveSidebar)
            throw new Error(say('request.failed')); return ops.saveSidebar(body.preferences); }),
        post('profile', () => ops.profile()),
        post('summary', (body) => ops.summary(text(body.teamId, 'field.team'))),
        post('team-usage', (body) => {
            if (body.days !== undefined && ![7, 30, 90].includes(Number(body.days)))
                throw new Error('Invalid usage period');
            return ops.teamUsage(text(body.teamId, 'field.team'), body.days === undefined ? undefined : Number(body.days));
        }),
        post('update-profile', (body) => {
            if (body.name !== undefined && body.name !== null && (typeof body.name !== 'string' || body.name.length > 80))
                throw new Error(say('profile.nameTooLong'));
            if (body.locale !== 'en' && body.locale !== 'zh-CN')
                throw new Error(say('profile.badLocale'));
            return ops.updateProfile(body.name === undefined ? { locale: body.locale } : { name: body.name, locale: body.locale });
        }),
        post('login', (body) => ops.login(body.manual === true)),
        post('authorize', (body) => ops.authorize(text(body.code, 'field.code'))),
        post('sync', () => ops.sync()),
        post('knowledge-recovery-ack', body => {
            if (typeof body.id !== 'string' || !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(body.id))
                throw new Error(say('request.invalid'));
            return ops.acknowledgeKnowledgeRecovery(body.id);
        }),
        post('knowledge-sync', () => ops.syncKnowledge()),
        post('logout', () => ops.logout()),
        post('sign-out-preview', () => ops.signOutPreview()),
        post('knowledge-search', (body) => {
            if (typeof body.query !== 'string' || body.query.length > 200)
                throw new Error(say('request.invalid'));
            return ops.searchKnowledge(text(body.teamId, 'field.team'), body.query);
        }),
        post('team-artifacts', (body) => {
            if (body.list !== 'mine' && body.list !== 'shared')
                throw new Error(say('request.invalid'));
            if (body.before !== undefined && (typeof body.before !== 'string' || body.before.length > 100))
                throw new Error(say('request.invalid'));
            return ops.artifacts(text(body.teamId, 'field.team'), body.list, body.before);
        }),
        post('team-api', (body) => {
            const query = body.query ?? '';
            if (typeof body.method !== 'string' || typeof body.path !== 'string' || body.path.length > 400 || typeof query !== 'string' || query.length > 1000)
                throw new Error(say('request.invalid'));
            return ops.teamApi(body.method, body.path, query, body.body);
        }),
        post('artifact-view', (body) => {
            if (typeof body.version !== 'number' || !Number.isInteger(body.version) || body.version < 1)
                throw new Error(say('request.invalid'));
            return ops.artifactView(text(body.teamId, 'field.team'), text(body.artifactId, 'field.artifact'), body.version, typeof body.parent === 'string' ? body.parent : undefined);
        }),
        post('knowledge-files', (body) => ops.knowledgeFiles(text(body.teamId, 'field.team'), text(body.documentId, 'field.document'))),
        post('knowledge-copy', (body) => ops.knowledgeCopy(text(body.teamId, 'field.team'), text(body.documentId, 'field.document'))),
        post('knowledge-space', (body) => {
            if (typeof body.synced !== 'boolean')
                throw new Error(say('request.invalid'));
            return ops.chooseKnowledgeSpace(text(body.spaceId, 'field.space'), body.synced);
        }),
        // A path is taken as given, never trimmed: a folder's name may end in a space.
        post('workspace', (body) => {
            if (typeof body.path !== 'string' || !body.path)
                throw new Error(say('request.missing', { field: say('field.workspace') }));
            return ops.setWorkspace(text(body.teamId, 'field.team'), body.path);
        }),
        post('server', (body) => ops.setServer(body.server === null ? null : text(body.server, 'field.server'))),
        post('use', async (body) => ({ message: await ops.use(text(body.sessionId, 'field.session'), text(body.id, 'field.config')) })),
        post('install', async (body) => ({ message: await ops.install(text(body.id, 'field.plugin'), text(body.version, 'field.version')) })),
        post('replace-plugin', async (body) => ({ message: await ops.replacePlugin(text(body.id, 'field.plugin'), text(body.version, 'field.version')) })),
        post('self-update', body => ops.selfUpdate(body.target === undefined ? undefined : text(body.target, 'field.version'), body.refresh === true)),
        post('local-plugins', () => ops.localPlugins()),
        post('uninstall-plugin', async (body) => ({ message: await ops.uninstallPlugin(body.teamId === null || body.teamId === undefined ? null : text(body.teamId, 'field.team'), body.id === null || body.id === undefined ? null : text(body.id, 'field.plugin'), text(body.name, 'field.plugin')) })),
        post('plugin-enabled', async (body) => {
            if (typeof body.enabled !== 'boolean')
                throw new Error(say('request.invalid'));
            return { message: await ops.setPluginEnabled(text(body.name, 'field.plugin'), body.enabled) };
        }),
        post('withdraw', async (body) => ({ message: await ops.withdraw(text(body.teamId, 'field.team'), text(body.id, 'field.config')) })),
        post('prepare-share', (body) => ops.preparePluginShare(text(body.teamId, 'field.team'), text(body.name, 'field.plugin'), text(body.version, 'field.version'))),
        post('share-plugin', (body) => {
            if (typeof body.description !== 'string' || [...body.description].length > 1000 || typeof body.baseVersion !== 'number' || !Number.isInteger(body.baseVersion) || body.baseVersion < 0)
                throw new Error(say('request.invalid'));
            const input = {
                previewId: text(body.previewId, 'field.plugin'), teamId: text(body.teamId, 'field.team'),
                name: text(body.name, 'field.config'), description: body.description, baseVersion: body.baseVersion,
            };
            if ([...input.name].length > 120)
                throw new Error(say('request.invalid'));
            if (body.configId !== undefined)
                input.configId = text(body.configId, 'field.config');
            return ops.sharePlugin(input);
        }),
        post('discard-share', (body) => ops.discardPluginShare(text(body.previewId, 'field.plugin'))),
        post('local-presets', () => ops.localPresets()),
        post('prepare-preset-share', (body) => ops.preparePresetShare(text(body.teamId, 'field.team'), text(body.localId, 'field.config'))),
        post('share-preset', (body) => {
            if (typeof body.description !== 'string' || [...body.description].length > 1000 || typeof body.baseVersion !== 'number' || !Number.isInteger(body.baseVersion) || body.baseVersion < 0)
                throw new Error(say('request.invalid'));
            const input = {
                previewId: text(body.previewId, 'field.config'), teamId: text(body.teamId, 'field.team'),
                name: text(body.name, 'field.config'), description: body.description, baseVersion: body.baseVersion,
            };
            if ([...input.name].length > 120)
                throw new Error(say('request.invalid'));
            if (body.configId !== undefined)
                input.configId = text(body.configId, 'field.config');
            return ops.sharePreset(input);
        }),
        post('discard-preset-share', (body) => ops.discardPresetShare(text(body.previewId, 'field.config'))),
        post('local-skills', () => ops.localSkills()),
        post('local-mcp', () => ops.localMcp()),
        post('prepare-skill-share', (body) => ops.prepareSkillShare(text(body.teamId, 'field.team'), text(body.localId, 'field.config'))),
        post('share-skill', (body) => {
            if (typeof body.baseVersion !== 'number' || !Number.isInteger(body.baseVersion) || body.baseVersion < 0)
                throw new Error(say('request.invalid'));
            const input = { previewId: text(body.previewId, 'field.config'), teamId: text(body.teamId, 'field.team'), name: text(body.name, 'field.config'), baseVersion: body.baseVersion };
            if ([...input.name].length > 120)
                throw new Error(say('request.invalid'));
            if (body.configId !== undefined)
                input.configId = text(body.configId, 'field.config');
            return ops.shareSkill(input);
        }),
        post('discard-skill-share', (body) => ops.discardSkillShare(text(body.previewId, 'field.config'))),
        post('mcp-targets', (body) => ops.mcpTargets(text(body.teamId, 'field.team'))),
        post('share-mcp', (body) => {
            if (typeof body.baseVersion !== 'number' || !Number.isInteger(body.baseVersion) || body.baseVersion < 0)
                throw new Error(say('request.invalid'));
            const input = { teamId: text(body.teamId, 'field.team'), name: text(body.name, 'field.config'), data: mcpTemplate(body.data), baseVersion: body.baseVersion };
            if ([...input.name].length > 120)
                throw new Error(say('request.invalid'));
            if (body.configId !== undefined)
                input.configId = text(body.configId, 'field.config');
            return ops.shareMcp(input);
        }),
        post('catalog', (body) => ops.catalog(text(body.teamId, 'field.team'))),
        post('here', (body) => ops.here(text(body.teamId, 'field.team'), text(body.id, 'field.config'), keepOf(body.keep))),
        post('credential', (body) => ops.setCredential(text(body.teamId, 'field.team'), text(body.id, 'field.config'), text(body.ref, 'field.config'), typeof body.value === 'string' ? body.value : '')),
        post('confirm-mcp', (body) => ops.confirmMcp(text(body.teamId, 'field.team'), text(body.id, 'field.config'))),
        post('owner-pin', body => {
            if (body.pin !== null && typeof body.pin !== 'string')
                throw new Error(say('request.invalid'));
            return ops.setOwnerPin(body.pin);
        }),
        post('native-web', body => {
            if (typeof body.enabled !== 'boolean')
                throw new Error(say('request.invalid'));
            return ops.setNativeWeb(body.enabled);
        }),
        post('native-web-disconnect', () => ops.disconnectNativeWeb()),
        post('pair-phone', () => ops.pairPhone()),
        post('decide-phone', (body) => ops.decidePhone(text(body.id, 'field.device'), body.accept === true, typeof body.safetyCode === 'string' ? body.safetyCode : undefined)),
        post('revoke-phone', (body) => ops.revokePhone(text(body.id, 'field.device'))),
    ];
}
//# sourceMappingURL=panel.js.map