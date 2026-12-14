import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Badge, Banner, BrandMark, Button, Card, Confirm, DefinitionList, DetailHeader, DetailSection, Disclosure, EmptyState, EntityRow, ErrorState, Field, Icon, type IconName, Input, Item, ItemBody, NavItem, NavSubItem, Notice, PageHeader, Panel, ProviderMark, SectionTitle, Select, SettingRow, Shell, Skeleton, StatusNotice, StepMark, Switch, Table, TableRow, Tabs, Toast, type Tone, Tooltip, UIRoot } from '@dsh-teamwork/ui';
import type { KnowledgeTree } from '@dsh-teamwork/knowledge-ui/format';
import qrcode from 'qrcode-generator';
import { PersonAvatar } from './PersonAvatar.js';
import { accountImage } from '../team-icon.js';
import { TeamIcon } from './TeamIcon.js';
import { pickLocale, type Locale } from '../locale.js';
import type { KnowledgeHit, PanelCatalogItem, PanelLocalPlugin, PanelLocalPreset, PanelPairingOffer, PanelPerson, PanelPhone, PanelPlugin, PanelPreset, PanelMcpTarget, PanelPresetPreview, PanelSharePreview, PanelLocalMcp, PanelLocalSkill, PanelSkillPreview, PanelSkill, PanelSignOutPreview, PanelState, PanelProfile, PanelSummary, PanelTeamUsage, PluginState, ToolState } from '../panel.js';
import { api, setRequestLocale } from './api.js';
import { describe } from './request-error.js';
import { navSignals, refreshAttention, useAttention, useMarkSeen, waitsOn } from './attention.js';
import { PresetAvatar } from './PresetAvatar.js';
import { currentSessionTracker, PANEL_ID, workspaceAt, type Host } from './host.js';
import { TeamDirectoryPicker } from './TeamDirectoryPicker.js';
import { LocalDirectoryPath } from './LocalDirectoryPath.js';
import { useT, Words, words, type PanelMessage, type Translate } from './messages.js';
import { ActionMenu, Agent, ago, Byline, open, personName, useRead, type AgentEntry, type MenuAction } from './common.js';
import { RowsSkeleton, DocumentSkeleton, TeamIdentitySkeleton, NavAccountSkeleton, NavItemsSkeleton } from './Loading.js';
import { HomeArtifacts, TeamArtifacts, type ArtifactView } from './Artifacts.js';
import { HomeKnowledge, SpaceHeaderMeta, TeamKnowledgeBrowser, type KnowledgePlace, type KnowledgeView } from './Knowledge.js';
import { NewSpace } from './KnowledgeEdit.js';
import { HomeCollaboration, LoopWorkspace, type LoopView } from './LoopWorkspace.js';
import { accessSurface, AccessNotice, RemoteAccessSettings, useLocalAccess } from './AccessSettings.js';
import { SidebarSettings } from './SidebarSettings.js';
import { credentialsFor, serverName, withoutSecrets } from './mcp-template.js';

/** The team catalogue's kinds, each its own page, in the web console's order. */
type Tab = 'presets' | 'plugins' | 'skills' | 'mcp';
const TABS: { id: Tab; icon: IconName }[] = [{ id: 'presets', icon: 'preset' }, { id: 'plugins', icon: 'plugin' }, { id: 'skills', icon: 'skill' }, { id: 'mcp', icon: 'mcp' }];
const isTab = (page: string): page is Tab => TABS.some(x => x.id === page);
/** The panel's pages in its navigation, its own settings (when DSH's settings window has none), or the first pick of a team. */
type Page = 'home' | 'loops' | 'artifacts' | 'knowledge' | Tab | 'usage' | 'settings' | 'choose';
type Section = 'account' | 'devices' | 'sidebar';
type Run = (action: () => Promise<unknown>, done?: string | ((result: any) => string)) => Promise<boolean>;

const REFRESH_MS = 5000;
const SUMMARY_MS = 30000;
// Restore browsing context when DSH unmounts the panel to show a conversation.
const views = new Map<string, { team: string; query: string; page: Page; section: Section; knowledgeView: KnowledgeView; artifactView: ArtifactView }>();

const pluginText: Record<PluginState, [PanelMessage, Tone]> = {
  ready: ['plugin.ready', 'success'],
  missing: ['plugin.missing', 'warning'],
  disabled: ['plugin.disabled', 'warning'],
  'version-mismatch': ['plugin.versionMismatch', 'warning'],
  failed: ['plugin.failed', 'danger'],
  pending: ['plugin.pending', 'warning'],
  unknown: ['plugin.unknown', 'neutral'],
};
const toolText: Record<ToolState, [PanelMessage, Tone]> = {
  available: ['tool.available', 'success'],
  conditional: ['tool.conditional', 'neutral'],
  missing: ['tool.missing', 'warning'],
  unknown: ['tool.unknown', 'neutral'],
};

