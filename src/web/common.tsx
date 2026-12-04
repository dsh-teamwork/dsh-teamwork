/** Small pieces the panel's screens share: reads, times, and how a teammate is named and drawn. */
import { useEffect, useState, type ReactNode } from 'react';
import type { PanelPerson } from '../panel.js';
import type { Translate } from './messages.js';
import { PersonAvatar } from './PersonAvatar.js';

/** Opens an address in a new tab, as a link the panel shows. */
export const open = (url: string) => window.open(url, '_blank', 'noopener');

/** A read the panel makes when it shows a card: undefined while it runs, null when it failed; `reload` reads again. */
export function useRead<T>(read: () => Promise<T>, deps: unknown[]): [T | null | undefined, () => void] {
  const [value, setValue] = useState<T | null>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    setValue(undefined);
    read().then(next => { if (alive) setValue(next); }, () => { if (alive) setValue(null); });
    return () => { alive = false; };
  }, [...deps, attempt]);
  return [value, () => setAttempt(n => n + 1)];
}

/** How long ago `iso` was, in the panel's language. */
export function ago(t: Translate, iso: string, now = Date.now()) {
  const minutes = Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
  if (!Number.isFinite(minutes)) return '';
  if (minutes < 1) return t('time.justNow');
  if (minutes < 60) return t('time.minutes', { count: minutes });
  if (minutes < 60 * 24) return t('time.hours', { count: Math.round(minutes / 60) });
  return t('time.days', { count: Math.round(minutes / 1440) });
}

/** How a teammate is named, as the web console does (platform ADR 0088): by name, else `@handle`; none from an older server without either. */
export function personName(p: PanelPerson): string | null {
  return p.name || (p.handle ? `@${p.handle}` : null);
}

/** A line that starts with who did something, led by their face: their picture, or the one their id picks. */
export function Byline({ person, children }: { person: PanelPerson; children: ReactNode }) {
  return <span className="twui-byline"><PersonAvatar id={person.id} name={person.name} image={person.image} size={16} />{children}</span>;
}
