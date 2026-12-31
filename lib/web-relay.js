import { dataPaths } from './paths.js';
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
    static beside(cachePath) { return new NativeWebSwitch(dataPaths(cachePath).web); }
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
    current;
    /** The signal a new tunnel lives under: the control connection's, ended early by endAll. */
    signal(lifetime) {
        // The combined signal also keys the page credential cache for this control connection.
        if (this.current?.control !== lifetime || this.current.signal.aborted) {
            this.current = { control: lifetime, signal: AbortSignal.any([lifetime, this.ended.signal]) };
        }
        return this.current.signal;
    }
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
    const upgrade = headers.some(value => /^upgrade:/i.test(value));
    // A tunnel carries one request (TunnelRequest): an ordinary one asks DSH to close after answering it.
    const replaced = upgrade ? /^(host|cookie|origin|authorization):/i : /^(host|cookie|origin|authorization|connection|keep-alive):/i;
    const cleaned = headers.filter(value => !replaced.test(value) && value.slice(0, value.indexOf(':')).toLowerCase() !== REMOTE_PANEL_HEADER);
    if (headers.some(value => /^origin:/i.test(value)))
        cleaned.push('Origin: ' + launch.origin);
    cleaned.push(REMOTE_PANEL_HEADER + ': 1', 'Host: ' + launch.host, 'Cookie: ' + cookie);
    if (!upgrade)
        cleaned.push('Connection: close');
    return Buffer.from([line, ...cleaned, '', ''].join('\r\n'), 'latin1');
}
/**
 * Exactly one request per tunnel. Only the first request's head is rewritten (the remote marker, Host and Cookie
 * above), so a second request on the same connection would reach DSH as the remote sent it. After the first
 * request's body every later byte is dropped; an upgrade's bytes flow only once DSH has answered 101.
 */