const host = (server: string) => server.replace(/^https?:\/\//, '');
const missingTools = (preset: PanelPreset) => preset.tools.filter((t) => t.required && (t.state === 'missing' || t.state === 'unknown'));
const role = (t: Translate, value: 'admin' | 'member') => t(value === 'admin' ? 'common.admin' : 'common.member');

function synced(t: Translate, iso: string | undefined) {
  if (!iso) return t('sync.never');
  const seconds = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
  if (seconds < 60) return t('sync.justNow');
  if (seconds < 3600) return t('sync.minutes', { minutes: Math.round(seconds / 60) });
  return t('sync.at', { time: new Date(iso).toLocaleTimeString(t.locale) });
}

/**
 * One team's summary for the member: their budget, read every half minute while that team
 * is browsed. Advisory: a failed read shows as unavailable, never as unlimited.
 */
function useSummary(team: string | undefined, revision: string) {
  const [summary, setSummary] = useState<PanelSummary | null>();
  useEffect(() => {
    setSummary(undefined);
    if (!team) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const load = async () => {
      let next: PanelSummary | null = null;
      try { next = await api.summary(team); } catch { /* Shown as unavailable. */ }
      if (active) { setSummary(next); timer = setTimeout(load, SUMMARY_MS); }
    };
    void load();
    return () => { active = false; clearTimeout(timer); };
  }, [team, revision]);
  return summary;
}

/**
 * Whether DSH's own settings window holds a Teamwork page, and how to open it there. `index.tsx` declares it when DSH
 * asks for its settings sections; until then (or in a DSH without that window) the panel keeps its settings on a page
 * of its own. `open` answers false when DSH offers no way to open the window at that page.
 */
export const settingsWindow = (() => {
  let present = false;
  let opener: () => boolean = () => false;
  const listeners = new Set<() => void>();
  let requestedSection: Section = 'account';
  const sectionListeners = new Set<(section: Section) => void>();
  return {
    section: () => requestedSection,
    onSection(listener: (section: Section) => void) { sectionListeners.add(listener); return () => { sectionListeners.delete(listener); }; },
    declare(open?: () => boolean) {
      if (open) opener = open;
      if (!present) { present = true; listeners.forEach(listener => listener()); }
    },
    open: (section?: Section) => {
      if (section) { requestedSection = section; sectionListeners.forEach(listener => listener(section)); }
      try { return opener(); } catch { return false; }
    },
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    getSnapshot: () => present,
  };
})();

/** A team the member picked in the settings window to show in the panel, and whether the panel goes to its home. */
const browseRequests = (() => {
  const listeners = new Set<(team: string, home: boolean) => void>();
  return {
    request(team: string, home: boolean) { listeners.forEach(listener => listener(team, home)); },
    subscribe(listener: (team: string, home: boolean) => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
  };
})();

const teamKey = (server: string, profileId: string) => `teamwork:team:${server}:${profileId}`;

/**
 * What every Teamwork screen shares: the host's state, read again every few seconds for the open session, the
 * language DSH shows, and `run`, which does one action, reports how it went and reads the state again.
 */
function useTeamworkHost(dsh: Host) {
  const currentSession = useRef(dsh.currentSession ?? currentSessionTracker(dsh.sessions.list)).current;
  const sessionId = useSyncExternalStore(dsh.sessions.list.subscribe, currentSession);
  const [snapshot, setState] = useState<PanelState>();
  const [loadedSession, setLoadedSession] = useState<string>();
  const state = snapshot && (loadedSession === sessionId ? snapshot : { ...snapshot, session: null });
  const [loadError, setLoadError] = useState<unknown>();
  const request = useRef<Promise<void>>();
  const workspaceRevision = useRef(0);
  const saveWorkspace = async (teamId:string, path:string) => {
    await api.setWorkspace(teamId,path);
    workspaceRevision.current++;
    setState(previous => previous && previous.server === state?.server && previous.authRevision === state.authRevision
      ? {...previous,teams:previous.teams.map(team=>team.id === teamId ? {...team,workspace:path} : team)} : previous);
  };
  const context = useRef(sessionId);
  context.current = sessionId;
  const [toast, setToast] = useState<{ message: string; tone: 'neutral' | 'danger'; undo?: () => Promise<void> }>();
  const toastTimer = useRef<ReturnType<typeof setTimeout>>();
  const subscribeDshLocale = useCallback((listener: () => void) => dsh.locale?.subscribe(listener) ?? (() => {}), [dsh.locale]);
  const dshLanguage = useSyncExternalStore(subscribeDshLocale, () => dsh.locale?.getSnapshot().active);
  // DSH owns the panel language; host/browser locales are only fallbacks when its locale service is unavailable.
  const locale: Locale = (dshLanguage ? pickLocale(dshLanguage) : undefined) ?? state?.locale ?? (navigator.language?.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en');
  const t = useMemo(() => words(locale), [locale]);
  useEffect(() => { setRequestLocale(locale); }, [locale]);

  const refresh = useCallback(() => {
    if (request.current) return request.current;
    const session = context.current, revision = workspaceRevision.current;
    request.current = (async () => {
      try {
        const next = await api.state(session);
        if (context.current === session && revision === workspaceRevision.current) { setLoadedSession(session); setState(next); setLoadError(undefined); }
      } catch (error) { setLoadError(error); }
      finally { request.current = undefined; }
    })();
    return request.current;
  }, []);

  useEffect(() => {
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => { await request.current; if (disposed) return; await refresh(); if (!disposed) timer = setTimeout(poll, REFRESH_MS); };
    void poll();
    return () => { disposed = true; clearTimeout(timer); };
  }, [refresh, sessionId]);

  const notify = useCallback((message: string, tone: 'neutral' | 'danger' = 'neutral', undo?: () => Promise<void>) => {
    clearTimeout(toastTimer.current);
    setToast({ message, tone, undo });
    toastTimer.current = setTimeout(() => setToast(undefined), undo ? 8000 : tone === 'danger' ? 6000 : 3000);
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  /** Runs one action, reports its outcome, then reloads the state it may have changed. */
  const run: Run = useCallback(async (action, done) => {
    try {
      const result = await action();
      const message = typeof done === 'function' ? done(result) : done;
      if (message) notify(message);
      return true;
    } catch (error) {
      notify(describe(t, error), 'danger');
      return false;
    } finally {
      await request.current;
      await refresh();
    }
  }, [notify, refresh, t]);

  const toastNode = toast && <Toast tone={toast.tone}>{toast.message}{toast.undo && <Button size="sm" onClick={() => {
    setToast(undefined);
    void toast.undo?.().catch(error => notify(describe(t, error), 'danger'));
  }}>{t('resource.undo')}</Button>}</Toast>;
  // As DSH's lists: an outlined Retry, small beside a notice and full size on a page that failed.
  const retry = <Button size="sm" onClick={() => void refresh()}>{t('common.retry')}</Button>;
  const retryPage = <Button onClick={() => void refresh()}>{t('common.retry')}</Button>;
  return { state, loadError, refresh, locale, t, notify, saveWorkspace, run, toastNode, retry, retryPage };
}

/** The account's profile, read once signed in and again on `retry`; undefined while it loads. */
function useProfile(authenticated: boolean | undefined, server: string | undefined) {
  const [profile, setProfile] = useState<PanelProfile>();
  const [error, setError] = useState<unknown>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setError(undefined);
    if (!authenticated) { setProfile(undefined); return; }
    let cancelled = false;
    void api.profile().then(next => { if (!cancelled) setProfile(next); }).catch(next => { if (!cancelled) setError(next); });
    return () => { cancelled = true; };
  }, [authenticated, server, attempt]);
  return { profile, error, retry: () => setAttempt(n => n + 1) };
}

/** The Teamwork screen in DSH's main column: sign-in, or a navigation column and the browsed team's pages. */
export function TeamworkPanel({ host: dsh, initialTeamId }: { host: Host; initialTeamId?: string }) {
  const { state, loadError, refresh, locale, t, notify, saveWorkspace, run, toastNode, retry, retryPage } = useTeamworkHost(dsh);
  const inWindow = useSyncExternalStore(settingsWindow.subscribe, settingsWindow.getSnapshot);
  const [navCollapsed, setNavCollapsed] = useState<boolean | undefined>(() => {
    try { const saved = localStorage.getItem('teamwork:sidebar-collapsed'); return saved === null ? undefined : saved === 'true'; } catch { return undefined; }
  });
  const changeNav = (collapsed: boolean) => {
    setNavCollapsed(collapsed);
    try { localStorage.setItem('teamwork:sidebar-collapsed', String(collapsed)); } catch { /* The rail remains usable without storage. */ }
  };
  const [creatingSpace, setCreatingSpace] = useState<{ team: string; server: string }>();
  const [knowledgeRevision, setKnowledgeRevision] = useState(0);
  const [page, setPage] = useState<Page>('home');
  const [loopActions, setLoopActions] = useState<HTMLDivElement | null>(null);
  const [loopEntry, setLoopEntry] = useState<{ team: string; view: LoopView }>();
  const [section, setSection] = useState<Section>('account');
  const [knowledgeView, setKnowledgeView] = useState<KnowledgeView>({ kind: 'home' });
  const [artifactView, setArtifactView] = useState<ArtifactView>({ kind: 'list', list: 'mine' });
  const [artifactQuery, setArtifactQuery] = useState('');
  const [artifactLayoutTarget, setArtifactLayoutTarget] = useState<HTMLDivElement | null>(null);
  const [usageRevision, setUsageRevision] = useState(0);
  const [selectedTeam, setTeam] = useState(initialTeamId ?? '');
  const browsed = state?.authenticated
    ? state.teams.find(x => x.id === selectedTeam) ?? state.teams[0]
    : undefined;
  const team = browsed?.id ?? '';
  useEffect(() => { setArtifactQuery(''); setCreatingSpace(undefined); }, [team, state?.server, state?.authenticated]);
  const [knowledgeAccess] = useRead(() => team ? api.team<Pick<KnowledgeTree, 'canCreateSpace'>>('GET', `teams/${encodeURIComponent(team)}/knowledge`)
    .then(x => ({ team, canCreateSpace: x.canCreateSpace })) : Promise.resolve({ team, canCreateSpace: false }), [team, state?.server, state?.authRevision]);
  // An installed team MCP server waiting on the member here, for a credential or to confirm where a version sends it:
  // the one thing in the catalogue that needs the member to act, so its page's entry carries the amber dot.
  const [catalog] = useRead(() => team ? api.catalog(team) : Promise.resolve([]), [team, state?.server, state?.authRevision, state?.sync.running]);
  const mcpWaiting = Array.isArray(catalog) && catalog.some(i => i.kind === 'mcp' && i.installed && (i.mcp?.held || i.mcp?.credentials.some(c => !c.configured)));
  const [query, setQuery] = useState('');
  const [profile, setProfile] = useState<PanelProfile>();
  const [profileError, setProfileError] = useState<unknown>();
  const [profileAttempt, setProfileAttempt] = useState(0);
  const identity = useRef<string>();
  const restoringKnowledge = useRef<{ team: string; view: KnowledgeView }>();
  const touched = useRef(false);
  const browsing = useRef({ team, query });
  browsing.current = { team, query };
  const latest = useRef(state);
  latest.current = state;

  const authenticated = state?.authenticated, server = state?.server;
  useEffect(() => {
    identity.current = undefined;
    restoringKnowledge.current = undefined;
    touched.current = false;
    setProfile(undefined); setPage('home'); setTeam(initialTeamId ?? ''); setQuery(''); setArtifactView({ kind: 'list', list: 'mine' });
  }, [authenticated, server]);
  useEffect(() => {
    setProfileError(undefined);
    if (!authenticated) return;
    let cancelled = false;
    void api.profile().then(next => {
      if (cancelled) return;
      setProfile(next);
      const key = teamKey(server!, next.id);
      if (identity.current === key) return;
      identity.current = key;
      if (touched.current) {
        try { localStorage.setItem(key, browsing.current.team); } catch { /* Memory retains the selection. */ }
        return;
      }
      const view = views.get(key);
      setQuery(view?.query ?? '');
      let saved: string | null = null;
      try { saved = localStorage.getItem(key); } catch { /* Storage may be unavailable in embedded clients. */ }
      saved ??= view?.team ?? null;
      const teams = latest.current?.teams ?? [];
      const chosen = teams.find(t => t.id === initialTeamId)?.id ?? teams.find(t => t.id === saved)?.id ?? teams[0]?.id ?? '';
      const restore = !initialTeamId && view?.team === chosen ? view : undefined;
      restoringKnowledge.current = restore ? { team: chosen, view: restore.knowledgeView } : undefined;
      setPage(restore?.page ?? 'home'); setSection(restore?.section ?? 'account');
      setKnowledgeView(restore?.knowledgeView ?? { kind: 'home' });
      setArtifactView(restore?.artifactView ?? { kind: 'list', list: 'mine' });
      setTeam(chosen);
      if (!initialTeamId && saved === null && teams.length > 1) setPage('choose');
    }).catch(error => { if (!cancelled) setProfileError(error); });
    return () => { cancelled = true; };
  }, [authenticated, server, profileAttempt]);

  useEffect(() => {
    if (profile && identity.current) views.set(identity.current, { team, query, page, section, knowledgeView, artifactView });
  }, [profile, team, query, page, section, knowledgeView, artifactView]);

  const navigate = (next: Page) => {
    touched.current = true;
    setPage(next);
  };
  // The knowledge page's own page, which the side navigation opens; another team starts at its home.
  const [knowledgePlace, setPlace] = useState<KnowledgePlace>();
  const [spaceActions, setSpaceActions] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    const restore = restoringKnowledge.current;
    if (restore?.team === team) {
      setKnowledgeView(restore.view);
      restoringKnowledge.current = undefined;
    } else setKnowledgeView({ kind: 'home' });
  }, [team]);
  /** Opens a section of the settings; the account's profile is read again there. */
  const openSettings = (next: Section) => {
    touched.current = true;
    if (next === 'account' && profile) setProfileAttempt(n => n + 1);
    setSection(next); setPage('settings');
  };

  /** Shows team `id` on the page that is open. */
  const selectTeam = (id: string) => {
    touched.current = true;
    setArtifactView({ kind: 'list', list: 'mine' });
    setTeam(id); setPage(current => current === 'choose' ? 'home' : current); setQuery('');
    if (profile) try { localStorage.setItem(teamKey(server!, profile.id), id); } catch { /* Selection remains usable without persistence. */ }
  };
  const follow = useRef((_id: string, _home: boolean) => {});
  follow.current = (id: string, home: boolean) => { selectTeam(id); if (home) setPage('home'); };
  useEffect(() => browseRequests.subscribe((id, home) => follow.current(id, home)), []);
  useEffect(() => {
    if (authenticated && selectedTeam && selectedTeam !== team) {
      setTeam(team); setQuery('');
      if (profile) try { localStorage.setItem(teamKey(server!, profile.id), team); } catch { /* Memory retains the selection. */ }
      notify(t('team.gone'));
    }
  }, [authenticated, selectedTeam, team]);

  const summary = useSummary(browsed?.id, `${state?.server}:${state?.authRevision}`);
  // The amber dots, as the platform says them; opening Shared with me or Knowledge moves the member's seen mark there.
  const attention = useAttention();
  // Another sign-in or server is another member's attention: read it at once rather than at the next tick.
  useEffect(() => { void refreshAttention(); }, [state?.server, state?.authRevision, state?.authenticated]);
  const looking = !!state?.authenticated && !!browsed;
  useMarkSeen(browsed?.id, 'artifacts', looking && page === 'artifacts' && artifactView.kind === 'list' && artifactView.list === 'shared');
  useMarkSeen(browsed?.id, 'knowledge', looking && page === 'knowledge');
  const agent = useAgentEntry(dsh, state, team, t);
  const assistantPreset = state?.presets.find(p => p.teamId === team && p.assistant);
  const assistantUnavailable = assistantPreset && state ? presetState(t, assistantPreset, state).blocked : t('home.work.quick.noAssistant');
  const askTeamAssistant = assistantPreset && state && !assistantUnavailable ? (prompt?: string) => {
    const workspace = workspaceAt(dsh, state.teams.find(item => item.id === team)?.workspace);
    dsh.uiWorkspace.startSession(workspace?.workspaceId, { agentPreset: `team:${team}:${assistantPreset.id}`, ...(prompt === undefined ? {} : { prompt, whenDraftExists: 'append' as const }) });
  } : undefined;

  if (!state) {
    return (
      <Words.Provider value={t}>
        {loadError ? <Panel label="Teamwork" centered><ErrorState title={t('load.failed')} action={retryPage}>{describe(t, loadError)}</ErrorState></Panel>
          : <Shell label="Teamwork" navLabel={t('nav.label')} navCollapsed={navCollapsed} title={<Skeleton width={100} height={18} />}
              navHead={<TeamIdentitySkeleton />} nav={<NavItemsSkeleton />} navFoot={<NavAccountSkeleton />}>
              <div className="twui-columns" aria-busy="true">
                <div><Card><DocumentSkeleton /></Card><RowsSkeleton count={3} /></div>
                <div><Card><RowsSkeleton count={2} /></Card><Card><RowsSkeleton count={2} /></Card></div>
              </div>
            </Shell>}
      </Words.Provider>
    );
  }
  if (!state.authenticated) {
    return (
      <Words.Provider value={t}>
        <Panel label="Teamwork" centered>
          <SignIn state={state} run={run} />
          {toastNode}
        </Panel>
      </Words.Provider>
    );
  }

  const presets = state.presets.filter(item => item.teamId === team);
  const choosing = page === 'choose' && state.teams.length > 1;
  const shown: Page = choosing ? 'choose' : page === 'choose' ? 'home' : page;
  const pending = state.phones.filter(p => p.status === 'pending').length;
  const noTeam = <Onboarding title={t('noTeam.title')} subtitle={t('noTeam.body')}>
    <div className="twui-onboarding-start">
      <Button variant="primary" size="lg" block trailingIcon="external" onClick={() => open(`${state.server}/teams`)}>{t('noTeam.open')}</Button>
      <Button size="lg" block icon="refresh" onClick={() => run(() => api.sync(), t('noTeam.refreshed'))}>{t('noTeam.refresh')}</Button>
    </div>
  </Onboarding>;
  const spaces = state.knowledge.spaces.filter(space => space.teamId === team);
  // The console's Knowledge, with its spaces under it: the one open is marked, and a new one is a click away.
  const openKnowledge = (view: KnowledgeView) => { setKnowledgeView(view); navigate('knowledge'); };
  const knowledgeHere = shown === 'knowledge';
  const place = knowledgePlace?.team === team && knowledgePlace.server === state.server ? knowledgePlace : undefined;
  const spaceLanding = knowledgeHere && (knowledgeView.kind === 'home' || knowledgeView.kind === 'space');
  const spacePage = spaceLanding && (knowledgeView.kind !== 'space' || knowledgeView.id === place?.spacePage?.id) ? place?.spacePage : undefined;
  const loadingSpace = spaceLanding && !!team && (place?.loading ?? true);
  const openLoops = (view: LoopView = { kind: 'list' }) => { setLoopEntry({ team, view }); navigate('loops'); };
  const signals = navSignals(attention.get(team));
  const title: Record<Page, string> = {
    loops: t('loopPage.title'), home: browsed ? t('home.title', { team: browsed.name }) : t('page.home'), artifacts: t('artifacts.title'), knowledge: t('knowledge.title'),
    presets: t('tabs.presets'), plugins: t('tabs.plugins'), skills: t('tabs.skills'), mcp: t('tabs.mcp'),
    usage: t('page.usage'), settings: t('settings.title'), choose: t('choose.title'),
  };
  return (
    <Words.Provider value={t}>
      <Shell label="Teamwork" navLabel={t('nav.label')} navCollapsed={navCollapsed} title={loadingSpace ? <><span className="twui-sr-only">{title[shown]}</span><Skeleton width={112} height={18} /></> : spacePage?.name ?? title[shown]} bare={(shown === 'artifacts' && (artifactView.kind === 'artifact' || artifactView.kind === 'sample') && !!state.teams.length) || (knowledgeHere && !!state.teams.length && !spaceLanding)}
        meta={shown === 'loops' ? t('loopPage.solo.description') : shown === 'usage' ? t('team.usageScope') : shown === 'artifacts' ? t('artifacts.lead') : knowledgeHere ? (loadingSpace ? <span className="twui-kb-space-meta" aria-hidden="true"><Skeleton width={68} height={12} /><Skeleton width={104} height={12} /></span> : spacePage ? <SpaceHeaderMeta space={spacePage} /> : t('knowledge.lead')) : isTab(shown) ? t(`resources.lead.${shown}`) : shown === 'home' ? t('home.description') : shown === 'settings' || shown === 'choose' ? undefined : browsed?.name}
        actions={spaceLanding ? (loadingSpace ? <div className="twui-row twui-kb-space-actions" aria-hidden="true">
          <Skeleton width={84} height={32} /><Skeleton width={96} height={32} /><Skeleton width={56} height={32} />
        </div> : spacePage?.canEdit ? <div className="twui-row twui-kb-space-actions" ref={setSpaceActions} /> : undefined) : shown === 'loops' ? <div ref={setLoopActions} /> : shown === 'usage' ? <Button size="sm" variant="ghost" icon="refresh" onClick={() => setUsageRevision(n => n + 1)}>{t('sync.refresh')}</Button> : shown === 'home' ? <>
          <Button size="sm" variant="ghost" icon="smartphone" onClick={() => { if (!settingsWindow.open('devices')) openSettings('devices'); }}>{t('home.remoteAccess')}</Button>
          {browsed && <Button size="sm" variant="ghost" trailingIcon="external" onClick={() => open(`${browsed.consoleUrl}/overview`)}>{t(browsed.role === 'admin' ? 'teams.manage' : 'teams.view')}</Button>}
        </> : shown === 'artifacts' && artifactView.kind === 'list' && !!state.teams.length ? <><Input className="twui-header-search" icon="search" type="search" value={artifactQuery} onChange={e => setArtifactQuery(e.target.value)} placeholder={t('artifacts.filter')} aria-label={t('artifacts.filter')} /><div ref={setArtifactLayoutTarget} /></>
          : isTab(shown) && !!state.teams.length ? <Input className="twui-header-search" icon="search" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={t('search.placeholder')} aria-label={t('search.label')} /> : undefined}
        navHead={<TeamSwitcher state={state} team={team} elsewhere={state.teams.filter(x => x.id !== team && waitsOn(attention.get(x.id))).map(x => x.id)} selectTeam={selectTeam} collapse={() => changeNav(true)} expand={() => changeNav(false)} />}
        // The web console's Workspace group, in its order (Home, Loops, Artifacts, Knowledge, My usage), then below a
        // rule the team catalogue's four kinds: they are installed here, so the panel is where a member uses them.
        nav={<>
          <NavItem icon="home" label={t('page.home')} current={shown === 'home'} onClick={() => navigate('home')} />
          <NavItem icon="loops" label={t('loopPage.title')} current={shown === 'loops'} signal={signals.loops} onClick={() => openLoops()} />
          <NavItem icon="shapes" label={t('artifacts.title')} current={shown === 'artifacts'} signal={signals.artifacts} onClick={() => navigate('artifacts')} />
          <NavItem icon="library" label={t('knowledge.title')} current={knowledgeHere && !place?.spaceId}
            signal={signals.knowledge || !!state.knowledge.lastError} onClick={() => openKnowledge({ kind: 'home' })}
            action={knowledgeAccess?.team === team && knowledgeAccess.canCreateSpace ? { label: t('kb.manage.newSpace'), text: t('kb.manage.space'), onClick: () => setCreatingSpace({ team, server: state.server }) } : undefined} />
          {!!spaces.length && <div className="twui-nav-children">{spaces.map(space => <NavSubItem key={space.id} label={space.name} current={knowledgeHere && place?.spaceId === space.id}
            onClick={() => openKnowledge({ kind: 'space', id: space.id })} />)}</div>}
          <NavItem icon="chartColumn" label={t('page.usage')} current={shown === 'usage'} signal={signals.usage} onClick={() => navigate('usage')} />
          {/* A rule sets the catalogue's four pages apart from the workspace pages above them. */}
          <hr className="twui-nav-divider" />
          {TABS.map(x => <NavItem key={x.id} icon={x.icon} label={t(`tabs.${x.id}`)} current={shown === x.id} signal={x.id === 'mcp' && mcpWaiting} onClick={() => navigate(x.id)} />)}
        </>}
        navFoot={<NavFoot profile={profile} detail={browsed ? role(t, browsed.role) : host(state.server)}
          onProfile={() => { if (!(inWindow && settingsWindow.open())) openSettings('account'); }}
          settings={<span className="twui-nav-settings">
            <Button variant="ghost" icon="settings" aria-label={t('settings.title')} title={t('settings.title')}
              aria-current={shown === 'settings' ? 'page' : undefined}
              onClick={() => { if (!(inWindow && settingsWindow.open())) openSettings(section); }} />
            {!!pending && <span className="twui-nav-settings-count" aria-hidden="true">{pending}</span>}
          </span>} />}
        footer={shown === 'home' ? <HomeFooter state={state} budget={browsed ? (summary === undefined ? undefined : summary?.budget ?? null) : false}
          spent={summary?.points} run={run} openConnection={() => { if (!(inWindow && settingsWindow.open())) openSettings('account'); }} /> : undefined}>
        {loadError !== undefined && <StatusNotice action={retry}>{t('load.staleLine', { reason: describe(t, loadError) })}</StatusNotice>}
        {state.sync.lastError && (
          <Banner tone="warning" title={t('sync.failedTitle')} action={<Button size="sm" icon="refresh" onClick={() => run(() => api.sync(), t('sync.done'))}>{t('common.retry')}</Button>}>
            {/* The host's own text is English for the terminal (teamwork dsh status); the panel words it. */}
            {t('sync.failedBody')}
          </Banner>
        )}
        {shown === 'choose' ? <TeamChooser state={state} select={selectTeam} />
          : shown === 'settings' ? (inWindow ? <SettingsElsewhere pending={pending} /> : <>
            <Tabs<Section> label={t('settings.sections')} value={section} onChange={openSettings} items={[
              { id: 'account', label: t('settings.account') },
              { id: 'devices', label: t('settings.devices'), ...(pending ? { count: pending } : {}) },
          { id: 'sidebar', label: t('sidebar.title') },
            ]} />
            {section === 'account' && <AccountSettings state={state} profile={profile} error={profileError} retry={() => setProfileAttempt(n => n + 1)} run={run} browse={id => follow.current(id, true)} />}
            {section === 'devices' && <Phones state={state} run={run} />}
        {section === 'sidebar' && <SidebarSettings state={state} />}
          </>)
          : !state.teams.length ? noTeam
          : isTab(shown) ? <Resources state={state} team={team} dsh={dsh} run={run} tab={shown} query={query} />
          : shown === 'knowledge' ? <Agent.Provider value={agent}><TeamKnowledgeBrowser key={`knowledge:${team}`} state={state} team={team} notify={notify}
            sync={() => run(() => api.sync(), t('sync.done'))}
            view={knowledgeView} onView={setKnowledgeView} onPlace={setPlace} headerActionsTarget={spaceActions} revision={knowledgeRevision} onNewSpace={() => setCreatingSpace({ team, server: state.server })}
            local={<TeamKnowledge state={state} team={team} dsh={dsh} run={run} choose={() => navigate('home')} />} /></Agent.Provider>
          : shown === 'artifacts' ? <Agent.Provider value={agent}><TeamArtifacts key={`artifacts:${team}`} state={state} team={team} notify={notify} view={artifactView} onView={setArtifactView} query={artifactQuery} layoutTarget={artifactLayoutTarget} /></Agent.Provider>
          : shown === 'loops' ? <Agent.Provider value={agent}><LoopWorkspace initialView={loopEntry?.team === team ? loopEntry.view : undefined} actionsTarget={loopActions} key={`loops:${state.server}:${team}:${state.authRevision}`} state={state} team={team} me={profile?.id} notify={notify} /></Agent.Provider>
          : shown === 'usage' && browsed ? <TeamUsage key={`usage:${team}`} team={browsed} locale={locale} revision={usageRevision} />
          : <div className="twui-columns">
              <div>
                <Agent.Provider value={agent}><HomeCollaboration server={state.server} assistant={askTeamAssistant} assistantAvatar={assistantPreset && <PresetAvatar avatar={assistantPreset.avatar} name={assistantPreset.name} />} assistantUnavailable={assistantUnavailable} key={`home-collaboration:${team}`} team={team} onOpen={openLoops} /></Agent.Provider>
                <HomeModels key={`home-models:${team}`} state={state} team={team} dsh={dsh} run={run} />
                <HomeKnowledge key={`home-knowledge:${team}`} state={state} team={team} open={openKnowledge} />
                <HomeArtifacts key={`home-artifacts:${team}`} state={state} team={team} onView={view => { setArtifactView(view); navigate('artifacts'); }} />
              </div>
              <div>
                {browsed && <TeamHomeSettings saveWorkspace={saveWorkspace} dsh={dsh} key={team} state={state} team={browsed} run={run} />}
                <section className="twui-stack" aria-labelledby="teamwork-home-mobile">
                  <SectionTitle id="teamwork-home-mobile" title={t('home.mobileTitle')} />
                  <Card><div className="twui-stack">
                    <p className="twui-muted">{t('home.mobileBody')}</p>
                    <div className="twui-row">
                      <Button size="sm" trailingIcon="external" onClick={() => open('https://apps.apple.com/us/app/dsh-teamwork/id6836742245')}><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false" style={{ flexShrink: 0 }}><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" /></svg>App Store</Button>
                      <Button size="sm" trailingIcon="external" onClick={() => open('https://play.google.com/store/apps/details?id=com.dshteamwork.app')}><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false" style={{ flexShrink: 0 }}><path d="M18.4395 5.5586c-.675 1.1664-1.352 2.3318-2.0274 3.498-.0366-.0155-.0742-.0286-.1113-.043-1.8249-.6957-3.484-.8-4.42-.787-1.8551.0185-3.3544.4643-4.2597.8203-.084-.1494-1.7526-3.021-2.0215-3.4864a1.1451 1.1451 0 0 0-.1406-.1914c-.3312-.364-.9054-.4859-1.379-.203-.475.282-.7136.9361-.3886 1.5019 1.9466 3.3696-.0966-.2158 1.9473 3.3593.0172.031-.4946.2642-1.3926 1.0177C2.8987 12.176.452 14.772 0 18.9902h24c-.119-1.1108-.3686-2.099-.7461-3.0683-.7438-1.9118-1.8435-3.2928-2.7402-4.1836a12.1048 12.1048 0 0 0-2.1309-1.6875c.6594-1.122 1.312-2.2559 1.9649-3.3848.2077-.3615.1886-.7956-.0079-1.1191a1.1001 1.1001 0 0 0-.8515-.5332c-.5225-.0536-.9392.3128-1.0488.5449zm-.0391 8.461c.3944.5926.324 1.3306-.1563 1.6503-.4799.3197-1.188.0985-1.582-.4941-.3944-.5927-.324-1.3307.1563-1.6504.4727-.315 1.1812-.1086 1.582.4941zM7.207 13.5273c.4803.3197.5506 1.0577.1563 1.6504-.394.5926-1.1038.8138-1.584.4941-.48-.3197-.5503-1.0577-.1563-1.6504.4008-.6021 1.1087-.8106 1.584-.4941z" /></svg>Google Play</Button>
                    </div>
                  </div></Card>
                </section>

              </div>
            </div>}
        {creatingSpace?.team === team && creatingSpace.server === state.server && knowledgeAccess?.team === team && knowledgeAccess.canCreateSpace && <NewSpace
          key={`${state.server}:${team}`} base={`teams/${encodeURIComponent(team)}/knowledge`} notify={notify}
          onClose={() => setCreatingSpace(undefined)} onMade={id => {
            setCreatingSpace(undefined); setKnowledgeRevision(n => n + 1);
            openKnowledge({ kind: 'space', id });
            void run(() => api.sync());
          }} />}
        {toastNode}
      </Shell>
    </Words.Provider>
  );
}

/**
 * Teamwork's page in DSH's own settings window: the account and its server, the teams with what syncs here, and the
 * devices that reach this DSH. It reads the host's state itself; `close` leaves the window.
 */
export function TeamworkSettings({ host: dsh, close }: { host: Host; close(): void }) {
  const { state, loadError, t, run, toastNode, retry, retryPage } = useTeamworkHost(dsh);
  const [section, setSection] = useState<Section>(settingsWindow.section);
  useEffect(() => settingsWindow.onSection(setSection), []);
  const { profile, error, retry: retryProfile } = useProfile(state?.authenticated, state?.server);
  const body = !state ? (loadError ? <ErrorState title={t('load.failed')} action={retryPage}>{describe(t, loadError)}</ErrorState> : <SettingsSkeleton section={section} onSection={setSection} />)
    : !state.authenticated ? <SignIn state={state} run={run} />
    : <>
        {loadError !== undefined && <StatusNotice action={retry}>{t('load.staleLine', { reason: describe(t, loadError) })}</StatusNotice>}
        <Tabs<Section> label={t('settings.sections')} value={section} onChange={setSection} items={[
          { id: 'account', label: t('settings.account') },
          { id: 'devices', label: t('settings.devices'), ...(state.phones.some(p => p.status === 'pending') ? { count: state.phones.filter(p => p.status === 'pending').length } : {}) },
          { id: 'sidebar', label: t('sidebar.title') },
        ]} />
        {section === 'account' && <AccountSettings state={state} profile={profile} error={error} retry={retryProfile} run={run} browse={id => { if (profile) try { localStorage.setItem(teamKey(state.server, profile.id), id); } catch { /* The open panel still receives the selection. */ } browseRequests.request(id, true); close(); dsh.layout?.selectPanel(PANEL_ID); }} />}
        {section === 'devices' && <Phones state={state} run={run} />}
        {section === 'sidebar' && <SidebarSettings state={state} />}
      </>;
  return (
    <Words.Provider value={t}>
      <UIRoot className="twui-settings" role="region" aria-label={t('settings.title')}>
        {body}
        {toastNode}
      </UIRoot>
    </Words.Provider>
  );
}

/** Where the settings are when DSH's settings window holds them but could not be opened at its page. */
function SettingsElsewhere({ pending }: { pending: number }) {
  const t = useT();
  const mac = /Mac|iPhone|iPad/.test(navigator.platform ?? '');
  return <div className="twui-shell-hint">
    <p>{t('settings.inWindow')}</p>
    <ol className="twui-muted" style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 6 }}>
      <li>{t('settings.inWindowOpen')} <kbd className="twui-kbd">{mac ? '⌘ ,' : 'Ctrl ,'}</kbd></li>
      <li>{t('settings.inWindowPick')}</li>
    </ol>
    {!!pending && <Notice tone="warning">{t('settings.devicesWaiting', { count: pending })}</Notice>}
  </div>;
}

/** The team the panel shows, at the top of its navigation: a menu when the member has more than one. */
function TeamSwitcher({ state, team, elsewhere, selectTeam, collapse, expand }: { state: PanelState; team: string; elsewhere: readonly string[]; selectTeam(id: string): void; collapse(): void; expand(): void }) {
  const t = useT();
  const shown = state.teams.find(x => x.id === team);
  const [detail] = useRead(() => shown ? api.team<{ members: unknown[] }>('GET', `teams/${encodeURIComponent(shown.id)}`) : Promise.resolve(undefined), [shown?.id]);
  const mark = shown ? <TeamIcon team={shown} size={30} /> : <BrandMark size={30} title="DSH Teamwork" />;
  const identity = <>
    <span className="twui-nav-team-mark">{mark}</span>
    <span className="twui-nav-team-text">
      <strong className="twui-team-name">{shown?.name ?? 'Teamwork'}{!!elsewhere.length && <span className="twui-signal-dot twui-nav-team-signal" role="img" aria-label={t('nav.waitingElsewhere')} />}</strong>
      <small>{detail ? t(detail.members.length === 1 ? 'nav.memberCountOne' : 'nav.memberCount', { count: detail.members.length }) : '…'}</small>
    </span>
  </>;
  return <div className="twui-nav-team-header" data-switchable={state.teams.length > 1 || undefined}>
    {state.teams.length > 1
      ? <div className="twui-nav-team twui-nav-team-switch"><Select label={t('nav.chooseTeam')} value={team} onChange={selectTeam}
          triggerContent={identity} options={state.teams.map(x => ({ value: x.id, label: x.name, description: elsewhere.includes(x.id) ? `${role(t, x.role)} · ${t('nav.waiting')}` : role(t, x.role) }))} /></div>
      : <div className="twui-nav-team twui-nav-team-single">{identity}</div>}
    <button type="button" className="twui-nav-collapse" aria-label={t('nav.collapse')} title={t('nav.collapse')} aria-expanded={true} onClick={collapse}><Icon name="panelLeftClose" /></button>
    <button type="button" className="twui-nav-expand" aria-label={t('nav.expand')} title={t('nav.expand')} aria-expanded={false} onClick={expand}>
      <span className="twui-nav-expand-mark">{mark}</span><span className="twui-nav-expand-icon"><Icon name="panelLeftOpen" /></span>
    </button>
  </div>;
}

