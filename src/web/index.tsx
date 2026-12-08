/**
 * The plugin's browser half: a Teamwork entry in DSH's sidebar and the screen
 * it opens in the main column. Everything it does goes through the host
 * half's `/api/teamwork/*` routes (`src/panel.ts`).
 *
 * `scripts/build-web.mjs` bundles this into `lib/web/client.js` the way DSH
 * loads a client module: CommonJS inside `__ModuleLoader__.load`, with React
 * taken from the host.
 */
import { PANEL_ID, currentSessionTracker, type Host, type RenderFactorySlot } from './host.js';
import { SidebarBrandIcon as TeamIcon } from './SidebarBrandIcon.js';
import { TeamworkPanel, TeamworkSettings, settingsWindow } from './TeamworkPanel.js';
import { TeamIcon as TeamLogo } from './TeamIcon.js';
import { api } from './api.js';
import { words } from './messages.js';
import { pickLocale } from '../locale.js';

interface Slots {
  inject(name: string, factory: () => unknown): void;
  register(owner: Record<string, unknown>, render: (props: any) => unknown): unknown;
  /** The entries registered at a slot, each with the store it carries. */
  entries?(name: string): readonly unknown[];
}

/** The part of DSH's settings shell store (`@deepseek-ai/dsh-client-ui-settings-general`) that opens it at a section. */
interface SettingsShellEntry { store?: { create?(): { actions?: { openSection?(id: string): void } } } }

export const inject = ['slots', 'sessions', 'uiWorkspace', 'workspaces', 'locale', 'layout'];

export function apply(ctx: Host & { slots: Slots; effect(callback: () => (() => void)): void }) {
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
          ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: id }, (owner: { renderFactorySlot: RenderFactorySlot }) => (
            <TeamworkPanel host={host} initialTeamId={team.id} renderFactorySlot={owner.renderFactorySlot} />
          )));
          ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id, order: 60 + index / 1000, label: team.name }, (owner: { size?: number }) => <TeamLogo team={team} size={owner?.size || 16} />));
        });
      } else {
        const t = words(pickLocale(ctx.locale?.getSnapshot().active));
        const label = preferences?.mode === 'teams' ? 'Teamwork' : preferences?.name === 'custom' ? preferences.customName : preferences?.name === 'full' ? t('sidebar.full') : 'Teamwork';
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 60, label }, (owner: { size?: number }) => (
          preferences?.mode !== 'teams' && preferences?.logo ? <img src={preferences.logo} alt="" aria-hidden="true" width={owner?.size || 16} height={owner?.size || 16} style={{ objectFit: 'contain', display: 'block' }} /> : <TeamIcon size={owner?.size || 16} />
        )));
      }
    };
    void api.state(undefined).then(register, () => register());
    return () => { active = false; };
  });
  ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID }, (owner: { renderFactorySlot: RenderFactorySlot }) => (
    <TeamworkPanel host={host} renderFactorySlot={owner.renderFactorySlot} />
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
    return ctx.slots.register({ name: 'settings.section', id: SETTINGS_ID, order: 80, label: 'Teamwork' }, (owner: { close(): void; renderFactorySlot?: RenderFactorySlot }) => (
      <TeamworkSettings host={host} renderFactorySlot={owner.renderFactorySlot ?? (() => null)} close={owner.close} />
    ));
  });
  ctx.slots.inject('settings.section.icon', () =>
    ctx.slots.register({ name: 'settings.section.icon', id: SETTINGS_ID }, (owner: { size?: number }) => <TeamIcon size={owner?.size || 16} />),
  );
}

/** The Teamwork page's key in DSH's settings window. */
const SETTINGS_ID = 'teamwork';
