import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { HANDSHAKE_TIMEOUT_MS, hostOs, MAX_RELAY_BUFFER_BYTES, PING_EVERY_MS, PONG_TIMEOUT_MS, RELAY_CLOSE, RelayLink, relayClientIdPath, type RelayStatus } from '../src/relay';
import { encodePacket, type SecurePacket } from '../src/secure-channel';

/** A WebSocket the test drives by hand: what the plugin sent, and what the relay answers. */
class FakeSocket {
  static made: FakeSocket[] = [];
  readyState = 0;
  bufferedAmount = 0;
  sent: unknown[] = [];
  closedWith?: number;
  private listeners: Record<string, Array<(event: any) => void>> = {};
  constructor(readonly url: string) { FakeSocket.made.push(this); }
  addEventListener(type: string, listener: (event: any) => void) { (this.listeners[type] ??= []).push(listener); }
  send(data: string | Uint8Array) { this.sent.push(typeof data === 'string' ? JSON.parse(data) : data); }
  close(code = 1000) { this.closedWith = code; this.readyState = 3; }
  emit(type: string, event: any = {}) { if (type === 'open') this.readyState = 1; for (const l of this.listeners[type] ?? []) l(event); }
}

const tick = (ms = 0) => new Promise(resolve => setTimeout(resolve, ms));
/** Waits until `check` holds, so a test does not depend on how fast the file system or the event loop is. */
const until = async (check: () => boolean) => { for (let i = 0; i < 100 && !check(); i++) await tick(5); };

async function link(overrides: { status?: number; token?: string; standbyMs?: number; teams?:()=>string[]; membership?: (init?: RequestInit) => Response | Promise<Response>; socket?: typeof FakeSocket } = {}) {
  FakeSocket.made = [];
  const dir = await mkdtemp(join(tmpdir(), 'relay-'));
  const statuses: RelayStatus[] = [];
  const asked: string[] = [];
  let token: string | undefined = 'token' in overrides ? overrides.token : 'bearer-1';
  const relay = new RelayLink({
    endpoint: () => 'https://www.example.test',
    token: () => token, teams: overrides.teams,
    clientIdPath: relayClientIdPath(join(dir, 'cache.json')),
    name: 'laptop', dshVersion: '0.2.2-rc.1', pluginVersion: '0.18.0',
    request: (async (url: string, init?: RequestInit) => {
      asked.push(url);
      if (url.endsWith('/api/teams') && overrides.membership) return overrides.membership(init);
      return Response.json({ url: 'wss://relay.example.test/plugin' }, { status: overrides.status ?? 200 });
    }) as typeof fetch,
    WebSocket: (overrides.socket ?? FakeSocket) as unknown as typeof WebSocket,
    onStatus: s => statuses.push(s),
    maxBackoffMs: 20, rediscoverMs: 1_000_000, standbyMs: overrides.standbyMs ?? 1_000_000,
  });
  return { relay, statuses, asked, dir, signOut: () => { token = undefined; } };
}

