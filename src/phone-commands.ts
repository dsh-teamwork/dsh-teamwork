/** Remote subset of DSH's native commands. No runtime import from 0.3: a 0.2
 * registry without effective definition ids must yield an empty catalogue. */
import { createHash, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { PhoneSessionError } from './phone-session.js';

const names = ['compact', 'plan', 'goal'] as const;
type Name = typeof names[number];
const definitions: Record<Name, string> = {
  compact: '@deepseek-ai/dsh-command-compact',
  plan: '@deepseek-ai/dsh-plan-mode',
  goal: '@deepseek-ai/dsh-command-goal',
};
const sessionId = z.string().min(1).max(256);
export const commandCatalog = z.object({ sessionId }).strict();
export const executeCommand = z.object({
  sessionId, ticket: z.uuid(), name: z.enum(names), rawInput: z.string().max(65536).regex(/^(?:$|\s)/u),
}).strict().refine(({ name, rawInput }) => {
  const input = rawInput.trim();
  if (name === 'compact') return !input;
  // Only creation here. The existing goals/* calls own reading and CAS changes;
  // never allow a stale client to edit/clear whichever goal happens to be current.
  if (name === 'goal') return !!input && !/^(?:(?:pause|resume|clear)$|edit(?:\s|$))/iu.test(input);
  return true;
});

type Request = z.infer<typeof executeCommand>;
type Outcome = { name: Name; kind: 'success' | 'error'; noHistory?: true };
type AgentState = { status: string; inbox: { nextStep: readonly unknown[]; nextTurn: readonly unknown[] } };
interface Registry<A> {
  list(agent: A): readonly { name: string; definitionId?: string }[];
  execute(agent: A, line: string, attachments: readonly never[], signal: AbortSignal): Promise<{
    result: { kind: 'success' | 'error'; text?: string };
  } | undefined>;
}
interface Ticket<A extends AgentState> {
  pairing: string;
  sessionId: string;
  agent: WeakRef<A>;
  expires: number;
  commands: Name[];
  receipt?: { digest: string; result: Promise<Outcome> };
}

/** Keep only a bounded set of server-issued single-use tickets, never command
 * arguments or native output (which can include objectives or host failures).
 * Unknown tickets, including after restart or eviction, NEVER start work. */
export function phoneCommands<A extends AgentState>(registry: () => Registry<A> | undefined, lookup: (id: string) => A | undefined) {
  const tickets = new Map<string, Ticket<A>>();
  const available = (service: Registry<A> | undefined, agent: A) => {
    if (typeof service?.list !== 'function' || typeof service.execute !== 'function') return [];
    const effective = service.list(agent);
    return names.filter(name => effective.find(d => d.name === name)?.definitionId === definitions[name]);
  };
  const catalog = (pairing: string, id: string) => {
    const agent = lookup(id);
    if (!agent) throw new PhoneSessionError('not_found');
    const commands = available(registry(), agent);
    const ticket = randomUUID();
    const now = Date.now();
    for (const [key, entry] of tickets) if (entry.expires <= now) tickets.delete(key);
    if (tickets.size >= 1024) tickets.delete(tickets.keys().next().value!);
    tickets.set(ticket, { pairing, sessionId: id, agent: new WeakRef(agent), commands, expires: now + 600_000 });
    return { version: 1 as const, commands, ticket };
  };
  const execute = async (pairing: string, request: Request, check: () => Promise<void>, admitted: () => boolean, signal?: AbortSignal): Promise<Outcome> => {
    const { sessionId, ticket, name, rawInput } = request;
    const entry = tickets.get(ticket);
    if (!entry || entry.pairing !== pairing || entry.sessionId !== sessionId || entry.expires <= Date.now() || !entry.commands.includes(name)) {
      throw new PhoneSessionError('unavailable');
    }
    const line = `/${name}${rawInput}`;
    const digest = createHash('sha256').update(line, 'utf16le').digest('hex');
    if (entry.receipt) {
      if (entry.receipt.digest !== digest) throw new PhoneSessionError('invalid_request');
      return entry.receipt.result;
    }
    const run = async (): Promise<Outcome> => {
      await check();
      const agent = lookup(sessionId);
      if (!agent || entry.agent.deref() !== agent || !admitted() || signal?.aborted || entry.expires <= Date.now()) throw new PhoneSessionError('unavailable');
      // A plan message would otherwise steer an in-flight turn. Do not allow
      // silent steering, cancellation or queueing from the remote composer.
      if (agent.status !== 'idle' || agent.inbox.nextTurn.length || agent.inbox.nextStep.length) throw new PhoneSessionError('busy');
      const service = registry();
      if (!service || !available(service, agent).includes(name)) throw new PhoneSessionError('unavailable');
      // No asynchronous boundary between the effective definition check and DSH
      // selecting its handler. Attachments are not part of this wire version.
      const settled = await service.execute(agent, line, [], signal ?? new AbortController().signal);
      if (!settled) throw new PhoneSessionError('unavailable');
      if (settled.result.kind !== 'success') return { name, kind: 'error' };
      return { name, kind: 'success', ...(name === 'compact' && settled.result.text === 'No compactable history yet.' ? { noHistory: true } : {}) };
    };
    const result = run().catch((error: unknown) => {
      throw error instanceof PhoneSessionError ? error : new PhoneSessionError('unavailable');
    });
    entry.receipt = { digest, result };
    return result;
  };
  return { catalog, execute };
}
