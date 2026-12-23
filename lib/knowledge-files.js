/**
 * A knowledge document's attachments, shown in the panel as the console shows them: an image in the text, a PDF or
 * any other file opened from its link. The platform serves them only with the member's token, which never reaches the
 * browser, so this DSH's web server requests them from the platform as the member for every request to
 * `/teamwork-k/{key}/{name}`. The key names one document, holds for an
 * hour, and the newest 200 are kept; the platform's headers go with every file, so none runs anything here: every type
 * but a PDF under a sandbox, and only an image or a PDF shown rather than downloaded.
 */
import { randomBytes } from 'node:crypto';
/** Where documents' attachments are served on this DSH's web server. */
export const FILES_PREFIX = '/teamwork-k';
const KEPT = 60 * 60 * 1000;
const MOST = 200;
const SANDBOX = "sandbox; default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'";
export class KnowledgeFiles {
    source;
    now;
    lifetime = new AbortController();
    held = new Map();
    constructor(source, now = () => Date.now()) {
        this.source = source;
        this.now = now;
    }
    /** A key for a document's attachments; the platform says on each file whether the member reads it. */
    open(teamId, documentId) {
        if (!this.source.allowed(teamId))
            throw new Error('Files unavailable');
        const now = this.now();
        for (const [key, held] of this.held)
            if (held.until <= now)
                this.held.delete(key);
        const key = randomBytes(32).toString('base64url');
        const until = now + KEPT;
        this.held.set(key, { teamId, documentId, until });
        while (this.held.size > MOST)
            this.held.delete(this.held.keys().next().value);
        return { path: `${FILES_PREFIX}/${key}/`, expiresAt: new Date(until).toISOString() };
    }
    /** Forgets every key, as signing out does. */
    clear() { this.held.clear(); this.lifetime.abort(); this.lifetime = new AbortController(); }
    /** Answers `GET /teamwork-k/{key}/{name}`: the file, or a 404 that says nothing. */
    async serve(request) {
        const rest = new URL(request.url).pathname.slice(FILES_PREFIX.length + 1);
        const slash = rest.indexOf('/');
        if (slash < 0)
            return gone();
        const key = rest.slice(0, slash), held = this.held.get(key);
        const active = () => !!held && this.held.get(key) === held && this.now() < held.until && this.source.allowed(held.teamId);
        if (!held || !active())
            return gone();
        const signal = AbortSignal.any([this.lifetime.signal, request.signal, AbortSignal.timeout(60000)]);
        let name;
        try {
            name = decodeURIComponent(rest.slice(slash + 1));
        }
        catch {
            return gone();
        }
        // An attachment's name is one segment of the platform's route.
        if (!name || name.length > 255 || /[/\\\u0000-\u001f]/.test(name) || name === '.' || name === '..')
            return gone();
        const head = request.method === 'HEAD';
        try {
            const got = await this.source.fetch(held.teamId, held.documentId, name, { headers: {}, signal });
            if (!active() || got.status !== 200) {
                await got.body?.cancel();
                return gone();
            }
            const headers = new Headers();
            for (const header of ['content-type', 'content-length', 'content-disposition', 'content-security-policy']) {
                const value = got.headers.get(header);
                if (value)
                    headers.set(header, value);
            }
            fence(headers);
            if (head) {
                await got.body?.cancel();
                return new Response(null, { status: 200, headers });
            }
            return new Response(got.body, { status: 200, headers });
        }
        catch {
            return gone();
        }
    }
}
/** No sniffing, no referrer, no storage and a sandbox unless it is a PDF. */
function fence(headers) {
    headers.set('x-content-type-options', 'nosniff');
    headers.set('referrer-policy', 'no-referrer');
    headers.set('cache-control', 'no-store');
    headers.set('x-robots-tag', 'noindex');
    if (!headers.get('content-type'))
        headers.set('content-type', 'application/octet-stream');
    if (headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/pdf' && !/\bsandbox\b/i.test(headers.get('content-security-policy') ?? '')) {
        headers.set('content-security-policy', SANDBOX);
    }
    const inline = /^(image\/|application\/pdf)/i.test(headers.get('content-type'));
    const disposition = headers.get('content-disposition') ?? '';
    if (!inline && !/^attachment\b/i.test(disposition))
        headers.set('content-disposition', 'attachment');
    else if (inline && !disposition)
        headers.set('content-disposition', 'inline');
}
const gone = () => new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
//# sourceMappingURL=knowledge-files.js.map