/** The account row and settings at the bottom of the navigation, as in the web console. */
function NavFoot({ profile, detail, onProfile, settings }: {
  profile?: PanelProfile; detail: string; onProfile(): void; settings: ReactNode;
}) {
  const t = useT();
  return <div className="twui-nav-account">
    <button type="button" className="twui-nav-profile" title={t('account.title')} onClick={onProfile}>
      <PersonAvatar id={profile?.id} name={profile?.name} email={profile?.email} image={profile?.image} size={30} />
      <span className="twui-nav-profile-text">
        <strong>{profile?.name || t('account.title')}</strong><small>{detail}</small>
      </span>
    </button>
    {settings}
  </div>;
}

/** The home page's thin status bar: its server, a point budget when one applies, sync state and refresh. */
function TeamworkVersion() {
  const t = useT();
  const [info, setInfo] = useState<Awaited<ReturnType<typeof api.selfUpdate>>>();
  const [pending, setPending] = useState<'checking' | 'installing'>();
  const [open, setOpen] = useState(false);
  const check = useCallback(async (target?: string, refresh = false) => {
    setPending(target ? 'installing' : 'checking');
    try { setInfo(await api.selfUpdate(target, refresh)); }
    catch { setInfo(prev => ({ current: prev?.current ?? '', status: target ? 'unknown' : 'failed' })); }
    finally { setPending(undefined); }
  }, []);
  useEffect(() => { void check(); }, [check]);
  useEffect(() => {
    if (open || pending || info?.status === 'restart') return;
    const timer = window.setInterval(() => { if (!document.hidden) void check(); }, 3600_000);
    return () => window.clearInterval(timer);
  }, [open, pending, info, check]);
  const status = pending ?? info?.status ?? 'checking';
  const available = status === 'available';
  const failed = status === 'failed' || status === 'upgradeFailed' || status === 'unknown';
  const quiet = status === 'current' || status === 'unsupported';
  const label = t(`update.${status}`, { version: info?.target ?? '' });
  const current = info?.current ? `v${info.current}` : '';
  const action = available ? t('update.action') : failed || status === 'current' ? t('update.retry') : undefined;
  return <>
    <span aria-live="polite" aria-atomic="true">
      <Button size="sm" variant="ghost" className="twui-update" data-state={status} aria-haspopup="dialog"
        title={`Teamwork ${current} · ${label}`} busy={!!pending} onClick={() => {
          setOpen(true);
          if (status === 'current' || status === 'failed') void check(undefined, true);
        }}>
        {available && <span className="twui-update-dot" aria-hidden="true" />}
        {(failed || status === 'incompatible') && <Icon name="warning" size={14} />}
        {status === 'applied' && <Icon name="check" size={14} />}
        {quiet ? current : failed ? t('update.attention') : status === 'incompatible' ? t('update.blocked') : label}
        {available && <Icon name="chevronRight" size={14} />}
      </Button>
    </span>
    {open && <Confirm title={`Teamwork · ${label}`} confirmLabel={action}
      cancelLabel={available ? t('update.later') : t('common.close')} onCancel={() => setOpen(false)}
      onConfirm={action ? () => void check(available ? info?.target : undefined, true) : undefined}>
      <div className="twui-update-body" role="status">
        {current && <div className="twui-update-versions">
          <div>{t('update.installed')}<strong>{current}</strong></div>
          {info?.target && <><Icon name="arrowRight" size={18} /><div>{t('update.target')}<strong>v{info.target}</strong></div></>}
        </div>}
        {pending && <div className="twui-update-track" role="progressbar" aria-label={label} />}
        {available && <span>{t('update.confirm')}</span>}
        {status === 'installing' && <span>{t('update.wait')}</span>}
        {pending && <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>{t('update.background')}</Button>}
        {status === 'restart' && <span>{t('update.restartHelp')}</span>}
        {failed && <span>{t('update.recover')}</span>}
        {!pending && <a className="twui-link" href="https://github.com/dsh-teamwork/dsh-teamwork/blob/main/docs/en/release-notes.md" target="_blank" rel="noopener noreferrer">{t('update.notes')} <Icon name="external" size={13} /></a>}
      </div>
    </Confirm>}
  </>;
}

function HomeFooter({ state, budget, spent, run, openConnection }: {
  state: PanelState; budget: PanelSummary['budget'] | null | undefined | false; spent?: string; run: Run; openConnection(): void;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const source = host(state.server);
  return <>
    <div className="twui-footer-identity">
      <span className="twui-footer-name">Teamwork</span>
      <Button variant="ghost" size="sm" icon="server" className="twui-footer-connection"
        aria-label={`${t('account.connection')} · ${source}`} title={state.server} onClick={openConnection}>
        <span className="twui-footer-service">{source}</span>
      </Button>
    </div>
    <div className="twui-row twui-footer-actions">
      {budget && budget.state === 'known' && budget.remaining !== null && spent !== undefined && <Budget budget={budget} spent={spent} />}
      <span role="status"><Badge tone={state.sync.lastError ? 'warning' : 'success'} dot>
        {state.sync.running ? t('sync.running') : state.sync.lastError ? t('sync.failed') : synced(t, state.sync.lastSuccess)}
      </Badge></span>
      <Button variant="ghost" size="sm" icon="refresh" aria-label={t('sync.refresh')} busy={busy || state.sync.running}
        onClick={async () => { setBusy(true); await run(() => api.sync(), t('sync.done')); setBusy(false); }}>{t('sync.refresh')}</Button>
      {accessSurface() !== 'hidden' && <TeamworkVersion />}
    </div>
  </>;
}

/**
 * One kind of the browsed team's catalogue, as its own page: what is installed here, more from the team to install
 * here, and this computer's own to share (plugins have their own layout, `PluginsPage`). Nothing reaches this DSH until the member installs it here; the team
 * assistant is the one item already on it. It takes everything it shows as props, so a host's own settings page can
 * hold it as it is.
 */
function Resources({ state, team, dsh, run, tab, query }: {
  state: PanelState; team: string; dsh: Host; run: Run; tab: Tab; query: string;
}) {
  const teamName = state.teams.find(x => x.id === team)?.name ?? team;
  return <>
    {tab === 'presets' && <PresetsPage key={`presets:${team}`} state={state} team={team} teamName={teamName} dsh={dsh} query={query} run={run} />}
    {tab === 'plugins' && <PluginsPage key={`plugins:${team}`} team={team} teamName={teamName} server={state.server} plugins={state.plugins.filter(p => p.teamId === team)} query={query} run={run} />}
    {tab === 'skills' && <SkillsPage key={`skills:${team}`} state={state} team={team} teamName={teamName} query={query} run={run} />}
    {tab === 'mcp' && <McpPage key={`mcp:${team}`} team={team} teamName={teamName} server={state.server} query={query} run={run} />}
  </>;
}


type HomeConfig = { id: string; kind: 'preset' | 'plugin' | 'model' | 'skill'; name: string; version: number; updatedAt: string };

/** The team's latest preset, plugin and model publications, as the web console's right-hand Recent list. */
function TeamRecent({ team, onOpen }: { team: string; onOpen(): void }) {
  const t = useT();
  const [configs, reload] = useRead(() => api.team<HomeConfig[]>('GET', `teams/${encodeURIComponent(team)}/configs`), [team]);
  const recent = Array.isArray(configs) ? [...configs].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5) : configs === undefined ? undefined : null;
  return <section className="twui-stack" aria-labelledby="teamwork-home-updates">
    <SectionTitle id="teamwork-home-updates" title={t('home.updates')}
      action={<Button size="sm" variant="ghost" onClick={onOpen}>{t('home.manage')}</Button>} />
    {configs === undefined && <RowsSkeleton count={3} />}
    {configs === null && <p className="twui-muted" role="alert">{t('home.updatesFailed')} <Button size="sm" variant="ghost" onClick={reload}>{t('common.retry')}</Button></p>}
    {recent && !recent.length && <p className="twui-muted">{t('home.updatesEmpty')}</p>}
    {!!recent?.length && <ul className="twui-home-table">
      {recent.map(config => <li key={config.id}><EntityRow
        icon={config.kind === 'plugin' ? 'plugin' : config.kind === 'preset' ? 'preset' : config.kind === 'skill' ? 'skill' : 'mcp'}
        title={<span><span className="twui-subtle">{t(`home.kind.${config.kind}`)}</span> {config.name} <span className="twui-subtle">v{config.version}</span></span>}
        time={ago(t, config.updatedAt)} /></li>)}
    </ul>}
  </section>;
}

/** The browsed team's knowledge on this computer: what agents read, its last sync, and a way to choose its spaces. */
function TeamKnowledge({ state, team, dsh, run, choose }: { state: PanelState; team: string; dsh: Host; run: Run; choose(): void }) {
  const t = useT();
  const k = state.knowledge;
  const spaces = k.spaces.filter(space => space.teamId === team), held = spaces.filter(space => space.synced);
  const documents = held.reduce((count, space) => count + space.documents, 0);
  const consoleUrl = state.teams.find(x => x.id === team)?.consoleUrl;
  return <section className="twui-stack" aria-labelledby="teamwork-knowledge-local">
    <SectionTitle id="teamwork-knowledge-local" title={t('knowledge.local')} action={<>
      {consoleUrl && <Button size="sm" variant="ghost" trailingIcon="external" onClick={() => open(`${consoleUrl}/knowledge`)}>{t('knowledge.console')}</Button>}
      {!!spaces.length && <Button size="sm" variant="ghost" onClick={choose}>{t('knowledge.choose')}</Button>}
    </>} />
    {k.lastError && <Banner tone="warning" title={t('knowledge.failedTitle')} action={<Button size="sm" icon="refresh" onClick={() => run(() => api.sync(), t('sync.done'))}>{t('common.retry')}</Button>}>
      {k.lastSuccess ? t('knowledge.failedBody', { time: new Date(k.lastSuccess).toLocaleString(t.locale) }) : t('knowledge.failedNever')}
    </Banner>}
    <Card>
      <div className="twui-knowledge-summary">
        {!spaces.length ? <p>{k.lastSuccess ? t('knowledge.none') : t('knowledge.spacesUnknown')}</p>
          : !held.length ? <p>{t('knowledge.noneSynced')}</p>
          : <>
              <strong>{t('knowledge.summary', { spaces: held.length, documents })}</strong>
              <span>{held.map(space => space.name).join(t('list.separator'))} · {synced(t, k.lastSuccess)}</span>
              <span>{t('knowledge.scope')}</span>
            </>}
      </div>
    </Card>
    {!!spaces.length && <KnowledgeSearch key={team} state={state} team={team} dsh={dsh} run={run} />}
  </section>;
}

/**
 * Searches the team's documents in the copy on this computer as the member types. A result opens a session with the
 * team's assistant (or its first preset) with the document cited in its input, copies the citation, or opens it in the
 * console.
 */
function KnowledgeSearch({ state, team, dsh, run }: { state: PanelState; team: string; dsh: Host; run: Run }) {
  const t = useT();
  const [query, setQuery] = useState('');
  /** undefined while nothing is searched or a search runs; null when it failed. */
  const [hits, setHits] = useState<KnowledgeHit[] | null>();
  useEffect(() => {
    setHits(undefined);
    if (!query.trim()) return;
    let alive = true;
    const timer = setTimeout(() => {
      api.searchKnowledge(team, query.trim()).then(next => { if (alive) setHits(next); }, () => { if (alive) setHits(null); });
    }, 250);
    return () => { alive = false; clearTimeout(timer); };
  }, [team, query]);
  const presets = state.presets.filter(p => p.teamId === team);
  const preset = presets.find(p => p.assistant) ?? presets[0];
  const consoleUrl = state.teams.find(x => x.id === team)?.consoleUrl;
  return <div className="twui-stack" style={{ gap: 12 }}>
    <Input type="search" icon="search" size="lg" aria-label={t('knowledge.search')} placeholder={t('knowledge.search')} value={query} onChange={e => setQuery(e.target.value)} />
    {hits === null && <p className="twui-status-line" role="status">{t('knowledge.searchFailed')}</p>}
    {hits && !hits.length && <p className="twui-status-line" role="status">{t('knowledge.noHits')}</p>}
    {hits && !!hits.length && <div className="twui-resource-list" aria-label={t('knowledge.hits', { count: hits.length })}>
      {hits.map(hit => {
        const citation = `knowledge:${hit.documentId}@${hit.version}`;
        return <Item key={hit.documentId} icon="fileText" title={hit.title}
          description={hit.snippet || undefined}
          tags={<>{hit.online && <Badge outline title={t('knowledge.onlineHint')}>{t('knowledge.online')}</Badge>}<span className="twui-subtle">{[...hit.place, `v${hit.version}`].join(' · ')}</span></>}
          actions={hit.online ? (consoleUrl && <Button size="sm" variant="ghost" trailingIcon="external" onClick={() => open(`${consoleUrl}/knowledge/${encodeURIComponent(hit.documentId)}`)}>{t('knowledge.open')}</Button>) : <>
            {preset && <Button size="sm" onClick={() => startSession(dsh, preset, state, t('knowledge.askPrompt', { title: hit.title, citation }))}>{t('knowledge.use')}</Button>}
            <Button size="sm" variant="ghost" onClick={() => run(async () => {
              // A page served over plain HTTP has no clipboard: the citation is shown to copy by hand.
              if (!navigator.clipboard?.writeText) throw new Error(t('knowledge.copyUnavailable', { citation }));
              await navigator.clipboard.writeText(citation);
            }, t('knowledge.copied'))}>{t('knowledge.copy')}</Button>
            {consoleUrl && <Button size="sm" variant="ghost" trailingIcon="external" onClick={() => open(`${consoleUrl}/knowledge/${encodeURIComponent(hit.documentId)}`)}>{t('knowledge.open')}</Button>}
          </>} />;
      })}
    </div>}
  </div>;
}



/** Local membership rows also include teams switched off on this computer. */
function AccountTeams({ state, browse, run }: { state: PanelState; browse(id: string): void; run: Run }) {
  const t = useT(), access = useLocalAccess(run);
  const teams = access.data?.teams ?? state.teams;
  const membership = new Map(state.teams.map(team => [team.id, team]));
  return <DetailSection title={t('nav.teams')} count={teams.length || undefined}>
    {access.data?.remote && teams.length > 0 && <p className="twui-muted">{t('access.hint')}</p>}
    {teams.length ? <div className="twui-account-team-list">{teams.map(x => {
      const detail = membership.get(x.id), local = access.data?.teams.find(team => team.id === x.id);
      const path = detail?.workspace ?? local?.workspace;
      return <div key={x.id} className="twui-item twui-account-team-row">
        <TeamIcon team={detail ?? x} size={32} />
        <div className="twui-account-team-details"><div className="twui-account-team-identity"><strong className="twui-item-title">{x.name}</strong>{detail && <Badge tone={detail.role === 'admin' ? 'brand' : 'neutral'}>{role(t, detail.role)}</Badge>}</div>
          {path ? <div className="twui-account-team-path"><LocalDirectoryPath path={path}/><LocalPathCopy path={path} label={t('teams.workspaceCopy')} run={run} workspace /></div> : <span className="twui-muted">{t('teams.workspaceUnset')}</span>}
        </div>
        {detail && local?.enabled !== false && <Button size="sm" variant="ghost" onClick={() => browse(x.id)}>{t('teams.browse')}</Button>}
        {local && <Switch checked={local.enabled} disabled={access.busy || !access.data?.remote} label={t('access.enabled', {team:x.name})}
          onChange={enabled => void access.save({teamId:x.id, enabled})} />}
      </div>;
    })}</div> : <p className="twui-muted">{t('account.noTeams')}</p>}
    <AccessNotice access={access} />
  </DetailSection>;
}

function AccountSync({ state, run }: { state: PanelState; run: Run }) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  return <DetailSection title={t('syncCard.title')}>
    <ul className="twui-setting-rows">
      <SettingRow title={<>{state.sync.auto ? t('syncCard.auto') : t('syncCard.manual')}<span className="twui-account-sync-server" title={state.server}>· {host(state.server)}</span></>}
        description={t('syncCard.last', { when: state.sync.running ? t('sync.running') : synced(t, state.sync.lastSuccess), teams: state.teams.length, documents: state.knowledge.documents })}>
        <Button size="sm" icon="refresh" busy={busy || state.sync.running} onClick={async () => { setBusy(true); try { await run(() => api.sync(), t('sync.done')); } finally { setBusy(false); } }}>{t('sync.refresh')}</Button>
      </SettingRow>
    </ul>
    {state.knowledge.recovery && <SettingRow title={t('knowledge.recovered')} description={<LocalDirectoryPath path={state.knowledge.recovery.directory} />}>
      <Button size="sm" onClick={() => void run(() => api.acknowledgeKnowledgeRecovery(state.knowledge.recovery!.id))}>{t('knowledge.ackRecovery')}</Button>
    </SettingRow>}
    {state.sync.lastError && <Notice tone="warning">{state.sync.lastError}</Notice>}
  </DetailSection>;
}

function TeamHomeSettings({ state, team, dsh, saveWorkspace, run }: {
  saveWorkspace:typeof api.setWorkspace;
  dsh: Host;
  state: PanelState; team: PanelState['teams'][number]; run: Run;
}) {
  const t = useT();
  return <section className="twui-stack twui-home-team-settings" aria-label={t('home.teamSettings')}>
    <SectionTitle id="teamwork-home-settings" title={t('home.teamSettings')} />
    <Card><div className="twui-home-settings-sections">
      {team.workspace && <TeamWorkspace saveWorkspace={saveWorkspace} team={team} path={team.workspace} dsh={dsh} run={run} />}
      <DetailSection title={t('knowledge.spacesTitle')}><KnowledgeSpaces state={state} team={team.id} run={run} /></DetailSection>
    </div></Card>
  </section>;
}

function LocalPathCopy({ path, label, run, workspace = false }: { path?: string; label: string; run: Run; workspace?: boolean }) {
  const t = useT();
  return <Button size="sm" variant="ghost" icon="copy" aria-label={label} title={label} disabled={!path} onClick={() => {
    if (!path) return;
    void run(async () => {
      try { await navigator.clipboard.writeText(path); }
      catch { throw new Error(t(workspace ? 'teams.workspaceCopyUnavailable' : 'knowledge.pathCopyUnavailable', { path })); }
    }, t(workspace ? 'teams.workspaceCopied' : 'knowledge.pathCopied'));
  }} />;
}

/** The space name and local copy path are stacked beside the sync switch. */
function KnowledgeSpaces({ state, team, run }: { state: PanelState; team: string; run: Run }) {
  const t = useT();
  const spaces = state.knowledge.spaces.filter(space => space.teamId === team);
  return <>
    <p className="twui-section-desc">{t('knowledge.spacesBody')}</p>
    {!spaces.length ? <p className="twui-muted">{state.knowledge.lastSuccess ? t('knowledge.none') : t('knowledge.spacesUnknown')}</p>
      : <ul className="twui-home-space-rows" aria-label={t('knowledge.spacesTitle')}>
          {spaces.map(space => <li key={space.id} className="twui-home-space-row">
            <div className="twui-home-space-details">
              <div className="twui-home-space-name"><span title={space.name}>{space.name}</span></div>
              <div className="twui-home-space-path-line">
                {space.path ? <LocalDirectoryPath path={space.path} /> : <span className="twui-home-local-path">{t('knowledge.pathPending')}</span>}
                <LocalPathCopy path={space.path} label={t('knowledge.copyPath', { space: space.name })} run={run} />
              </div>
            </div>
            <Switch checked={space.synced} label={t('knowledge.syncSpace', { space: space.name })}
              onChange={on => void run(() => api.chooseKnowledgeSpace(space.id, on), t(on ? 'knowledge.spaceOn' : 'knowledge.spaceOffDone', { space: space.name }))} />
          </li>)}
        </ul>}
  </>;
}

