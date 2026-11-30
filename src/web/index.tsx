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
import { BRAND_FLUKE, BRAND_SEA, BRAND_SURFACE, BRAND_SWELL } from '@dsh-teamwork/ui';
import { TeamworkPanel } from './TeamworkPanel.js';

interface Slots {
  inject(name: string, factory: () => unknown): void;
  register(owner: Record<string, unknown>, render: (props: any) => unknown): unknown;
}

export const inject = ['slots', 'sessions', 'uiWorkspace', 'workspaces', 'locale'];

export function apply(ctx: Host & { slots: Slots; effect(callback: () => (() => void)): void }) {
  const trackSession = currentSessionTracker(ctx.sessions.list);
  trackSession();
  ctx.effect(() => ctx.sessions.list.subscribe(() => { trackSession(); }));
  const host: Host = {
    locale: ctx.locale,
    currentSession: trackSession,
    get sessions() { return ctx.sessions; },
    get uiWorkspace() { return ctx.uiWorkspace; },
    get workspaces() { return ctx.workspaces; },
  };
  ctx.slots.inject('sidebar.panellist', () =>
    ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 60, label: 'Teamwork' }, (owner: { size?: number }) => (
      <TeamIcon size={owner?.size || 16} />
    )),
  );
  ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID }, (owner: { renderFactorySlot: RenderFactorySlot }) => (
    <TeamworkPanel host={host} renderFactorySlot={owner.renderFactorySlot} />
  )));
}

/** The sidebar's neutral glyph, with a deeper sea and inverted contrast in DSH's dark theme. */
function TeamIcon({ size }: { size: number }) {
  return (
    <svg data-teamwork-icon="" width={size} height={size} viewBox="0 0 400 400" role="img" aria-label="DSH Teamwork" style={{ flex: 'none', display: 'block' }}>
      <style>{`
        [data-teamwork-icon] {
          --teamwork-plate: #E5E7EB;
          --teamwork-sea: color-mix(in srgb, var(--teamwork-plate) 90%, #000000);
        }
        body[data-ds-dark-theme] [data-teamwork-icon] {
          --teamwork-plate: #1F2937;
          --teamwork-sea: color-mix(in srgb, var(--teamwork-plate) 90%, #FFFFFF);
        }
      `}</style>
      <defs>
        <clipPath id="teamwork-sidebar-plate">
          <rect x="40" y="40" width="320" height="320" rx="64" />
        </clipPath>
      </defs>
      <rect x="40" y="40" width="320" height="320" rx="64" fill="var(--teamwork-plate)" />
      <g clipPath="url(#teamwork-sidebar-plate)">
        <g transform="translate(40 40) scale(0.8)" fill="currentColor">
          <path d={BRAND_FLUKE} />
          <path d={BRAND_SEA} fill="var(--teamwork-sea)" />
          <path d={BRAND_SURFACE} />
          <path d={BRAND_SWELL} />
        </g>
      </g>
      <rect x="40" y="40" width="320" height="320" rx="64" fill="none" stroke="currentColor" strokeWidth="24" />
    </svg>
  );
}
