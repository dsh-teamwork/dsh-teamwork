/**
 * The outbound connection to the server's relay (its `docs/tech/relay.md`).
 * While a member is signed in, and only when their server announces a relay at
 * `GET /api/relay`, this DSH holds one WebSocket to it and is recorded there as
 * a host. A server without a relay, an older one, answers 404, and no socket is
 * opened.
 *
 * The frames restate the server's `server/relay/protocol.go`; a change there
 * changes this file in the same working session.
 */
import { dataPaths } from './paths.js';
import { randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { hostname } from 'node:os';
import { dirname } from 'node:path';
import { z } from 'zod';
import { decodePacket, encodePacket, MAX_MESSAGE, securePacket, type SecurePacket } from './secure-channel.js';
const endSchema = z.object({ t: z.enum(['detach', 'revoked']), pairingId: z.string().min(1).max(64) });
export type RoutedFrame = SecurePacket | z.infer<typeof endSchema>;
import type { RelayStatus } from './panel.js';

export type { RelayStatus };

/** The relay's close codes this side acts on; any other close reconnects. */
export const RELAY_CLOSE = { badHello: 4400, unauthorized: 4401, replaced: 4409 } as const;


const discoverySchema = z.object({ url: z.string().url() });
const welcomeSchema = z.object({ t: z.literal('welcome'), hostId: z.string().min(1) });
const replySchema = z.object({ t: z.literal('reply'), id: z.string(), value: z.unknown().optional(), error: z.string().optional() });

/** What the relay pushes unasked: a phone redeemed this computer's code, or a pairing ended. */
export type RelayEvent = { t: 'paired' } | { t: 'revoked'; pairingId: string };
const eventSchema = z.union([
  z.object({ t: z.literal('paired') }).loose(),
  z.object({ t: z.literal('revoked'), pairingId: z.string() }),
]);

/** A request the relay answers once welcomed (its `src/protocol.ts`, `PluginRequestSchema`). */
export type RelayRequest =
  | { t: 'offer' }
  | { t: 'pairings' }
  | { t: 'decide'; pairingId: string; accept: boolean }
  | { t: 'revoke'; pairingId: string }
  /** End every native Web session of this computer; its phones stay (the server's ADR 0065). */
  | { t: 'webRevoke' };

/** A pairing as the relay lists it (`src/pairing.ts`, `PairingView`). */
export const pairingSchema = z.object({
  id: z.string(), deviceName: z.string(), status: z.enum(['pending', 'confirmed']), createdAt: z.string(), lastUsedAt: z.string().nullable(),
});
export const offerSchema = z.object({ code: z.string().min(1), expiresAt: z.string() });

/** The relay answered a request with one of its error codes (`invalid_code`, `not_found`, `internal`). */
export class RelayError extends Error {
  constructor(readonly code: string) { super(code); }
}

const REQUEST_TIMEOUT_MS = 10_000;
/** Allow bursts of multi-record phone responses, not an unlimited backlog on a slow uplink. */
export const MAX_RELAY_BUFFER_BYTES = 8 * MAX_MESSAGE;

/**
 * How often a connected socket asks the relay for a `pong` (the server's `server/relay/protocol.go`), and how long it
 * waits for one. A computer that slept or changed networks may hold a socket nobody answers on; it reconnects within
 * seconds instead of leaving its phones to time out. Any frame heard counts as an answer, and the wait outlasts a
 * large record already being written to a slow link.
 */
export const PING_EVERY_MS = 15_000;
export const PONG_TIMEOUT_MS = 20_000;
const webDialSchema = z.object({ t: z.literal('webDial'), id: z.string().regex(/^[a-f0-9]{64}$/) });

export interface RelayLinkOptions {
  /** The server the member signed in to, read on every attempt. */
  endpoint: () => string;
  /** The member's Bearer, or undefined while signed out. */
  token: () => string | undefined;
  /** Where this computer's stable relay id is kept. */
  clientIdPath: string;
  name?: string;
  dshVersion?: string;
  /** This plugin's own version, as the relay records it beside the DSH version (platform ADR 0061). */
  pluginVersion?: string;
  /** Verified memberships enabled on this computer; an unknown snapshot grants no team. */
  teams?: () => readonly string[];
  webAvailable?: () => Promise<boolean>;
  onWebDial?: (url: URL, id: string, lifetime: AbortSignal) => void;
  request?: typeof fetch;
  /** The WebSocket class to dial with: Node's global by default. */
  WebSocket?: typeof globalThis.WebSocket;
  onStatus?: (status: RelayStatus) => void;
  onEvent?: (event: RelayEvent) => void;
  /** A phone's frame for this computer, or the news that its phone left or lost its pairing (`src/bridge.ts`). */
  onForward?: (frame: RoutedFrame) => void;
  /** Longest wait between reconnection attempts. */
  maxBackoffMs?: number;
  /** How long to wait before asking a server without a relay again. */
  rediscoverMs?: number;
  /** About how often a link another DSH on this computer replaced asks, on standby, whether that one has left. */
  standbyMs?: number;
}

export class RelayLink {
  private state: RelayStatus = 'off';
  private socket?: WebSocket;
  private socketLifetime?: AbortController;
  private timer?: ReturnType<typeof setTimeout>;
  private attempt = 0;
  /** Bumped by every refresh and stop, so a late callback of an older run changes nothing. */
  private run = 0;
  private hostId?: string;
  private publishTeams?: () => void;
  updateTeams() { if (this.state === 'connected') this.publishTeams?.(); }
  private teams() { return [...new Set(this.options.teams?.() ?? [])].sort(); }
  /** Why the relay refused this computer: a token that names no team member can recover, a replaced socket cannot. */
  private refusal?: number;
  /**
   * Another DSH on this computer replaced this link (4409). It dials again on standby: the relay lets it in only once
   * no other socket holds the computer, so the two never take turns, and the computer stays reachable after that one
   * quits while this one runs.
   */
  private standby = false;
  private requests = new Map<string, { resolve(value: unknown): void; reject(error: Error): void; timer: ReturnType<typeof setTimeout> }>();

  constructor(private readonly options: RelayLinkOptions) {}

  get status() { return this.state; }
  /** The relay's id for this computer, once welcomed. */
  get host() { return this.hostId; }

  /** Start over: after sign-in, sign-out or a change of server. */
  refresh() {
    this.halt();
    const run = ++this.run;
    if (!this.options.token()) return this.set('off');
    this.set('connecting');
    void this.connect(run);
  }

  /**
   * After a sync found this account in a team: a relay that refused it as no member (it was in none, say after its
   * last team was deleted) tries again. A computer replaced by another connection waits on standby instead, so the
   * two do not take turns kicking each other off.
   */
  rejoin() {
    if (this.state === 'refused' && this.refusal === RELAY_CLOSE.unauthorized) this.refresh();
  }

  stop() {
    this.run++;
    this.halt();
    this.set('off');
  }

  /** A missing encrypted record invalidates the stream. Reconnect rather than silently skipping it. */
  private write(socket: WebSocket, data: string | Uint8Array): boolean {
    // Let the close handler process refusal/standby codes when closure has already begun.
    if (socket !== this.socket || socket.readyState !== 1) return false;
    const bytes = typeof data === 'string' ? Buffer.byteLength(data) : data.byteLength;
    if (socket.bufferedAmount + bytes > MAX_RELAY_BUFFER_BYTES) {
      this.lost(this.run, socket, 'send backlog');
      return false;
    }
    try { socket.send(data); return true; } catch {
      this.lost(this.run, socket, 'send failed');
      return false;
    }
  }

  /** Ask the relay something, once connected; rejects when it is not, or does not answer in time. */
  request(request: RelayRequest): Promise<unknown> {
    const socket = this.socket;
    if (this.state !== 'connected' || socket?.readyState !== 1) return Promise.reject(new Error('relay not connected'));
    const id = randomBytes(8).toString('hex');
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.requests.delete(id); reject(new Error('relay did not answer')); }, REQUEST_TIMEOUT_MS);
      this.requests.set(id, { resolve, reject, timer });
      this.write(socket, JSON.stringify({ ...request, id }));
    });
  }

  /**
   * Pass a frame to the relay: a phone's answer (`src/bridge.ts`), or `waiting`
   * when an agent waits on its member. Dropped while not connected.
   */
  send(frame: unknown) {
    // An encryption record goes as a binary message (`encodePacket`); everything else is JSON.
    if (this.state === 'connected' && this.socket) this.write(this.socket, securePacket(frame) ? encodePacket(frame) : JSON.stringify(frame));
  }

  private failRequests() {
    for (const [id, pending] of this.requests) {
      clearTimeout(pending.timer);
      pending.reject(new Error('relay connection closed'));
      this.requests.delete(id);
    }
  }

  private halt() {
    this.publishTeams = undefined;
    this.failRequests();
    this.socketLifetime?.abort();
    this.socketLifetime = undefined;
    clearTimeout(this.timer);
    this.timer = undefined;
    const socket = this.socket;
    this.socket = undefined;
    if (socket && socket.readyState <= 1) socket.close(1000, 'stopped');
  }

  private set(next: RelayStatus) {
    if (this.state === next) return;
    this.state = next;
    this.options.onStatus?.(next);
  }

  private retry(run: number, delay: number) {
    if (run !== this.run) return;
    this.timer = setTimeout(() => { if (run === this.run) void this.connect(run); }, delay);
  }

  private backoff() {
    const max = this.options.maxBackoffMs ?? 60_000;
    const base = Math.min(max, 1000 * 2 ** this.attempt++);
    return base / 2 + Math.random() * base / 2;
  }

  private async connect(run: number) {
    const endpoint = this.options.endpoint(), token = this.options.token();
    if (!token) return this.set('off');
    let url: string;
    try {
      const response = await (this.options.request ?? fetch)(`${this.options.endpoint()}/api/relay`, { signal: AbortSignal.timeout(15_000) });
      if (run !== this.run) return;
      if (response.status === 404) {
        this.set('off');
        return this.retry(run, this.options.rediscoverMs ?? 10 * 60_000);
      }
      if (!response.ok) throw new Error(`relay discovery failed (${response.status})`);
      url = discoverySchema.parse(await response.json()).url;
    } catch {
      if (run !== this.run) return;
      this.set('connecting');
      return this.retry(run, this.backoff());
    }
    const web = await this.options.webAvailable?.().catch(() => false);
    const hello = { t: 'hello', ...(this.standby && { standby: true }), token, web, clientId: await this.clientId(), name: this.options.name ?? hostname(), dshVersion: this.options.dshVersion ?? dshVersion(), pluginVersion: this.options.pluginVersion ?? pluginVersion(), os: hostOs() };
    if (run !== this.run) return;
    const Socket = this.options.WebSocket ?? globalThis.WebSocket;
    // Node has a global WebSocket from 22 on; on an older runtime the phone's way in stays closed.
    if (Socket === undefined) return this.set('off');
    const socket = new Socket(url);
    socket.binaryType = 'arraybuffer';
    this.socket = socket;
    const lifetime = this.socketLifetime = new AbortController();
    socket.addEventListener('close', () => lifetime.abort(), { once: true });
    let lastTeams: string;
    const current = () => this.socket === socket && run === this.run && this.options.endpoint() === endpoint && this.options.token() === token;
    socket.addEventListener('open', () => {
      if (!current()) return;
      const teams = this.teams();
      if (this.write(socket, JSON.stringify({...hello,teams}))) lastTeams = JSON.stringify(teams);
    });
    this.publishTeams = () => {
      if (!current() || socket.readyState !== 1) return;
      const teams = this.teams(), key = JSON.stringify(teams);
      if (key !== lastTeams && this.write(socket, JSON.stringify({t:'teams',teams}))) lastTeams = key;
    };
    let heard = Date.now();
    const heartbeat = () => {
      const beat = setInterval(() => {
        if (this.socket !== socket) return clearInterval(beat);
        const asked = Date.now();
        if (!this.write(socket, JSON.stringify({ t: 'ping' }))) return;
        setTimeout(() => { if (heard < asked && this.socket === socket) this.lost(run, socket); }, PONG_TIMEOUT_MS).unref?.();
      }, PING_EVERY_MS);
      beat.unref?.();
      lifetime.signal.addEventListener('abort', () => clearInterval(beat), { once: true });
    };
    socket.addEventListener('message', (event) => {
      if (!current()) return;
      heard = Date.now();
      if (typeof event.data !== 'string') {
        const packet = decodePacket(event.data as ArrayBuffer);
        if (packet) this.options.onForward?.(packet);
        return;
      }
      const frame = parseJson(event.data);
      const dial = webDialSchema.safeParse(frame);
      if (web && dial.success && this.state === 'connected') {
        const dataURL = new URL('/relay/web/tunnel', url);
        this.options.onWebDial?.(dataURL, dial.data.id, lifetime.signal);
        return;
      }
      const welcome = welcomeSchema.safeParse(frame);
      if (welcome.success) {
        this.hostId = welcome.data.hostId;
        this.attempt = 0;
        this.standby = false;
        heartbeat();
        this.set('connected');
        return this.updateTeams();
      }
      const reply = replySchema.safeParse(frame);
      if (reply.success) {
        const pending = this.requests.get(reply.data.id);
        if (!pending) return;
        this.requests.delete(reply.data.id);
        clearTimeout(pending.timer);
        return reply.data.error ? pending.reject(new RelayError(reply.data.error)) : pending.resolve(reply.data.value);
      }
      const ended = endSchema.safeParse(frame);
      if (ended.success) this.options.onForward?.(ended.data);
      const pushed = eventSchema.safeParse(frame);
      if (pushed.success) this.options.onEvent?.(pushed.data as RelayEvent);
    });
    socket.addEventListener('close', (event) => {
      if (run !== this.run || this.socket !== socket) return;
      this.socket = undefined;
      this.failRequests();
      if (event.code === RELAY_CLOSE.replaced) {
        this.refusal = event.code;
        this.standby = true;
        this.set('refused');
        const wait = this.options.standbyMs ?? 30_000;
        return this.retry(run, wait / 2 + Math.random() * wait / 2);
      }
      if (event.code === RELAY_CLOSE.unauthorized) {
        this.refusal = event.code;
        return this.set('refused');
      }
      this.set('connecting');
      this.retry(run, this.backoff());
    });
  }

  /** Give up a stalled socket without waiting for a close handshake it cannot finish. */
  private lost(run: number, socket: WebSocket, reason = 'no pong') {
    if (run !== this.run || this.socket !== socket) return;
    this.publishTeams = undefined;
    this.socket = undefined;
    this.socketLifetime?.abort();
    this.socketLifetime = undefined;
    this.failRequests();
    try { socket.close(4000, reason); } catch { /* already closing */ }
    this.set('connecting');
    this.retry(run, this.backoff());
  }

  private clientId() { return computerId(this.options.clientIdPath); }
}

