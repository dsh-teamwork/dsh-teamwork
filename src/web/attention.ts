/**
 * What waits on the member in each of their teams, as the platform says it (`GET /api/attention`, platform ADR 0109),
 * for local updates and the actions shown on Teamwork's entries in DSH's sidebar. One read serves every
 * entry: it runs every twenty seconds while anything shows a dot and DSH's window is in view, at once when it comes
 * back into view, and again after the member looks at an area, which
 * moves their seen mark on the platform so the web console and the phone drop the dot too.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { api } from './api.js';
import { actionCount, attentionLevel, isNew, sectionAttention, type Fresh, type SeenArea, type TeamAttention } from './attention-rules.js';
import type { Translate } from './messages.js';

export function navSignal(a: TeamAttention | undefined, key: 'loops' | 'artifacts' | 'knowledge', t: Translate) {
  const summary = sectionAttention(a, key);
  const level = attentionLevel(summary);
  if (level === 'none') return undefined;
  const label = [
    summary.actions && t(key === 'loops' ? 'nav.loopsWaiting' : 'nav.review', { count: summary.actions }),
    summary.info && t(key === 'artifacts' ? 'nav.shared' : 'nav.updates', { count: summary.info }),
  ].filter(Boolean).join(' · ');
  return { level, label };
}

/** Whether anything the panel shows waits on the member in a team: its sidebar entry's dot. */
export function waitsOn(a: TeamAttention | undefined): boolean {
  return actionCount(a, ['loops', 'knowledge']) > 0;
}

const REREAD_MS = 20_000;
let teams: ReadonlyMap<string, TeamAttention> = new Map();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
let asked = 0;
let identity: string | undefined;

function clearAttention() {
  ++asked;
  teams = new Map();
  listeners.forEach(listener => listener());
}

/** Never retain a different account's result, including an in-flight read. */
export function setAttentionIdentity(server: string, revision: number, authenticated: boolean) {
  const next = authenticated ? `${server}:${revision}` : '';
  if (identity === next) return;
  identity = next;
  clearAttention();
  if (authenticated) void refreshAttention();
}

/** A transient connection failure must not make a pending action disappear. */
export async function refreshAttention(): Promise<void> {
  const ask = ++asked;
  try {
    const got = await api.team<{ teams: TeamAttention[] }>('GET', 'attention');
    if (ask !== asked) return;
    teams = new Map(got.teams.map(a => [a.teamId, a]));
    listeners.forEach(listener => listener());
  } catch (error) {
    if (ask === asked && error instanceof Error && 'status' in error && (error.status === 401 || error.status === 403)) clearAttention();
  }
}

const hidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden';

function schedule() {
  clearTimeout(timer);
  if (!listeners.size || hidden()) return;
  timer = setTimeout(() => { void refreshAttention().finally(schedule); }, REREAD_MS);
}

// A DSH left open in the background asks the platform nothing; coming back reads at once.
function onVisibility() {
  if (hidden()) clearTimeout(timer);
  else void refreshAttention().finally(schedule);
}

function subscribe(listener: () => void) {
  const first = !listeners.size;
  listeners.add(listener);
  if (first) {
    document.addEventListener('visibilitychange', onVisibility);
    void refreshAttention().finally(schedule);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}

/** Every team's attention, read again while any component holds it. */
export function useAttention(): ReadonlyMap<string, TeamAttention> {
  return useSyncExternalStore(subscribe, () => teams, () => teams);
}

/**
 * The documents Knowledge's tree marks, by the platform's attention rules: a pending proposal the member may decide
 * and did not write, and a mention newer than `seen`, their mark as the page opened (undefined until read, when no
 * mention is new), until they open that document (`opened`).
 */
export function documentDots(
  me: string,
  proposals: readonly { documentId: string; state: string; canDecide: boolean; author: { id: string } }[],
  mentions: readonly { id: string; mentionedAt?: string }[],
  seen: string | null | undefined,
  opened: ReadonlySet<string>,
): Map<string, 'info' | 'action'> {
  const dots = new Map<string, 'info' | 'action'>();
  for (const m of mentions) if (!opened.has(m.id) && isNew(m.mentionedAt, seen)) dots.set(m.id, 'info');
  if (me) for (const p of proposals) if (p.state === 'pending' && p.canDecide && p.author.id !== me && p.documentId) dots.set(p.documentId, 'action');
  return dots;
}

/** A successful list displays the team's whole update count, even when paged. Only acknowledge that
 * snapshot while the summary itself is in view. A filter or failed refresh can hide the summary
 * without ending the visit; only leaving the tab or unmounting the page starts another one. */
export function useSeenSummary(teamId: string, area: SeenArea, ready: boolean, active = true) {
  const current = useAttention().get(teamId)?.fresh[area];
  const [snapshot, setSnapshot] = useState<Fresh>();
  if (!active && snapshot) setSnapshot(undefined);
  if (active && ready && current && !snapshot) setSnapshot({ ...current });
  const ref = useRef<HTMLSpanElement>(null);
  const sent = useRef<Fresh>();
  useEffect(() => {
    const node = ref.current;
    if (!ready || !snapshot?.count || !snapshot.through || !node) return;
    const through = snapshot.through;
    let visible = typeof IntersectionObserver === 'undefined';
    const acknowledge = () => {
      if (!visible || hidden() || sent.current === snapshot || !node.isConnected) return;
      sent.current = snapshot;
      api.team('POST', `teams/${encodeURIComponent(teamId)}/seen`, { body: { area, through } })
        .then(refreshAttention, () => { if (sent.current === snapshot) sent.current = undefined; });
    };
    const observer = visible ? null : new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      acknowledge();
    });
    observer?.observe(node);
    document.addEventListener('visibilitychange', acknowledge);
    acknowledge();
    return () => { observer?.disconnect(); document.removeEventListener('visibilitychange', acknowledge); };
  }, [teamId, area, ready, snapshot]);
  return { ref, count: ready ? snapshot?.count ?? 0 : 0, seen: snapshot?.seen };
}