function TeamWorkspace({ team, path, dsh, saveWorkspace, run }: { saveWorkspace:typeof api.setWorkspace; team:PanelState['teams'][number]; path:string; dsh:Host; run:Run }) {
  const t = useT(); const [open,setOpen] = useState(false);
  const pick = (selected:string) => run(async()=>{
    const workspace = workspaceAt(dsh,selected) ?? await dsh.workspaces.create({path:selected});
    await saveWorkspace(team.id,workspace.path);
  },t('teams.workspaceSaved'));
  return (
    <div className="twui-workspace-section"><DetailSection title={t('team.workspaceTitle')}>
    <div className="twui-stack" style={{ gap: 8 }}>
      <div className="twui-home-workspace-line">
        <div className="twui-home-space-name"><span title={team.name}>{team.name}</span></div>
        <LocalDirectoryPath path={path} />
        <LocalPathCopy path={path} label={t('teams.workspaceCopy')} run={run} workspace />
        <Button size="sm" variant="secondary" className="twui-workspace-change" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(!open)}>{t('teams.workspaceChange')}</Button>
      </div>
      <p className="twui-muted">{t('teams.workspaceHint')}</p>
    </div>
      {open && <TeamDirectoryPicker host={dsh} start={path} close={()=>setOpen(false)} select={pick} />}
    </DetailSection></div>
  );
}

/**
 * The member's own use of one team, as the web console's My usage shows it: what they spent there in the last 30
 * days and on which models, and their budget with the limits near their end.
 */
function TeamUsage({ team, locale, revision }: { team: PanelState['teams'][number]; locale: string; revision: number }) {
  const t = useT();
  const [period, setPeriod] = useState(30);
  const [attempt, setAttempt] = useState(0);
  const [usage, setUsage] = useState<PanelTeamUsage | null>();
  const [failure, setFailure] = useState<string>();
  useEffect(() => {
    let alive = true;
    setUsage(undefined); setFailure(undefined);
    api.teamUsage(team.id, period).then(next => { if (alive) setUsage(next); }, error => { if (alive) { setUsage(null); setFailure(describe(t, error)); } });
    return () => { alive = false; };
  }, [team.id, period, attempt, revision]);
  const date = (at: string) => new Intl.DateTimeFormat(t.locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(at));
  return <div className="twui-usage">
    {usage === null ? <div role="alert" className="twui-stack"><p>{t('team.usageUnavailable')}</p>{failure && <p className="twui-subtle">{failure}</p>}<Button onClick={() => setAttempt(n => n + 1)}>{t('common.retry')}</Button></div>
      : usage === undefined ? <UsageSkeleton /> : <>
        {(usage.budget.state !== 'unlimited' || usage.budget.tokenLimited || usage.nearLimit.length > 0) && <Card><div className="twui-usage-toolbar"><div className="twui-stack" style={{ gap: 4 }}><h3>{t('team.budgetTitle')}</h3><p className="twui-subtle">{t('team.currentQuota')}</p></div><strong>{budgetLabel(t, usage.budget)}</strong></div>
          {usage.budget.resetAt && <p className="twui-muted">{t('team.budgetReset', { time: date(usage.budget.resetAt) })}</p>}
          {usage.nearLimit.map(limit => <Notice key={`${limit.scope}:${limit.period}`} tone={limit.threshold >= 100 ? 'danger' : 'warning'}>{t('team.nearLimit', { who: t(`team.scope.${limit.scope}`), period: t(`team.period.${limit.period}`), threshold: String(limit.threshold) })}</Notice>)}
        </Card>}
      </>}
    <div className="twui-usage-toolbar"><div className="twui-usage-periods" role="group" aria-label={t('team.periodLabel')}>{[7, 30, 90].map(n => <button key={n} type="button" className="twui-usage-period" aria-pressed={period === n} onClick={() => setPeriod(n)}>{t('team.periodDays', { count: n })}</button>)}</div>
      {usage && <p className="twui-subtle">{date(usage.since)} – {usage.until ? date(usage.until) : t('team.now')} · {usage.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone}</p>}</div>
    {usage && <>
      <UsageTotals usage={usage} />
      <UsageDaily key={period} usage={usage} />
      <UsageTable title={t('team.byComputer')} description={t('team.computerHint')} emptyText={usage.computers === undefined ? t('team.computersUnavailable') : undefined} rows={(usage.computers ?? []).map((r, i) => ({ ...r, key: `${r.id}:${i}`, name: r.name || t(r.id ? 'team.unnamedComputer' : 'team.unknownComputer') }))} />
      <UsageTable title={t('team.byModel')} rows={usage.sources.map((r, i) => ({ ...r, key: String(i), name: r.labels[locale] ?? r.name, model: r.kind === 'model' }))} />
    </>}
  </div>;
}

type UsageRow = { key: string; name: string; calls: number; points: string; input?: number; output?: number; model?: boolean };
function UsageTable({ title, description, rows, emptyText }: { title: string; description?: string; rows: UsageRow[]; emptyText?: string }) {
  const t = useT();
  const number = new Intl.NumberFormat(t.locale);
  const points = rows.reduce((n, row) => n + Number(row.points), 0), calls = rows.reduce((n, row) => n + row.calls, 0);
  return <Card padding={0}><div className="twui-usage-table">
    <div className="twui-usage-table-head"><h2>{title}</h2>{description && <p className="twui-subtle">{description}</p>}</div>
    {rows.length === 0 ? <p className="twui-usage-empty">{emptyText ?? t('team.noUsage')}</p> : <div className="twui-usage-table-wrap"><table aria-label={title}><thead><tr>
      <th scope="col">{title}</th>{[t('team.points'), t('team.calls'), t('team.input'), t('team.output')].map(label => <th key={label} scope="col" className="twui-usage-number">{label}</th>)}
    </tr></thead><tbody>{rows.map(row => {
      const share = points > 0 ? Number(row.points) / points : calls > 0 ? row.calls / calls : 0;
      return <tr key={row.key}><td className="twui-usage-name"><span className="twui-usage-model">{row.model && <ProviderMark name={row.name} />}<strong>{row.name}</strong></span><div className="twui-usage-track" aria-hidden="true"><span style={{ width: `${share * 100}%` }} /></div></td>
        <td className="twui-usage-number twui-usage-points">{usagePoints(row.points, t.locale)}</td><td className="twui-usage-number">{number.format(row.calls)}</td><td className="twui-usage-number">{number.format(row.input ?? 0)}</td><td className="twui-usage-number">{number.format(row.output ?? 0)}</td></tr>;
    })}</tbody></table><p className="twui-usage-note">{t(points > 0 ? 'team.sharePoints' : 'team.shareCalls')}</p></div>}
  </div></Card>;
}

function usagePoints(value: string, locale: string) { return Number(value) > 0 && Number(value) < 1 ? '<1' : formatPoints(value, locale); }

/**
 * A point amount as a whole number, rounded half up and grouped for the reader, as the web console shows it
 * (`formatPoints` in the platform's `@dsh-teamwork/shared`). The server's points are decimal strings with up to nine
 * places; anything else is shown as it came.
 */
function formatPoints(value: string | number, locale: string): string {
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(String(value).trim());
  if (!match) return String(value);
  const [, sign, whole, fraction = ''] = match;
  const rounded = Number(whole) + (fraction !== '' && fraction[0]! >= '5' ? 1 : 0);
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(sign && rounded !== 0 ? -rounded : rounded);
}