/**
 * A random id generated once per computer and kept at `path`, so the relay keeps one host across restarts.
 */
export async function computerId(path: string) {
  const saved = await readFile(path, 'utf8').then(text => z.object({ clientId: z.string().min(8) }).parse(JSON.parse(text)).clientId, () => undefined);
  if (saved) return saved;
  const clientId = randomBytes(16).toString('base64url');
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  await writeFile(path, JSON.stringify({ clientId }), { mode: 0o600 });
  return clientId;
}

/** Persistent per-computer identity, independent of the current team. */
export const relayClientIdPath = (cachePath: string) => dataPaths(cachePath).host;

/**
 * This computer's operating system as the relay names it, for the member's phone and browser to show; left out where
 * the relay names none (it refuses a value it does not know).
 */
export function hostOs(platform: NodeJS.Platform = process.platform): 'macos' | 'windows' | 'linux' | undefined {
  return ({ darwin: 'macos', win32: 'windows', linux: 'linux' } as const)[platform as 'darwin' | 'win32' | 'linux'];
}

/** This plugin's own version, from its package (`lib/relay.js` sits one level below it); left out when unreadable. */
function pluginVersion(): string | undefined {
  try {
    return (createRequire(import.meta.url)('../package.json') as { version?: string }).version || undefined;
  } catch {
    return undefined;
  }
}

/** The DSH release this plugin runs in, read from a package every release pins to its own version. */
function dshVersion() {
  try {
    return (createRequire(import.meta.url)('@deepseek-ai/dsh-agent/package.json') as { version: string }).version;
  } catch {
    return 'unknown';
  }
}

function parseJson(text: string): unknown {
  if (text.length > 1024 * 1024) return null;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
