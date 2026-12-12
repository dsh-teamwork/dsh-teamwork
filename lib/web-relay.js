import { REMOTE_PANEL_HEADER } from './panel.js';
import { randomBytes } from 'node:crypto';
import { access, mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { connect as tcp } from 'node:net';
import { dirname } from 'node:path';
import { Transform } from 'node:stream';
import { connect as tls } from 'node:tls';
import WebSocket, { createWebSocketStream } from 'ws';
/**
 * The owner's switch for native Web (platform ADR 0064), set in the Teamwork panel: on, the platform may proxy this
 * DSH's whole Web interface to the account signed in here. Off by default, and turned off again by signing out or
 * changing server, so it never carries over to another account or another platform. The file
 * (`<cache>.web.json`, mode 0600) holds nothing; its presence is the switch.
 */
export class NativeWebSwitch {
    path;
    value;
    constructor(path) {
        this.path = path;
    }
    static beside(cachePath) { return new NativeWebSwitch(cachePath.replace(/(\.json)?$/, '.web.json')); }
    on() { return (this.value ??= access(this.path).then(() => true, () => false)); }
    async set(on) {
        if (!on)
            await rm(this.path, { force: true });
        else {
            await mkdir(dirname(this.path), { recursive: true, mode: 0o700 });
            const temporary = `${this.path}.${randomBytes(8).toString('hex')}.tmp`;
            try {
                await writeFile(temporary, '{}', { mode: 0o600 });
                await rename(temporary, this.path);
            }
            finally {
                await rm(temporary, { force: true });
            }
        }
        this.value = Promise.resolve(on);
    }
}
const HEADER_LIMIT = 64 * 1024;
const COOKIE_CACHE_MS = 5 * 60_000;
const cookies = new WeakMap();
// ws finalizes a Duplex with close() without a code. The gateway treats an
// explicit normal close as EOF, including for responses without a length.
class RelayWebSocket extends WebSocket {
    close(code = 1000, reason) {
        super.close(code, reason);
    }
}
/**
 * The native Web tunnels this computer serves, for the panel and `teamwork dsh status` to show use, and for
 * "Disconnect all" to end every one at once (the server's ADR 0065).
 */
export class WebTunnels {
    open = 0;
    last;
    ended = new AbortController();
    get state() {
        return { tunnels: this.open, ...(this.last ? { lastActivity: new Date(this.last).toISOString() } : {}) };
    }
    /** The signal a new tunnel lives under: the control connection's, ended early by endAll. */
    signal(lifetime) { return AbortSignal.any([lifetime, this.ended.signal]); }
    opened() { this.open++; this.moved(); }
    closed() { this.open--; }
    moved() { this.last = Date.now(); }
    endAll() { this.ended.abort(); this.ended = new AbortController(); }
}
export function loopbackWebURL(url) {
    return ['127.0.0.1', '[::1]', 'localhost'].includes(url.hostname)
        && ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
}
export function pageCookie(launch, lifetime) {
    const previous = cookies.get(lifetime);
    const now = Date.now();
    if (previous?.launch === launch.href && now < previous.refreshAt)
        return previous.value;
    const signal = AbortSignal.any([lifetime, AbortSignal.timeout(10_000)]);
    let refreshAt = now + COOKIE_CACHE_MS;
    const value = fetch(launch, { redirect: 'manual', signal }).then(async (response) => {
        await response.body?.cancel();
        const headers = response.headers.getSetCookie();
        const cookie = headers.map(value => value.split(';')[0]).join('; ');
        if (response.status !== 303 || !cookie)
            throw new Error('DSH web sign-in failed');
        for (const header of headers) {
            const maxAge = /;\s*max-age=(-?\d+)\s*(?:;|$)/i.exec(header);
            const expires = /;\s*expires=([^;]+)/i.exec(header);
            const expiry = maxAge ? now + Number(maxAge[1]) * 1000 : expires ? Date.parse(expires[1]) : Infinity;
            if (!Number.isNaN(expiry))
                refreshAt = Math.min(refreshAt, expiry - 1000);
        }
        const current = cookies.get(lifetime);
        if (current?.value === value)
            current.refreshAt = refreshAt;
        return cookie;
    });
    cookies.set(lifetime, { launch: launch.href, refreshAt, value });
    void value.catch(() => {
        if (cookies.get(lifetime)?.value === value)
            cookies.delete(lifetime);
    });
    return value;
}
export function rewriteWebRequest(header, launch, cookie) {
    const [line, ...headers] = header.toString('latin1').split('\r\n');
    if (!/^[!#$%&'*+.^_`|~0-9A-Za-z-]+ \/(?!\/)[^\x00-\x20\x7f]* HTTP\/1\.1$/.test(line)) {
        throw new Error('Invalid upstream request line');
    }
    if (headers.some(value => !/^[!#$%&'*+.^_`|~0-9A-Za-z-]+:/.test(value))) {
        throw new Error('Invalid upstream request header');
    }
    const cleaned = headers.filter(value => !/^(host|cookie|origin|authorization):/i.test(value) && value.slice(0, value.indexOf(':')).toLowerCase() !== REMOTE_PANEL_HEADER);
    if (headers.some(value => /^origin:/i.test(value)))
        cleaned.push('Origin: ' + launch.origin);
    cleaned.push(REMOTE_PANEL_HEADER + ': 1', 'Host: ' + launch.host, 'Cookie: ' + cookie);
    return Buffer.from([line, ...cleaned, '', ''].join('\r\n'), 'latin1');
}
/** One HTTP connection, or one upgraded WebSocket, to the current DSH instance. */
export async function connectWebRelay(launchURL, dataURL, id, lifetime, tunnels) {
    if (tunnels)
        lifetime = tunnels.signal(lifetime);
    const launch = new URL(launchURL);
    if (!loopbackWebURL(launch) || lifetime.aborted)
        return;
    if (dataURL.protocol !== 'wss:' && !(dataURL.protocol === 'ws:' && ['127.0.0.1', '[::1]', 'localhost'].includes(dataURL.hostname)))
        return;
    const cookie = await pageCookie(launch, lifetime);
    if (lifetime.aborted)
        return;
    const ws = new RelayWebSocket(dataURL, {
        headers: { 'X-DSH-Web-Dial': id }, handshakeTimeout: 10_000,
        maxPayload: 1024 * 1024, followRedirects: false,
    });
    const tunnel = createWebSocketStream(ws);
    const host = launch.hostname.replace(/^\[|\]$/g, '');
    const secure = launch.protocol === 'https:';
    const options = { host, port: Number(launch.port || (secure ? 443 : 80)) };
    const local = secure ? tls(options) : tcp(options);
    let header = Buffer.alloc(0);
    let first = true;
    const timeout = setTimeout(close, 10_000);
    let closed = false;
    // A tunnel counts as in use from its first request: the relay keeps some open ahead of requests, which nobody uses.
    let counted = false;
    function close() {
        clearTimeout(timeout);
        lifetime.removeEventListener('abort', close);
        local.destroy();
        tunnel.destroy();
        if (!closed) {
            closed = true;
            if (counted)
                tunnels?.closed();
        }
    }
    const request = new Transform({
        transform(chunk, _, done) {
            if (!first)
                return done(null, chunk);
            const buffered = Buffer.concat([header, chunk]);
            const end = buffered.indexOf('\r\n\r\n');
            if (end > HEADER_LIMIT || (end < 0 && buffered.length > HEADER_LIMIT)) {
                return done(new Error('Upstream request headers too large'));
            }
            if (end < 0) {
                header = buffered;
                return done();
            }
            try {
                const rewritten = rewriteWebRequest(buffered.subarray(0, end), launch, cookie);
                first = false;
                if (!closed && !counted) {
                    counted = true;
                    tunnels?.opened();
                }
                header = Buffer.alloc(0);
                clearTimeout(timeout);
                done(null, Buffer.concat([rewritten, buffered.subarray(end + 4)]));
            }
            catch (error) {
                done(error);
            }
        },
    });
    lifetime.addEventListener('abort', close, { once: true });
    request.on('error', close);
    tunnel.on('error', close).on('close', close);
    local.on('error', close);
    if (tunnels) {
        tunnel.on('data', () => tunnels.moved());
        local.on('data', () => tunnels.moved());
    }
    // Both pipes propagate backpressure, including when DSH reads an upload slowly.
    tunnel.pipe(request).pipe(local, { end: false });
    local.pipe(tunnel);
}
//# sourceMappingURL=web-relay.js.map