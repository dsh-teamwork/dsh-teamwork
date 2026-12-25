/**
 * What the panel may ask of the platform as the member themself, and how it shows an artifact here.
 *
 * The panel's `team-api` route forwards a request to the platform with the token this host holds, which never reaches
 * the browser. Only the knowledge, artifact, loop and read-only team-configuration routes the console's own screens call,
 * and what waits on the member with their seen marks, pass (`teamApiAllowed`), each by its method; anything else, and
 * the artifact view address, is refused before it leaves this computer.
 *
 * An artifact is shown in a sandboxed frame from the plugin on desktop or DSH on the web: the
 * platform admits only the console as a frame's parent. `ArtifactViews` mints the platform's view address for a
 * version, keeps it under a random key, and serves its files at `/teamwork-a/{key}/{path}` with the platform's own
 * sandbox, so a page that is served here runs in an opaque origin and cannot reach DSH. The key is the capability: it
 * holds for an hour, and the newest 200 are kept.
 */
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { hostname } from 'node:os';
import { say } from './messages.js';
const segment = '(?!\\.{1,2}(?:/|$))[A-Za-z0-9._~-]{1,100}';
const stateSegment = '(?!\\.{1,2}(?:/|$))[A-Za-z0-9_.-]{1,64}';
const team = `teams/${segment}`;
const allowed = [
    // What waits on the member in every team, and the mark that says they looked (the amber dots, platform ADR 0107).
    [['GET'], /^attention$/],
    [['POST'], new RegExp(`^${team}/seen$`)],
    [['GET'], new RegExp(`^${team}$`)],
    // The home's Recent team updates read the same published configuration as the console.
    [['GET'], new RegExp(`^${team}/configs$`)],
    [['GET'], new RegExp(`^${team}/artifacts$`)],
    [['GET'], new RegExp(`^${team}/artifacts/deleted$`)],
    [['GET'], new RegExp(`^${team}/artifacts/${segment}/runtime$`)],
    [['GET'], new RegExp(`^${team}/artifacts/${segment}/state:dictionary$`)],
    [['GET', 'PUT', 'DELETE'], new RegExp(`^${team}/artifacts/${segment}/state/${stateSegment}(?:/${stateSegment}){0,7}$`)],
    [['POST'], new RegExp(`^${team}/artifacts/${segment}/state:query$`)],
    [['POST'], new RegExp(`^${team}/artifacts/${segment}/archive$`)],
    [['DELETE'], new RegExp(`^${team}/artifacts/permanent/${segment}$`)],
    [['POST'], new RegExp(`^${team}/artifacts/deleted/${segment}/restore$`)],
    [['DELETE'], new RegExp(`^${team}/artifacts/deleted/${segment}$`)],
    [['GET', 'PATCH', 'DELETE'], new RegExp(`^${team}/artifacts/${segment}$`)],
    [['GET'], new RegExp(`^${team}/artifacts/${segment}/activity$`)],
    [['PUT'], new RegExp(`^${team}/artifacts/${segment}/sharing$`)],
    [['POST'], new RegExp(`^${team}/artifacts/${segment}/versions/[1-9][0-9]{0,8}/restore$`)],
    // Invitations submit applications only; membership decisions are not panel routes.
    [['GET', 'POST'], new RegExp(`^${team}/invites$`)],
    [['DELETE'], new RegExp(`^${team}/invites/${segment}$`)],
    // The Loops workspace: explicit, reviewed person actions; never arbitrary action names.
    [['GET', 'POST'], new RegExp(`^${team}/loops$`)],
    [['POST'], new RegExp(`^${team}/loops/read$`)],
    [['GET', 'DELETE'], new RegExp(`^${team}/loops/${segment}$`)],
    [['POST'], new RegExp(`^${team}/loops/${segment}/(?:claim|decline|complete|snooze|reply|forward|follow-up|guidance|archive|restore)$`)],
    [['GET'], new RegExp(`^${team}/loop-drafts$`)],
    [['PUT', 'DELETE'], new RegExp(`^${team}/loop-drafts/${segment}$`)],
    [['POST'], new RegExp(`^${team}/loop-drafts/${segment}/send$`)],
    // Knowledge as the console's screens use it, but its attachments, which are files, not JSON.
    [['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], new RegExp(`^${team}/knowledge(?:/${segment})*$`)],
];
/** Whether the panel may send `method` to `path` (relative to `/api/`, without its query). */
export function teamApiAllowed(method, path) {
    if (/\/attachments(?:\/|$)/.test(path))
        return false;
    return allowed.some(([methods, pattern]) => methods.includes(method) && pattern.test(path));
}
/**
 * The team an admitted path acts in, whose membership the host checks before it is sent; null for the one path that
 * reads every team of the member at once (`attention`), which needs only their sign-in.
 */
export function teamApiTeam(path) {
    if (path === 'attention')
        return null;
    return decodeURIComponent(path.split('/')[1] ?? '');
}
/** The member-wide response must expose only enabled teams, never unscoped totals. */
export function visibleAttention(body, allowed) {
    const rows = body && typeof body === 'object' && 'teams' in body && Array.isArray(body.teams) ? body.teams : [];
    return { teams: rows.filter(row => typeof row?.teamId === 'string' && allowed(row.teamId)) };
}
/** Shared host boundary for the panel's JSON requests and paginated artifact list. */
export function panelTeamRequests(client, teamEnabled) {
    return {
        async artifacts(teamId, list, before) {
            if (!teamEnabled(teamId))
                throw new Error(say('summary.team'));
            return client.listArtifacts(teamId, list, before, AbortSignal.timeout(15000));
        },
        async teamApi(method, path, query, body) {
            // The panel acts for the member themself, from this computer: the console's routes, by their method, and no other.
            if (!teamApiAllowed(method, path))
                throw new Error(say('request.invalid'));
            const teamId = teamApiTeam(path);
            if (teamId === null ? !client.authenticated() : !teamEnabled(teamId))
                throw new Error(say('summary.team'));
            const result = await client.teamApi(method, path, query, method === 'GET' || method === 'DELETE' ? undefined : body ?? {}, { actor: 'person', computer: hostname().slice(0, 64) });
            return path === 'attention' ? { ...result, body: visibleAttention(result.body, teamEnabled) } : result;
        },
    };
}
/** Where served views live on this DSH's web server. */
export const VIEW_PREFIX = '/teamwork-a';
const KEPT = 60 * 60 * 1000;
const MOST = 200;
/** A view address this close to its end is minted again before a file is read through it. */
const RENEW_BEFORE = 5 * 60 * 1000;
export class ArtifactViews {
    source;
    now;
    lifetime = new AbortController();
    held = new Map();
    constructor(source, now = () => Date.now()) {
        this.source = source;
        this.now = now;
    }
    /** A key for a version, which the member may read: the platform says so as it mints the address. */
    async open(teamId, artifactId, version, parent) {
        const { signal } = this.lifetime;
        if (!this.source.allowed(teamId))
            throw new Error('View unavailable');
        const address = await this.source.mint(teamId, artifactId, version);
        if (signal.aborted || !this.source.allowed(teamId))
            throw new Error('View unavailable');
        this.forget();
        const key = randomBytes(32).toString('base64url');
        const until = this.now() + KEPT;
        this.held.set(key, { teamId, artifactId, version, parent: webOrigin(parent), until, upstream: { url: address.url, expires: Date.parse(address.expiresAt) || until } });
        while (this.held.size > MOST)
            this.held.delete(this.held.keys().next().value);
        return { path: `${VIEW_PREFIX}/${key}/`, expiresAt: new Date(until).toISOString() };
    }
    /** Forgets every key, as signing out does. */
    clear() { this.held.clear(); this.lifetime.abort(); this.lifetime = new AbortController(); }
    forget() {
        const now = this.now();
        for (const [key, held] of this.held)
            if (held.until <= now)
                this.held.delete(key);
    }
    /** Answers `GET /teamwork-a/{key}/{path}`: the file through the platform, with its sandbox, or a 404 that says nothing. */
    async serve(request, desktopOrigin) {
        const pathname = new URL(request.url).pathname;
        const rest = pathname.slice(VIEW_PREFIX.length + 1);
        const slash = rest.indexOf('/');
        const key = slash < 0 ? rest : rest.slice(0, slash);
        const held = this.held.get(key);
        const active = () => !!held && this.held.get(key) === held && this.now() < held.until && this.source.allowed(held.teamId);
        if (!held || !active())
            return gone();
        if (desktopOrigin && held.parent !== DESKTOP_ORIGIN)
            return gone();
        const signal = AbortSignal.any([this.lifetime.signal, request.signal, AbortSignal.timeout(60000)]);
        // Relative addresses in the page resolve under the key only with the slash.
        if (slash < 0)
            return new Response(null, { status: 302, headers: { location: `${VIEW_PREFIX}/${key}/`, 'cache-control': 'no-store' } });
        const file = rest.slice(slash + 1);
        // A file stays under its version: no dot segment, encoded or not, and no backslash climbs out of it.
        if (file.split('/').some(part => /^(?:\.|%2e){1,2}$/i.test(part)) || /\\|%5c/i.test(file))
            return gone();
        try {
            if (!held.upstream || held.upstream.expires - RENEW_BEFORE <= this.now()) {
                const address = await this.source.mint(held.teamId, held.artifactId, held.version);
                if (!active())
                    return gone();
                held.upstream = { url: address.url, expires: Date.parse(address.expiresAt) || this.now() + RENEW_BEFORE * 2 };
            }
            const ask = {};
            const tag = request.headers.get('if-none-match');
            if (tag)
                ask['if-none-match'] = tag;
            // The page runtime the platform injects is served at the origin root (`/_rt/{digest}.js`), beside rather
            // than inside the view address. Fetch that one kind of root file, and keep every artifact file under its view.
            const runtime = /^_rt\/[0-9a-f]{64}\.js$/.test(file);
            const target = runtime ? new URL('/' + file, held.upstream.url).href : new URL(file, held.upstream.url).href;
            if (!runtime && !target.startsWith(held.upstream.url))
                return gone();
            const got = await this.source.fetch(target, { headers: ask, signal });
            if (!active() || (got.status !== 200 && got.status !== 304)) {
                await got.body?.cancel();
                return gone();
            }
            const headers = new Headers();
            for (const name of ['content-type', 'content-length', 'etag']) {
                const value = got.headers.get(name);
                if (value)
                    headers.set(name, value);
            }
            const policy = got.headers.get('content-security-policy');
            sandbox(headers, desktopOrigin && policy ? policy.replaceAll(held.upstream.url, `${desktopOrigin}${VIEW_PREFIX}/${key}/`) : policy, held.parent);
            if (desktopOrigin)
                headers.set('access-control-allow-origin', 'null');
            if (request.method === 'HEAD' || got.status === 304) {
                await got.body?.cancel();
                return new Response(null, { status: got.status, headers });
            }
            const html = (got.headers.get('content-type') ?? '').toLowerCase().startsWith('text/html');
            if (!html)
                return new Response(got.body, { status: got.status, headers });
            // The platform puts its runtime script at the origin root. Inside this DSH's view it has to stay under the
            // view's key, where this route can fetch it and the profile can run the page's data bridge.
            const page = Buffer.from(await got.arrayBuffer());
            const original = page.toString('latin1');
            const rewritten = original.replace(/(<script\b[^>]*\bsrc=)(["'])\/_rt\/([^"'\s>]+)\2/gi, (_tag, head, quote, file) => `${head}${quote}_rt/${file}${quote}`);
            if (rewritten === original)
                return new Response(page, { status: got.status, headers });
            headers.delete('content-length');
            headers.set('content-length', String(Buffer.byteLength(rewritten, 'latin1')));
            return new Response(Buffer.from(rewritten, 'latin1'), { status: got.status, headers });
        }
        catch {
            return gone();
        }
    }
}
/**
 * The desktop app's own pages. Its panel frames `/teamwork-a/` from here, so without it in
 * `frame-ancestors` the browser refuses every artifact and the frame stays blank. `URL.origin` is `null` for this
 * scheme, so it is named whole.
 */
const DESKTOP_ORIGIN = 'dsh-app://app';
// DSH rejects cross-site iframe requests before invoking registered resources. Only
// desktop frames use this loopback origin; it exposes no DSH routes or credentials.
export function desktopPreview(views) {
    let ready;
    const server = createServer(async (req, res) => {
        const abort = new AbortController();
        res.on('close', () => abort.abort());
        res.on('error', () => abort.abort());
        try {
            const host = `127.0.0.1:${req.socket.localPort}`;
            if (req.headers.host !== host || !req.url?.startsWith(`${VIEW_PREFIX}/`) || !['GET', 'HEAD'].includes(req.method ?? '')) {
                res.writeHead(404).end();
                return;
            }
            const origin = `http://${host}`;
            const url = new URL(origin + req.url);
            if (!url.pathname.startsWith(`${VIEW_PREFIX}/`)) {
                res.writeHead(404).end();
                return;
            }
            const tag = req.headers['if-none-match'];
            const response = await views.serve(new Request(url, { method: req.method, signal: abort.signal, headers: tag ? { 'if-none-match': tag } : {} }), origin);
            response.headers.forEach((value, name) => res.setHeader(name, value));
            res.writeHead(response.status);
            if (!response.body) {
                res.end();
                return;
            }
            const reader = response.body.getReader();
            try {
                while (!abort.signal.aborted && !res.destroyed) {
                    const { done, value } = await reader.read();
                    if (done || abort.signal.aborted || res.destroyed)
                        break;
                    if (res.write(value))
                        continue;
                    await new Promise((resolve) => {
                        const wake = () => {
                            res.off('drain', wake);
                            res.off('close', wake);
                            res.off('error', wake);
                            abort.signal.removeEventListener('abort', wake);
                            resolve();
                        };
                        res.once('drain', wake);
                        res.once('close', wake);
                        res.once('error', wake);
                        abort.signal.addEventListener('abort', wake, { once: true });
                    });
                }
            }
            finally {
                await reader.cancel().catch(() => { });
                reader.releaseLock();
                if (abort.signal.aborted || res.destroyed)
                    res.destroy();
                else if (!res.writableEnded)
                    res.end();
            }
        }
        catch {
            res.destroy();
        }
    });
    return {
        origin(parent) {
            if (webOrigin(parent) !== DESKTOP_ORIGIN)
                return undefined;
            return ready ??= new Promise((resolve, reject) => {
                server.once('error', reject);
                server.listen(0, '127.0.0.1', () => {
                    const addr = server.address();
                    if (addr && typeof addr !== 'string')
                        resolve(`http://127.0.0.1:${addr.port}`);
                    else
                        reject(new Error('Preview unavailable'));
                }).unref();
            });
        },
        close() { server.close(); server.closeAllConnections(); },
    };
}
/** The origin of the page that frames a view: a web page's, the desktop app's, or nothing for any other address. */
function webOrigin(address) {
    if (!address)
        return undefined;
    try {
        const url = new URL(address);
        if (url.protocol === 'http:' || url.protocol === 'https:')
            return url.origin;
        return url.protocol === 'dsh-app:' && url.host === 'app' ? DESKTOP_ORIGIN : undefined;
    }
    catch {
        return undefined;
    }
}
/**
 * The platform's headers for an artifact (its `artifacts.Headers`), its sandbox kept and its frame's parent made this
 * DSH: its own pages and the panel's origin. Without the platform's policy the strictest sandbox stands in for it.
 */
function sandbox(headers, policy, parent) {
    const ancestors = `frame-ancestors 'self'${parent ? ` ${parent}` : ''}`;
    const kept = (policy ?? '').split(';').map(d => d.trim()).filter(d => d && !/^frame-ancestors\b/i.test(d));
    if (!kept.some(d => /^sandbox\b/i.test(d)))
        kept.unshift('sandbox allow-scripts', "default-src 'none'");
    headers.set('content-security-policy', [...kept, ancestors].join('; '));
    headers.set('x-content-type-options', 'nosniff');
    headers.set('referrer-policy', 'no-referrer');
    headers.set('cross-origin-resource-policy', 'cross-origin');
    headers.set('x-robots-tag', 'noindex');
    headers.set('cache-control', 'private, no-cache');
}
const gone = () => new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
//# sourceMappingURL=team-api.js.map