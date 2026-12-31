import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import WebSocket, { WebSocketServer } from 'ws';
import { connectWebRelay, loopbackWebURL, NativeWebSwitch, pageCookie, rewriteWebRequest, TunnelRequest, WebTunnels } from '../src/web-relay.js';

const launch = new URL('http://127.0.0.1:4000/?token=local');

describe('desktop web relay', () => {
  it.each([
    'http://127.0.0.1:4000', 'https://[::1]', 'http://localhost',
  ])('accepts a loopback Web listener %s', (url) => {
    expect(loopbackWebURL(new URL(url))).toBe(true);
  });

  it.each([
    'https://example.test', 'http://127.0.0.1.example.test', 'file:///tmp/index.html',
    'http://user:pass@127.0.0.1', 'http://127.0.0.1@example.test',
  ])('rejects an unsafe listener %s', (url) => {
    expect(loopbackWebURL(new URL(url))).toBe(false);
  });

  it('replaces credentials and authority while preserving the target and upgrade', () => {
    const request = Buffer.from(
      'GET /api/remote.mux?z=%20&a=1 HTTP/1.1\r\nhOsT: remote\r\n' +
      'cOoKiE: attacker=1\r\nCookie: duplicate=1\r\nOrigin: https://remote.test\r\n' +
      'Authorization: Bearer remote\r\nX-Teamwork-Remote-Web: off\r\nUpgrade: websocket',
    );
    expect(rewriteWebRequest(request, launch, 'local=identity').toString()).toBe(
      'GET /api/remote.mux?z=%20&a=1 HTTP/1.1\r\nUpgrade: websocket\r\n' +
      'Origin: http://127.0.0.1:4000\r\nx-teamwork-remote-web: 1\r\nHost: 127.0.0.1:4000\r\nCookie: local=identity\r\n\r\n',
    );
  });

  it('leaves Origin absent on a request without it', () => {
    const request = Buffer.from('GET / HTTP/1.1\r\nHost: remote');
    expect(rewriteWebRequest(request, launch, 'local=identity').toString()).not.toContain('Origin:');
  });

  it.each([
    'GET https://remote.test/ HTTP/1.1', 'GET //remote.test/ HTTP/1.1',
    'GET / HTTP/1.0', 'GET /embedded space HTTP/1.1',
    'GET / HTTP/1.1\r\n Cookie: folded', 'GET / HTTP/1.1\r\nHost : invalid',
  ])('rejects malformed or non-origin-form requests', (request) => {
    expect(() => rewriteWebRequest(Buffer.from(request), launch, 'local=identity')).toThrow();
  });
});