/** The period's four figures, as the web console's My usage tiles them: calls, points, input and output tokens. */
function UsageTotals({ usage }: { usage: PanelTeamUsage }) {
  const t = useT();
  const number = new Intl.NumberFormat(t.locale);
  const { totals } = usage;
  const cells = [
    { label: t('team.points'), value: usagePoints(totals.points, t.locale), note: t('team.pointsNote') },
    { label: t('team.calls'), value: number.format(totals.calls), note: t('team.callsNote') },
    { label: t('team.input'), value: number.format(totals.input), note: t('team.inputNote', { cached: number.format(totals.cacheRead) }) },
    { label: t('team.output'), value: number.format(totals.output), note: t('team.outputNote', { reasoning: number.format(totals.reasoning) }) },
  ];
  // A one-pixel gap over the border colour draws the dividers however the tiles wrap.
  return (
    <dl className="twui-card" style={{ margin: 0, padding: 0, overflow: 'hidden', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 1, background: 'var(--twui-border)' }}>
      {cells.map(cell => (
        <div key={cell.label} className="twui-stack" style={{ gap: 2, padding: 16, background: 'var(--twui-surface)' }}>
          <dt className="twui-muted">{cell.label}</dt>
          <dd style={{ margin: 0, fontSize: 22, fontWeight: 650, fontVariantNumeric: 'tabular-nums' }}>{cell.value}</dd>
          <dd className="twui-subtle" style={{ margin: 0 }}>{cell.note}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Each day's points as columns from one baseline, as the web console draws them. Hovering or focusing a day reads it
 * out above the plot; with none, the readout is the busiest day.
 */
function UsageDaily({ usage }: { usage: PanelTeamUsage }) {
  const t = useT();
  const [active, setActive] = useState<number | null>(null);
  const { days } = usage;
  const [metric, setMetric] = useState<'points' | 'calls' | null>(null);
  const selected = metric ?? (Number(usage.totals.points) > 0 ? 'points' : 'calls');
  const values = days.map(day => Number(day[selected]));
  const max = Math.max(0, ...values);
  const date = new Intl.DateTimeFormat(t.locale, { month: 'short', day: 'numeric' });
  const label = (day: string) => date.format(new Date(`${day}T00:00:00`));
  const shown = active === null ? undefined : days[active];
  const ticks = [...new Set([0, Math.floor((days.length - 1) / 2), days.length - 1])].filter(i => i >= 0);
  return <Card padding={0}><div className="twui-usage-daily">
    <div className="twui-usage-daily-head"><h2>{t('team.daily')}</h2><div role="group" aria-label={t('team.trendMetric')} className="twui-usage-metrics">{(['points', 'calls'] as const).map(m => <button key={m} type="button" className="twui-usage-metric" aria-pressed={selected === m} onClick={() => { setMetric(m); setActive(null); }}>{t(m === 'points' ? 'team.points' : 'team.calls')}</button>)}</div></div>
    <p className="twui-usage-readout" aria-live="polite">{shown ? <><strong>{t('team.pointsCount', { points: usagePoints(shown.points, t.locale) })}</strong> <span>{t('team.dayDetail', { day: label(shown.day), count: shown.calls })}</span></> : t('team.trendHint')}</p>
    {max === 0 ? <p className="twui-usage-empty">{t(usage.sources.length === 0 ? 'team.noUsage' : selected === 'points' ? 'team.zeroPoints' : 'team.zeroCalls')}</p> : <>
      <div className="twui-usage-chart" onPointerLeave={() => setActive(null)}>{days.map((day, i) => <button key={day.day} type="button" className="twui-usage-day" aria-label={`${label(day.day)}: ${t('team.pointsCount', { points: usagePoints(day.points, t.locale) })}, ${t('team.callsCount', { count: day.calls })}`} onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)} onClick={() => setActive(i)}>
        <span className="twui-usage-bar" style={{ height: `${values[i]! / max * 100}%`, opacity: active === i ? 1 : 0.75 }} />
      </button>)}</div>
      <div className="twui-usage-ticks">{ticks.map(i => <span key={i}>{label(days[i]!.day)}</span>)}</div>
    </>}
  </div></Card>;
}

function TeamChooser({ state, select }: { state: PanelState; select(id: string): void }) {
  const t = useT();
  return <Onboarding title={t('choose.title')} subtitle={t('choose.body')}><div className="twui-onboarding-card twui-list">{state.teams.map(x => <Item key={x.id} media={<TeamIcon team={x} size={40} />} title={x.name} tags={<Badge tone={x.role === 'admin' ? 'brand' : 'neutral'}>{role(t, x.role)}</Badge>} actions={<Button onClick={() => select(x.id)}>{t('choose.pick')}</Button>} />)}</div></Onboarding>;
}

function AccountSettings({ state, profile, error, retry, run, browse }: {
  state: PanelState; profile?: PanelProfile; error?: unknown; retry(): void; run: Run; browse(id: string): void;
}) {
  const t = useT();
  return <div className="twui-account-page">
    <section className="twui-account">
    <PageHeader title={t('account.title')} />
    {error !== undefined ? <ErrorState title={t('account.readFailed')} action={<Button onClick={retry}>{t('common.retry')}</Button>}>{describe(t, error)}</ErrorState> : !profile ? <AccountIdentitySkeleton /> : <div className="twui-account-identity twui-account-profile">
      <PersonAvatar id={profile.id} name={profile.name} email={profile.email} image={profile.image} size={40} />
      <div className="twui-account-profile-copy">
        <strong>{profile.name || t('account.unnamed')}</strong>
        {profile.handle && <p className="twui-account-handle">@{profile.handle}</p>}
        <p>{profile.email || t('account.noEmail')}</p>
      </div>
      <a className="twui-btn twui-account-profile-action" data-variant="ghost" href={`${state.server}/account`} target="_blank" rel="noopener noreferrer">
        {t('account.editOnWeb')} <Icon name="external" size={14} />
      </a>
    </div>}
    </section>
    <AccountTeams key={`${state.server}:${state.authRevision}`} state={state} browse={browse} run={run} />
    <AccountSync state={state} run={run} />
    <SignOutAction run={run} />
  </div>;
}

function SignOutAction({ run }: { run: Run }) {
  const t = useT();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  // What signing out removes and keeps here; undefined while it loads, null when it could not be read.
  const [preview, setPreview] = useState<PanelSignOutPreview | null>();
  useEffect(() => {
    if (!confirm) return;
    let live = true;
    setPreview(undefined);
    api.signOutPreview().then(next => { if (live) setPreview(next); }, () => { if (live) setPreview(null); });
    return () => { live = false; };
  }, [confirm]);
  const signOut = async () => {
    setBusy(true);
    await run(() => api.logout(), t('account.signedOut'));
    setBusy(false);
  };
  return <div className="twui-stack twui-sign-out">
    <div className="twui-sign-out-actions"><Button variant="danger" icon="logout" disabled={busy} aria-expanded={confirm} onClick={() => setConfirm(open => !open)}>
      {t('account.signOut')}
    </Button></div>
    {confirm && <Confirm
      tone="warning"
      title={t('account.signOutTitle')}
      description={t('account.signOutBody')}
      confirmLabel={t('account.signOutConfirm')}
      cancelLabel={t('common.cancel')} busy={busy} onCancel={() => setConfirm(false)} onConfirm={signOut}
    ><SignOutLists preview={preview} /></Confirm>}
  </div>;
}

/** Two lists: what signing out removes from this computer and what stays, with counts once the host has them. */
function SignOutLists({ preview }: { preview: PanelSignOutPreview | null | undefined }) {
  const t = useT();
  const archives = preview?.archives;
  const row = (label: string, detail?: string) => <li key={label}>{label}{detail && <span>{detail}</span>}</li>;
  return <div className="twui-sign-out-lists">
    <div className="twui-sign-out-list">
      <h4>{t('signOut.removes')}</h4>
      <ul>
        {row(t('signOut.token'), t('signOut.tokenDetail'))}
        {row(t('signOut.teams'), preview?.teams.length ? preview.teams.join(t('signOut.separator')) : undefined)}
        {row(t('signOut.knowledge'), preview ? t('signOut.documents', { count: preview.knowledgeDocuments }) : undefined)}
        {row(t('signOut.archives'), archives ? t('signOut.archivesDetail', { count: archives.removed, size: megabytes(archives.removedBytes) })
          : preview !== undefined ? t('signOut.archivesUnknown') : undefined)}
        {row(t('signOut.remote'), t('signOut.remoteDetail'))}
      </ul>
    </div>
    <div className="twui-sign-out-list">
      <h4>{t('signOut.keeps')}</h4>
      <ul>
        {row(t('signOut.installed'), archives ? t('signOut.installedDetail', { count: archives.kept }) : t('signOut.installedWhy'))}
        {row(t('signOut.sessions'), t('signOut.sessionsDetail'))}
        {row(t('signOut.devices'), t('signOut.devicesDetail'))}
        {row(t('signOut.server'), t('signOut.serverDetail'))}
      </ul>
    </div>
  </div>;
}

const megabytes = (bytes: number) => (bytes / 1048576).toFixed(1);

/* ── Sign-in ─────────────────────────────────────────────────────────────── */

function SignIn({ state, run }: { state: PanelState; run: Run }) {
  const t = useT();
  // `automatic`: the code comes back to this DSH by itself once the member confirms. The page then shows no code, so a
  // browser on another computer, which cannot reach this DSH's loopback, starts again without it and pastes the code.
  const [opened, setOpened] = useState<{ automatic: boolean; url: string; expiresAt: number } | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'begin' | 'authorize' | null>(null);
  const [error, setError] = useState<unknown>();
  const [expired, setExpired] = useState(false);
  const locked = useRef(false);
  useEffect(() => {
    if (!opened) return;
    const timer = setTimeout(() => setExpired(true), Math.max(0, opened.expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [opened]);
  const begin = async (manual = false) => {
    if (locked.current) return;
    locked.current = true; setBusy('begin'); setError(undefined);
    try {
      await run(async () => {
        try {
          const { url, automatic } = await api.login(manual);
          setOpened({ automatic, url, expiresAt: Date.now() + 10 * 60 * 1000 }); setExpired(false); setCode('');
          open(url);
        } catch (failure) { setError(failure); throw failure; }
      });
    } finally { locked.current = false; setBusy(null); }
  };
  const authorize = async () => {
    if (locked.current) return;
    locked.current = true; setError(undefined);
    setBusy('authorize');
    try {
      await run(async () => { try { await api.authorize(code.trim()); } catch (failure) { setError(failure); throw failure; } }, t('signIn.done'));
    } finally { locked.current = false; setBusy(null); }
  };
  const restart = <Button busy={busy === 'begin'} onClick={() => void begin()}>{t('signIn.restart')}</Button>;
  const pasteForm = (extra?: ReactNode) => (
    <form className="twui-stack" style={{ gap: 12 }} onSubmit={(e) => { e.preventDefault(); if (code.trim()) void authorize(); }}>
      <Field label={t('signIn.paste')} htmlFor="teamwork-code">
        <Input id="teamwork-code" className="twui-mono" value={code} onChange={(e) => setCode(e.target.value)}
          placeholder="eyJhbGci…" autoComplete="off" spellCheck={false} autoFocus />
      </Field>
      <div className="twui-onboarding-actions">
        {extra}
        <Button type="submit" variant="primary" busy={busy === 'authorize'} disabled={!code.trim() || expired}>{t('signIn.finish')}</Button>
      </div>
    </form>
  );
  // One card that reads like DSH's own sign-in dialog: a title for where the sign-in stands, a line under it, actions on the right.
  const [heading, body] = expired ? [t('signIn.expiredTitle'), t('signIn.expiredBody')]
    : !opened ? [t('signIn.cardTitle'), t('signIn.cardBody')]
    : opened.automatic ? [t('signIn.waitingTitle'), t('signIn.waiting')]
    : [t('signIn.pasteTitle'), t('signIn.step2Paste')];
  return (
    <Onboarding title={state.teams.length ? t('signIn.reconnect') : t('signIn.title')} brand>
      <ul className="twui-onboarding-points">
        <Point icon="slidersHorizontal" title={t('signIn.resourcesTitle')}>{t('signIn.resourcesBody')}</Point>
        <Point icon="shapes" title={t('signIn.practicesTitle')}>{t('signIn.practicesBody')}</Point>
        <Point icon="library" title={t('signIn.assetsTitle')}>{t('signIn.assetsBody')}</Point>
      </ul>

      <div className="twui-onboarding-access">
        <section className="twui-onboarding-card" aria-labelledby="teamwork-sign-in-title">
          <h2 id="teamwork-sign-in-title" className="twui-onboarding-card-title">{heading}</h2>
          <p className="twui-onboarding-card-body" role={opened && !expired ? 'status' : undefined}>
            {body}
            {opened && !expired && <> <a className="twui-link" href={opened.url} target="_blank" rel="noopener noreferrer">{t('signIn.openPage')}</a></>}
          </p>
          {error !== undefined && <Notice tone="danger"><span role="alert">{describe(t, error)}</span></Notice>}
          {expired ? <div className="twui-onboarding-actions"><Button variant="primary" busy={busy === 'begin'} onClick={() => void begin()}>{t('signIn.restart')}</Button></div>
            : !opened ? <div className="twui-onboarding-actions"><Button variant="primary" trailingIcon="external" busy={busy === 'begin'} onClick={() => void begin()}>{t('signIn.start')}</Button></div>
            : opened.automatic ? <>
              <button type="button" className="twui-link" style={{ alignSelf: 'flex-start' }} disabled={busy === 'begin'} onClick={() => void begin(true)}>{t('signIn.otherComputer')}</button>
              <div className="twui-onboarding-actions">{restart}<Button variant="primary" busy disabled>{t('signIn.waitingTitle')}</Button></div>
            </> : pasteForm(restart)}
        </section>
        <ServerSetting state={state} run={run} />
      </div>
    </Onboarding>
  );
}

/**
 * A first-run page laid out as DSH lays out its own onboarding: a centred light
 * heading with an optional quiet line under it, then the content in one column.
 */
function Onboarding({ title, subtitle, brand = false, children }: { title: string; subtitle?: ReactNode; brand?: boolean; children: ReactNode }) {
  return (
    <div className="twui-onboarding">
      <header className="twui-onboarding-hero">
        {brand && <BrandMark size={48} />}
        <h1 className="twui-onboarding-title">{title}</h1>
        {subtitle && <p className="twui-onboarding-subtitle">{subtitle}</p>}
      </header>
      {children}
    </div>
  );
}

function Step({ state, children }: { state: 'todo' | 'active' | 'done'; children: ReactNode }) {
  return (
    <li style={{ display: 'flex', alignItems: 'center', gap: 8, color: state === 'todo' ? 'var(--twui-fg-subtle)' : 'var(--twui-fg)', fontWeight: state === 'active' ? 500 : 400 }}
      aria-current={state === 'active' ? 'step' : undefined}>
      <StepMark state={state} />
      <span>{children}</span>
    </li>
  );
}

function Point({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <li>
      <span className="twui-onboarding-point-icon"><Icon name={icon} size={16} /></span>
      <div><strong>{title}</strong><p>{children}</p></div>
    </li>
  );
}

/** Which server to sign in to: the hosted service by default, or the member's own. */
function ServerSetting({ state, run }: { state: PanelState; run: Run }) {
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(state.server);
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  const isDefault = state.server === state.defaultServer;
  const save = async (server: string | null) => {
    setBusy(true);
    setError(undefined);
    try {
      await api.setServer(server);
      setEditing(false);
      await run(async () => undefined, server === null ? t('server.wasReset') : t('server.changed'));
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };
  if (!editing) {
    return (
      <div className="twui-card" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px' }}>
        <span style={{ color: 'var(--twui-fg-subtle)' }}><Icon name="server" size={16} /></span>
        <div style={{ flex: 1, minWidth: 0, display: 'grid' }}>
          <span className="twui-subtle">{t('server.label')}</span>
          <span className="twui-row" style={{ gap: 6 }}>
            <span className="twui-mono" style={{ overflowWrap: 'anywhere' }}>{host(state.server)}</span>
            {isDefault && <Badge tone="accent">{t('common.officialService')}</Badge>}
          </span>
        </div>
        <Button size="sm" onClick={() => { setValue(state.server); setEditing(true); }}>{t('server.change')}</Button>
      </div>
    );
  }
  return (
    <form className="twui-card" style={{ display: 'grid', gap: 12, padding: '12px 14px' }}
      onSubmit={(e) => { e.preventDefault(); void save(value); }}>
      <Field label={t('server.field')} htmlFor="teamwork-server" error={error === undefined ? undefined : describe(t, error)} hint={t('server.hint')}>
        <Input id="teamwork-server" className="twui-mono" value={value} onChange={(e) => setValue(e.target.value)}
          aria-invalid={error !== undefined ? true : undefined} autoComplete="off" spellCheck={false} autoFocus />
      </Field>
      <div className="twui-row">
        <Button type="submit" variant="primary" size="sm" busy={busy} disabled={!value.trim() || value.trim() === state.server}>{state.authenticated ? t('server.saveSignOut') : t('server.save')}</Button>
        <Button variant="ghost" size="sm" disabled={busy} onClick={() => { setEditing(false); setError(undefined); }}>{t('common.cancel')}</Button>
        {!isDefault && (
          <button type="button" className="twui-link" style={{ marginLeft: 'auto', fontSize: 12 }} disabled={busy} onClick={() => void save(null)}>
            {t('server.reset', { host: host(state.defaultServer) })}
          </button>
        )}
      </div>
    </form>
  );
}

/* ── Signed in ───────────────────────────────────────────────────────────── */

/** A member's budget in one team, in a few words: used up, being reconciled, what is left, or no limit. */
const budgetLabel = (t: Translate, budget: PanelSummary['budget']) => budget.exhausted ? t('budget.exhausted')
  : budget.state === 'unconfirmed' ? t('budget.unconfirmed')
  : budget.state === 'known' && budget.remaining !== null ? t('budget.remaining', { points: formatPoints(budget.remaining, t.locale) })
  : budget.tokenLimited ? t('budget.tokenLimited') : t('budget.unlimited');

/** A point budget's remaining label and use meter; unlimited and unavailable budgets have no meter. */
function Budget({ budget, spent }: { budget: PanelSummary['budget']; spent: string }) {
  const t = useT();
  const used = Number(spent), remaining = Number(budget.remaining);
  const total = used + remaining;
  const percent = budget.exhausted ? 100 : total > 0 && Number.isFinite(total) ? Math.min(100, Math.max(0, used / total * 100)) : 0;
  return <span className="twui-budget-body" title={t('budget.hint')}>
    <span className="twui-footer-service" role="status">{budget.exhausted && <span className="twui-signal-dot" aria-hidden="true" />}{budgetLabel(t, budget)}</span>
    <span className="twui-budget-track" role="progressbar" aria-label={t('team.budgetTitle')}
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)}>
      <span style={{ width: `${percent}%` }} />
    </span>
  </span>;
}

/** What stops a preset from starting a session. */
function presetState(t: Translate, preset: PanelPreset, state: PanelState) {
  const missing = missingTools(preset);
  const list = (names: string[]) => names.join(t('list.separator'));
  const blocked = missing.length && state.session ? t('preset.toolsMissing', { tools: list(missing.map((x) => x.name)) }) : undefined;
  return { missing, blocked };
}

/**
 * A preset always opens a session, even while the open one already uses it; DSH reuses an unsent blank session
 * in the workspace instead of piling up new ones. It opens in its team's default workspace when that folder is
 * one of DSH's workspaces.
 * A `prompt` is left in its input, unsent, in place of anything typed there before.
 * DSH closes this panel itself once the session opens; closing it here first would abort that pending navigation
 * (`layout.selectPanel` supersedes it) and leave the previous session on screen.
 */
function startSession(dsh: Host, preset: PanelPreset, state: PanelState, prompt?: string) {
  const workspace = workspaceAt(dsh, state.teams.find(team => team.id === preset.teamId)?.workspace);
  const agentPreset = `team:${preset.teamId}:${preset.id}`;
  dsh.uiWorkspace.startSession(workspace?.workspaceId, prompt === undefined ? { agentPreset } : { agentPreset, prompt, whenDraftExists: 'replace' });
}

/**
 * The browsed team's agent, as the knowledge and artifact pages reach it: its assistant (else its first preset) starts
 * a session when nothing stops it; a session of this DSH is found by the id the platform recorded on a change.
 */
function useAgentEntry(dsh: Host, state: PanelState | undefined, team: string, t: Translate): AgentEntry {
  // The sessions' ids and titles as one string, so a list read again unchanged is the same snapshot.
  const listed = useSyncExternalStore(dsh.sessions.list.subscribe, () =>
    JSON.stringify(Object.values(dsh.sessions.list.getSnapshot().byId).map(x => [x.id, x.title || x.displayTitle || x.id])));
  const sessions = useMemo(() => new Map(JSON.parse(listed) as [string, string][]), [listed]);
  const presets = state?.presets.filter(p => p.teamId === team) ?? [];
  const preset = presets.find(p => p.assistant) ?? presets[0];
  const ready = !!state && !!preset && !presetState(t, preset, state).blocked;
  return useMemo<AgentEntry>(() => ({
    start: ready ? (prompt?: string) => startSession(dsh, preset!, state!, prompt) : undefined,
    startDraft: state && team ? (prompt) => {
      const entry = state.teams.find(entry => entry.id === team);
      const workspace = workspaceAt(dsh, entry?.workspace);
      dsh.uiWorkspace.startSession(workspace?.workspaceId, {
        ...(ready ? { agentPreset: `team:${team}:${preset!.id}` } : {}),
        prompt: `${t('loopPage.handoff.team', { name: entry?.name ?? team, id: team })}\n\n${prompt}`,
        whenDraftExists: 'replace',
      });
    } : undefined,
    session(id) {
      const title = id ? sessions.get(id) : undefined;
      return title === undefined ? undefined : { title, open: () => dsh.uiWorkspace.openSession(id) };
    },
  }), [dsh, preset, state, team, ready, sessions, t]);
}

/** Every model the team provides, each row opening a session with it selected. */
function HomeModels({ state, team, dsh, run }: { state: PanelState; team: string; dsh: Host; run: Run }) {
  const t = useT();
  const models = state.models.filter(model => model.teamId === team);
  return <section className="twui-stack" aria-labelledby="teamwork-home-models">
    <SectionTitle id="teamwork-home-models" title={t('home.models')} />
    {!models.length && <p className="twui-muted">{t('home.modelsEmpty')}</p>}
    {!!models.length && <ul className="twui-home-table">
      {models.map(model => {
        const problem = model.modelOffline ? t('model.offline', { name: model.name })
          : model.contextWindowMissing ? t('model.noContextWindow', { name: model.name }) : undefined;
        const capabilities = [t('home.modelText'), model.vision && t('home.modelVision'), model.reasoningEfforts?.length && t('home.modelReasoning')].filter(Boolean).join(' · ');
        return <li key={model.id}><EntityRow
          media={<ProviderMark name={model.name} hints={[model.model, model.name, model.teamName]} />}
          title={model.name}
          meta={<span><code>{model.model}</code> · {t('home.modelContext', { count: homeModelTokens(model.contextWindow) })} · {capabilities}</span>}
          trailing={<span className="twui-home-model-start">{t('preset.newSession')}<Icon name="arrowRight" size={14} /></span>}
          tooltip={problem}
          disabled={!!problem}
          onActivate={() => { if (!problem) void run(() => startModelSession(t, dsh, model, state)); }} /></li>;
      })}
    </ul>}
  </section>;
}

/** 131072 → "131K", 1048576 → "1M": a model's context at a glance. */
function homeModelTokens(value: number | undefined) {
  if (!value) return '—';
  if (value >= 999_500) return `${Number((value / 1_000_000).toFixed(1))}M`;
  return value >= 1000 ? `${Math.round(value / 1000)}K` : String(value);
}

/** A home preset is one whole card that starts a session, as the console's preset cards do. */
function HomePresetCard({ preset, state, dsh }: { preset: PanelPreset; state: PanelState; dsh: Host }) {
  const t = useT();
  const { blocked } = presetState(t, preset, state);
  return <button type="button" className="twui-home-preset" disabled={!!blocked} title={blocked}
    aria-label={`${preset.name} · ${t('preset.newSession')}`}
    onClick={() => startSession(dsh, preset, state)}>
    <span className="twui-home-preset-head">
      <span className="twui-home-preset-avatar"><PresetAvatar avatar={preset.avatar} name={preset.name} /></span>
      <span className="twui-home-preset-title">{preset.name}<Badge>v{preset.version}</Badge></span>
    </span>
    <span className="twui-home-preset-desc">{preset.assistant ? t('assistant.body') : preset.description}</span>
    {blocked && <span className="twui-home-preset-problem">{blocked}</span>}
    <span className="twui-home-preset-action">{t(preset.assistant ? 'assistant.ask' : 'preset.newSession')}<Icon name="arrowRight" size={14} /></span>
  </button>;
}

/**
 * The team's assistant, ahead of the other presets: what it is for, what to ask it, and how to start; an example
 * question opens a session with it typed in.
 */
/**
 * A team model always opens a session on it: DSH reuses an unsent blank session in the workspace or creates one,
 * the model is chosen there before it is shown, and the session already open keeps its own model. The workspace
 * is the team's default folder when DSH has it, else the open session's, else DSH's first.
 */
async function startModelSession(t: Translate, dsh: Host, model: PanelState['models'][number], state: PanelState) {
  const workspaces = dsh.workspaces.list.getSnapshot().items, current = dsh.currentSession?.();
  const workspace = workspaceAt(dsh, state.teams.find(team => team.id === model.teamId)?.workspace)
    ?? workspaces.find(item => current !== undefined && item.sessionIds?.includes(current)) ?? workspaces[0];
  if (!workspace) throw new Error(t('model.noWorkspace'));
  const sessionId = await dsh.uiWorkspace.connectWorkspace(workspace.workspaceId);
  await api.use(sessionId, model.id);
  dsh.uiWorkspace.openSession(sessionId);
}

/**
 * An item's own icon where the platform read one from its source (platform ADR 0104), drawn as an image so an SVG
 * runs nothing; else its kind's mark.
 */
/** A local list as a table under its section title, with the same columns on every page. */
function LocalTable({ label, children }: { label: string; children: ReactNode }) {
  const t = useT();
  return <Table label={label} columns={[t('local.column.name'), t('local.column.detail'), t('local.column.status')]}>{children}</Table>;
}

const ownIcon = (icon: string | undefined, mark: 'plugin' | 'skill' | 'mcp') => icon ? { media: <img src={icon} alt="" /> } : { icon: mark };

/**
 * The team's catalogue for a resource page, read again whenever what syncs here changes and after every action the
 * page runs, since each one changes what the server or this DSH holds.
 */
function useCatalog(team: string, synced: string, run: Run) {
  const [items, setItems] = useState<PanelCatalogItem[] | null>();
  const [epoch, setEpoch] = useState(0);
  // Each entry keeps the place it was first shown in while the page is open: installing one changes how many use it,
  // which orders the catalogue, and a card that moved would leave another's button under the pointer.
  const order = useRef<{ team: string; ids: string[] }>({ team, ids: [] });
  // How many times this page has read the catalogue again for an entry still syncing: a few, never a loop.
  const rereads = useRef(0);
  useEffect(() => {
    let active = true;
    let later: ReturnType<typeof setTimeout> | undefined;
    api.catalog(team).then(next => {
      if (!active) return;
      if (order.current.team !== team) order.current = { team, ids: [] };
      const ids = order.current.ids;
      for (const item of next) if (!ids.includes(item.id)) ids.push(item.id);
      setItems([...next].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)));
      // An entry this DSH is still syncing to its version is read again once that sync has had time to land.
      if (next.some(item => item.running !== undefined) && rereads.current++ < 3) later = setTimeout(() => setEpoch(e => e + 1), 3000);
    }, () => { if (active) setItems(null); });
    return () => { active = false; clearTimeout(later); };
  }, [team, synced, epoch]);
  const act: Run = (action, done) => run(action, done).finally(() => setEpoch(e => e + 1));
  return [items, act, epoch] as const;
}

/** An entry's version, or, while this DSH still runs another, the one it runs and the one it is syncing to. */
const versionOf = (t: Translate, item: PanelCatalogItem) => item.running === undefined ? `v${item.version}`
  : t('more.updating', { from: item.running, to: item.installed?.mode === 'pinned' ? item.installed.version : item.version });

/** Whether a search finds an entry by any of these words. */
const found = (query: string, ...texts: (string | undefined)[]) => texts.join(' ').toLocaleLowerCase().includes(query.toLocaleLowerCase());

/**
 * A kind's team entries: the catalogue's, and what syncs here that the catalogue did not list (it is unreadable, or
 * not read yet), so what this DSH has is never missing from its page.
 */
function teamEntries(catalog: PanelCatalogItem[] | null, kind: PanelCatalogItem['kind'], synced: Array<Pick<PanelCatalogItem, 'id' | 'name' | 'description' | 'version'> & Partial<PanelCatalogItem>>): PanelCatalogItem[] {
  const listed = (catalog ?? []).filter(item => item.kind === kind);
  return [...listed, ...synced.filter(s => !listed.some(item => item.id === s.id))
    .map(s => ({ author: '', users: 0, recommended: 0, withdrawn: false, mine: false, installed: { mode: 'latest' as const }, ...s, kind }))];
}

/** A card's mark: the entry's own icon where it has one (drawn as an image, so an SVG runs nothing), else its kind's. */
const cardTile = (icon: string | undefined, mark: 'plugin' | 'skill' | 'mcp') => icon
  ? <span className="twui-tile twui-tile-media"><img src={icon} alt="" /></span>
  : <span className="twui-tile"><Icon name={mark} size={18} /></span>;

/**
 * One team entry as a compact row-shaped card, the same for every kind: its mark, then its name with the admin's
 * recommendation and whose it is, two lines of description, and one line of what this DSH has of it, its version, who
 * shared it and how many use it; at the end the one action that matters now and a "…" menu with the rest. A kind
 * brings its own status, actions and dialogs.
 */
function TeamCard({ item, server, media, subtitle, status, primary, menu, children }: {
  item: PanelCatalogItem; server: string; media: ReactNode; subtitle: string; status?: ReactNode; primary?: ReactNode; menu: MenuAction[]; children?: ReactNode;
}) {
  const t = useT();
  return (
    <article className="twui-team-card">
      {media}
      <div className="twui-team-card-body">
        <div className="twui-team-card-title">
          <h4 className="twui-item-title" title={item.name}>{item.name}</h4>
          {item.recommended > 0 && <Badge tone="brand">{t('more.recommended', { version: item.recommended })}</Badge>}
          {item.mine && <Badge tone="brand">{t('catalog.byMe')}</Badge>}
          {item.withdrawn && <Badge tone="warning">{t('catalog.withdrawn')}</Badge>}
        </div>
        {item.description && <p className="twui-team-card-desc" title={item.description}>{item.description}</p>}
        <div className="twui-team-card-meta">
          {status}
          {subtitle !== item.description && <span title={subtitle}>{subtitle}</span>}
          {!item.mine && <span className="twui-byline">
            {item.authorPerson && <PersonAvatar id={item.authorPerson.id} name={item.authorPerson.name} image={accountImage(item.authorPerson.image, server)} size={14} />}
            {item.author || t('more.team')}
          </span>}
          <span>{t('more.users', { count: item.users })}</span>
          {item.installed?.mode === 'pinned' && <span>{t('more.pinned', { version: item.installed.version })}</span>}
        </div>
      </div>
      <div className="twui-team-card-actions">
        {primary}
        <ActionMenu label={t('catalog.more', { name: item.name })} items={menu} />
      </div>
      {children}
    </article>
  );
}

/**
 * What a member does with a team entry this DSH has or they shared, beyond installing it: following its latest version
 * again when this DSH holds an older one, holding it at this version, and withdrawing their own, which asks first.
 * Returns following apart, for a card to make its action when it has none more pressing, the menu's other choices,
 * and the dialog withdrawing opens.
 */
function useSharedActions(item: PanelCatalogItem, team: string, teamName: string, run: Run): { follow?: MenuAction; menu: MenuAction[]; dialog: ReactNode } {
  const t = useT();
  const [withdrawing, setWithdrawing] = useState(false);
  const [busy, setBusy] = useState(false);
  const behind = item.installed?.mode === 'pinned' && item.installed.version < item.version && !item.withdrawn;
  const menu: MenuAction[] = [];
  if (item.installed?.mode === 'latest' && !item.withdrawn) menu.push({ label: t('more.pin', { version: item.version }),
    onSelect: () => void run(() => api.here(team, item.id, { mode: 'pinned', version: item.version }), t('more.pinnedHere', { version: item.version })) });
  if (item.mine && !item.withdrawn) menu.push({ label: t('catalog.withdraw'), danger: true, onSelect: () => setWithdrawing(true) });
  return {
    ...behind ? { follow: { label: t('more.follow'), onSelect: () => void run(() => api.here(team, item.id, { mode: 'latest' }), t('more.following')) } } : {},
    menu,
    dialog: withdrawing && <Confirm
      title={t('catalog.withdrawTitle', { name: item.name, team: teamName })}
      description={t('catalog.withdrawBody')}
      confirmLabel={t('catalog.withdraw')}
      cancelLabel={t('common.cancel')}
      confirmDanger
      busy={busy}
      onCancel={() => setWithdrawing(false)}
      onConfirm={async () => { setBusy(true); await run(() => api.withdraw(team, item.id), result => result.message); setBusy(false); setWithdrawing(false); }}
    />,
  };
}

/**
 * Installing a preset, skill or MCP server on this DSH, following its latest version (`PUT …/installs/{id}`, the
 * server's ADR 0098), the card's action; or uninstalling it from this DSH alone, from its menu. It runs no code of its
 * own, so neither asks first.
 */
/** A menu choice as a card's one visible action. */
const actionButton = (action: MenuAction | undefined) => action && <Button size="sm" onClick={action.onSelect}>{action.label}</Button>;

function hereActions(t: Translate, item: PanelCatalogItem, team: string, run: Run): { primary?: ReactNode; menu: MenuAction[] } {
  if (item.installed) return { menu: [{ label: t('catalog.uninstall'), danger: true, onSelect: () => void run(() => api.here(team, item.id, null), t('here.removed')) }] };
  return { menu: [], primary: !item.withdrawn && <Button size="sm" icon="plus" onClick={() => run(() => api.here(team, item.id, { mode: 'latest' }), t('more.installed'))}>{t('more.install')}</Button> };
}

/** A page's grid of team entries, or why it has none. */
function TeamGrid({ id, kind, catalog, cards, query, children }: {
  id: string; kind: 'presets' | 'plugins' | 'skills' | 'mcp'; catalog: PanelCatalogItem[] | null; cards: number; query: string; children: ReactNode;
}) {
  const t = useT();
  return (
    <section className="twui-resource-list twui-resource-group" aria-labelledby={id}>
      <SectionTitle id={id} title={t(`catalog.${kind}.title`)}>{t(`catalog.${kind}.hint`)}</SectionTitle>
      {catalog === null && <Notice tone="warning">{t('more.failed')}</Notice>}
      {cards ? <div className="twui-team-grid">{children}</div>
        : catalog !== null && <p className="twui-status-line">{t(query ? 'empty.noMatch' : `catalog.${kind}.empty`)}</p>}
    </section>
  );
}

/**
 * The presets page: every preset the team shares as a card, the team assistant first, then the member's own native
 * presets. A preset on this DSH starts a session and shows its tools; one elsewhere installs here.
 */
function PresetsPage({ state, team, teamName, dsh, query, run }: { state: PanelState; team: string; teamName: string; dsh: Host; query: string; run: Run }) {
  const synced = state.presets.filter(p => p.teamId === team);
  const [catalog, act] = useCatalog(team, synced.map(p => `${p.id}:${p.version}`).sort().join(','), run);
  if (catalog === undefined) return <RowsSkeleton count={3} />;
  // The team assistant, which the catalogue leaves out since every DSH has it, leads the grid.
  const assistant = (item: PanelCatalogItem) => Number(!!synced.find(p => p.id === item.id)?.assistant);
  const cards = teamEntries(catalog, 'preset', synced).filter(item => found(query, item.name, item.description, item.author))
    .sort((a, b) => assistant(b) - assistant(a));
  return <>
    <TeamGrid id="teamwork-team-presets" kind="presets" catalog={catalog} cards={cards.length} query={query}>
      {cards.map(item => <PresetCard key={item.id} item={item} preset={synced.find(p => p.id === item.id)} state={state} dsh={dsh} team={team} teamName={teamName} run={act} />)}
    </TeamGrid>
    <LocalPresets team={team} teamName={teamName} query={query} run={act} entries={(catalog ?? []).filter(item => item.kind === 'preset' && item.mine)} />
  </>;
}

function PresetCard({ item, preset, state, dsh, team, teamName, run }: {
  item: PanelCatalogItem; preset?: PanelPreset; state: PanelState; dsh: Host; team: string; teamName: string; run: Run;
}) {
  const t = useT();
  const [details, setDetails] = useState(false);
  const blocked = preset && presetState(t, preset, state).blocked;
  // The team assistant reaches every DSH by itself, so it is neither installed, pinned nor removed here.
  const assistant = !!preset?.assistant;
  const shared = useSharedActions(item, team, teamName, run);
  const here = hereActions(t, item, team, run);
  return (
    <TeamCard item={assistant ? { ...item, description: t('assistant.body') } : item} server={state.server} subtitle={versionOf(t, item)}
      media={<span className="twui-tile twui-tile-media"><PresetAvatar avatar={item.avatar ?? preset?.avatar} name={item.name} /></span>}
      status={item.installed && (blocked ? <Badge tone="warning" dot title={blocked}>{t('preset.notReady')}</Badge> : <Badge tone="success" dot>{t('catalog.installed')}</Badge>)}
      primary={preset
        ? <Button variant={assistant ? 'primary' : undefined} size="sm" icon="plus" disabled={!!blocked} onClick={() => startSession(dsh, preset, state)}>{t(assistant ? 'assistant.ask' : 'preset.newSession')}</Button>
        : actionButton(shared.follow) || here.primary}
      // The team assistant reaches every DSH by itself, so it is neither installed, pinned nor removed here.
      menu={[
        ...preset ? [{ label: t('preset.details'), onSelect: () => setDetails(true) }] : [],
        ...assistant ? [] : [...preset && shared.follow ? [shared.follow] : [], ...shared.menu, ...here.menu],
      ]}
    >
      {!assistant && shared.dialog}
      {details && preset && <Confirm title={preset.name} cancelLabel={t('common.close')} onCancel={() => setDetails(false)} wide>
        <div className="twui-stack">
          {blocked && <Notice tone="warning">{blocked}</Notice>}
          <DefinitionList items={[
            [t('preset.tools'), preset.tools.length ? (
              <span className="twui-row" style={{ gap: 6 }}>{preset.tools.map((x) => (
                <Badge key={x.name} tone={toolText[x.state][1]} title={x.required ? t('preset.required') : t('preset.optional')}>
                  <span className="twui-mono">{x.name}</span>{x.required ? '' : ` · ${t('preset.optional')}`} · {t(toolText[x.state][0])}
                </Badge>
              ))}</span>
            ) : t('preset.noTools')],
            [t('preset.version'), t('preset.versionValue', { version: preset.version })],
          ]} />
          <p className="twui-subtle">{t('preset.toolsNote')}</p>
        </div>
      </Confirm>}
    </TeamCard>
  );
}

/** The skills page: every skill the team shares as a card, then the skills in this computer's DSH skills folder. */
function SkillsPage({ state, team, teamName, query, run }: { state: PanelState; team: string; teamName: string; query: string; run: Run }) {
  const t = useT();
  const synced = state.skills.filter(s => s.teamId === team);
  const syncedKey = synced.map(s => `${s.id}:${s.version}`).sort().join(',');
  const [catalog, act, epoch] = useCatalog(team, syncedKey, run);
  if (catalog === undefined) return <RowsSkeleton count={3} />;
  const cards = teamEntries(catalog, 'skill', synced.map(s => ({ id: s.id, name: s.name, description: s.description, version: s.version, skillName: s.skill, ...(s.icon ? { icon: s.icon } : {}) })))
    .filter(item => found(query, item.name, item.description, item.author, item.skillName));
  return <>
    <TeamGrid id="teamwork-team-skills" kind="skills" catalog={catalog} cards={cards.length} query={query}>
      {cards.map(item => <SkillCard key={item.id} item={item} server={state.server} team={team} teamName={teamName} run={act} />)}
    </TeamGrid>
    <LocalSkills team={team} teamName={teamName} query={query} run={act} refresh={`${epoch}|${syncedKey}`} entries={(catalog ?? []).filter(item => item.kind === 'skill' && item.mine)} />
  </>;
}

function SkillCard({ item, server, team, teamName, run }: { item: PanelCatalogItem; server: string; team: string; teamName: string; run: Run }) {
  const t = useT();
  const shared = useSharedActions(item, team, teamName, run);
  const here = hereActions(t, item, team, run);
  return (
    <TeamCard item={item} server={server} media={cardTile(item.icon, 'skill')} subtitle={item.skillName ? `${item.skillName} · ${versionOf(t, item)}` : versionOf(t, item)}
      status={item.installed && <Badge tone="success" dot>{t('catalog.installed')}</Badge>}
      primary={actionButton(shared.follow) || here.primary} menu={[...shared.menu, ...here.menu]}>
      {shared.dialog}
    </TeamCard>
  );
}

/**
 * The MCP servers page: every server the team shares as a card, its credentials entered here into DSH's own store and
 * never sent to the team (src/team-mcp.ts), a version that moves them held until the member confirms it; then the
 * servers on this computer, where one of the member's own is shared.
 */
function McpPage({ team, teamName, server, query, run }: { team: string; teamName: string; server: string; query: string; run: Run }) {
  const [catalog, act, epoch] = useCatalog(team, '', run);
  if (catalog === undefined) return <RowsSkeleton count={3} />;
  const cards = teamEntries(catalog, 'mcp', []).filter(item => found(query, item.name, item.description, item.author));
  return <>
    <TeamGrid id="teamwork-team-mcp" kind="mcp" catalog={catalog} cards={cards.length} query={query}>
      {cards.map(item => <McpCard key={item.id} item={item} team={team} teamName={teamName} server={server} run={act} />)}
    </TeamGrid>
    <LocalMcpServers epoch={epoch} query={query} team={team} teamName={teamName} run={act} entries={(catalog ?? []).filter(item => item.kind === 'mcp')} />
  </>;
}

/**
 * The MCP servers on this computer, each with its state: those in DSH's own MCP settings, saying how each stands in
 * the team (shared by the member, matched by server name, in the team as someone else's, or not), then those installed
 * here from a team, which appear as soon as a card installs them. A remote one of the member's own is shared through a
 * preview that takes its secrets out first; a local (stdio) one runs a command on this computer, so it is never shared.
 */
function LocalMcpServers({ epoch, query, team, teamName, run, entries }: {
  epoch: number; query: string; team: string; teamName: string; run: Run; entries: PanelCatalogItem[];
}) {
  const t = useT();
  const [items, setItems] = useState<PanelLocalMcp[] | null>();
  const [sharing, setSharing] = useState<{ server: PanelLocalMcp; target: string }>();
  useEffect(() => {
    let active = true;
    api.localMcp().then(next => { if (active) setItems(next); }, () => { if (active) setItems(null); });
    return () => { active = false; };
  }, [epoch]);
  if (items === undefined) return <RowsSkeleton count={2} />;
  const shown = (items ?? []).filter(item => found(query, item.name, item.url, item.command));
  return (
    <section className="twui-resource-list twui-resource-group" aria-labelledby="teamwork-local-mcp">
      <SectionTitle id="teamwork-local-mcp" title={t('mcpLocal.title')}>{t('mcpLocal.hint')}</SectionTitle>
      {items === null ? <Notice tone="warning">{t('mcpLocal.failed')}</Notice>
        : !shown.length ? <p className="twui-status-line">{t(query ? 'empty.noMatch' : 'mcpLocal.empty')}</p>
        : <LocalTable label={t('mcpLocal.title')}>{shown.map(local => {
          const named = entries.filter(item => item.serverName === serverName(local.name));
          const mine = named.find(item => item.mine);
          const standing = localStanding(t, mine);
          const remote = local.transport === 'streamable-http';
          const shareable = remote && !local.team && (mine || !named.length);
          return <TableRow key={`${local.team ?? ''}/${local.name}`} icon="mcp" title={local.name}
            detail={<span title={remote ? local.url : local.command}>{remote ? local.url : local.command}</span>}
            status={<>
              <Badge tone={mcpLocalTone[local.state]} dot>{t(`mcpLocal.state.${local.state}`)}</Badge>
              {local.team ? <Badge tone="brand">{t('catalog.fromTeam')}</Badge>
                : !remote ? <Badge>{t('mcpLocal.stdio')}</Badge> : shareable ? standing.badge : <Badge tone="success">{t('plugins.inTeam')}</Badge>}
            </>}
            actions={shareable && <Button size="sm" icon="plus" onClick={() => setSharing({ server: local, target: mine && !mine.withdrawn ? mine.id : '' })}>{standing.action}</Button>} />;
        })}</LocalTable>}
      {sharing && <McpSharePreview key={sharing.server.name} server={sharing.server} target={sharing.target} team={team} teamName={teamName} run={run} onClose={() => setSharing(undefined)} />}
    </section>
  );
}

const mcpLocalTone: Record<PanelLocalMcp['state'], 'success' | 'warning' | 'danger' | 'neutral'> = {
  connected: 'success', connecting: 'neutral', 'waiting-credentials': 'warning', disabled: 'neutral', failed: 'danger', closed: 'neutral',
};

function McpCard({ item, team, teamName, server, run }: { item: PanelCatalogItem; team: string; teamName: string; server: string; run: Run }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const state = item.mcp;
  const missing = state?.credentials.filter(c => !c.configured).length ?? 0;
  const shared = useSharedActions(item, team, teamName, run);
  const here = hereActions(t, item, team, run);
  // Credentials are the action while they are wanted (missing, or a held version to confirm), else a menu choice.
  const credentials: MenuAction | undefined = item.installed && (state?.held || !!state?.credentials.length) ? { label: t('mcp.credentials'), onSelect: () => setOpen(true) } : undefined;
  const pressing = credentials && (state?.held || missing > 0);
  return (
    <TeamCard item={item} server={server} media={cardTile(item.icon, 'mcp')} subtitle={versionOf(t, item)}
      status={item.installed && (state?.held ? <Badge tone="warning" dot>{t('mcp.held')}</Badge>
        : missing ? <Badge tone="warning" dot>{t('mcp.missing', { count: missing })}</Badge>
        : state?.registered ? <Badge tone="success" dot>{t('mcp.ready')}</Badge> : <Badge>{t('mcp.waiting')}</Badge>)}
      primary={pressing ? actionButton(credentials) : actionButton(shared.follow) || here.primary}
      menu={[...!pressing && credentials ? [credentials] : [], ...pressing && shared.follow ? [shared.follow] : [], ...shared.menu, ...here.menu]}
    >
      {shared.dialog}
      {open && state && <Confirm title={t('mcp.credentialsTitle', { name: item.name })} cancelLabel={t('common.close')} onCancel={() => setOpen(false)} wide>
        <div className="twui-stack">
          {state.held && (
            <Notice tone="warning">
              {t('mcp.heldBody', { from: state.held.from, to: state.held.to })}{' '}
              <Button size="sm" onClick={() => run(() => api.confirmMcp(team, item.id), t('mcp.confirmed'))}>{t('mcp.confirm')}</Button>
            </Notice>
          )}
          {state.credentials.map(c => (
            <form key={c.ref} className="twui-stack" style={{ gap: 6 }} onSubmit={e => {
              e.preventDefault();
              const value = values[c.ref] ?? '';
              if (!value) return;
              // The value leaves the field once it is stored; nothing here shows it again.
              void run(() => api.credential(team, item.id, c.ref, value), t('mcp.saved')).then(() => setValues(v => ({ ...v, [c.ref]: '' })));
            }}>
              {/* The reference shows beside its label only when it says something the label does not. */}
              <span className="twui-subtle" title={c.help || undefined}>
                {c.label}{c.label.toLowerCase() !== c.ref.toLowerCase() && <> <span className="twui-mono">{c.ref}</span></>} · {t(c.configured ? 'mcp.set' : 'mcp.unset')}
              </span>
              {!!c.use.length && <span className="twui-subtle">{t('mcp.sentAs', { header: c.use.map(h => h.replaceAll('{value}', t('mcp.yourValue'))).join('; ') })}</span>}
              <div className="twui-row" style={{ flexWrap: 'nowrap' }}>
                <Input style={{ flex: 1, minWidth: 0 }} type="password" autoComplete="off" aria-label={c.label} placeholder={c.help || c.label} value={values[c.ref] ?? ''} onChange={e => setValues(v => ({ ...v, [c.ref]: e.target.value }))} />
                <Button size="sm" type="submit" disabled={!values[c.ref]}>{t('mcp.save')}</Button>
                {c.configured && <Button size="sm" variant="ghost" type="button" onClick={() => run(() => api.credential(team, item.id, c.ref, ''), t('mcp.deleted'))}>{t('mcp.delete')}</Button>}
              </div>
            </form>
          ))}
        </div>
      </Confirm>}
    </TeamCard>
  );
}

/** How a local preset or skill stands against the member's own team entry of it, and the share action that fits. */
function localStanding(t: Translate, entry: PanelCatalogItem | undefined) {
  return {
    badge: entry ? <Badge tone={entry.withdrawn ? 'warning' : 'success'}>{t(entry.withdrawn ? 'catalog.withdrawn' : 'catalog.shared', { version: entry.version })}</Badge> : <Badge>{t('catalog.unshared')}</Badge>,
    action: t(!entry ? 'catalog.upload' : entry.withdrawn ? 'catalog.reshare' : 'catalog.update'),
  };
}

/**
 * The plugins page: every plugin the team shares, the member's own included, as cards marked with what this DSH has
 * installed; then every plugin in this DSH profile as a row, saying whether it is in the team. A card is a team entry:
 * installing records it on this DSH and installs the pinned version once the member confirms running its code. A row
 * is a local bundle: turned on or off, shared, updated in the team or uninstalled from the profile.
 */
function PluginsPage({ team, teamName, server, plugins, query, run }: {
  team: string; teamName: string; server: string; plugins: PanelPlugin[]; query: string; run: Run;
}) {
  const t = useT();
  const [locals, setLocals] = useState<PanelLocalPlugin[] | null>();
  const synced = plugins.map(p => `${p.id}:${p.state}:${p.localVersion ?? ''}`).sort().join(',');
  const [catalog, act, epoch] = useCatalog(team, synced, run);
  useEffect(() => {
    let active = true;
    api.localPlugins().then(next => { if (active) setLocals(next); }, () => { if (active) setLocals(null); });
    return () => { active = false; };
  }, [synced, epoch]);
  if (catalog === undefined || locals === undefined) return <RowsSkeleton count={3} />;
  const cards = teamEntries(catalog, 'plugin', []).filter(item => found(query, item.name, item.description, item.author, item.package));
  const rows = (locals ?? []).filter(local => found(query, local.title, local.description, local.name));
  // A local bundle's team entry: the member's own when they shared that package, else anyone's.
  const entryOf = (name: string) => {
    const entries = (catalog ?? []).filter(item => item.package === name);
    return entries.find(item => item.mine) ?? entries[0];
  };
  return <>
    <TeamGrid id="teamwork-team-plugins" kind="plugins" catalog={catalog} cards={cards.length} query={query}>
      {cards.map(item => <PluginCard key={item.id} item={item} local={locals?.find(l => l.name === item.package)} team={team} teamName={teamName} server={server} run={act} />)}
    </TeamGrid>
    <section className="twui-resource-list twui-resource-group" aria-labelledby="teamwork-local-plugins">
      <SectionTitle id="teamwork-local-plugins" title={t('plugins.local.title')}>{t('plugins.local.hint')}</SectionTitle>
      {locals === null ? <Notice tone="warning">{t('local.failed')}</Notice>
        : !rows.length ? <p className="twui-status-line">{t(query ? 'empty.noMatch' : 'plugins.local.empty')}</p>
        : <LocalTable label={t('plugins.local.title')}>{rows.map(local => {
          const item = entryOf(local.name);
          return <LocalPluginRow key={local.name} local={local} item={item} state={item && plugins.find(p => p.id === item.id)}
            team={team} teamName={teamName} run={act} />;
        })}</LocalTable>}
    </section>
  </>;
}

/** Uninstalls a plugin's package from this DSH profile, and a team entry's install record with it, once confirmed. */
function UninstallPlugin({ name, version, item, team, run, onDone }: {
  name: string; version: string; item?: PanelCatalogItem; team: string; run: Run; onDone(): void;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  return <Confirm
    title={t('plugins.uninstallTitle', { spec: `${name}@${version}` })}
    description={t('plugins.uninstallBody')}
    confirmLabel={t('catalog.uninstall')}
    cancelLabel={t('common.cancel')}
    confirmDanger
    busy={busy}
    onCancel={onDone}
    onConfirm={async () => { setBusy(true); await run(() => api.uninstallPlugin(item ? team : null, item?.id ?? null, name), result => result.message); setBusy(false); onDone(); }}
  />;
}

/** One team plugin: whether this DSH has it (on or off is the local row's), and installing, replacing or uninstalling it. */
function PluginCard({ item, local, team, teamName, server, run }: {
  item: PanelCatalogItem; local?: PanelLocalPlugin; team: string; teamName: string; server: string; run: Run;
}) {
  const t = useT();
  const [step, setStep] = useState<'install' | 'replace' | 'uninstall' | null>(null);
  const [busy, setBusy] = useState(false);
  const name = item.package ?? '';
  // This profile has another version of the package: one package is one bundle in DSH, so the team's replaces it.
  // The author's own differing version is their work in progress, which their local row offers to share instead.
  const replaceable = !!local && !!item.packageVersion && local.version !== item.packageVersion && !item.withdrawn && !item.mine;
  const spec = `${name}@${item.packageVersion ?? ''}`;
  const shared = useSharedActions(item, team, teamName, run);
  const confirm = async (action: () => Promise<{ message: string }>) => {
    setBusy(true);
    await run(action, result => result.message.split('\n')[0]);
    setBusy(false);
    setStep(null);
  };
  return (
    <TeamCard item={item} server={server} media={cardTile(item.icon, 'plugin')} subtitle={spec}
      status={local
        ? item.packageVersion && local.version !== item.packageVersion
          ? <Badge tone="warning" dot>{t('plugins.localVersion', { version: local.version })}</Badge>
          : <Badge tone="success" dot>{t('catalog.installed')}</Badge>
        : item.installed && <Badge tone="warning" dot>{t('plugins.added')}</Badge>}
      primary={!local && !item.withdrawn ? <Button size="sm" icon="plus" onClick={() => setStep('install')}>{t('more.install')}</Button>
        : replaceable ? <Button size="sm" onClick={() => setStep('replace')}>{t('plugins.replace')}</Button>
        : actionButton(shared.follow)}
      menu={[
        ...(!local || replaceable) && shared.follow ? [shared.follow] : [],
        ...shared.menu,
        ...local || item.installed ? [{ label: t('catalog.uninstall'), danger: true, onSelect: () => setStep('uninstall') }] : [],
      ]}
    >
      {shared.dialog}
      {step === 'install' && <Confirm
        title={t('plugin.confirmTitle', { spec })}
        description={t('plugin.confirmBody')}
        confirmLabel={t('plugin.confirm')}
        cancelLabel={t('common.cancel')}
        busy={busy}
        onCancel={() => setStep(null)}
        onConfirm={() => confirm(async () => {
          // Recorded first, so the sync it runs brings the pinned version this install takes.
          if (!item.installed) await api.here(team, item.id, { mode: 'latest' });
          return api.install(item.id, item.packageVersion ?? '');
        })}
      />}
      {step === 'replace' && <Confirm
        title={t('plugins.replaceTitle', { team: item.packageVersion ?? '', local: local?.version ?? '' })}
        description={t('plugins.replaceBody', { spec: `${name}@${local?.version ?? ''}` })}
        confirmLabel={t('plugins.replace')}
        cancelLabel={t('common.cancel')}
        confirmDanger
        busy={busy}
        onCancel={() => setStep(null)}
        onConfirm={() => confirm(async () => {
          if (!item.installed) await api.here(team, item.id, { mode: 'latest' });
          return api.replacePlugin(item.id, item.packageVersion ?? '');
        })}
      />}
      {step === 'uninstall' && <UninstallPlugin name={name} version={local?.version ?? item.packageVersion ?? ''} item={item} team={team} run={run} onDone={() => setStep(null)} />}
    </TeamCard>
  );
}

/**
 * One plugin in this DSH profile: whether it is in the team, and sharing it, sharing a newer version (or a withdrawn
 * one again) over the member's own entry, or uninstalling it. A bundle installed from Teamwork's archives, or one
 * someone else shared, is never offered for sharing.
 */
function LocalPluginRow({ local, item, state, team, teamName, run }: {
  local: PanelLocalPlugin; item?: PanelCatalogItem; state?: PanelPlugin; team: string; teamName: string; run: Run;
}) {
  const t = useT();
  const [step, setStep] = useState<'uninstall' | 'share' | null>(null);
  const [toggling, setToggling] = useState(false);
  const shareable = !local.fromTeamwork && (!item || item.mine);
  // Only a newer local version is offered as the entry's next one; an older one is the member's to update locally.
  const newer = !!item && local.version.localeCompare(item.packageVersion ?? '', undefined, { numeric: true }) > 0;
  const offer = !shareable ? null : !item ? 'catalog.upload' : item.withdrawn ? 'catalog.reshare' : newer ? 'catalog.update' : null;
  return (
    <TableRow
      {...ownIcon(local.icon, 'plugin')}
      title={local.title}
      description={local.description || undefined}
      detail={`${local.name}@${local.version}`}
      status={<>
        {item?.mine ? <Badge tone={item.withdrawn ? 'warning' : 'success'}>{t(item.withdrawn ? 'catalog.withdrawn' : 'catalog.shared', { version: item.version })}</Badge>
          : item ? <Badge>{t('plugins.inTeam')}</Badge>
          : local.fromTeamwork ? <Badge>{t('local.fromTeamwork')}</Badge>
          : <Badge>{t('catalog.unshared')}</Badge>}
        {state?.state === 'failed' && <Badge tone={pluginText.failed[1]}>{t(pluginText.failed[0])}</Badge>}
        {offer && !local.shareable && <Badge tone="warning">{t('local.unavailable')}</Badge>}
      </>}
      actions={!step && <>
        {offer && <Button size="sm" icon="plus" disabled={!local.shareable} onClick={() => setStep('share')}>{t(offer)}</Button>}
        <Button variant="ghost" size="sm" onClick={() => setStep('uninstall')}>{t('catalog.uninstall')}</Button>
        <Switch checked={local.enabled} label={t('plugins.enabled', { name: local.title })} disabled={toggling}
          onChange={enabled => { setToggling(true); void run(() => api.setPluginEnabled(local.name, enabled), result => result.message).finally(() => setToggling(false)); }} />
      </>}
    >
      {step === 'uninstall' && <UninstallPlugin name={local.name} version={local.version} item={item} team={team} run={run} onDone={() => setStep(null)} />}
      {step === 'share' && <SharePlugin local={local} target={item?.id} team={team} teamName={teamName} run={run} onDone={() => setStep(null)} />}
    </TableRow>
  );
}

/**
 * User-authored native presets with the same row, preview and confirmation pattern as local plugins, each saying
 * whether the member shared it (their own team preset of its name) and offering to share, update or share it again.
 */
function LocalPresets({ team, teamName, query, run, entries }: { team: string; teamName: string; query: string; run: Run; entries: PanelCatalogItem[] }) {
  const t = useT();
  const [items, setItems] = useState<PanelLocalPreset[] | null>();
  useEffect(() => {
    let active = true;
    api.localPresets().then(next => { if (active) setItems(next); }, () => { if (active) setItems(null); });
    return () => { active = false; };
  }, []);
  if (items === undefined) return <RowsSkeleton count={2} />;
  if (items === null) return <Notice tone="warning">{t('localPreset.failed')}</Notice>;
  const shown = items.filter(item => `${item.name} ${item.id} ${item.description}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  return (
    <section className="twui-resource-list twui-resource-group" aria-labelledby="teamwork-local-presets">
      <SectionTitle id="teamwork-local-presets" title={t('localPreset.title')}>{t('localPreset.hint')}</SectionTitle>
      {!shown.length
        ? <p className="twui-status-line">{t(query ? 'empty.noMatch' : 'localPreset.empty')}</p>
        : <LocalTable label={t('localPreset.title')}>{shown.map(preset => <LocalPresetItem key={preset.id} preset={preset} entry={entries.find(item => item.name === preset.name)} team={team} teamName={teamName} run={run} />)}</LocalTable>}
    </section>
  );
}

function LocalPresetItem({ preset, entry, team, teamName, run }: { preset: PanelLocalPreset; entry?: PanelCatalogItem; team: string; teamName: string; run: Run }) {
  const t = useT();
  const standing = localStanding(t, entry);
  const [preview, setPreview] = useState<PanelPresetPreview>();
  const [target, setTarget] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!preview) return;
    const id = preview.previewId;
    return () => { void api.discardPresetShare(id).catch(() => { /* The host bounds and disposes abandoned previews. */ }); };
  }, [preview?.previewId]);
  const chooseTarget = (id: string) => {
    const next = preview?.targets.find(item => item.id === id);
    setTarget(id);
    setName(next?.name ?? preview?.config.name ?? preset.name);
    setDescription(next?.description ?? String(preview?.config.data.description ?? preset.description));
  };
  return (
    <TableRow
      media={<PresetAvatar name={preset.name} />}
      title={preset.name}
      description={preset.description || undefined}
      detail={preset.id}
      status={<>
        {standing.badge}
        {!preset.shareable && <Badge tone="warning">{t('localPreset.unavailable')}</Badge>}
      </>}
      actions={!preview && <>
        <Button size="sm" icon="plus" busy={busy} disabled={!preset.shareable} onClick={() => {
          setBusy(true);
          void run(async () => {
            const next = await api.preparePresetShare(team, preset.id);
            setPreview(next); setTarget(next.targetId); setName(next.config.name); setDescription(String(next.config.data.description ?? ''));
          }).finally(() => setBusy(false));
        }}>{standing.action}</Button>
      </>}
    >
      {preset.problem && !preview && <Notice tone="warning">{preset.problem}</Notice>}
      {preview && <>
        <Confirm
          title={t('presetShare.previewTitle', { name: preview.config.name, team: teamName })}
          description={t('presetShare.previewBody')}
          confirmLabel={t('share.confirm')}
          cancelLabel={t('common.cancel')}
          busy={busy}
          onCancel={() => setPreview(undefined)}
          onConfirm={() => {
            setBusy(true);
            void run(async () => {
              const selected = preview.targets.find(item => item.id === target);
              const result = await api.sharePreset({
                previewId: preview.previewId, teamId: team, name: name.trim(), description,
                ...(selected ? { configId: selected.id, baseVersion: selected.version } : { baseVersion: 0 }),
              });
              setPreview(undefined);
              return result;
            }, result => t(!result.synced ? 'share.publishedNotSynced' : target ? 'share.updatedSynced' : 'share.publishedSynced', { version: result.configVersion })).finally(() => setBusy(false));
          }}
        >
          <div className="twui-stack">
            <DefinitionList items={[
              [t('share.target'), <Select key="target" label={t('share.target')} value={target} onChange={chooseTarget} options={[
                { value: '', label: t('share.new') },
                ...preview.targets.map(item => ({ value: item.id, label: `${item.name} · v${item.version}` })),
              ]} />],
              [t('share.name'), <Input key="name" aria-label={t('share.name')} value={name} maxLength={120} disabled={!!target} onChange={event => setName(event.target.value)} />],
              [t('share.description'), <Input key="description" aria-label={t('share.description')} value={description} maxLength={1000} onChange={event => setDescription(event.target.value)} />],
            ]} />
            <Disclosure title={t('presetShare.prompt')} defaultOpen>
              <pre className="twui-mono twui-subtle" style={{ margin: 0, maxHeight: 180, overflow: 'auto', whiteSpace: 'pre-wrap' }}>{String(preview.config.data.systemPrompt ?? '')}</pre>
            </Disclosure>
          </div>
        </Confirm>
      </>}
    </TableRow>
  );
}

/**
 * The skills on this computer: those in its DSH skills folder, each shared with the team in the member's name by its
 * folder's name (packed and checked here, shown in full, and uploaded only on confirmation; sharing installs it
 * nowhere), then those installed here from a team, which appear as soon as a card installs them. The list is read
 * again after every action on the page (`refresh`) and every sync.
 */
function LocalSkills({ team, teamName, query, run, entries, refresh }: { team: string; teamName: string; query: string; run: Run; entries: PanelCatalogItem[]; refresh: string }) {
  const t = useT();
  const [items, setItems] = useState<PanelLocalSkill[] | null>();
  useEffect(() => {
    let active = true;
    api.localSkills().then(next => { if (active) setItems(next); }, () => { if (active) setItems(null); });
    return () => { active = false; };
  }, [refresh]);
  if (items === undefined) return <RowsSkeleton count={2} />;
  if (items === null) return <Notice tone="warning">{t('skillShare.failed')}</Notice>;
  const shown = items.filter(item => `${item.name} ${item.id} ${item.description}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  return (
    <section className="twui-resource-list twui-resource-group" aria-labelledby="teamwork-local-skills">
      <SectionTitle id="teamwork-local-skills" title={t('skillShare.title')}>{t('skillShare.hint')}</SectionTitle>
      {!shown.length
        ? <p className="twui-status-line">{t(query ? 'empty.noMatch' : 'skillShare.empty')}</p>
        : <LocalTable label={t('skillShare.title')}>{shown.map(skill => <LocalSkillItem key={skill.id} skill={skill} entry={skill.team ? undefined : entries.find(item => item.skillName === skill.name)} team={team} teamName={teamName} run={run} />)}</LocalTable>}
    </section>
  );
}

function LocalSkillItem({ skill, entry, team, teamName, run }: { skill: PanelLocalSkill; entry?: PanelCatalogItem; team: string; teamName: string; run: Run }) {
  const t = useT();
  const standing = localStanding(t, entry);
  const [preview, setPreview] = useState<PanelSkillPreview>();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!preview) return;
    const id = preview.previewId;
    return () => { void api.discardSkillShare(id).catch(() => { /* The host bounds abandoned previews. */ }); };
  }, [preview?.previewId]);
  // Sharing asks nothing: the member's own entry of this skill's name, if any, takes the next version under its name.
  const target = preview?.targets.find(item => item.id === preview.targetId);
  return (
    <TableRow
      icon="skill"
      title={skill.name}
      description={skill.description || undefined}
      detail={skill.team ? undefined : skill.id}
      status={skill.team ? <Badge tone="brand">{t('catalog.fromTeam')}</Badge> : <>
        {standing.badge}
        {!skill.shareable && <Badge tone="warning">{t('skillShare.unavailable')}</Badge>}
      </>}
      actions={!preview && !skill.team && <Button size="sm" icon="plus" busy={busy} disabled={!skill.shareable} onClick={() => {
        setBusy(true);
        void run(async () => {
          const next = await api.prepareSkillShare(team, skill.id);
          setPreview(next);
        }).finally(() => setBusy(false));
      }}>{standing.action}</Button>}
    >
      {skill.problem && !preview && <Notice tone="warning">{skill.problem}</Notice>}
      {preview && <Confirm
        title={target ? t('share.updateTitle', { name: target.name, version: target.version + 1, team: teamName }) : t('skillShare.previewTitle', { name: preview.skillName, team: teamName })}
        description={t('skillShare.previewBody')}
        confirmLabel={t(target ? 'catalog.update' : 'share.confirm')}
        cancelLabel={t('common.cancel')}
        busy={busy}
        onCancel={() => setPreview(undefined)}
        onConfirm={() => {
          setBusy(true);
          void run(async () => {
            const result = await api.shareSkill({ previewId: preview.previewId, teamId: team, name: target?.name ?? preview.skillName,
              ...(target ? { configId: target.id, baseVersion: target.version } : { baseVersion: 0 }) });
            setPreview(undefined);
            return result;
          }, result => t(!result.synced ? 'share.publishedNotSynced' : target ? 'share.updatedSynced' : 'share.publishedSynced', { version: result.configVersion })).finally(() => setBusy(false));
        }}
      >
        <div className="twui-stack">
          {preview.description && <p className="twui-share-summary" title={preview.description}>{preview.description}</p>}
          <Disclosure title={t('skillShare.files', { count: preview.files.length })}>
            <pre className="twui-mono twui-subtle" style={{ margin: 0, maxHeight: 180, overflow: 'auto' }}>{preview.files.join('\n')}</pre>
          </Disclosure>
        </div>
      </Confirm>}
    </TableRow>
  );
}

/**
 * Shares a remote MCP server from this DSH's own settings with the team in the member's name, asking only for a
 * confirmation: a new entry, or the next version of the member's own the row chose (`target`), whose name,
 * description and credential labels carry over. Its headers become `${credential:REF}` references, every literal secret
 * taken out here before anything is sent; each member who installs it enters their own credentials on their own
 * computer, and the sharer's, taken out here, are kept as this DSH's own once it is shared.
 */
function McpSharePreview({ server, target: chosen, team, teamName, run, onClose }: {
  server: PanelLocalMcp; target: string; team: string; teamName: string; run: Run; onClose(): void;
}) {
  const t = useT();
  const [{ headers, removed, values }] = useState(() => withoutSecrets(server.headers));
  // The member's own entry this updates, once read; until then, and if it is gone, a new one.
  const [target, setTarget] = useState<PanelMcpTarget>();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (chosen) void api.mcpTargets(team).then(next => setTarget(next.find(item => item.id === chosen)), () => {});
  }, []);
  const credentials = credentialsFor(headers, target?.data.credentials);
  const name = target?.name ?? serverName(server.name);
  return (
    <Confirm
      title={target ? t('share.updateTitle', { name, version: target.version + 1, team: teamName }) : t('mcpShare.previewTitle', { name, team: teamName })}
      description={t('mcpShare.previewBody')}
      confirmLabel={t(target ? 'catalog.update' : 'share.confirm')}
      cancelLabel={t('common.cancel')}
      busy={busy}
      onCancel={onClose}
      onConfirm={() => {
        setBusy(true);
        void run(async () => {
          const result = await api.shareMcp({ teamId: team, name, data: {
            serverName: serverName(server.name), transport: 'streamable-http', url: server.url, headers, credentials, description: target?.description ?? '',
          }, ...(target ? { configId: target.id, baseVersion: target.version } : { baseVersion: 0 }) });
          // Each value the template now names is stored for it here, where it is installed; a failure leaves the card
          // asking for it, as before.
          let kept = 0;
          if (result.synced) for (const c of credentials) {
            const value = values[c.ref];
            if (value) kept += await api.credential(team, result.configId, c.ref, value).then(() => 1, () => 0);
          }
          onClose();
          return { ...result, kept };
        }, result => [
          t(!result.synced ? 'share.publishedNotSynced' : target ? 'share.updatedSynced' : 'share.publishedSynced', { version: result.configVersion }),
          ...result.kept ? [t('mcpShare.keptCredentials', { count: result.kept })] : [],
        ].join(' ')).finally(() => setBusy(false));
      }}
    >
      <div className="twui-stack">
        <p className="twui-mono twui-subtle" style={{ margin: 0, overflowWrap: 'anywhere' }}>{server.url}</p>
        {removed > 0 && <Notice tone="accent">{t('mcpShare.secretsRemoved', { count: removed, names: credentials.map(c => c.label).join(', ') })}</Notice>}
      </div>
    </Confirm>
  );
}

