/**
 * What waits on the member in each of their teams, as the platform says it (`GET /api/attention`, platform ADR 0107),
 * for the amber dots on the panel's navigation and on Teamwork's entries in DSH's sidebar. One read serves every
 * entry: it runs every twenty seconds while anything shows a dot and DSH's window is in view, at once when it comes
 * back into view, and again after the member looks at an area, which
 * moves their seen mark on the platform so the web console and the phone drop the dot too.
 */
import { useEffect, useSyncExternalStore } from 'react';
import { api } from './api.js';

export interface Fresh { count: number; through: string | null; seen: string | null }
export interface TeamAttention {
  teamId: string;
  loops: number;
  proposals: number;
  usage: number;
  joinRequests: number;
  overview: number;
  artifacts: Fresh;
  knowledge: Fresh;
}
export type SeenArea = 'artifacts' | 'knowledge';

/** The panel's entries that carry a dot. Management (applications, the overview) is the web console's, not here. */
export interface NavSignals { loops: boolean; artifacts: boolean; knowledge: boolean; usage: boolean }

export function navSignals(a: TeamAttention | undefined): NavSignals {
  return {
    loops: !!a && a.loops > 0,
    artifacts: !!a && a.artifacts.count > 0,
    knowledge: !!a && (a.proposals > 0 || a.knowledge.count > 0),
    usage: !!a && a.usage > 0,
  };
}

/** Whether anything the panel shows waits on the member in a team: its sidebar entry's dot. */
export function waitsOn(a: TeamAttention | undefined): boolean {
  const s = navSignals(a);
  return s.loops || s.artifacts || s.knowledge || s.usage;
}

const REREAD_MS = 20_000;
let teams: ReadonlyMap<string, TeamAttention> = new Map();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
let asked = 0;

/** Reads it again now; a failure (signed out, offline, an older platform) keeps what was there. */
export async function refreshAttention(): Promise<void> {
  const ask = ++asked;
  try {
    const got = await api.team<{ teams: TeamAttention[] }>('GET', 'attention');
    if (ask !== asked) return;
    teams = new Map(got.teams.map(a => [a.teamId, a]));
    listeners.forEach(listener => listener());
  } catch {
    // Signed out, another account, offline or an older platform: no dot is better than a wrong one, so what the last
    // read said is dropped, and the next read tries again.
    if (ask !== asked || !teams.size) return;
    teams = new Map();
    listeners.forEach(listener => listener());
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

/** While `looking`, moves the member's seen mark in an area of a team through its newest change. */
export function useMarkSeen(teamId: string | undefined, area: SeenArea, looking: boolean) {
  const fresh = useAttention().get(teamId ?? '')?.[area];
  const through = fresh && fresh.count > 0 ? fresh.through : null;
  useEffect(() => {
    if (!looking || !teamId || !through) return;
    api.team('POST', `teams/${encodeURIComponent(teamId)}/seen`, { body: { area, through } })
      .then(refreshAttention, () => { /* The dot stays until a later look succeeds. */ });
  }, [looking, teamId, area, through]);
}