describe('one request per native Web tunnel', () => {
  const marked = (text: string) => text.split('x-teamwork-remote-web: 1').length - 1;
  const send = (one: TunnelRequest, ...chunks: string[]) =>
    chunks.map(chunk => one.request(Buffer.from(chunk, 'latin1')).toString('latin1')).join('');

  it('forwards one request with its body and drops a second request on the same connection', () => {
    const one = new TunnelRequest(launch, 'local=identity');
    const out = send(one,
      'POST /api/teamwork/state HTTP/1.1\r\nHost: remote\r\nConnection: keep-alive\r\nContent-Length: 5\r\n\r\nhel',
      'lo' + 'POST /api/teamwork/native-web HTTP/1.1\r\nHost: 127.0.0.1:4000\r\nContent-Length: 2\r\n\r\n{}',
      'GET / HTTP/1.1\r\n\r\n');
    expect(out).toMatch(/\r\nConnection: close\r\n\r\nhello$/);
    expect(out).not.toMatch(/keep-alive/i);
    expect(out).not.toContain('native-web');
    expect(marked(out)).toBe(1);
  });

  it('follows chunked framing split across reads and drops what follows it', () => {
    const one = new TunnelRequest(launch, 'local=identity');
    const body = '4;ext=1\r\nWiki\r\n5\r\npedia\r\n0\r\nTrailer: x\r\n\r\n';
    const out = send(one, 'POST /a HTTP/1.1\r\nTransfer-Encoding: chunked\r\n\r\n' + body.slice(0, 9), body.slice(9, 20), body.slice(20) + 'GET /owner-pin HTTP/1.1\r\n\r\n');
    expect(out.endsWith('\r\n\r\n' + body)).toBe(true);
    expect(out).not.toContain('owner-pin');
  });

  it.each([
    'POST / HTTP/1.1\r\nContent-Length: 1\r\nTransfer-Encoding: chunked\r\n\r\n',
    'POST / HTTP/1.1\r\nContent-Length: 1\r\nContent-Length: 2\r\n\r\n',
    'POST / HTTP/1.1\r\nContent-Length: -1\r\n\r\n',
    'POST / HTTP/1.1\r\nTransfer-Encoding: gzip, chunked\r\n\r\n',
    'POST / HTTP/1.1\r\nTransfer-Encoding: chunked\r\n\r\nzz\r\n',
  ])('refuses a body it cannot frame exactly', (request) => {
    expect(() => send(new TunnelRequest(launch, 'local=identity'), request)).toThrow();
  });

  it('passes an upgrade both ways only after DSH answers 101', () => {
    const upgraded = new TunnelRequest(launch, 'local=identity');
    expect(send(upgraded, 'GET /ws HTTP/1.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\nframe-1')).toContain('Connection: Upgrade');
    expect(send(upgraded, 'frame-2')).toBe('');
    upgraded.response(Buffer.from('HTTP/1.1 101 Switching'));
    upgraded.response(Buffer.from(' Protocols\r\n\r\n'));
    expect(upgraded.release().toString()).toBe('frame-1frame-2');
    expect(send(upgraded, 'frame-3')).toBe('frame-3');

    const refused = new TunnelRequest(launch, 'local=identity');
    send(refused, 'GET /ws HTTP/1.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\nPOST /api/teamwork/native-web HTTP/1.1\r\n\r\n');
    refused.response(Buffer.from('HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n'));
    expect(refused.release().length).toBe(0);
    expect(send(refused, 'GET /again HTTP/1.1\r\n\r\n')).toBe('');
  });
});

describe('a native Web tunnel over real sockets', () => {
  async function relay() {
    const seen: IncomingMessage[] = [];
    const dsh = createServer((req, res) => {
      if (req.url?.startsWith('/?token=')) { res.writeHead(303, { 'Set-Cookie': 'dsh=local', Location: '/' }).end(); return; }
      seen.push(req); req.resume(); req.on('end', () => res.end('ok:' + req.url));
    });
    const sockets = new WebSocketServer({ server: dsh, path: '/ws' });
    sockets.on('connection', (socket, req) => { seen.push(req); socket.on('message', data => socket.send('echo:' + data)); });
    await new Promise<void>(done => dsh.listen(0, '127.0.0.1', done));
    const gateway = new WebSocketServer({ host: '127.0.0.1', port: 0 });
    await new Promise<void>(done => gateway.on('listening', done));
    const dialed = new Promise<WebSocket>(done => gateway.once('connection', done));
    const lifetime = new AbortController();
    const port = (dsh.address() as AddressInfo).port;
    void connectWebRelay(`http://127.0.0.1:${port}/?token=local`, new URL(`ws://127.0.0.1:${(gateway.address() as AddressInfo).port}`), 'dial', lifetime.signal);
    const remote = await dialed;
    let received = '';
    remote.on('message', data => { received += data.toString('latin1'); });
    const ended = new Promise<void>(done => remote.on('close', () => done()));
    return { seen, remote, port, ended, received: () => received,
      stop: () => { lifetime.abort(); gateway.close(); sockets.close(); dsh.close(); } };
  }

  it('answers the first request and never delivers a second one sent on the same connection', async () => {
    const r = await relay();
    try {
      r.remote.send(Buffer.from(
        'POST /first HTTP/1.1\r\nHost: remote\r\nConnection: keep-alive\r\nContent-Length: 2\r\n\r\n{}' +
        `POST /api/teamwork/native-web HTTP/1.1\r\nHost: 127.0.0.1:${r.port}\r\nCookie: dsh=local\r\nContent-Length: 2\r\n\r\n{}`, 'latin1'));
      await r.ended;
      expect(r.seen.map(req => req.url)).toEqual(['/first']);
      expect(r.seen[0].headers['x-teamwork-remote-web']).toBe('1');
      expect(r.received()).toContain('ok:/first');
      expect(r.received()).not.toContain('native-web');
    } finally { r.stop(); }
  });

  it('opens an upgraded WebSocket both ways', async () => {
    const r = await relay();
    try {
      r.remote.send(Buffer.from('GET /ws HTTP/1.1\r\nHost: remote\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' +
        'Sec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n', 'latin1'));
      await vi.waitFor(() => expect(r.received()).toMatch(/^HTTP\/1\.1 101 /));
      // A masked text frame "hi", as a browser sends it.
      r.remote.send(Buffer.from([0x81, 0x82, 1, 2, 3, 4, 'h'.charCodeAt(0) ^ 1, 'i'.charCodeAt(0) ^ 2]));
      await vi.waitFor(() => expect(r.received()).toContain('echo:hi'));
      expect(r.seen[0].headers['x-teamwork-remote-web']).toBe('1');
    } finally { r.stop(); }
  });
});

