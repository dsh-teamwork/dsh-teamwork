import { z } from 'zod';
export declare const plain: (text: string) => string;
/** A send as `POST /api/agents/claims` answers it. */
export declare const claimedSchema: z.ZodObject<{
    id: z.ZodString;
    agentId: z.ZodString;
    artifactId: z.ZodString;
    version: z.ZodNumber;
    teamId: z.ZodString;
    title: z.ZodString;
    senderId: z.ZodString;
    note: z.ZodDefault<z.ZodString>;
    items: z.ZodArray<z.ZodObject<{
        authorId: z.ZodString;
        body: z.ZodString;
        actor: z.ZodDefault<z.ZodString>;
        id: z.ZodString;
        quote: z.ZodDefault<z.ZodString>;
        comments: z.ZodDefault<z.ZodArray<z.ZodObject<{
            authorId: z.ZodString;
            body: z.ZodString;
            actor: z.ZodDefault<z.ZodString>;
        }, z.core.$strip>>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type Claimed = z.infer<typeof claimedSchema>;
/** A teammate as the session reads them: `Name (@handle)`, `@handle`, or "a former member". */
export type Names = (userId: string) => string | undefined;
/**
 * The message a send becomes: who sent which threads of which version, each with its quote and replies, each comment
 * marked as its author's words, and what to do with them. It never starts with a slash, so no command reads it.
 */
export declare function renderSend(send: Claimed, names: Names): string;
/** Why a send could not be delivered, as the server records it and the console words it. */
export type SendFailure = 'session_archived' | 'session_not_found' | 'session_refused' | string;
/** One request to the platform, as the member's plugin; its status and JSON body. */
export type Request = (method: 'GET' | 'POST', path: string, query: string, body: unknown, signal: AbortSignal) => Promise<{
    status: number;
    body: unknown;
}>;
/** What the bridge needs of the plugin and DSH. */
export interface SendHost {
    request: Request;
    /** The account the plugin is signed in as, changing whenever it signs in or out; undefined while signed out. */
    account(): number | undefined;
    /** A key for this computer, kept across restarts (the relay's client id). */
    computerKey(): Promise<string>;
    /** Whether DSH archived the session: it would accept the message and then drop it. */
    archived(sessionId: string): boolean;
    /** Throws, with a `code`, when a live session cannot run the message (its model or preset); a cold session passes. */
    check(sessionId: string): Promise<void>;
    /** DSH's session controller, queuing the message as the session's next one; undefined where DSH has none. */
    prompt: ((request: {
        sessionId: string;
        requestId: string;
        mode: 'queue';
        content: {
            type: 'text';
            text: string;
        }[];
    }, signal: AbortSignal) => Promise<unknown>) | undefined;
    /** The live sessions on a team preset, registered as the loop finds them (after signing in, say). */
    sessions(): SessionAgent[];
    log(message: string, ...args: unknown[]): void;
}
/** What registration says of a session. */
export interface SessionAgent {
    sessionId: string;
    teamId: string;
    name: string;
    workingDirectory: string;
    computer: string;
    kind: 'dsh' | 'cloud';
}
/**
 * The sessions registered as agents, and the one claim loop that takes their sends. Registrations are kept for the
 * process and dropped when the account changes; a session that closes keeps its agent, since a message reopens it,
 * and the server forgets one unseen for seven days.
 */
export declare class ArtifactSends {
    private readonly host;
    private readonly now;
    private agents;
    private sessions;
    private account;
    /** The server answered 404: it has no live artifacts, so nothing is asked again until the account changes. */
    private unsupported;
    private claim?;
    private wake?;
    private names;
    constructor(host: SendHost, now?: () => number);
    /** The agent ids this process claims for. */
    ids(): string[];
    private forgetIfChanged;
    /** Registers a session on a team preset as the member's agent; nothing where DSH cannot queue a message. */
    register(session: SessionAgent, signal?: AbortSignal): Promise<void>;
    /** Registers every live session not registered yet; a failure waits for the next round. */
    private registerAll;
    /** Claims and delivers until stopped: one long poll whatever the number of sessions, backing off on errors. */
    run(signal: AbortSignal): Promise<void>;
    /**
     * Queues a claimed send as its session's next message and says how it went. A lost answer leaves the lease to lapse:
     * the send comes back, and DSH takes the same request id only once.
     */
    deliver(send: Claimed, signal: AbortSignal): Promise<undefined>;
    /** The team's members by id, read once every ten minutes; a failed read names nobody rather than failing the send. */
    private teamNames;
}
//# sourceMappingURL=artifact-send.d.ts.map