export class TunnelRequest {
    launch;
    cookie;
    head = Buffer.alloc(0);
    state = 'head';
    remaining = 0;
    line = Buffer.alloc(0);
    held = [];
    answer = Buffer.alloc(0);
    constructor(launch, cookie) {
        this.launch = launch;
        this.cookie = cookie;
    }
    /** Whether the request's head has arrived and been rewritten. */
    get started() { return this.state !== 'head'; }
    /** The remote's bytes to send on to DSH. Throws on a request it refuses to forward. */
    request(chunk) {
        if (this.state === 'open')
            return chunk;
        if (this.state === 'done')
            return Buffer.alloc(0);
        if (this.state === 'upgrade') {
            this.held.push(chunk);
            return Buffer.alloc(0);
        }
        if (this.state !== 'head')
            return this.body(chunk);
        const buffered = Buffer.concat([this.head, chunk]);
        const end = buffered.indexOf('\r\n\r\n');
        if (end > HEADER_LIMIT || (end < 0 && buffered.length > HEADER_LIMIT))
            throw new Error('Upstream request headers too large');
        if (end < 0) {
            this.head = buffered;
            return Buffer.alloc(0);
        }
        this.head = Buffer.alloc(0);
        const header = buffered.subarray(0, end);
        const rewritten = rewriteWebRequest(header, this.launch, this.cookie);
        const fields = header.toString('latin1').split('\r\n').slice(1);
        const field = (name) => fields.filter(value => value.slice(0, value.indexOf(':')).toLowerCase() === name)
            .map(value => value.slice(value.indexOf(':') + 1).trim());
        const rest = buffered.subarray(end + 4);
        const lengths = field('content-length'), encodings = field('transfer-encoding');
        if (encodings.length && lengths.length)
            throw new Error('Ambiguous upstream request body');
        if (field('upgrade').length) {
            if (lengths.length || encodings.length)
                throw new Error('Upgrade request with a body');
            this.state = 'upgrade';
            if (rest.length)
                this.held.push(rest);
            return rewritten;
        }
        if (encodings.length) {
            if (encodings.join(',').toLowerCase().replace(/\s/g, '') !== 'chunked')
                throw new Error('Unsupported upstream transfer encoding');
            this.state = 'size';
        }
        else if (lengths.length) {
            if (new Set(lengths).size !== 1 || !/^\d{1,15}$/.test(lengths[0]))
                throw new Error('Invalid upstream content length');
            this.remaining = Number(lengths[0]);
            this.state = this.remaining ? 'length' : 'done';
        }
        else
            this.state = 'done';
        return Buffer.concat([rewritten, this.body(rest)]);
    }
    /** DSH's answer to an upgrade: a 101 opens the tunnel both ways, anything else ends what the remote may send. */
    response(chunk) {
        if (this.state !== 'upgrade')
            return;
        this.answer = Buffer.concat([this.answer, chunk]);
        const end = this.answer.indexOf('\r\n');
        if (end < 0) {
            if (this.answer.length > HEADER_LIMIT)
                this.state = 'done';
            return;
        }
        this.state = /^HTTP\/1\.1 101 /.test(this.answer.subarray(0, end).toString('latin1')) ? 'open' : 'done';
        this.answer = Buffer.alloc(0);
    }
    /** Bytes the remote sent ahead of a 101, once it has arrived. */
    release() {
        const held = this.state === 'open' ? Buffer.concat(this.held) : Buffer.alloc(0);
        this.held = [];
        return held;
    }
    body(chunk) {
        const out = [];
        let at = 0;
        while (at < chunk.length && this.state !== 'done') {
            if (this.state === 'length' || this.state === 'data') {
                const take = Math.min(this.remaining, chunk.length - at);
                out.push(chunk.subarray(at, at + take));
                at += take;
                this.remaining -= take;
                if (!this.remaining)
                    this.state = this.state === 'length' ? 'done' : 'data-end';
                continue;
            }
            // A chunk-size line, the CRLF ending a chunk's data, or a trailer line: forwarded as read, a line at a time.
            const end = chunk.indexOf(0x0a, at);
            const piece = chunk.subarray(at, end < 0 ? chunk.length : end + 1);
            out.push(piece);
            at += piece.length;
            this.line = Buffer.concat([this.line, piece]);
            if (this.line.length > 4096)
                throw new Error('Upstream chunk line too long');
            if (end < 0)
                continue;
            const text = this.line.toString('latin1');
            this.line = Buffer.alloc(0);
            if (!text.endsWith('\r\n'))
                throw new Error('Invalid upstream chunk framing');
            if (this.state === 'data-end') {
                if (text !== '\r\n')
                    throw new Error('Invalid upstream chunk framing');
                this.state = 'size';
            }
            else if (this.state === 'size') {
                const size = /^([0-9a-fA-F]{1,12})(?:;[^\r\n]*)?\r\n$/.exec(text);
                if (!size)
                    throw new Error('Invalid upstream chunk size');
                this.remaining = parseInt(size[1], 16);
                this.state = this.remaining ? 'data' : 'trailer';
            }
            else if (text === '\r\n')
                this.state = 'done';
        }
        return Buffer.concat(out);
    }
}
/** One HTTP connection, or one upgraded WebSocket, to the current DSH instance. */
export async function connectWebRelay(launchURL, dataURL, id, lifetime, tunnels, trace) {
    if (tunnels)
        lifetime = tunnels.signal(lifetime);
    const launch = new URL(launchURL);
    if (!loopbackWebURL(launch) || lifetime.aborted)
        return;
    if (dataURL.protocol !== 'wss:' && !(dataURL.protocol === 'ws:' && ['127.0.0.1', '[::1]', 'localhost'].includes(dataURL.hostname)))
        return;
    const start = performance.now();
    const cookie = await pageCookie(launch, lifetime).finally(() => trace?.('credential wait', Math.round(performance.now() - start)));
    if (lifetime.aborted)
        return;
    const dialing = performance.now();
    const ws = new RelayWebSocket(dataURL, {
        headers: { 'X-DSH-Web-Dial': id }, handshakeTimeout: 10_000,
        maxPayload: 1024 * 1024, followRedirects: false,
    });
    if (trace) {
        const failed = () => trace('closed before handshake', Math.round(performance.now() - dialing));
        ws.once('close', failed);
        ws.once('open', () => {
            ws.off('close', failed);
            trace('handshake complete', Math.round(performance.now() - dialing));
        });
    }
    const tunnel = createWebSocketStream(ws);
    const host = launch.hostname.replace(/^\[|\]$/g, '');
    const secure = launch.protocol === 'https:';
    const options = { host, port: Number(launch.port || (secure ? 443 : 80)) };
    const local = secure ? tls(options) : tcp(options);
    const one = new TunnelRequest(launch, cookie);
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
            try {
                const out = one.request(chunk);
                if (one.started && !counted && !closed) {
                    counted = true;
                    tunnels?.opened();
                    clearTimeout(timeout);
                }
                done(null, out);
            }
            catch (error) {
                done(error);
            }
        },
    });
    const response = new Transform({
        transform(chunk, _, done) {
            one.response(chunk);
            const held = one.release();
            if (held.length)
                request.push(held);
            done(null, chunk);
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
    local.pipe(response).pipe(tunnel);
}
//# sourceMappingURL=web-relay.js.map