describe('DSH page credential cache', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('shares one sign-in across concurrent tunnels but not after disconnect or reconnect', async () => {
    const fetch = vi.fn(async () => new Response(null, { status: 303, headers: { 'Set-Cookie': 'dsh=local' } }));
    vi.stubGlobal('fetch', fetch);
    const tunnels = new WebTunnels();
    const control = new AbortController();
    const open = () => pageCookie(launch, tunnels.signal(control.signal));
    await Promise.all(Array.from({ length: 9 }, open));
    expect(fetch).toHaveBeenCalledTimes(1);
    const old = tunnels.signal(control.signal);
    tunnels.endAll();
    expect(old.aborted).toBe(true);
    await open();
    expect(fetch).toHaveBeenCalledTimes(2);
    await pageCookie(launch, tunnels.signal(new AbortController().signal));
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it.each([
    ['Max-Age=10', 9_000],
    ['Expires=Sun, 22 Nov 2026 00:00:10 GMT', 9_000],
    ['Max-Age=2592000', 300_000],
  ])('renews before DSH cookie expiry or the cache cap (%s)', async (attributes, refreshMs) => {
    vi.useFakeTimers();
    const start = Date.parse('2026-11-22T00:00:00Z');
    vi.setSystemTime(start);
    const fetch = vi.fn(async () => new Response(null, {
      status: 303,
      headers: { 'Set-Cookie': `dsh=local; ${attributes}` },
    }));
    vi.stubGlobal('fetch', fetch);
    const signal = new AbortController().signal;
    await Promise.all([pageCookie(launch, signal), pageCookie(launch, signal)]);
    vi.setSystemTime(start + refreshMs - 1);
    await pageCookie(launch, signal);
    expect(fetch).toHaveBeenCalledTimes(1);
    vi.setSystemTime(start + refreshMs);
    await pageCookie(launch, signal);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});

describe('the native Web switch', () => {
  it('is off until the owner turns it on, readable by them alone, and gone once turned off', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'native-web-switch-'));
    try {
      const cache = join(dir, 'cache.json');
      expect(await NativeWebSwitch.beside(cache).on()).toBe(false);
      await NativeWebSwitch.beside(cache).set(true);
      const saved = NativeWebSwitch.beside(cache);
      expect(await saved.on()).toBe(true);
      expect((await stat(saved.path)).mode & 0o777).toBe(0o600);
      await saved.set(false);
      expect(await NativeWebSwitch.beside(cache).on()).toBe(false);
      await expect(stat(saved.path)).rejects.toThrow();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

describe('the native Web tunnels a computer serves', () => {
  it('counts them, remembers the last activity, and ends every one at once', () => {
    const tunnels = new WebTunnels();
    expect(tunnels.state).toEqual({ tunnels: 0 });
    const control = new AbortController();
    const first = tunnels.signal(control.signal), second = tunnels.signal(control.signal);
    tunnels.opened(); tunnels.opened();
    expect(tunnels.state.tunnels).toBe(2);
    expect(tunnels.state.lastActivity).toEqual(expect.any(String));
    tunnels.endAll();
    expect(first.aborted && second.aborted).toBe(true);
    expect(control.signal.aborted).toBe(false);
    tunnels.closed(); tunnels.closed();
    expect(tunnels.state.tunnels).toBe(0);
    // A tunnel opened after the disconnect lives on.
    expect(tunnels.signal(control.signal).aborted).toBe(false);
  });
});