describe('the relay link', () => {
  it('counts encoded bytes, disconnects before overflow and ignores late frames from the abandoned socket', async () => {
    const { relay } = await link();
    try {
      relay.refresh(); await until(() => FakeSocket.made.length === 1);
      const socket = FakeSocket.made[0]!;
      socket.emit('open');
      socket.emit('message', { data: JSON.stringify({ t: 'welcome', hostId: 'first' }) });
      const pending = relay.request({ t: 'pairings' });
      const packet: SecurePacket = { t: 'sealed', kind: 'data', channelId: 'a'.repeat(22), pairingId: 'p', data: new Uint8Array(1024) };
      const wire = encodePacket(packet);
      socket.bufferedAmount = MAX_RELAY_BUFFER_BYTES - wire.byteLength;
      relay.send(packet);
      expect(socket.sent.at(-1)).toEqual(wire);
      socket.bufferedAmount++;
      relay.send(packet);
      expect(socket.sent).toHaveLength(3);
      expect(socket.closedWith).toBe(4000);
      await expect(pending).rejects.toThrow('relay connection closed');
      await until(() => FakeSocket.made.length === 2);
      const next = FakeSocket.made[1]!;
      next.emit('open');
      next.emit('message', { data: JSON.stringify({ t: 'welcome', hostId: 'second' }) });
      socket.emit('message', { data: JSON.stringify({ t: 'welcome', hostId: 'stale' }) });
      expect(relay.host).toBe('second');
      const frame = { t: 'waiting', name: '等待' };
      next.bufferedAmount = MAX_RELAY_BUFFER_BYTES - JSON.stringify(frame).length;
      relay.send(frame);
      expect(next.sent).toHaveLength(1);
      expect(next.closedWith).toBe(4000);
    } finally { relay.stop(); }
  });

  it.each(['hello', 'teams', 'request', 'ping'])('guards %s against a full outbound buffer', async kind => {
    let teams: string[] = [];
    const { relay } = await link({ teams: () => teams });
    try {
      relay.refresh(); await until(() => FakeSocket.made.length === 1);
      const socket = FakeSocket.made[0]!;
      vi.useFakeTimers();
      if (kind === 'hello') socket.bufferedAmount = MAX_RELAY_BUFFER_BYTES;
      socket.emit('open');
      if (kind !== 'hello') {
        socket.emit('message', { data: JSON.stringify({ t: 'welcome', hostId: 'first' }) });
        socket.bufferedAmount = MAX_RELAY_BUFFER_BYTES;
        if (kind === 'teams') { teams = ['a']; relay.updateTeams(); }
        if (kind === 'request') await expect(relay.request({ t: 'offer' })).rejects.toThrow('relay connection closed');
        if (kind === 'ping') vi.advanceTimersByTime(PING_EVERY_MS);
      }
      expect(socket.sent).toHaveLength(kind === 'hello' ? 0 : 1);
      expect(socket.closedWith).toBe(4000);
      expect(relay.status).toBe('connecting');
      expect(vi.getTimerCount()).toBe(1); // only the reconnect, no abandoned heartbeat or request timeout
    } finally { relay.stop(); vi.useRealTimers(); }
  });

  it('stays off while signed out, and asks nothing', async () => {
    const { relay, asked } = await link({ token: undefined });
    relay.refresh(); await tick(5);
    expect(relay.status).toBe('off');
    expect(asked).toEqual([]);
  });

  it('opens no socket when the server runs no relay (a community edition answers 404)', async () => {
    const { relay, asked } = await link({ status: 404 });
    relay.refresh(); await tick(5);
    relay.rejoin();
    expect(relay.issue).toBe('unavailable');
    expect(asked).toEqual(['https://www.example.test/api/relay']);
    expect(relay.status).toBe('off');
    expect(FakeSocket.made).toHaveLength(0);
    relay.stop();
  });

  it('names its operating system as the relay does, and none the relay does not know', () => {
    expect([hostOs('darwin'), hostOs('win32'), hostOs('linux'), hostOs('freebsd')]).toEqual(['macos', 'windows', 'linux', undefined]);
  });

  it('introduces this computer and reports connected once the relay welcomes it', async () => {
    const { relay, dir } = await link();
    relay.refresh(); await until(() => FakeSocket.made.length > 0);
    const socket = FakeSocket.made[0]!;
    expect(socket.url).toBe('wss://relay.example.test/plugin');
    socket.emit('open');
    expect(socket.sent[0]).toMatchObject({ t: 'hello', token: 'bearer-1', name: 'laptop', dshVersion: '0.2.2-rc.1', pluginVersion: '0.18.0', os: hostOs(), clientId: expect.any(String) });
    expect(relay.status).toBe('connecting');
    socket.emit('message', { data: JSON.stringify({ t: 'welcome', hostId: 'host-1' }) });
    expect(relay.status).toBe('connected');
    expect(relay.host).toBe('host-1');
    // One id per computer, kept beside the cache for the next start.
    const saved = JSON.parse(await readFile(join(dir, 'cache.host.json'), 'utf8'));
    expect(saved.clientId).toBe((socket.sent[0] as { clientId: string }).clientId);
    relay.stop();
  });

  it('announces the latest enabled memberships once per change without replacing a paired link',async()=>{
    let ids=['b','a','b'];
    const {relay,signOut}=await link({teams:()=>ids});relay.refresh();await until(()=>FakeSocket.made.length===1);
    const socket=FakeSocket.made[0]!;socket.emit('open');expect(socket.sent[0]).toMatchObject({t:'hello',teams:['a','b']});
    ids=['a'];relay.updateTeams();expect(socket.sent).toHaveLength(1);
    socket.emit('message',{data:JSON.stringify({t:'welcome',hostId:'h'})});expect(socket.sent.at(-1)).toEqual({t:'teams',teams:['a']});
    relay.updateTeams();ids=['b','a'];relay.updateTeams();ids=['a','b','a'];relay.updateTeams();ids=[];relay.updateTeams();relay.updateTeams();
    expect(socket.sent.slice(1)).toEqual([{t:'teams',teams:['a']},{t:'teams',teams:['a','b']},{t:'teams',teams:[]}]);
    signOut();ids=['different-principal'];relay.updateTeams();expect(socket.sent).toHaveLength(4);
    expect(FakeSocket.made).toHaveLength(1);expect(socket.closedWith).toBeUndefined();relay.stop();
  });
  it('repairs an initially empty hello exactly once when a later sync supplies the same cached team set',async()=>{
    let teams:string[]=[];const {relay}=await link({teams:()=>teams});
    try {
      relay.refresh();await until(()=>FakeSocket.made.length===1);const socket=FakeSocket.made[0]!;
      socket.emit('open');expect(socket.sent[0]).toMatchObject({t:'hello',teams:[]});
      socket.emit('message',{data:JSON.stringify({t:'welcome',hostId:'h'})});teams=['a'];
      relay.updateTeams();relay.updateTeams();expect(socket.sent.slice(1)).toEqual([{t:'teams',teams:['a']}]);
      expect(FakeSocket.made).toHaveLength(1);
    } finally {relay.stop();}
  });
  it('starts once after a sync repairs interrupted startup, never after stop or without a token', async () => {
    const { relay, asked } = await link();
    relay.rejoin(); relay.rejoin();
    await until(() => FakeSocket.made.length === 1);
    expect(FakeSocket.made).toHaveLength(1);
    relay.stop(); relay.rejoin();
    expect(asked).toHaveLength(1);
    const signedOut = await link({ token: undefined });
    signedOut.relay.rejoin();
    expect(signedOut.asked).toHaveLength(0);
  });

  it('reports an unreadable identity without replacing it or dialing under another id', async () => {
    const { relay, dir } = await link();
    const path = join(dir, 'cache.host.json');
    await writeFile(path, '{bad');
    try {
      relay.refresh(); await until(() => relay.issue === 'identity');
      expect(relay.issue).toBe('identity');
      expect(FakeSocket.made).toHaveLength(0);
      expect(await readFile(path, 'utf8')).toBe('{bad');
    } finally { relay.stop(); }
  });

  it('retries a synchronous socket constructor failure', async () => {
    let first = true;
    const { relay } = await link({ socket: class extends FakeSocket {
      constructor(url: string) {
        if (first) { first = false; throw new Error('failed to dial'); }
        super(url);
      }
    } });
    try {
      relay.refresh(); await until(() => FakeSocket.made.length === 1);
      expect(relay.issue).toBe('network');
      expect(FakeSocket.made).toHaveLength(1);
    } finally { relay.stop(); }
  });

  it.each([false, true])('bounds a stalled handshake, ignoring a late welcome (open: %s)', async opened => {
    const { relay, asked } = await link();
    vi.useFakeTimers();
    try {
      relay.refresh();
      await vi.waitFor(() => expect(FakeSocket.made).toHaveLength(1));
      const socket = FakeSocket.made[0]!;
      if (opened) socket.emit('open');
      await vi.advanceTimersByTimeAsync(HANDSHAKE_TIMEOUT_MS + 20);
      expect(socket.closedWith).toBe(4000);
      expect(asked).toHaveLength(2);
      expect(relay.issue).toBe('timeout');
      socket.emit('message', { data: JSON.stringify({ t: 'welcome', hostId: 'late' }) });
      expect(relay.host).toBeUndefined();
      await vi.waitFor(() => expect(FakeSocket.made).toHaveLength(2));
      const next = FakeSocket.made[1]!;
      next.emit('open'); next.emit('message', { data: JSON.stringify({ t: 'welcome', hostId: 'next' }) });
      await vi.advanceTimersByTimeAsync(HANDSHAKE_TIMEOUT_MS);
      expect(relay.status).toBe('connected');
      expect(relay.issue).toBeUndefined();
    } finally { relay.stop(); vi.useRealTimers(); }
  });

  it('reconnects after a dropped socket', async () => {
    const { relay } = await link();
    relay.refresh(); await until(() => FakeSocket.made.length > 0);
    FakeSocket.made[0]!.emit('close', { code: 1006 });
    expect(relay.status).toBe('connecting');
    await until(() => FakeSocket.made.length > 1);
    expect(FakeSocket.made.length).toBeGreaterThan(1);
    relay.stop();
  });

  it('asks the relay for a pong while connected, and dials again when none comes', async () => {
    const { relay } = await link();
    relay.refresh(); await until(() => FakeSocket.made.length > 0);
    const socket = FakeSocket.made[0]!;
    socket.emit('open');
    vi.useFakeTimers();
    try {
      socket.emit('message', { data: JSON.stringify({ t: 'welcome', hostId: 'host-1' }) });
      await vi.advanceTimersByTimeAsync(PING_EVERY_MS);
      expect(socket.sent.filter((f: any) => f.t === 'ping')).toHaveLength(1);
      socket.emit('message', { data: JSON.stringify({ t: 'pong' }) });
      await vi.advanceTimersByTimeAsync(PONG_TIMEOUT_MS);
      expect(relay.status).toBe('connected');
      await vi.advanceTimersByTimeAsync(PING_EVERY_MS + PONG_TIMEOUT_MS);
      expect(socket.closedWith).toBe(4000);
      expect(relay.status).toBe('connecting');
    } finally {
      vi.useRealTimers();
    }
    await until(() => FakeSocket.made.length > 1);
    expect(FakeSocket.made.length).toBeGreaterThan(1);
    relay.stop();
  });

  it('checks membership without auto-sync and only redials after verified membership', async () => {
    const membership = vi.fn().mockReturnValueOnce(new Response(null, { status: 503 }))
      .mockReturnValueOnce(Response.json([])).mockReturnValueOnce(Response.json([{ id: 'team' }]));
    const { relay, asked } = await link({ membership });
    relay.refresh(); await until(() => FakeSocket.made.length === 1);
    vi.useFakeTimers();
    try {
      FakeSocket.made[0]!.emit('close', { code: RELAY_CLOSE.unauthorized });
      await vi.advanceTimersByTimeAsync(120_000);
      expect(relay.issue).toBe('noTeam');
      expect(FakeSocket.made).toHaveLength(1);
      expect(membership).toHaveBeenCalledWith(expect.objectContaining({ redirect: 'error', headers: { Authorization: 'Bearer bearer-1' } }));
      await vi.advanceTimersByTimeAsync(60_000);
      expect(asked.filter(url => url.endsWith('/api/relay'))).toHaveLength(2);
    } finally { relay.stop(); vi.useRealTimers(); }
  });

  it('ignores a membership check still in flight when the account signs out', async () => {
    let complete!: (response: Response) => void;
    const pending = new Promise<Response>(resolve => { complete = resolve; });
    const membership = vi.fn(() => pending);
    const { relay, asked, signOut } = await link({ membership });
    relay.refresh(); await until(() => FakeSocket.made.length === 1);
    vi.useFakeTimers();
    try {
      FakeSocket.made[0]!.emit('close', { code: RELAY_CLOSE.unauthorized });
      await vi.advanceTimersByTimeAsync(60_000);
      expect(membership).toHaveBeenCalledTimes(1);
      signOut(); relay.refresh();
      complete(Response.json([{ id: 'old' }]));
      await vi.advanceTimersByTimeAsync(120_000);
      expect(asked).toHaveLength(2);
      expect(relay.status).toBe('off');
    } finally { relay.stop(); vi.useRealTimers(); }
  });

  it.each([401, 403])('does not keep polling after rejected credentials (%s)', async status => {
    const membership = vi.fn(() => new Response(null, { status }));
    const { relay } = await link({ membership });
    relay.refresh(); await until(() => FakeSocket.made.length === 1);
    vi.useFakeTimers();
    try {
      FakeSocket.made[0]!.emit('close', { code: RELAY_CLOSE.unauthorized });
      await vi.advanceTimersByTimeAsync(600_000);
      expect(membership).toHaveBeenCalledTimes(1);
      expect(FakeSocket.made).toHaveLength(1);
      expect(relay.status).toBe('refused');
      expect(relay.issue).toBe(status === 401 ? 'signedOut' : 'unauthorized');
    } finally { relay.stop(); vi.useRealTimers(); }
  });

  it('does not immediately redial on refusal or replacement', async () => {
    for (const code of [RELAY_CLOSE.unauthorized, RELAY_CLOSE.replaced]) {
      const { relay } = await link();
      relay.refresh(); await until(() => FakeSocket.made.length > 0);
      FakeSocket.made[0]!.emit('close', { code });
      await tick(40);
      expect(relay.status).toBe('refused');
      expect(FakeSocket.made).toHaveLength(1);
      relay.stop();
    }
  });

  it('waits on standby after another DSH on this computer replaced it, and takes the computer back once that one left', async () => {
    const { relay } = await link({ standbyMs: 10 });
    relay.refresh(); await until(() => FakeSocket.made.length > 0);
    const first = FakeSocket.made[0]!;
    first.emit('open');
    expect(first.sent[0]).not.toHaveProperty('standby');
    first.emit('message', { data: JSON.stringify({ t: 'welcome', hostId: 'host-1' }) });
    first.emit('close', { code: RELAY_CLOSE.replaced });
    expect(relay.status).toBe('refused');
    // The other one still holds it: the standby hello is refused the same way, and asked again later.
    await until(() => FakeSocket.made.length > 1);
    const held = FakeSocket.made[1]!;
    held.emit('open');
    expect(held.sent[0]).toMatchObject({ t: 'hello', standby: true });
    held.emit('close', { code: RELAY_CLOSE.replaced });
    expect(relay.status).toBe('refused');
    await until(() => FakeSocket.made.length > 2);
    const back = FakeSocket.made[2]!;
    back.emit('open');
    expect(back.sent[0]).toMatchObject({ standby: true });
    back.emit('message', { data: JSON.stringify({ t: 'welcome', hostId: 'host-1' }) });
    expect(relay.status).toBe('connected');
    // Back in charge, a later drop reconnects as this computer again, not on standby.
    back.emit('close', { code: 1006 });
    await until(() => FakeSocket.made.length > 3);
    FakeSocket.made[3]!.emit('open');
    expect(FakeSocket.made[3]!.sent[0]).not.toHaveProperty('standby');
    relay.stop();
  });

  it('rejoins after refusing an account in no team, but not after another connection replaced it', async () => {
    for (const [code, again] of [[RELAY_CLOSE.unauthorized, 2], [RELAY_CLOSE.replaced, 1]] as const) {
      const { relay } = await link();
      relay.refresh(); await until(() => FakeSocket.made.length > 0);
      FakeSocket.made[0]!.emit('close', { code });
      relay.rejoin();
      await until(() => FakeSocket.made.length > 1); await tick(40);
      expect(FakeSocket.made).toHaveLength(again);
      relay.stop();
    }
  });

  it('closes the socket on sign-out, and a late close of it changes nothing', async () => {
    const { relay, signOut } = await link();
    relay.refresh(); await until(() => FakeSocket.made.length > 0);
    const socket = FakeSocket.made[0]!;
    socket.emit('open');
    signOut(); relay.refresh();
    expect(socket.closedWith).toBe(1000);
    expect(relay.status).toBe('off');
    socket.emit('close', { code: 1006 }); await tick(40);
    expect(FakeSocket.made).toHaveLength(1);
    expect(relay.status).toBe('off');
  });

  it('pairs each answer with its request, rejects the relay’s error codes, and hands pushed events on', async () => {
    const events: unknown[] = [];
    const { relay } = await link();
    (relay as unknown as { options: { onEvent(e: unknown): void } }).options.onEvent = (e) => events.push(e);
    await expect(relay.request({ t: 'pairings' })).rejects.toThrow('relay not connected');
    relay.refresh(); await until(() => FakeSocket.made.length > 0);
    const socket = FakeSocket.made[0]!;
    socket.emit('open');
    socket.emit('message', { data: JSON.stringify({ t: 'welcome', hostId: 'host-1' }) });

    const offer = relay.request({ t: 'offer' });
    const revoke = relay.request({ t: 'revoke', pairingId: 'p-1' });
    const [, offerFrame, revokeFrame] = socket.sent as Array<{ id: string; t: string; pairingId?: string }>;
    expect(offerFrame).toMatchObject({ t: 'offer' });
    expect(revokeFrame).toMatchObject({ t: 'revoke', pairingId: 'p-1' });
    // Answers arrive out of order and still reach their own request.
    socket.emit('message', { data: JSON.stringify({ t: 'reply', id: revokeFrame.id, error: 'not_found' }) });
    socket.emit('message', { data: JSON.stringify({ t: 'reply', id: offerFrame.id, value: { code: 'ABCD2345', expiresAt: 'soon' } }) });
    await expect(offer).resolves.toEqual({ code: 'ABCD2345', expiresAt: 'soon' });
    await expect(revoke).rejects.toMatchObject({ code: 'not_found' });

    socket.emit('message', { data: JSON.stringify({ t: 'paired', pairing: { id: 'p-2' } }) });
    socket.emit('message', { data: JSON.stringify({ t: 'revoked', pairingId: 'p-2' }) });
    expect(events).toEqual([{ t: 'paired', pairing: { id: 'p-2' } }, { t: 'revoked', pairingId: 'p-2' }]);

    // A request still waiting when the socket drops fails at once, rather than at its timeout.
    const waiting = relay.request({ t: 'pairings' });
    socket.emit('close', { code: 1006 });
    await expect(waiting).rejects.toThrow('relay connection closed');
    relay.stop();
  });
});