/** Plugins installed in this profile, offered for sharing without entering an assistant session. */
/** Pack and check one local version, then publish it as new or as the next version of the member's own entry once they confirm. */
function SharePlugin({ local: plugin, target: chosen, team, teamName, run, onDone }: {
  local: PanelLocalPlugin; target?: string; team: string; teamName: string; run: Run; onDone(): void;
}) {
  const t = useT();
  const [preview, setPreview] = useState<PanelSharePreview>();
  // Sharing asks nothing: the row chose the member's own entry it updates, or none, and its name and description
  // carry over; a new entry takes the package's.
  const [target, setTarget] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!preview) return;
    const id = preview.previewId;
    return () => { void api.discardShare(id).catch(() => { /* The host bounds and disposes abandoned previews. */ }); };
  }, [preview?.previewId]);
  useEffect(() => {
    let active = true;
    setBusy(true);
    void run(async () => {
      const next = await api.prepareShare(team, plugin.name, plugin.version);
      if (!active) { void api.discardShare(next.previewId).catch(() => {}); return; }
      const id = chosen && next.targets.some(item => item.id === chosen) ? chosen : next.targetId;
      setPreview(next); setTarget(id);
    }).then(ok => { if (active) { setBusy(false); if (!ok) onDone(); } });
    return () => { active = false; };
  }, []);
  if (!preview) return <RowsSkeleton count={1} />;
  const selected = preview.targets.find(item => item.id === target);
  return (
    <Confirm
      title={selected ? t('share.updateTitle', { name: selected.name, version: selected.version + 1, team: teamName }) : t('share.previewTitle', { spec: `${preview.package}@${preview.version}`, team: teamName })}
      description={t('share.previewBody')}
      confirmLabel={t(selected ? 'catalog.update' : 'share.confirm')}
      cancelLabel={t('common.cancel')}
      busy={busy}
      onCancel={() => { setPreview(undefined); onDone(); }}
      onConfirm={() => {
        setBusy(true);
        void run(async () => {
          const result = await api.sharePlugin({
            previewId: preview.previewId, teamId: team, name: selected?.name ?? preview.name, description: selected?.description || preview.description,
            ...(selected ? { configId: selected.id, baseVersion: selected.version } : { baseVersion: 0 }),
          });
          setPreview(undefined);
          onDone();
          return result;
        }, result => t(!result.synced ? 'share.publishedNotSynced' : target ? 'share.updatedSynced' : 'share.publishedSynced', { version: result.configVersion })).finally(() => setBusy(false));
      }}
    >
      <div className="twui-stack">
        {(selected?.description || preview.description) && <p className="twui-share-summary" title={selected?.description || preview.description}>{selected?.description || preview.description}</p>}
        <Disclosure title={t('share.files', { count: preview.files.length, size: (preview.size / 1048576).toFixed(2) })}>
          <p className="twui-mono twui-subtle" style={{ margin: '0 0 6px', overflowWrap: 'anywhere' }}>SHA-256 {preview.sha256}</p>
          <pre className="twui-mono twui-subtle" style={{ margin: 0, maxHeight: 180, overflow: 'auto', whiteSpace: 'pre-wrap' }}>{preview.files.join('\n')}</pre>
        </Disclosure>
      </div>
    </Confirm>
  );
}

