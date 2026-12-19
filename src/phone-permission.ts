/**
 * A session's permission preset as a phone or the console sees and switches it (DSH's own `/permission`, from
 * `@deepseek-ai/dsh-permission-presets`): the presets DSH offers, the session's current one, and which of them a
 * remote device may pick. A preset that leaves the workspace's sandbox or skips approval is `risky`: a client confirms
 * it once.
 */

import { randomUUID } from 'node:crypto';

/** What the plugin reads of DSH's `permissionPresets` service. */
export interface PermissionPresets {
  catalog(): { options: { value: string; name: string; description?: string }[]; defaultPreset: string };
  current(session: unknown): string;
  resolve(name: string): { sandbox: string; approval: string };
  set?(session: unknown, name: string): void;
}

export interface PhonePermissions {
  fullAccessOffer?: { id: string; callId: string; preset: string };
  /** The session's preset, or `custom` when its settings match none; null for a session not started yet. */
  current: string | null;
  /** The preset a new session starts with. */
  defaultPreset: string;
  options: { id: string; name: string; description?: string; risky: boolean }[];
}

/** A preset name as `/permission` takes it: one word, so nothing more can ride on the command line. */
export const PRESET_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

export function riskyPreset(presets: PermissionPresets, name: string): boolean {
  try {
    const spec = presets.resolve(name);
    return spec.sandbox === 'danger-full-access' || spec.approval === 'never';
  } catch {
    return true;
  }
}

export function phonePermissions(presets: PermissionPresets, session?: unknown, fullAccessOffer?: PhonePermissions['fullAccessOffer']): PhonePermissions {
  const catalog = presets.catalog();
  return {
    ...(fullAccessOffer && { fullAccessOffer }),
    current: session === undefined ? null : presets.current(session),
    defaultPreset: catalog.defaultPreset,
    options: catalog.options.map((option) => {
      const risky = riskyPreset(presets, option.value);
      return { id: option.value, name: option.name, ...(option.description ? { description: option.description } : {}), risky };
    }),
  };
}

const full = 'danger-full-access';
type SessionLog = { snapshotEvents(): readonly { type: string; data: unknown }[] };
type Approval = { agent: { session: SessionLog }; callId?: string; toolName: string; signal?: AbortSignal };

// DSH logs tool/call before dispatch and approval/asked before its waterfall. Pair by call id
// and name, not the human-readable reason. Retained session events survive a host restart.
function repeatedEscalation({ agent, callId, toolName }: Approval) {
  if (!callId) return false;
  const events = agent.session.snapshotEvents();
  const asked = new Map<string, string>();
  let current = false, prior = false;
  for (let i = events.length - 1; i >= 0; i--) {
    const event = events[i]!;
    if (event.type === 'approval/asked') {
      const ask = event.data as { callId?: string; toolName: string };
      if (ask.callId && !asked.has(ask.callId)) asked.set(ask.callId, ask.toolName);
      continue;
    }
    if (event.type !== 'tool/call') continue;
    const call = event.data as { callId: string; name: string; arguments: unknown };
    const name = asked.get(call.callId);
    asked.delete(call.callId);
    if (call.callId === callId && !current && (name !== toolName || call.name !== toolName)) return false;
    if (name !== call.name) continue;
    try {
      const args = typeof call.arguments === 'string' ? JSON.parse(call.arguments) : call.arguments;
      if (args?.sandbox_permissions !== full) {
        if (call.callId === callId) return false;
        continue;
      }
    } catch { if (call.callId === callId) return false; continue; }
    if (call.callId === callId) current = true;
    else prior = true;
    if (current && prior) return true;
  }
  return false;
}

/** One per live session, never per connection. No offer survives settlement, cancellation or use. */
export class FullAccessOffers {
  private readonly sessions = new WeakMap<SessionLog, Map<Approval, string | undefined>>();

  async track(request: Approval, next: () => unknown) {
    const session = request.agent.session;
    const pending = this.sessions.get(session) ?? new Map<Approval, string | undefined>();
    this.sessions.set(session, pending);
    const { signal } = request;
    pending.set(request, !signal?.aborted && repeatedEscalation(request) ? randomUUID() : undefined);
    const clear = () => { pending.delete(request); };
    signal?.addEventListener('abort', clear, { once: true });
    try { return await next(); }
    finally { clear(); signal?.removeEventListener('abort', clear); }
  }

  offer(session: SessionLog, presets: PermissionPresets) {
    const pending = this.sessions.get(session);
    if (!presets.set || pending?.size !== 1) return;
    const [request, id] = pending.entries().next().value!;
    if (!id || !request.callId || request.signal?.aborted || presets.current(session) === full) return;
    if (!presets.catalog().options.some(option => option.value === full)) return;
    const spec = presets.resolve(full);
    if (spec.sandbox === full && spec.approval === 'never') return { id, callId: request.callId, preset: full };
  }

  consume(session: SessionLog, presets: PermissionPresets, preset: string, id: string) {
    const offer = this.offer(session, presets);
    if (!presets.set || !offer || offer.id !== id || offer.preset !== preset) return false;
    this.sessions.delete(session);
    // Do not yield to a cancellation or another answer between revalidation and the session write.
    presets.set(session, preset);
    return true;
  }
}
