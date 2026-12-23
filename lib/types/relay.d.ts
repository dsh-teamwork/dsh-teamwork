import { computerId } from './computer-id.js';
export { computerId };
import { z } from 'zod';
import { type SecurePacket } from './secure-channel.js';
declare const endSchema: z.ZodObject<{
    t: z.ZodEnum<{
        detach: "detach";
        revoked: "revoked";
    }>;
    pairingId: z.ZodString;
}, z.core.$strip>;
export type RoutedFrame = SecurePacket | z.infer<typeof endSchema>;
import type { RelayIssue, RelayStatus } from './panel.js';
export type { RelayStatus };
/** The relay's close codes this side acts on; any other close reconnects. */
export declare const RELAY_CLOSE: {
    readonly badHello: 4400;
    readonly unauthorized: 4401;
    readonly replaced: 4409;
};
/** What the relay pushes unasked: a phone redeemed this computer's code, or a pairing ended. */
export type RelayEvent = {
    t: 'paired';
} | {
    t: 'revoked';
    pairingId: string;
};
/** A request the relay answers once welcomed (its `src/protocol.ts`, `PluginRequestSchema`). */
export type RelayRequest = {
    t: 'offer';
} | {
    t: 'pairings';
} | {
    t: 'decide';
    pairingId: string;
    accept: boolean;
} | {
    t: 'revoke';
    pairingId: string;
}
/** End every native Web session of this computer; its phones stay (the server's ADR 0065). */
 | {
    t: 'webRevoke';
};
/** A pairing as the relay lists it (`src/pairing.ts`, `PairingView`). */
export declare const pairingSchema: z.ZodObject<{
    id: z.ZodString;
    deviceName: z.ZodString;
    status: z.ZodEnum<{
        pending: "pending";
        confirmed: "confirmed";
    }>;
    createdAt: z.ZodString;
    lastUsedAt: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const offerSchema: z.ZodObject<{
    code: z.ZodString;
    expiresAt: z.ZodString;
}, z.core.$strip>;
/** The relay answered a request with one of its error codes (`invalid_code`, `not_found`, `internal`). */
export declare class RelayError extends Error {
    readonly code: string;
    constructor(code: string);
}
/** Allow bursts of multi-record phone responses, not an unlimited backlog on a slow uplink. */
export declare const MAX_RELAY_BUFFER_BYTES: number;
/**
 * How often a connected socket asks the relay for a `pong` (the server's `server/relay/protocol.go`), and how long it
 * waits for one. A computer that slept or changed networks may hold a socket nobody answers on; it reconnects within
 * seconds instead of leaving its phones to time out. Any frame heard counts as an answer, and the wait outlasts a
 * large record already being written to a slow link.
 */
export declare const PING_EVERY_MS = 15000;
export declare const PONG_TIMEOUT_MS = 20000;
export declare const HANDSHAKE_TIMEOUT_MS = 20000;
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
export declare class RelayLink {
    private readonly options;
    private state;
    private socket?;
    private socketLifetime?;
    private timer?;
    private attempt;
    /** Bumped by every refresh and stop, so a late callback of an older run changes nothing. */
    private run;
    private hostId?;
    private publishTeams?;
    updateTeams(): void;
    private teams;
    private problem?;
    private stopped;
    /**
     * Another DSH on this computer replaced this link (4409). It dials again on standby: the relay lets it in only once
     * no other socket holds the computer, so the two never take turns, and the computer stays reachable after that one
     * quits while this one runs.
     */
    private standby;
    private requests;
    constructor(options: RelayLinkOptions);
    get status(): RelayStatus;
    get issue(): RelayIssue | undefined;
    /** The relay's id for this computer, once welcomed. */
    get host(): string | undefined;
    /** Start over: after sign-in, sign-out or a change of server. */
    refresh(): void;
    /**
     * After a sync found this account in a team: a relay that refused it as no member (it was in none, say after its
     * last team was deleted) tries again. A computer replaced by another connection waits on standby instead, so the
     * two do not take turns kicking each other off.
     */
    rejoin(): void;
    stop(): void;
    /** A missing encrypted record invalidates the stream. Reconnect rather than silently skipping it. */
    private write;
    /** Ask the relay something, once connected; rejects when it is not, or does not answer in time. */
    request(request: RelayRequest): Promise<unknown>;
    /**
     * Pass a frame to the relay: a phone's answer (`src/bridge.ts`), or `waiting`
     * when an agent waits on its member. Dropped while not connected.
     */
    send(frame: unknown): void;
    private failRequests;
    private halt;
    private set;
    private retry;
    private backoff;
    private connect;
    private dial;
    /** Give up a stalled socket without waiting for a close handshake it cannot finish. */
    private lost;
    /** 4401 also means no team. When sync is disabled, verify membership before redialling;
     * a revoked sign-in must wait for a new login, not loop against the relay. */
    private checkLater;
}
/** Persistent per-computer identity, independent of the current team. */
export declare const relayClientIdPath: (cachePath: string) => string;
/**
 * This computer's operating system as the relay names it, for the member's phone and browser to show; left out where
 * the relay names none (it refuses a value it does not know).
 */
export declare function hostOs(platform?: NodeJS.Platform): 'macos' | 'windows' | 'linux' | undefined;
//# sourceMappingURL=relay.d.ts.map