/* ── Loading ─────────────────────────────────────────────────────────────── */

function UsageSkeleton() {
  return <div className="twui-stack" aria-busy="true">
    <div className="twui-loading-totals">{[0, 1, 2, 3].map(i => <Card key={i}><Skeleton width="55%" height={12} /><div style={{ paddingTop: 12 }}><Skeleton width="70%" height={28} /></div></Card>)}</div>
    <Card><Skeleton width="25%" height={14} /><div className="twui-loading-chart" aria-hidden="true">{[35, 60, 45, 80, 55, 95, 65, 80].map((h, i) => <Skeleton key={i} width="9%" height={h} />)}</div></Card>
  </div>;
}

function AccountIdentitySkeleton() {
  return <div className="twui-account-identity twui-account-profile" aria-hidden="true">
    <Skeleton width={40} height={40} />
    <div className="twui-account-profile-copy"><Skeleton width={100} height={18} /><Skeleton width="65%" height={14} /><Skeleton width="35%" height={12} /></div>
    <Skeleton width={120} height={24} />
  </div>;
}

/** Match the actual settings sections, not the resource list shown in the main panel. */
function SettingsSkeleton({ section, onSection }: { section: Section; onSection(section: Section): void }) {
  const t = useT();
  const rows = (count: number) => <Card><div className="twui-stack" style={{ gap: 20 }}>
    {Array.from({ length: count }, (_, index) => <div key={index} className="twui-setting-skeleton-row">
      <Skeleton width={32} height={32} />
      <div className="twui-stack" style={{ gap: 6 }}><Skeleton width="55%" height={14} /><Skeleton width="80%" height={12} /></div>
      <Skeleton width={60} height={28} />
    </div>)}
  </div></Card>;
  return <div className="twui-settings-loading" role="status" aria-label={t('settings.loading')} aria-busy="true">
    <Tabs<Section> label={t('settings.sections')} value={section} onChange={onSection} items={[
      { id: 'account', label: t('settings.account') },
      { id: 'devices', label: t('settings.devices') },
          { id: 'sidebar', label: t('sidebar.title') },
    ]} />
    <div className="twui-account-page" aria-hidden="true">
      {section === 'account' ? <>
        <section className="twui-account"><PageHeader title={t('account.title')} /><AccountIdentitySkeleton /></section>
        <DetailSection title={t('nav.teams')}>{rows(2)}</DetailSection>
        <DetailSection title={t('syncCard.title')}>{rows(1)}</DetailSection>
        <div className="twui-sign-out"><div className="twui-sign-out-actions"><Skeleton width={100} height={34} /></div></div>
      </> : section === 'sidebar' ? <DetailSection title={t('sidebar.title')}>{rows(3)}</DetailSection> : <>
        <PageHeader title={t('phones.title')} description={t('phones.body')} />
        <DetailSection title={t('phones.paired')}>{rows(2)}</DetailSection>
        <DetailSection title={t('phones.security')}>{rows(1)}</DetailSection>
      </>}
    </div>
  </div>;
}


