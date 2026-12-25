/** Small pieces the panel's screens share: reads, times, and how a teammate is named and drawn. */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, Icon, Input, type IconName } from '@dsh-teamwork/ui';
import type { PanelPerson } from '../panel.js';
import { useT, type Translate } from './messages.js';
import { PersonAvatar } from './PersonAvatar.js';

/** Opens an address in a new tab, as a link the panel shows. */
export const open = (url: string) => window.open(url, '_blank', 'noopener');

/**
 * Where the panel loads something this DSH serves (an artifact's version, a document's attachments): beside the
 * panel's own routes when the panel is one of this DSH's pages, so a DSH served under a path still reaches it; else from
 * its web server (the desktop's own pages are not).
 */
export function servedAddress(served: { path: string; origin: string | null }): string | null {
  if (location.protocol === 'http:' || location.protocol === 'https:') return new URL(served.path.slice(1), document.baseURI).href;
  return served.origin ? new URL(served.path, served.origin).href : null;
}

/** Revalidate visible team content when another device may have changed it. */
export function useResourceRefresh(reload: () => void, enabled = true) {
  const latest = useRef(reload);
  latest.current = reload;
  useEffect(() => {
    if (!enabled) return;
    const refresh = () => { if (document.visibilityState === 'visible') latest.current(); };
    const timer = window.setInterval(refresh, 20_000);
    window.addEventListener('focus', refresh);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, [enabled]);
}

/** A read the panel makes when it shows a card: undefined while it runs, null when it failed; `reload` reads again. */
export function useRead<T>(read: () => Promise<T>, deps: unknown[]): [T | null | undefined, () => void] {
  const [value, setValue] = useState<T | null>();
  const [attempt, setAttempt] = useState(0);
  const lastDeps = useRef<unknown[] | null>(null);
  useEffect(() => {
    let alive = true;
    // Something else to read starts empty; the same read again keeps what it showed until the answer replaces it, so
    // a page reading again after a change does not blink, and what is open on it stays open.
    const same = lastDeps.current?.length === deps.length && lastDeps.current.every((d, i) => Object.is(d, deps[i]));
    lastDeps.current = deps;
    if (!same) setValue(undefined);
    read().then(next => { if (alive) setValue(next); }, () => { if (alive) setValue(previous => (same && previous ? previous : null)); });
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

/**
 * What the panel's screens hand to an agent on this computer: a session started in the browsed team's workspace, its
 * prompt typed in and left unsent; and a session of this DSH that made a change, to open it.
 */
export interface AgentEntry {
  /**
   * Starts a session on DSH's default preset in the team's workspace, so it works for that team (platform ADR 0112); a
   * prompt is typed but left unsent. Absent before the panel's state has loaded.
   */
  start?(prompt?: string): void;
  /** The session of this DSH by its id, as the platform recorded it on a change; none for another computer's. */
  session(id: string): { title: string; open(): void } | undefined;
}

export const Agent = createContext<AgentEntry>({ session: () => undefined });
export const useAgent = () => useContext(Agent);

/** Where an agent's change came from: the session of this DSH that made it, opened on a click; else the computer it ran on. */
export function AgentSource({ sessionId, computer }: { sessionId?: string; computer?: string }) {
  const t = useT();
  const session = useAgent().session(sessionId ?? '');
  if (session) {
    return <button type="button" className="twui-link" title={t('agent.openSession')} onClick={e => { e.stopPropagation(); session.open(); }}>
      {t('agent.bySession', { title: session.title })}
    </button>;
  }
  return computer ? <>{t('artifacts.onComputer', { computer })}</> : null;
}

/** One choice in an action menu; `danger` for one that removes something. */
export type MenuAction = { label: string; icon?: IconName; onSelect(): void; danger?: boolean; checked?: boolean; heading?: string };

/**
 * The console's "…" menu (its `ActionMenu`): a quiet icon button that opens a short list of actions under it, shut by
 * a choice, Escape or a click elsewhere. Nothing to choose, no button.
 */
export function ActionMenu({ label, items, icon = 'more', disabled }: { label: string; items: MenuAction[]; icon?: IconName; disabled?: boolean }) {
  const [shown, setShown] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!shown) return;
    box.current?.querySelector<HTMLButtonElement>('[role="menu"] button')?.focus();
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) setShown(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setShown(false); box.current?.querySelector('button')?.focus(); } };
    document.addEventListener('pointerdown', away, true);
    document.addEventListener('keydown', key, true);
    return () => { document.removeEventListener('pointerdown', away, true); document.removeEventListener('keydown', key, true); };
  }, [shown]);
  if (!items.length) return null;
  return <span ref={box} className="twui-menu-anchor">
    <Button size="sm" variant="ghost" icon={icon} disabled={disabled} aria-label={label} title={label} aria-haspopup="menu" aria-expanded={shown} onClick={() => setShown(x => !x)} />
    {shown && <div className="twui-menu" role="menu" aria-label={label} onKeyDown={event => {
      const choices = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button'));
      const index = choices.indexOf(document.activeElement as HTMLButtonElement);
      const next = event.key === 'ArrowDown' ? (index + 1) % choices.length
        : event.key === 'ArrowUp' ? (index - 1 + choices.length) % choices.length
        : event.key === 'Home' ? 0 : event.key === 'End' ? choices.length - 1 : undefined;
      if (next !== undefined) { event.preventDefault(); choices[next]?.focus(); }
    }}>
      {items.map(item => <div key={item.label}>
        {item.heading && <div className="twui-menu-heading">{item.heading}</div>}
        <button type="button" role={item.checked === undefined ? 'menuitem' : 'menuitemradio'} aria-checked={item.checked} data-danger={item.danger || undefined}
          onClick={() => { setShown(false); item.onSelect(); box.current?.querySelector('button')?.focus(); }}>
          {item.icon && <Icon name={item.icon} size={14} />}<span>{item.label}</span>
          {item.checked && <Icon name="check" size={14} />}
        </button>
      </div>)}
    </div>}
  </span>;
}

/** DSH accepts a text draft. Keep the reference on one line, separate from the editable question. */
export function referenceTitle(title: string) {
  return title.replace(/[\r\n]+/g, ' ').replaceAll('@', '\\u0040');
}

export function HeaderSearch({ label, value, onChange }: { label: string; value: string; onChange(value: string): void }) {
  return <Input className="twui-header-search" icon="search" type="search" aria-label={label} placeholder={label}
    value={value} onChange={event => onChange(event.currentTarget.value)}
    onKeyDown={event => {
      if (event.key === 'Escape' && value && !event.nativeEvent.isComposing) {
        event.preventDefault(); event.stopPropagation(); onChange('');
      }
    }} />;
}

export function AskActions({ reference, action }: {
  reference: string; action: 'summary' | 'overview';
}) {
  const t = useT();
  const agent = useAgent();
  if (!agent.start) return null;
  return <div className="twui-row twui-kb-doc-ask">
    <Button size="sm" variant="primary" icon="bot" onClick={() => agent.start?.(reference + '\n\n')}>{t('questions.local')}</Button>
    <Button size="sm" onClick={() => agent.start?.(reference + '\n\n' + t(`questions.${action}Prompt`))}>
      {t(`questions.${action}Label`)}</Button>
  </div>;
}
