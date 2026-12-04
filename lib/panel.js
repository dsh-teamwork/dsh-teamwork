/**
 * The Teamwork sidebar panel's wire: what the browser half (`src/web/`) asks
 * the host half for, and the routes that answer it. The routes run the same
 * functions as the `/teamwork` command, in the host process, so the platform
 * token stays here and never reaches the browser. DSH admits only its owner
 * peer to an exact route.
 *
 * This file is imported by both halves, so it imports nothing from the host:
 * `panelRoutes` is handed the host's words (`src/messages.ts`) by its caller.
 */
import { pickLocale } from './locale.js';
/** The knowledge copy's lines in /teamwork status and `dsh-teamwork status`. */
export function knowledgeLines(k) {
    const skipped = k.spaces.filter(space => !space.synced);
    return [
        `Knowledge: ${k.documents} document${k.documents === 1 ? '' : 's'}${k.lastSuccess ? `, last synced ${k.lastSuccess}` : ''}${skipped.length ? `; not syncing ${skipped.map(space => space.name).join(', ')}` : ''}`,
        ...(k.lastError ? [k.lastError] : []),
    ];
}
export const ROUTE_PREFIX = '/api/teamwork';
const json = (value, status = 200) => new Response(JSON.stringify(value ?? null), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
export function panelRoutes(ops, voice) {
    const { say } = voice;
    const text = (value, field) => {
        if (typeof value !== 'string' || !value.trim())
            throw new Error(say('request.missing', { field: say(field) }));
        return value.trim();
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
                if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json'
                    || (site && site !== 'same-origin')
                    || (origin && site !== 'same-origin' && origin !== new URL(request.url).origin)) {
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
    const session = (body) => (typeof body.sessionId === 'string' && body.sessionId ? body.sessionId : undefined);
    return [
        post('state', (body) => ops.state(session(body))),
        post('profile', () => ops.profile()),
        post('summary', (body) => ops.summary(text(body.teamId, 'field.team'))),
        post('team-usage', (body) => ops.teamUsage(text(body.teamId, 'field.team'))),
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
        post('logout', () => ops.logout()),
        post('sign-out-preview', () => ops.signOutPreview()),
        post('knowledge-search', (body) => {
            if (typeof body.query !== 'string' || body.query.length > 200)
                throw new Error(say('request.invalid'));
            return ops.searchKnowledge(text(body.teamId, 'field.team'), body.query);
        }),
        post('team-inbox', (body) => ops.inbox(text(body.teamId, 'field.team'))),
        post('team-artifacts', (body) => {
            if (body.list !== 'mine' && body.list !== 'shared' && body.list !== 'all')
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
        post('local-plugins', () => ops.localPlugins()),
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
        post('catalog', (body) => ops.catalog(text(body.teamId, 'field.team'))),
        post('here', (body) => {
            if (typeof body.on !== 'boolean')
                throw new Error(say('request.invalid'));
            return ops.here(text(body.teamId, 'field.team'), text(body.id, 'field.config'), body.on);
        }),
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