/* ── Phones ──────────────────────────────────────────────────────────────── */

const relayText: Record<Exclude<PanelState['relay'], 'connected'>, [PanelMessage, PanelMessage]> = {
  off: ['relay.offTitle', 'relay.offBody'],
  connecting: ['relay.connectingTitle', 'relay.connectingBody'],
  refused: ['relay.refusedTitle', 'relay.refusedBody'],
};

/** A paired device's kind, as it said when it paired; one paired before devices said shows none. */
// As the web platform's device list: a phone app is a phone, a browser the computer it runs on.
const deviceIcon = (device: PanelPhone) => (device.deviceKind === 'web' ? 'laptop' : 'smartphone');
/** A device's kind, then the rest; a device named after its kind (the default name) says it once, in its title. */
const deviceLine = (t: Translate, device: PanelPhone, rest: string) => {
  const kind = device.deviceKind ? t(`devices.kind.${device.deviceKind}`) : undefined;
  return kind && kind !== device.deviceName ? `${kind} · ${rest}` : rest;
};
const shortTime = (t: Translate, iso: string) => new Date(iso).toLocaleString(t.locale, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

/**
 * The owner's native Web switch (`src/web-relay.ts`, platform ADR 0064): off by default. On, My DSH on the web and the
 * phone's computer switcher open this DSH's whole Web interface for the account signed in here, through the platform.
 * Turning it on asks first; a device PIN or a DSH with no Web server keeps it from working, and says so.
 */
function NativeWeb({ state, busy, perform }: {
  state: NonNullable<PanelState['nativeWeb']>;
  busy?: string;
  perform(key: string, action: () => Promise<unknown>, done?: string): Promise<unknown>;
}) {
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  const { enabled, blocked, active } = state;
  const set = (on: boolean) => void perform('native-web', async () => { await api.setNativeWeb(on); setConfirming(false); }, t(on ? 'phones.webTurnedOn' : 'phones.webTurnedOff'));
  const disconnect = () => void perform('native-web-disconnect', () => api.disconnectNativeWeb(), t('phones.webDisconnected'));
  // Who is using it, as far as this computer can tell: tunnels open now, or when one last moved.
  const use = active.tunnels > 0 ? t('phones.webInUse', { count: active.tunnels })
    : active.lastActivity ? t('phones.webLastUsed', { time: shortTime(t, active.lastActivity) }) : undefined;
  return (
    <SettingRow
      title={t('phones.webTitle')}
      description={blocked ? t(blocked === 'workspace' ? 'phones.webBlockedWorkspace' : blocked === 'pin' ? 'phones.webBlockedPin' : 'phones.webBlockedWeb') : enabled && use ? `${t('phones.webHint')} ${use}` : t('phones.webHint')}
      below={confirming && <Confirm title={t('phones.webEnableTitle')} description={t('phones.webEnableBody')} confirmLabel={t('phones.webEnable')} cancelLabel={t('common.cancel')}
          busy={busy === 'native-web'} onConfirm={() => set(true)} onCancel={() => setConfirming(false)} />}
      >
      {enabled && <Button size="sm" disabled={!!busy} busy={busy === 'native-web-disconnect'} onClick={disconnect}>{t('phones.webDisconnect')}</Button>}
      {/* On asks first, so the switch stays off until that is confirmed; off takes effect at once. */}
      <Switch checked={enabled} label={t('phones.webTitle')} disabled={!!busy || confirming || (!enabled && !!blocked)}
        onChange={on => { if (on) setConfirming(true); else set(false); }} />
    </SettingRow>
  );
}

/**
 * The personal desktop's own PIN for its paired devices (`src/pin-lock.ts`): off by default, set here with the
 * computer's own authority, so changing or turning it off asks for no old PIN; it closes every open device channel.
 */
function OwnerPin({ enabled, busy, perform }: {
  enabled: boolean;
  busy?: string;
  perform(key: string, action: () => Promise<unknown>, done?: string): Promise<unknown>;
}) {
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [turningOff, setTurningOff] = useState(false);
  const [pin, setPin] = useState('');
  const [again, setAgain] = useState('');
  const digits = (value: string) => value.replace(/[^0-9]/g, '').slice(0, 4);
  const mismatch = again.length === 4 && pin !== again;
  const close = () => { setEditing(false); setPin(''); setAgain(''); };
  const save = () => void perform('pin', async () => { await api.setOwnerPin(pin); close(); }, t(enabled ? 'phones.pinChanged' : 'phones.pinTurnedOn'));
  const off = () => void perform('pin', async () => { await api.setOwnerPin(null); setTurningOff(false); }, t('phones.pinTurnedOff'));
  return (
    <SettingRow
      title={<>{t('phones.pinTitle')}<Badge tone={enabled ? 'success' : 'neutral'} dot>{t(enabled ? 'phones.pinOn' : 'phones.pinOff')}</Badge></>}
      description={t('phones.pinHint')}
      below={(editing || turningOff) && <>
      {editing && <>
        <form className="twui-row" style={{ alignItems: 'flex-end', flexWrap: 'wrap' }} onSubmit={event => { event.preventDefault(); if (pin.length === 4 && pin === again) save(); }}>
          <Field label={t('phones.pin')} htmlFor="teamwork-owner-pin">
            <Input id="teamwork-owner-pin" className="twui-mono" type="password" inputMode="numeric" maxLength={4} autoComplete="new-password" autoFocus
              value={pin} disabled={!!busy} onChange={event => setPin(digits(event.target.value))} />
          </Field>
          <Field label={t('phones.pinConfirm')} htmlFor="teamwork-owner-pin-again" error={mismatch ? t('phones.pinMismatch') : undefined}>
            <Input id="teamwork-owner-pin-again" className="twui-mono" type="password" inputMode="numeric" maxLength={4} autoComplete="new-password"
              value={again} disabled={!!busy} onChange={event => setAgain(digits(event.target.value))} />
          </Field>
          <Button type="submit" variant="primary" busy={busy === 'pin'} disabled={!!busy || pin.length !== 4 || pin !== again}>{t('phones.pinSave')}</Button>
          <Button variant="ghost" disabled={!!busy} onClick={close}>{t('phones.pinCancel')}</Button>
        </form>
        <p className="twui-setting-desc" style={{ marginTop: 8 }}>{t('phones.pinChangeNote')}</p>
      </>}
      {turningOff && <Confirm tone="warning" title={t('phones.pinDisableTitle')} description={t('phones.pinDisableBody')} confirmLabel={t('phones.pinDisable')} cancelLabel={t('phones.pinCancel')}
          busy={busy === 'pin'} onConfirm={off} onCancel={() => setTurningOff(false)} />}
      </>}
      >
      {!editing && !turningOff && <>
        <Button size="sm" variant={enabled ? 'secondary' : 'primary'} disabled={!!busy} onClick={() => setEditing(true)}>
          {t(enabled ? 'phones.pinChange' : 'phones.pinEnable')}
        </Button>
        {enabled && <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => setTurningOff(true)}>{t('phones.pinDisable')}</Button>}
      </>}
    </SettingRow>
  );
}

/**
 * The devices page, in the order a visitor needs it: a pairing in progress first (the code, then each request with its
 * safety code, then a moment of "paired"), the paired devices next, and the device PIN last as a security setting.
 * With no device yet, pairing is explained in three steps; with some, "Pair a device" sits in the header.
 */
function Phones({ state, run }: { state: PanelState; run: Run }) {
  const t = useT();
  const [offer, setOffer] = useState<PanelPairingOffer>();
  const [revoking, setRevoking] = useState<PanelPhone>();
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<unknown>();
  const [expired, setExpired] = useState(false);
  const [justPaired, setJustPaired] = useState<{ id: string; name: string }>();
  const locked = useRef(false);
  const connected = state.relay === 'connected';
  const pending = state.phones.filter((p) => p.status === 'pending');
  const paired = state.phones.filter((p) => p.status === 'confirmed');
  // A phone redeemed the code: the code is spent, and its request takes the code's place as the next step.
  const seen = useRef(new Set(pending.map(p => p.id)));
  useEffect(() => {
    if (pending.some(p => !seen.current.has(p.id))) { setOffer(undefined); setExpired(false); }
    seen.current = new Set(pending.map(p => p.id));
  }, [state.phones]);
  useEffect(() => { if (!connected) { setOffer(undefined); setExpired(false); } }, [connected]);
  useEffect(() => {
    if (!justPaired) return;
    const timer = setTimeout(() => setJustPaired(undefined), 3000);
    return () => clearTimeout(timer);
  }, [justPaired]);
  const perform = async (key: string, action: () => Promise<unknown>, done?: string) => {
    if (locked.current) return false;
    locked.current = true; setBusy(key); setError(undefined);
    try {
      return await run(async () => { try { return await action(); } catch (failure) { setError(failure); throw failure; } }, done);
    } finally { locked.current = false; setBusy(undefined); }
  };
  const pair = () => perform('pair', async () => { setOffer(await api.pairPhone()); setExpired(false); });
  const accept = (phone: PanelPhone) => perform(`accept:${phone.id}`, async () => { await api.decidePhone(phone.id, true); setJustPaired({ id: phone.id, name: phone.deviceName }); }, t('phones.accepted', { device: phone.deviceName }));

  // "Paired" shows for a moment, and only while that device still is.
  const done = justPaired && paired.some((p) => p.id === justPaired.id) ? justPaired.name : undefined;
  const pairing = !!offer || expired || pending.length > 0;
  const pairButton = <Button variant="primary" icon="plus" busy={busy === 'pair'} disabled={!!busy || !connected} onClick={() => void pair()}>{t('phones.pair')}</Button>;
  const relayBanner = state.relay !== 'connected' && <Banner tone={state.relay === 'connecting' ? 'neutral' : 'warning'} title={t(relayText[state.relay][0])}>{t(relayText[state.relay][1])}</Banner>;

  return (
    <div className="twui-detail-sections twui-settings-sections">
      <div className="twui-stack" style={{ gap: 16 }}>
      {/* A code on screen is its own way forward; otherwise, with any device or request, a new code is one click. */}
      <PageHeader title={t('phones.title')} description={t('phones.body')}
        actions={(paired.length > 0 || pending.length > 0) && !offer && !expired ? pairButton : undefined} />
      {relayBanner}
      {error !== undefined && <Banner tone="warning" title={t('phones.failed')}>{describe(t, error)}</Banner>}

      {offer && <Card><div className="twui-stack" style={{ gap: 16 }}><PairSteps at={1} /><PairingCode offer={offer} onCancel={() => setOffer(undefined)} onExpire={() => { setOffer(undefined); setExpired(true); }} /></div></Card>}
      {expired && !offer && (
        <Card><div className="twui-stack" style={{ gap: 16 }}>
          <PairSteps at={1} />
          <div className="twui-row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <span>{t('phones.expiredTitle')}</span>
            <div className="twui-row" style={{ gap: 8 }}>
              <Button variant="ghost" disabled={!!busy} onClick={() => setExpired(false)}>{t('phones.hide')}</Button>
              <Button variant="primary" busy={busy === 'pair'} disabled={!!busy || !connected} onClick={() => void pair()}>{t('phones.newCode')}</Button>
            </div>
          </div>
        </div></Card>
      )}
      {pending.map((phone) => {
        const ready = !!phone.safetyCode && !!phone.phoneConfirmed;
        return (
          <Card key={phone.id}><div className="twui-stack" style={{ gap: 14 }}>
            <PairSteps at={2} />
            <div className="twui-row" style={{ alignItems: 'center', flexWrap: 'wrap', gap: '4px 10px' }}>
              <span className="twui-tile" aria-hidden="true"><Icon name={deviceIcon(phone)} size={18} /></span>
              <strong style={{ fontWeight: 500 }}>{t('phones.requestTitle', { device: phone.deviceName })}</strong>
              <span className="twui-subtle">{deviceLine(t, phone, t('phones.requested', { time: shortTime(t, phone.createdAt) }))}</span>
              <Badge tone="warning" dot>{t('phones.waiting')}</Badge>
            </div>
            {phone.safetyCode
              ? <div className="twui-stack" style={{ gap: 4 }}>
                  <span className="twui-subtle">{t('phones.safetyLabel')}</span>
                  <span className="twui-mono" style={{ fontSize: 26, fontWeight: 600, letterSpacing: '0.14em' }}>{phone.safetyCode}</span>
                  <span className="twui-muted">{t('phones.confirmOrder')}</span>
                </div>
              : <span className="twui-muted">{t('phones.handshake')}</span>}
            <div className="twui-row" style={{ justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              {phone.safetyCode && !phone.phoneConfirmed && <span className="twui-subtle" style={{ flex: '1 1 auto' }}>{t('phones.waitDevice')}</span>}
              <Button variant="ghost" busy={busy === `reject:${phone.id}`} disabled={!!busy} onClick={() => void perform(`reject:${phone.id}`, () => api.decidePhone(phone.id, false), t('phones.rejected'))}>{t('phones.reject')}</Button>
              <Button variant="primary" busy={busy === `accept:${phone.id}`} disabled={!!busy || !ready || !connected} onClick={() => void accept(phone)}>{t('phones.accept')}</Button>
            </div>
          </div></Card>
        );
      })}
      {done && <Card><div className="twui-stack" style={{ gap: 12 }}><PairSteps at={3} /><span>{t('phones.accepted', { device: done })}</span></div></Card>}

      {paired.length === 0 && !pairing && connected && (
        <Card><div className="twui-stack" style={{ gap: 16 }}>
          <h3 className="twui-section-title">{t('phones.emptyTitle')}</h3>
          {/* What to do, in order: read as instructions, not as steps not yet reached. */}
          <ol style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 8 }}>
            <li>{t('phones.how1')}</li>
            <li>{t('phones.how2')}</li>
            <li>{t('phones.how3')}</li>
          </ol>
          <div>{pairButton}</div>
        </div></Card>
      )}

      </div>

      {paired.length > 0 && <DetailSection title={t('phones.paired')} count={paired.length}>
        {/* While the relay reconnects, the devices it last listed stay, dimmed: their pairings are intact. */}
        <div className="twui-device-table-wrap" style={{ opacity: connected ? 1 : 0.55 }}>
          <table className="twui-device-table" aria-label={t('phones.paired')}>
            <thead><tr>
              <th scope="col">{t('phones.columnDevice')}</th>
              <th scope="col">{t('phones.columnActivity')}</th>
              <th scope="col">{t('phones.columnActions')}</th>
            </tr></thead>
            <tbody>{paired.map((phone) => (
              <tr key={phone.id}>
                <th scope="row"><div className="twui-device-name">
                  <span className="twui-muted" aria-hidden="true"><Icon name={deviceIcon(phone)} size={16} /></span>
                  <span>{phone.deviceName}</span>
                  {!phone.verified && <Badge tone="warning" dot>{t('phones.repair')}</Badge>}
                </div></th>
                <td className="twui-device-activity">{deviceLine(t, phone, phone.lastUsedAt ? t('phones.lastUsed', { time: shortTime(t, phone.lastUsedAt) }) : t('phones.pairedAt', { time: shortTime(t, phone.createdAt) }))}</td>
                <td><div className="twui-device-actions">{connected && <>
                  {!phone.verified && <Button size="sm" disabled={!!busy || pairing} onClick={() => void pair()}>{t('phones.repairAction')}</Button>}
                  <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => setRevoking(phone)}>{t('phones.unpair')}</Button>
                </>}</div></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </DetailSection>}
      {revoking && (
        <Confirm tone="warning" title={t('phones.unpairTitle', { device: revoking.deviceName })} description={t('phones.unpairBody')}
          confirmLabel={t('phones.unpair')} cancelLabel={t('common.cancel')}
          busy={!!busy}
          onCancel={() => setRevoking(undefined)}
          onConfirm={async () => { if (await perform(`revoke:${revoking.id}`, () => api.revokePhone(revoking.id), t('phones.unpaired'))) setRevoking(undefined); }} />
      )}

      <RemoteAccessSettings key={`${state.server}:${state.authRevision}`} run={run}>
        {state.ownerPinEnabled !== undefined && <ul className="twui-setting-rows">
          <OwnerPin enabled={state.ownerPinEnabled} busy={busy} perform={perform} />
          {state.nativeWeb && <NativeWeb state={state.nativeWeb} busy={busy} perform={perform} />}
        </ul>}
      </RemoteAccessSettings>
    </div>
  );
}

/** Where a pairing stands: the code, the safety code, done. */
function PairSteps({ at }: { at: 1 | 2 | 3 }) {
  const t = useT();
  const labels = [t('phones.step1'), t('phones.step2'), t('phones.step3')];
  return (
    <ol aria-label={t('phones.stepsLabel')} style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: '8px 16px' }}>
      {labels.map((label, i) => <Step key={label} state={i + 1 < at || at === 3 ? 'done' : i + 1 === at ? 'active' : 'todo'}>{label}</Step>)}
    </ol>
  );
}

function PairingCode({ offer, onCancel, onExpire }: { offer: PanelPairingOffer; onCancel(): void; onExpire(): void }) {
  const t = useT();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const left = Math.max(0, Math.round((Date.parse(offer.expiresAt) - now) / 1000));
  useEffect(() => { if (left === 0) onExpire(); }, [left, onExpire]);
  return (
    <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
      <QrCode value={offer.link} size={168} label={t('phones.qr')} />
      <div style={{ display: 'grid', gap: 6, minWidth: 200, flex: '1 1 200px' }}>
        <h2 className="twui-onboarding-card-title">{t('phones.scan')}</h2>
        <span className="twui-subtle">{t('phones.manual')}</span>
        <span className="twui-mono" style={{ fontSize: 24, fontWeight: 600, letterSpacing: '0.16em' }}>{offer.code.slice(0, 3)} {offer.code.slice(3)}</span>
        <span className="twui-subtle">{t('phones.expires', { time: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` })}</span>
        <div><Button size="sm" variant="ghost" onClick={onCancel}>{t('phones.hide')}</Button></div>
      </div>
    </div>
  );
}

/** A QR code drawn as one SVG path, dark on a light quiet zone so any camera reads it in either theme. */
function QrCode({ value, size, label }: { value: string; size: number; label: string }) {
  const qr = qrcode(0, 'M');
  qr.addData(value);
  qr.make();
  const count = qr.getModuleCount();
  let d = '';
  for (let row = 0; row < count; row++) for (let col = 0; col < count; col++) if (qr.isDark(row, col)) d += `M${col + 4} ${row + 4}h1v1h-1z`;
  const extent = count + 8;
  return (
    <svg role="img" aria-label={label} width={size} height={size} viewBox={`0 0 ${extent} ${extent}`} shapeRendering="crispEdges" style={{ borderRadius: 8, flex: 'none' }}>
      <rect width={extent} height={extent} fill="#ffffff" />
      <path d={d} fill="#000000" />
    </svg>
  );
}
