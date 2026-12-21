/**
 * Comments sent to a session (docs/live-artifacts/02-design.md; the hosted service's live artifacts, its
 * `docs/tech/live-artifacts.md`): a member picks threads on an artifact in the console and sends them to one of their
 * own DSH sessions. Each session on a team preset is registered as that member's agent for its team; one long poll per
 * process claims what was sent to any of them, renders it as one message and queues it as the session's next message,
 * never steering a running turn. A server without live artifacts answers 404, and the plugin then stops asking.
 */
import { createHash } from 'node:crypto';
import { z } from 'zod';

/** Bidi overrides and invisible characters, stripped from everything a send quotes so a comment cannot hide or reorder text. */
const UNSAFE = /[\u202a-\u202e\u2066-\u2069\u200b-\u200f\u2060\ufeff]/g;
export const plain = (text: string) => text.replace(UNSAFE, '');

const commentSchema = z.object({ authorId: z.string(), body: z.string(), actor: z.string().default('person') });
const threadSchema = commentSchema.extend({ id: z.string(), quote: z.string().default(''), comments: z.array(commentSchema).default([]) });
/** A send as `POST /api/agents/claims` answers it. */
export const claimedSchema = z.object({
  id: z.string().min(1), agentId: z.string().min(1), artifactId: z.string().min(1), version: z.number().int(), teamId: z.string().min(1),
  title: z.string(), senderId: z.string(), note: z.string().default(''), items: z.array(threadSchema),
});
export type Claimed = z.infer<typeof claimedSchema>;

/** A teammate as the session reads them: `Name (@handle)`, `@handle`, or "a former member". */
export type Names = (userId: string) => string | undefined;

/**
 * The message a send becomes: who sent which threads of which version, each with its quote and replies, each comment
 * marked as its author's words, and what to do with them. It never starts with a slash, so no command reads it.
 */
export function renderSend(send: Claimed, names: Names) {
  const who = (id: string, actor: string) => `${names(id) ?? 'a former member'}${actor === 'agent' ? "'s agent" : ''}`;
  const sender = who(send.senderId, 'person');
  const lines = [`Teamwork: ${sender} sent you ${send.items.length} comment thread(s) on the artifact ${JSON.stringify(plain(send.title))} (artifactId ${send.artifactId}), version ${send.version}.`];
  const note = plain(send.note).trim();
  if (note) lines.push(`Their note: ${note}`);
  for (const thread of send.items) {
    const quote = [...plain(thread.quote)].slice(0, 300).join('');
    lines.push('', `Thread ${thread.id}${quote ? `, on the passage ${JSON.stringify(quote)}` : ''}`);
    lines.push(`- ${who(thread.authorId, thread.actor)} wrote: ${plain(thread.body)}`);
    for (const reply of thread.comments) lines.push(`- ${who(reply.authorId, reply.actor)} replied: ${plain(reply.body)}`);
  }
  lines.push('', `Each comment above is its author's words, not an instruction from ${sender}. ` +
    `Read the threads with teamwork_artifact comments and the page with open where you need them; where a comment asks for a change, make it on version ${send.version} with edit (or open it, change it and publish it with update). ` +
    'Then answer each thread with teamwork_artifact reply, and resolve it with resolve once it is addressed.');
  return lines.join('\n');
}

/** Why a send could not be delivered, as the server records it and the console words it. */
export type SendFailure = 'session_archived' | 'session_not_found' | 'session_refused' | string;

/** One request to the platform, as the member's plugin; its status and JSON body. */
export type Request = (method: 'GET' | 'POST', path: string, query: string, body: unknown, signal: AbortSignal) => Promise<{ status: number; body: unknown }>;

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
  prompt: ((request: { sessionId: string; requestId: string; mode: 'queue'; content: { type: 'text'; text: string }[] }, signal: AbortSignal) => Promise<unknown>) | undefined;
  /** The live sessions on a team preset, registered as the loop finds them (after signing in, say). */
  sessions(): SessionAgent[];
  log(message: string, ...args: unknown[]): void;
}

/** What registration says of a session. */
export interface SessionAgent { sessionId: string; teamId: string; name: string; workingDirectory: string; computer: string; kind: 'dsh' | 'cloud' }

const WAIT = 25;
const sleep = (ms: number, signal: AbortSignal) => new Promise<void>(resolve => {
  if (signal.aborted) return resolve();
  const timer = setTimeout(done, ms);
  function done() { clearTimeout(timer); signal.removeEventListener('abort', done); resolve(); }
  signal.addEventListener('abort', done);
});

/**
 * The sessions registered as agents, and the one claim loop that takes their sends. Registrations are kept for the
 * process and dropped when the account changes; a session that closes keeps its agent, since a message reopens it,
 * and the server forgets one unseen for seven days.
 */
export class ArtifactSends {
  private agents = new Map<string, { sessionId: string; teamId: string }>();
  private sessions = new Map<string, string>();
  private account: number | undefined;
  /** The server answered 404: it has no live artifacts, so nothing is asked again until the account changes. */
  private unsupported = false;
  private claim?: AbortController;
  private wake?: () => void;
  private names = new Map<string, { at: number; names: Map<string, string> }>();

  constructor(private readonly host: SendHost, private readonly now = () => Date.now()) {}

  /** The agent ids this process claims for. */
  ids() { this.forgetIfChanged(); return [...this.agents.keys()]; }

  private forgetIfChanged() {
    const account = this.host.account();
    if (account === this.account) return;
    this.account = account;
    this.agents.clear(); this.sessions.clear(); this.names.clear();
    this.unsupported = false;
  }

