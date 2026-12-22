/**
 * The plugin's browser half: a Teamwork entry in DSH's sidebar and the screen
 * it opens in the main column. Everything it does goes through the host
 * half's `/api/teamwork/*` routes (`src/panel.ts`).
 *
 * `scripts/build-web.mjs` bundles this into `lib/web/client.js` the way DSH
 * loads a client module: CommonJS inside `__ModuleLoader__.load`, with React
 * taken from the host.
 */
import { PANEL_ID, currentSessionTracker, type Host } from './host.js';
import { SidebarBrandIcon as TeamIcon } from './SidebarBrandIcon.js';
import { TeamworkPanel, TeamworkSettings, settingsWindow } from './TeamworkPanel.js';
import { TeamIcon as TeamLogo } from './TeamIcon.js';
import { api } from './api.js';
import { useAttention, waitsOn } from './attention.js';
import type { ReactNode } from 'react';
import { words } from './messages.js';
import { pickLocale } from '../locale.js';
import { PanelBoundary } from './PanelBoundary.js';

interface Slots {
  inject(name: string, factory: () => unknown): void;
  register(owner: Record<string, unknown>, render: (props: any) => unknown): unknown;
  /** The entries registered at a slot, each with the store it carries. */
  entries?(name: string): readonly unknown[];
}

/** The part of DSH's settings shell store (`@deepseek-ai/dsh-client-ui-settings-general`) that opens it at a section. */
interface SettingsShellEntry { store?: { create?(): { actions?: { openSection?(id: string): void } } } }

export const inject = ['slots', 'sessions', 'uiWorkspace', 'workspaces', 'locale', 'layout'];

/** One session's input, as `@deepseek-ai/dsh-client-ui-conversation` gives it to a command's notice. */
interface SessionScope { get(name: 'conversation'): { input: { for(scope: SessionScope): { notify(level: 'info' | 'error', text: string): void } } } | undefined }

export function apply(ctx: Host & {
  slots: Slots;
  effect(callback: () => (() => void)): void;
  on(event: 'command/executed', listener: (sessionId: string, name: string, result: { kind: string; text?: string }) => void): () => void;
}) {
  // DSH shows a command's result in the conversation, but a session with no turn yet keeps its start screen and shows
  // none of it, so `/teamwork` there seemed to do nothing. There its result is the input's notice instead.
  ctx.on('command/executed', (sessionId, name, result) => {
    if ((name !== 'teamwork' && name !== 'teamwork-cli') || !result.text || ctx.sessions.list.getSnapshot().byId[sessionId]?.blank === false) return;
    const scope = (ctx.sessions as { scope?(id: string): SessionScope | undefined }).scope?.(sessionId);
    scope?.get('conversation')?.input.for(scope).notify(result.kind === 'error' ? 'error' : 'info', result.text);
  });
  const trackSession = currentSessionTracker(ctx.sessions.list);
  trackSession();
  ctx.effect(() => ctx.sessions.list.subscribe(() => { trackSession(); }));
  const host: Host = {
    locale: ctx.locale,
    layout: ctx.layout,
    currentSession: trackSession,
    get sessions() { return ctx.sessions; },
    get uiWorkspace() { return ctx.uiWorkspace; },
    get workspaces() { return ctx.workspaces; },
  };
  const chinese = () => pickLocale(host.locale?.getSnapshot().active) === 'zh-CN';
  // The preference is read once per client lifetime. Saving explicitly offers a page refresh;
  // never mutate another plugin's slot records or leave duplicate registrations behind.
  ctx.effect(() => {
    let active = true;
    const register = (state?: Awaited<ReturnType<typeof api.state>>) => {
      if (!active) return;
      const preferences = state?.sidebar;
      const teams = state?.authenticated && preferences?.mode === 'teams' ? state.teams : [];
      if (teams.length) {
        teams.forEach((team, index) => {
          const id = `${PANEL_ID}:team:${encodeURIComponent(team.id)}`;
          ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: id }, () => (
            <PanelBoundary area="workspace" zh={chinese()}><TeamworkPanel host={host} initialTeamId={team.id} /></PanelBoundary>
          )));
          ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id, order: 60 + index / 1000, label: team.name }, (owner: { size?: number }) => <Dotted teamId={team.id}><TeamLogo team={team} size={owner?.size || 16} /></Dotted>));
        });
      } else {
        const t = words(pickLocale(ctx.locale?.getSnapshot().active));
        const label = preferences?.mode === 'teams' ? 'Teamwork' : preferences?.name === 'custom' ? preferences.customName : preferences?.name === 'full' ? t('sidebar.full') : 'Teamwork';
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 60, label }, (owner: { size?: number }) => <Dotted>{
          preferences?.mode !== 'teams' && preferences?.logo ? <img src={preferences.logo} alt="" aria-hidden="true" width={owner?.size || 16} height={owner?.size || 16} style={{ objectFit: 'contain', display: 'block' }} /> : <TeamIcon size={owner?.size || 16} />
        }</Dotted>));
      }
    };
    void api.state(undefined).then(register, () => register());
    return () => { active = false; };
  });
  ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID }, () => (
    <PanelBoundary area="workspace" zh={chinese()}><TeamworkPanel host={host} /></PanelBoundary>
  )));
  // A Teamwork page in DSH's own settings window, beside its other sections. DSH asks for these only where it has
  // that window; until it does, the panel keeps the same settings on a page of its own.
  // DSH gives a plugin no way to open its settings window at a page, but the window's shell keeps one store on its
  // `sidebar.settings` entry, whose `openSection` its own launcher calls. Should that change, the panel says where the
  // page is instead.
  const openSettings = () => {
    const shell = ctx.slots.entries?.('sidebar.settings')?.[0] as SettingsShellEntry | undefined;
    const openSection = shell?.store?.create?.()?.actions?.openSection;
    if (typeof openSection !== 'function') return false;
    openSection(SETTINGS_ID);
    return true;
  };
  ctx.slots.inject('settings.section', () => {
    settingsWindow.declare(openSettings);
    return ctx.slots.register({ name: 'settings.section', id: SETTINGS_ID, order: 80, label: 'Teamwork' }, (owner: { close(): void }) => (
      <PanelBoundary area="settings" zh={chinese()}><TeamworkSettings host={host} close={owner.close} /></PanelBoundary>
    ));
  });
  ctx.slots.inject('settings.section.icon', () =>
    ctx.slots.register({ name: 'settings.section.icon', id: SETTINGS_ID }, (owner: { size?: number }) => <TeamIcon size={owner?.size || 16} />),
  );
}

/** The Teamwork page's key in DSH's settings window. */
const SETTINGS_ID = 'teamwork';

/**
 * A sidebar entry's icon with the amber dot where something waits on the member: in its team, or in any team for the
 * one Teamwork entry. DSH's sidebar keeps no badge of its own, so the dot is drawn on the icon, outside the panel's
 * styles, in the panel's signal colour.
 */
type IconProps = { teamId?: string; children: ReactNode };
function Dotted(props: IconProps) {
  return <PanelBoundary area="sidebar"><AttentionIcon {...props} /></PanelBoundary>;
}

function AttentionIcon({ teamId, children }: IconProps) {
  const attention = useAttention();
  const on = teamId ? waitsOn(attention.get(teamId)) : [...attention.values()].some(waitsOn);
  return <span style={{ position: 'relative', display: 'inline-flex', flex: 'none' }}>
    {children}
    {on && <span aria-hidden="true" style={{ position: 'absolute', top: -2, right: -2, width: 6, height: 6, borderRadius: '50%', background: '#e8a33d' }} />}
  </span>;
}