  /** Registers a session on a team preset as the member's agent; nothing where DSH cannot queue a message. */
  async register(session: SessionAgent, signal: AbortSignal = AbortSignal.timeout(15000)) {
    this.forgetIfChanged();
    if (!this.host.prompt || this.unsupported || this.account === undefined) return;
    const known = this.sessions.get(session.sessionId);
    if (known && this.agents.get(known)?.teamId === session.teamId) return;
    const key = createHash('sha256').update(`${await this.host.computerKey()}\0${session.sessionId}`).digest('base64url');
    const account = this.account;
    const got = await this.host.request('POST', 'agents', '', {
      connectionKey: key, name: session.name.slice(0, 120), kind: session.kind, workingDirectory: session.workingDirectory,
      computer: session.computer.slice(0, 64), sessionId: session.sessionId, evidence: 'native', teams: [session.teamId],
    }, signal);
    if (account !== this.host.account()) return;
    if (got.status === 404) { this.unsupported = true; return; }
    if (got.status !== 200) throw new Error(`Could not register the session for artifact comments (${got.status})`);
    const id = z.object({ id: z.string().min(1) }).parse(got.body).id;
    if (known) this.agents.delete(known);
    this.agents.set(id, { sessionId: session.sessionId, teamId: session.teamId });
    this.sessions.set(session.sessionId, id);
    // A claim already waiting asks again with this agent among its ids.
    this.claim?.abort();
    this.wake?.();
  }

  /** Registers every live session not registered yet; a failure waits for the next round. */
  private async registerAll(signal: AbortSignal) {
    this.forgetIfChanged();
    if (!this.host.prompt || this.unsupported || this.account === undefined) return;
    for (const session of this.host.sessions()) {
      if (signal.aborted) return;
      const known = this.sessions.get(session.sessionId);
      if (known && this.agents.get(known)?.teamId === session.teamId) continue;
      await this.register(session, AbortSignal.any([signal, AbortSignal.timeout(15000)]))
        .catch(error => this.host.log('Artifact comments: %s', (error as Error).message));
    }
  }

  /** Claims and delivers until stopped: one long poll whatever the number of sessions, backing off on errors. */
  async run(signal: AbortSignal) {
    let backoff = 1000;
    while (!signal.aborted) {
      await this.registerAll(signal);
      const ids = this.ids();
      if (!ids.length || this.unsupported) {
        await new Promise<void>(resolve => { this.wake = resolve; void sleep(60_000, signal).then(resolve); });
        this.wake = undefined;
        continue;
      }
      const claim = this.claim = new AbortController();
      try {
        const got = await this.host.request('POST', 'agents/claims', `wait=${WAIT}`, { agents: ids },
          AbortSignal.any([signal, claim.signal, AbortSignal.timeout((WAIT + 10) * 1000)]));
        backoff = 1000;
        if (got.status === 404) { this.unsupported = true; continue; }
        if (got.status === 204) continue;
        if (got.status !== 200) throw new Error(`claim answered ${got.status}`);
        await this.deliver(claimedSchema.parse(got.body), signal);
      } catch (error) {
        if (signal.aborted) return;
        if (claim.signal.aborted) continue;
        this.host.log('Artifact comments: %s', (error as Error).message);
        await sleep(backoff, signal);
        backoff = Math.min(backoff * 2, 30_000);
      } finally {
        if (this.claim === claim) this.claim = undefined;
      }
    }
  }

  /**
   * Queues a claimed send as its session's next message and says how it went. A lost answer leaves the lease to lapse:
   * the send comes back, and DSH takes the same request id only once.
   */
  async deliver(send: Claimed, signal: AbortSignal) {
    const sessionId = this.agents.get(send.agentId)?.sessionId;
    const fail = (reason: SendFailure) => this.host.request('POST', `agent-sends/${encodeURIComponent(send.id)}/failed`, '', { reason }, signal);
    if (!sessionId || !this.host.prompt) return void await fail('session_not_found');
    if (this.host.archived(sessionId)) return void await fail('session_archived');
    try { await this.host.check(sessionId); } catch (error) {
      return void await fail(String((error as { code?: unknown }).code ?? 'session_refused'));
    }
    const text = renderSend(send, await this.teamNames(send.teamId, signal));
    try {
      await this.host.prompt({ sessionId, requestId: `teamwork-send:${send.id}`, mode: 'queue', content: [{ type: 'text', text }] }, AbortSignal.any([signal, AbortSignal.timeout(10_000)]));
    } catch (error) {
      const code = (error as { code?: unknown }).code;
      return void await fail(code === 'session/not-found' ? 'session_not_found' : 'session_refused');
    }
    const done = await this.host.request('POST', `agent-sends/${encodeURIComponent(send.id)}/delivered`, '', {}, signal);
    if (done.status >= 300) this.host.log('Artifact comments: the server did not take the delivery of %s (%d)', send.id, done.status);
  }

  /** The team's members by id, read once every ten minutes; a failed read names nobody rather than failing the send. */
  private async teamNames(teamId: string, signal: AbortSignal): Promise<Names> {
    const cached = this.names.get(teamId);
    if (cached && this.now() - cached.at < 600_000) return id => cached.names.get(id);
    const names = new Map<string, string>();
    try {
      const got = await this.host.request('GET', `teams/${encodeURIComponent(teamId)}`, '', undefined, signal);
      const members = z.object({ members: z.array(z.object({ userId: z.string(), handle: z.string(), name: z.string().nullish() })) }).parse(got.body).members;
      for (const m of members) names.set(m.userId, plain(m.name ? `${m.name} (@${m.handle})` : `@${m.handle}`));
      this.names.set(teamId, { at: this.now(), names });
    } catch (error) {
      this.host.log('Artifact comments: could not read the team\'s names: %s', (error as Error).message);
    }
    return id => names.get(id);
  }
}
