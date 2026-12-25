import { AskActions, referenceTitle } from './common.js';
import { ActionMenu, type MenuAction, useResourceRefresh } from './common.js';
/**
 * The browsed team's artifacts as the web console presents them: list rows or lazy page previews with a remembered
 * layout, stable lists while another tab loads, and a first-run guide with prompts and a local sample. One artifact
 * takes a full-height stage with its actions above and provenance, versions, readers and activity in a folding rail.
 * The owner renames, shares and restores it, and an owner or admin deletes it; every change is the member's own, from
 * this computer (platform ADR 0090).
 */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Badge, Button, Confirm, EntityRow, Icon, Input, Portal, SectionTitle, Tabs } from '@dsh-teamwork/ui';
import { RowsSkeleton, DocumentSkeleton, CardsSkeleton } from './Loading.js';
import { PersonAvatar } from './PersonAvatar.js';
import { accountImage } from '../team-icon.js';
import type { PanelArtifactList, PanelArtifactListName, PanelPerson, PanelState } from '../panel.js';
import { api, TeamApiError } from './api.js';
import { useAttention, useSeenSummary } from './attention.js';
import { isNew } from './attention-rules.js';
import { AgentSource, ago, Byline, open, personName, servedAddress, useAgent, useRead } from './common.js';
import { useT, type Translate } from './messages.js';
import { artifactInitialize, artifactInitialization, artifactPageRequest, artifactStateDictionary, artifactStateRoute } from './artifact-runtime.js';

type Notify = (message: string, tone?: 'neutral' | 'danger', undo?: () => Promise<void>) => void;
type Sharing = 'private' | 'members' | 'team';
/** A person as the platform's artifact routes name them; their picture is an address on its server. */
type Person = { id: string; name: string | null; handle: string; image: string | null };
type Version = { number: number; author: Person; createdAt: string; note: string; actor: 'person' | 'agent'; client: string; computer: string; sessionId: string; size: number };
type Detail = {
  archived?: boolean; revision?: string;
  id: string; title: string; kind: string; sharing: Sharing; owner: Person; currentVersion: number; updatedAt: string;
  access: 'owner' | 'reader' | 'admin'; members: Person[]; versions: Version[];
};
type Activity = { id: string; action: string; before: string; after: string; actor: 'person' | 'agent'; computer: string; sessionId?: string; createdAt: string; by: Person };
type Deleted = { revision?: string; id: string; title: string; kind: string; owner: Person; deletedBy: Person; deletedAt: string };
type TeamMember = { userId: string; name?: string; handle: string; image: string | null };
type Summary = PanelArtifactList['artifacts'][number];

export type ArtifactView = { kind: 'list'; list: PanelArtifactListName } | { kind: 'deleted' } | { kind: 'artifact'; id: string; version?: number; from: PanelArtifactListName } | { kind: 'sample'; from: PanelArtifactListName };

const teamPath = (team: string) => `teams/${encodeURIComponent(team)}`;
const artifactPath = (team: string, id: string) => `${teamPath(team)}/artifacts/${encodeURIComponent(id)}`;
const copyText = (text: string) => navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject(new Error('Clipboard unavailable'));

/** The team owns the browsing location so DSH can restore this detail after showing a conversation. */
export function TeamArtifacts({ loopBack, state, team, notify, view, onView, query = '', layoutTarget }: { loopBack?: React.ReactNode; state: PanelState; team: string; notify: Notify; view: ArtifactView; onView(view: ArtifactView): void; query?: string; layoutTarget?: Element | null }) {
  const setView = onView;
  /** Bumped by a change a list would show, so it reads again when it is next shown. */
  const [changes, setChanges] = useState(0);
  const changed = () => setChanges(n => n + 1);
  const consoleUrl = state.teams.find(x => x.id === team)?.consoleUrl;
  const person = (p: Person): PanelPerson => ({ ...p, image: accountImage(p.image, state.server) });
  if (view.kind === 'artifact') {
    const back = () => setView({ kind: 'list', list: view.from });
    return <ArtifactStage loopBack={loopBack} key={`${view.id}:${view.version}`} initialVersion={view.version} team={team} id={view.id} consoleUrl={consoleUrl} person={person} notify={notify} back={back}
      onChanged={deleted => { changed(); if (deleted) back(); }} />;
  }
  if (view.kind === 'sample') return <SampleStage back={() => setView({ kind: 'list', list: view.from })} />;
  return <ArtifactList key={changes} state={state} team={team} view={view} setView={setView} query={query} layoutTarget={layoutTarget} person={person} notify={notify} onChanged={changed} />;
}

type ArtifactLayout = 'list' | 'grid';
const LAYOUT_KEY = 'artifacts.layout';

/** One list at a time, retaining the last answer while another list loads so its rows and counts do not blink out. */
function useArtifactList(team: string, list: PanelArtifactListName) {
  const key = `${team}/${list}`;
  const request = useRef(0);
  const [state, setState] = useState<{ key: string; items: Summary[]; next: string | null; counts?: PanelArtifactList['counts']; error?: unknown } | null>(null);
  const [loading, setLoading] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);
  const reload = useCallback(async () => {
    const attempt = ++request.current;
    setMoreFailed(false);
    try {
      const page = await api.artifacts(team, list);
      if (attempt === request.current) setState({ key, items: page.artifacts, next: page.next, counts: page.counts });
    } catch (error) {
      if (attempt === request.current) setState({ key, items: [], next: null, error });
    }
  }, [team, list, key]);
  useEffect(() => { void reload(); }, [reload]);
  useResourceRefresh(reload, !loading && (state?.items.length ?? 0) <= 50);
  const current = state?.key === key ? state : null;
  const shown = current ?? (state?.key.startsWith(`${team}/`) ? state : null);
  const more = async () => {
    if (!current?.next || loading) return;
    setLoading(true); setMoreFailed(false);
    try {
      const page = await api.artifacts(team, list, current.next);
      setState(previous => previous === current ? { ...current, items: [...current.items, ...page.artifacts], next: page.next, counts: page.counts } : previous);
    } catch {
      setMoreFailed(true);
    } finally {
      setLoading(false);
    }
  };
  return { items: shown?.items, next: current?.next ?? null, counts: shown?.counts, error: current?.error, stale: !current && !!shown, loading, moreFailed, reload, more };
}

/** The member's own and shared pages on the team home, newest first, opening in the panel's existing artifact stage. */
export function HomeArtifacts({ state, team, onView }: { state: PanelState; team: string; onView(view: ArtifactView): void }) {
  const t = useT();
  const [lists, reload] = useRead(() => Promise.all([api.artifacts(team, 'mine'), api.artifacts(team, 'shared')]), [team]);
  const shown = lists && [...lists[0].artifacts.map(artifact => ({ artifact, list: 'mine' as const })), ...lists[1].artifacts.map(artifact => ({ artifact, list: 'shared' as const }))]
    .filter((entry, index, all) => all.findIndex(other => other.artifact.id === entry.artifact.id) === index)
    .sort((a, b) => b.artifact.updatedAt.localeCompare(a.artifact.updatedAt)).slice(0, 5);
  return <section className="twui-stack" aria-labelledby="teamwork-home-artifacts">
    <SectionTitle id="teamwork-home-artifacts" title={t('artifacts.title')}
      note={lists && t('home.artifactCounts', { mine: lists[0].counts.mine, shared: lists[0].counts.shared })}
      action={<Button size="sm" variant="ghost" onClick={() => onView({ kind: 'list', list: 'mine' })}>{t('home.allArtifacts')}</Button>} />
    {lists === undefined && <RowsSkeleton count={2} />}
    {lists === null && <p className="twui-muted" role="alert">{t('artifacts.failed')} <Button size="sm" variant="ghost" onClick={reload}>{t('common.retry')}</Button></p>}
    {shown && !shown.length && <p className="twui-muted">{t('artifacts.none')}</p>}
    {!!shown?.length && <ul className="twui-home-table">
      {shown.map(({ artifact, list }) => {
        const raw = artifact.updatedBy ?? artifact.owner;
        const by = { ...raw, image: accountImage(raw.image, state.server) };
        const name = personName(by) ?? t('inbox.someone');
        return <li key={artifact.id}><EntityRow icon="shapes" title={artifact.title}
          onActivate={() => onView({ kind: 'artifact', id: artifact.id, from: list })}
          meta={<>
            <Byline person={by}>{name} · {t('artifacts.versionN', { n: artifact.currentVersion })}</Byline>
            {artifact.via ? <Byline person={{ ...artifact.owner, image: accountImage(artifact.owner.image, state.server) }}>
              {personName(artifact.owner) ?? t('inbox.someone')} · {t(artifact.via === 'team' ? 'artifacts.viaTeam' : 'artifacts.viaYou')}
            </Byline> : <SharingBadge t={t} sharing={artifact.sharing as Sharing} />}
          </>}
          time={ago(t, artifact.updatedAt)} /></li>;
      })}
    </ul>}
  </section>;
}

function ArtifactList({ state, team, view, setView, query, layoutTarget, person, notify, onChanged }: {
  state: PanelState; team: string; view: Exclude<ArtifactView, { kind: 'artifact' | 'sample' }>; setView(view: ArtifactView): void; query: string; layoutTarget?: Element | null;
  person(p: Person): PanelPerson; notify: Notify; onChanged(): void;
}) {
  const t = useT();
  // The archive keeps the tabs' counts of the list it was opened from.
  const [list, setList] = useState<PanelArtifactListName>(view.kind === 'list' ? view.list : 'mine');
  const listed = useArtifactList(team, list);
  const [layout, setLayout] = useState<ArtifactLayout>(() => {
    try { return localStorage.getItem(LAYOUT_KEY) === 'grid' ? 'grid' : 'list'; } catch { return 'list'; }
  });
  const chooseLayout = (next: ArtifactLayout) => {
    setLayout(next);
    try { localStorage.setItem(LAYOUT_KEY, next); } catch { /* The choice still holds for this screen. */ }
  };
  const items = listed.items ?? [];
  const words = query.trim().toLocaleLowerCase();
  const matching = words ? items.filter(a => a.title.toLocaleLowerCase().includes(words)) : items;
  const deleted = view.kind === 'deleted';
  useEffect(() => {
    if (!words || deleted || !listed.next || listed.loading || listed.moreFailed) return;
    const timer = setTimeout(() => void listed.more(), 200);
    return () => clearTimeout(timer);
  }, [words, deleted, listed.next, listed.loading, listed.moreFailed, list]);
  const tab = deleted ? 'deleted' : list;
  const fresh = useAttention().get(team)?.fresh.artifactShares;
  const shared = tab === 'shared' && !listed.stale && !!listed.items && !listed.error;
  const summary = useSeenSummary(team, 'artifactShares', shared && !words, tab === 'shared');
  const title = (a: Summary) => <>
    {shared && isNew(a.sharedAt, summary.seen) && <span className="twui-info-dot" role="img" aria-label={t('artifacts.newShare')} />}{a.title}
  </>;
  const count = (n: number | null | undefined) => (n === undefined || n === null ? {} : { count: n });
  const openArtifact = (a: Summary) => setView({ kind: 'artifact', id: a.id, from: list });
  const via = (a: Summary) => <Byline person={a.owner}>{personName(a.owner) ?? t('inbox.someone')} · {t(a.via === 'team' ? 'artifacts.viaTeam' : 'artifacts.viaYou')}</Byline>;
  const origin = (a: Summary) => a.via ? via(a) : <SharingBadge t={t} sharing={a.sharing as Sharing} />;
  const updated = (a: Summary) => {
    const raw = a.updatedBy ?? a.owner;
    const by = { ...raw, image: accountImage(raw.image, state.server) };
    return <span className="twui-artifact-updated">
      <PersonAvatar id={by.id} name={by.name} image={by.image} size={16} /><span>{by.name ?? (by.handle ? `@${by.handle}` : null) ?? t('inbox.someone')}</span>
      <span> · {t('artifacts.versionN', { n: a.currentVersion })}</span></span>;
  };
  const layoutControl = !deleted && <div className="twui-artifact-layout" role="radiogroup" aria-label={t('artifacts.layout.label')}>
    {(['list', 'grid'] as const).map(mode => <Button key={mode} size="sm" variant="ghost" icon={mode === 'list' ? 'list' : 'layoutGrid'}
      role="radio" aria-checked={layout === mode} aria-label={t(`artifacts.layout.${mode}`)} title={t(`artifacts.layout.${mode}`)} onClick={() => chooseLayout(mode)} />)}
  </div>;
  return <section className="twui-stack twui-artifacts" aria-label={t('artifacts.title')}>
    <div className="twui-artifact-tabs">
      <Tabs<PanelArtifactListName | 'deleted'> endAligned="deleted" label={t('artifacts.lists')} value={tab} onChange={id => {
        if (id === 'deleted') setView({ kind: 'deleted' });
        else { setList(id); setView({ kind: 'list', list: id }); }
      }} items={[
        { id: 'mine', label: t('artifacts.mine'), ...count(listed.counts?.mine) },
        { id: 'shared', label: <>{t('artifacts.shared')}{tab !== 'shared' && !!fresh?.count && <span className="twui-info-dot" role="img" aria-label={t('nav.shared', { count: fresh.count })} />}</>, ...count(listed.counts?.shared) },
        { id: 'deleted', label: <><Icon name="archive" size={14} />{t('artifacts.deletedTab')}</> },
      ]} />
    </div>
    {layoutTarget === undefined ? layoutControl : <Portal into={layoutTarget}>{layoutControl}</Portal>}
    {deleted ? <DeletedArtifacts query={query} team={team} person={person} notify={notify} onChanged={onChanged} /> : <>
      {!!summary.count && <span ref={summary.ref} className="twui-subtle">{t('nav.shared', { count: summary.count })}</span>}
      {!listed.items && !listed.error && (layout === 'grid' ? <CardsSkeleton /> : <RowsSkeleton />)}
      {listed.error !== undefined && <p className="twui-muted" role="alert">{t('artifacts.failed')} <Button size="sm" variant="ghost" onClick={() => void listed.reload()}>{t('common.retry')}</Button></p>}
      {listed.items?.length === 0 && !listed.error && !listed.stale && (list === 'mine'
        ? <FirstArtifact openSample={() => setView({ kind: 'sample', from: list })} notify={notify} />
        : <p className="twui-muted">{t(list === 'shared' ? 'artifacts.noneShared' : 'artifacts.noneAll')}</p>)}
      {!!items.length && !matching.length && !listed.next && <p className="twui-muted">{t('artifacts.noMatch')}</p>}
      {!!matching.length && layout === 'list' && <ul className="twui-home-table twui-artifact-list" aria-busy={listed.stale} data-stale={listed.stale || undefined}>
        {matching.map(a => <li key={a.id}>
          <EntityRow icon="shapes" title={title(a)} tooltip={a.title} onActivate={() => openArtifact(a)}
            meta={<>{updated(a)}{origin(a)}</>} time={ago(t, a.updatedAt)} />
        </li>)}
      </ul>}
      {!!matching.length && layout === 'grid' && <ul className="twui-artifact-grid" aria-busy={listed.stale} data-stale={listed.stale || undefined}>
        {matching.map(a => <li key={a.id}>
          <button type="button" className="twui-artifact-card" onClick={() => openArtifact(a)}>
            <Preview team={team} artifact={a} />
            <span className="twui-artifact-card-copy">
              <span className="twui-artifact-row-title">{title(a)}</span>
              <span className="twui-artifact-row-meta">{updated(a)}{origin(a)}<span className="twui-artifact-time">{ago(t, a.updatedAt)}</span></span>
            </span>
          </button>
        </li>)}
      </ul>}
      {listed.moreFailed && <p className="twui-muted" role="alert">{t('artifacts.failed')}</p>}
      {listed.next && <div className="twui-artifact-more"><Button size="sm" variant="ghost" busy={listed.loading} onClick={() => void listed.more()}>{t('artifacts.more')}</Button></div>}
    </>}
  </section>;
}

/** The width a shared page is laid out at before its preview is scaled into a card. */
const PAGE_WIDTH = 1280;

function useFitScale(width: number) {
  const [box, setBox] = useState<HTMLElement | null>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    if (!box) return;
    const fit = () => setScale(Math.min(1, (box.clientWidth || width) / width));
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => observer.disconnect();
  }, [box, width]);
  return { ref: setBox, box, scale };
}

/** A real, inert page preview minted only when the card approaches the viewport. */
function Preview({ team, artifact }: { team: string; artifact: Summary }) {
  const { ref, box, scale } = useFitScale(PAGE_WIDTH);
  const frame = useRef<HTMLIFrameElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!box || near) return;
    if (typeof IntersectionObserver === 'undefined') { setNear(true); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) setNear(true);
    }, { rootMargin: '200px' });
    observer.observe(box);
    return () => observer.disconnect();
  }, [box, near]);
  const url = useArtifactFrame(team, artifact.id, near ? artifact.currentVersion : undefined);
  useArtifactBridge(frame, team, artifact.id, artifact.currentVersion, typeof url === 'string' ? url : '');
  return <span ref={ref} className="twui-artifact-preview">
    {typeof url === 'string' && scale > 0 ? <iframe ref={frame} title={artifact.title} src={url} sandbox="allow-scripts" referrerPolicy="no-referrer" loading="lazy"
      tabIndex={-1} aria-hidden className="twui-artifact-preview-frame"
      style={{ width: PAGE_WIDTH + 20, height: PAGE_WIDTH / 1.6, transform: `scale(${scale})` }} />
      : <span className="twui-artifact-preview-empty"><Icon name="shapes" size={32} /></span>}
  </span>;
}

function SharingBadge({ t, sharing }: { t: Translate; sharing: Sharing }) {
  if (sharing !== 'private' && sharing !== 'members' && sharing !== 'team') return null;
  return <Badge outline><Icon name={sharing === 'private' ? 'lock' : sharing === 'members' ? 'users' : 'usersRound'} size={12} />{t(`artifacts.sharing.${sharing}`)}</Badge>;
}

/** A first page is made in a session, never here: show the steps, useful prompts and a local, unsaved sample. */
function FirstArtifact({ openSample, notify }: { openSample(): void; notify: Notify }) {
  const t = useT();
  const agent = useAgent();
  const [copied, setCopied] = useState('');
  const prompts = [t('artifacts.first.prompts.weekly'), t('artifacts.first.prompts.dashboard'), t('artifacts.first.prompts.diagram')];
  const { ref, scale } = useFitScale(880);
  return <div className="twui-artifact-first">
    <div className="twui-artifact-first-head">
      <h2>{t('artifacts.first.title')}</h2>
      <p>{t('artifacts.first.how')}</p>
    </div>
    <ol className="twui-artifact-first-steps">
      {(['ask', 'publish', 'share'] as const).map((step, index) => <li key={step}>
        <span>{t('artifacts.first.step', { n: index + 1 })}</span>
        <strong>{t(`artifacts.first.steps.${step}`)}</strong>
      </li>)}
    </ol>
    <div className="twui-artifact-first-columns">
      <section>
        <h3>{t('artifacts.first.try')}</h3>
        <ul className="twui-artifact-prompts">
          {prompts.map(prompt => <li key={prompt}>
            <span>{prompt}</span>
            <Button size="sm" variant="ghost" icon={copied === prompt ? 'check' : 'copy'} aria-label={t('artifacts.first.copy')} title={t('artifacts.first.copy')}
              onClick={() => void copyText(prompt).then(() => setCopied(prompt), () => notify(t('artifacts.actionFailed'), 'danger'))} />
          </li>)}
        </ul>
        {agent.start && <div><Button icon="messageSquare" onClick={() => agent.start!()}>{t('artifacts.first.newSession')}</Button></div>}
      </section>
      <section>
        <h3>{t('artifacts.first.sampleTitle')}</h3>
        <button ref={ref} type="button" className="twui-artifact-sample-preview" aria-label={t('artifacts.first.sampleOpen')} onClick={openSample}
          style={{ height: 520 * (scale || 0.5) }}>
          <iframe title={t('artifacts.first.sample.title')} sandbox="" tabIndex={-1} aria-hidden srcDoc={sampleArtifact(t)}
            style={{ width: 880, height: 520, transform: `scale(${scale || 0.5})` }} />
          <span>{t('artifacts.first.sampleBadge')}</span>
        </button>
        <p className="twui-subtle">{t('artifacts.first.sampleNote')}</p>
      </section>
    </div>
  </div>;
}

function RailButton({ rail, setRail }: { rail: boolean; setRail(open: boolean): void }) {
  const t = useT();
  const label = t(rail ? 'artifacts.hideRail' : 'artifacts.showRail');
  return <Button size="sm" variant="ghost" icon={rail ? 'panelRightClose' : 'panelRightOpen'} aria-pressed={rail}
    aria-label={label} title={label} onClick={() => setRail(!rail)} />;
}

/** The sample has the same stage as a real page, but no server state, sharing or version actions. */
function SampleStage({ back }: { back(): void }) {
  const [rail, setRail] = useState(false);
  const t = useT();
  const agent = useAgent();
  return <section className="twui-artifact-page" aria-label={t('artifacts.first.sample.title')}>
    <header className="twui-artifact-header">
      <div className="twui-artifact-heading">
        <Button title={t('artifacts.title')} aria-label={t('artifacts.title')} size="sm" variant="ghost" icon="arrowLeft" onClick={back}><span className="twui-action-label">{t('artifacts.title')}</span></Button>
        <span className="twui-artifact-divider" aria-hidden="true" />
        <h2 title={t('artifacts.first.sample.title')} className="twui-artifact-title">{t('artifacts.first.sample.title')}</h2>
        <Badge>{t('artifacts.first.sampleBadge')}</Badge>
      </div>
      <div className="twui-artifact-actions">
        {agent.start && <Button title={t('artifacts.first.newSession')} aria-label={t('artifacts.first.newSession')} size="sm" icon="messageSquare" onClick={() => agent.start!()}><span className="twui-action-label">{t('artifacts.first.newSession')}</span></Button>}
        <RailButton rail={rail} setRail={setRail} />
      </div>
    </header>
    <div className="twui-artifact-workspace" data-rail={rail ? '' : undefined}>
      <div className="twui-artifact-stage"><iframe title={t('artifacts.first.sample.title')} sandbox="" srcDoc={sampleArtifact(t)} className="twui-artifact-frame" /></div>
      {rail && <aside className="twui-artifact-rail" aria-label={t('artifacts.first.sampleTitle')}>
        <section><h3>{t('artifacts.first.sampleTitle')}</h3><p className="twui-muted">{t('artifacts.first.sampleNote')}</p></section>
        <section><h3>{t('artifacts.first.title')}</h3><p className="twui-muted">{t('artifacts.first.how')}</p></section>
      </aside>}
    </div>
  </section>;
}

const escapeHtml = (text: string) => text.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** A compact, script-free report in the reader's language; it is never saved or exposed to an agent. */
function sampleArtifact(t: Translate) {
  type SampleKey = 'title' | 'subtitle' | 'newTeams' | 'retention' | 'conversion' | 'vsLast' | 'highlights' | 'note1' | 'note2' | 'note3' | 'source';
  const s = (key: SampleKey) => escapeHtml(t(`artifacts.first.sample.${key}`));
  const metric = (label: SampleKey, value: string) => `<div class="metric"><span>${s(label)}</span><strong>${value}</strong><small>${s('vsLast')}</small></div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box}body{margin:0;font:14px/1.5 system-ui,sans-serif;color:#18181b;background:#fff}main{padding:30px 36px}header{margin-bottom:24px}h1{margin:0 0 5px;font-size:28px}header p{margin:0;color:#71717a}.metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.metric{display:flex;flex-direction:column;padding:16px;border:1px solid #e4e4e7;border-radius:10px}.metric span,.metric small{color:#71717a}.metric strong{font-size:28px}.metric small{color:#15803d}.card{margin-top:20px;padding:20px;border:1px solid #e4e4e7;border-radius:10px}.card h2{margin:0 0 12px;font-size:16px}.card ul{margin:0;padding-left:20px}.card li+li{margin-top:9px}footer{margin-top:20px;color:#a1a1aa;font-size:12px}
  </style></head><body><main><header><h1>${s('title')}</h1><p>${s('subtitle')}</p></header><div class="metrics">${metric('newTeams', '128')}${metric('retention', '41%')}${metric('conversion', '6.2%')}</div><section class="card"><h2>${s('highlights')}</h2><ul><li>${s('note1')}</li><li>${s('note2')}</li><li>${s('note3')}</li></ul></section><footer>${s('source')}</footer></main></body></html>`;
}

/** The archive: what the member owns, newest first; an admin's too (platform ADR 0106). */
function DeletedArtifacts({ query, team, person, notify, onChanged }: { query: string; team: string; person(p: Person): PanelPerson; notify: Notify; onChanged(): void }) {
  const t = useT();
  const base = `${teamPath(team)}/artifacts/deleted`;
  const [data, reload] = useRead(() => api.team<{ artifacts: Deleted[] }>('GET', base), [base]);
  const [busy, setBusy] = useState('');
  const matches = data?.artifacts.filter(row => row.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())) ?? [];
  useResourceRefresh(reload);
  const [purging, setPurging] = useState<Deleted>();
  const act = async (p: Deleted, purge: boolean) => {
    setBusy(p.id);
    try {
      if (purge) await api.team('DELETE', `${base}/${encodeURIComponent(p.id)}`, {query: {revision: p.revision ?? ''}});
      else await api.team('POST', `${base}/${encodeURIComponent(p.id)}/restore`);
      notify(t(purge ? 'artifacts.deleted.purged' : 'artifacts.deleted.restored', { title: p.title }));
      setPurging(undefined);
      reload();
      onChanged();
    } catch {
      notify(t('artifacts.actionFailed'), 'danger');
    } finally {
      setBusy('');
    }
  };
  return <>
    <p className="twui-muted">{t('artifacts.deleted.note')}</p>
    {data === undefined && <RowsSkeleton count={2} />}
    {data === null && <p className="twui-muted">{t('artifacts.loadFailed')} <Button size="sm" variant="ghost" onClick={reload}>{t('common.retry')}</Button></p>}
    {data && !matches.length && <p className="twui-muted">{t(query.trim() ? 'empty.noMatch' : 'artifacts.deleted.none')}</p>}
    {data && !!matches.length && <ul className="twui-home-table twui-archive-list">
      {matches.map(p => {
        const by = person(p.deletedBy);
        return <li key={p.id}><EntityRow icon="shapes" title={p.title} tooltip={p.title}
          meta={<Byline person={by}>{[
            personName(by) ?? t('inbox.someone'),
            p.owner.id !== p.deletedBy.id && t('artifacts.deleted.owner', { name: personName(person(p.owner)) ?? '' }),
            ago(t, p.deletedAt),
          ].filter(Boolean).join(' · ')}</Byline>}
          trailing={<span className="twui-archive-actions">
            <Button size="sm" variant="ghost" icon="restore" busy={busy === p.id && !purging} disabled={!!busy} onClick={() => void act(p, false)}>{t('artifacts.deleted.restore')}</Button>
            <Button size="sm" variant="danger" disabled={!!busy} onClick={() => setPurging(p)}>{t('artifacts.deleted.purge')}</Button>
          </span>} /></li>;
      })}
    </ul>}
    {purging && <Confirm tone="warning" confirmDanger title={t('artifacts.deleted.purgeTitle', { title: purging.title })} description={t('artifacts.deleted.purgeConfirm')}
      confirmLabel={t('artifacts.deleted.purge')} cancelLabel={t('common.cancel')} busy={busy === purging.id}
      onConfirm={() => void act(purging, true)} onCancel={() => setPurging(undefined)} />}
  </>;
}

/**
 * A version's address on this DSH, renewed before it ends. `null` while it is minted, `false` when it cannot be shown
 * here (no web server, or the platform refused): the console still shows it.
 */
function useArtifactFrame(team: string, id: string, n: number | undefined) {
  const [frame, setFrame] = useState<{ n: number; url: string | false } | null>(null);
  useEffect(() => {
    if (!n) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const mint = async () => {
      try {
        const view = await api.artifactView(team, id, n);
        if (!live) return;
        setFrame({ n, url: servedAddress(view) ?? false });
        timer = setTimeout(() => void mint(), Math.max(60_000, Date.parse(view.expiresAt) - Date.now() - 5 * 60_000));
      } catch {
        if (live) setFrame({ n, url: false });
      }
    };
    void mint();
    return () => { live = false; clearTimeout(timer); };
  }, [team, id, n]);
  return frame && frame.n === n ? frame.url : null;
}

/**
 * The parent side of the Teamwork page runtime's private port. The artifact may ask for its declared shared state
 * (`window.dsh.use('state')`); the panel sends those checked calls through this DSH to the platform as the viewer,
 * pinned to the version it is showing. The page never gets the host's token or another host route.
 */
function useArtifactBridge(frame: { current: HTMLIFrameElement | null }, team: string, id: string, version: number, url: string) {
  const port = useRef<MessagePort | null>(null);
  const granted = useRef<string[]>([]);
  const latest = useRef({ team, id, version });
  useLayoutEffect(() => { latest.current = { team, id, version }; });
  useLayoutEffect(() => {
    const take = (event: MessageEvent) => {
      if (!frame.current?.contentWindow || event.source !== frame.current.contentWindow) return;
      const init = artifactInitialize(event.data);
      const taken = event.ports[0];
      if (!init || !taken) return;
      port.current?.close();
      port.current = taken;
      granted.current = [];
      const answer = (reply: unknown) => { if (port.current === taken) taken.postMessage(reply); };
      const failed = (id: number) => (error: unknown) => answer({
        jsonrpc: '2.0', id, error: { code: -32000, message: error instanceof TeamApiError ? error.code : 'unavailable' },
      });
      taken.onmessage = (message: MessageEvent) => {
        if (port.current !== taken) return;
        const request = artifactPageRequest(message.data);
        if (!request) {
          if (Number.isInteger(message.data?.id)) failed(message.data.id)(null);
          return;
        }
        if (!granted.current.includes('state')) return failed(request.id)(null);
        const { team: teamId, id: artifactId, version: shown } = latest.current;
        const route = artifactStateRoute(artifactPath(teamId, artifactId), request.params, shown);
        void api.team(route.method, route.path, { query: route.query, ...(route.body === undefined ? {} : { body: route.body }) })
          .then(result => answer({ jsonrpc: '2.0', id: request.id, result }), failed(request.id));
      };
      const opened = latest.current;
      void api.team<unknown>('GET', `${artifactPath(opened.team, opened.id)}/state:dictionary`, { query: { version: String(opened.version) } })
        .then(artifactStateDictionary, () => null)
        .then(dictionary => {
          if (port.current !== taken) return;
          const now = latest.current;
          if (now.team !== opened.team || now.id !== opened.id || now.version !== opened.version) return;
          const result = artifactInitialization(dictionary, opened.version);
          granted.current = result.capabilities;
          taken.postMessage({ jsonrpc: '2.0', id: init.id, result });
        });
    };
    window.addEventListener('message', take);
    return () => {
      window.removeEventListener('message', take);
      port.current?.close();
      port.current = null;
      granted.current = [];
    };
  }, [frame, team, id, version, url]);
}

function ArtifactFrame({ title, url, team, id, version }: { title: string; url: string; team: string; id: string; version: number }) {
  // The platform's sandbox, without same-origin: the page runs in an opaque origin and cannot reach DSH.
  const frame = useRef<HTMLIFrameElement>(null);
  useArtifactBridge(frame, team, id, version, url);
  return <iframe ref={frame} key={url} className="twui-artifact-frame" title={title} src={url} referrerPolicy="no-referrer" allow="fullscreen"
    sandbox="allow-scripts allow-popups allow-forms allow-modals allow-downloads" />;
}

function Stage({ title, url, team, id, version }: { title: string; url: string | false | null; team: string; id: string; version: number }) {
  const t = useT();
  if (url === null) return <div className="twui-artifact-stage-loading"><DocumentSkeleton /></div>;
  if (url === false) return <p className="twui-muted twui-artifact-stage-message" role="alert">{t('artifacts.noView')}</p>;
  return <ArtifactFrame title={title} url={url} team={team} id={id} version={version} />;
}

/** The left side of a comparison has its own address; the right side reuses the stage's current one. */
function AgainstStage({ team, id, title, n }: { team: string; id: string; title: string; n: number }) {
  return <Stage title={title} url={useArtifactFrame(team, id, n)} team={team} id={id} version={n} />;
}

function ArtifactStage({ loopBack, initialVersion, team, id, consoleUrl, person, notify, back, onChanged }: {
  loopBack?: React.ReactNode; initialVersion?: number; team: string; id: string; consoleUrl?: string; person(p: Person): PanelPerson; notify: Notify; back(): void; onChanged(deleted: boolean): void;
}) {
  const t = useT();
  const agent = useAgent();
  const base = artifactPath(team, id);
  const [artifact, setArtifact] = useState<Detail | null | 'gone'>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    api.team<Detail>('GET', base).then(
      got => { if (live) setArtifact(got); },
      error => { if (live) setArtifact(error instanceof TeamApiError && error.status === 404 ? 'gone' : null); },
    );
    return () => { live = false; };
  }, [base, attempt]);
  const reload = () => setAttempt(n => n + 1);
  useResourceRefresh(reload);
  const [chosen, setChosen] = useState<number | undefined>(initialVersion);
  const [against, setAgainst] = useState<number | null>(null);
  const [rail, setRail] = useState(false);
  const [acting, setActing] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [deleting, setDeleting] = useState<{revision?: string}>();
  const consoleLink = consoleUrl && `${consoleUrl}/artifacts/${encodeURIComponent(id)}`;
  const requested = chosen ?? (artifact && artifact !== 'gone' ? artifact.currentVersion : undefined);
  const view = useArtifactFrame(team, id, requested);

  const act = async (run: () => Promise<unknown>, deleted = false) => {
    setActing(true);
    try {
      await run();
      if (!deleted) reload();
      onChanged(deleted);
      return true;
    } catch {
      notify(t('artifacts.actionFailed'), 'danger');
      return false;
    } finally {
      setActing(false);
    }
  };

  const backButton = loopBack ?? <Button title={t('artifacts.title')} aria-label={t('artifacts.title')} size="sm" variant="ghost" icon="arrowLeft" onClick={back}><span className="twui-action-label">{t('artifacts.title')}</span></Button>;
  if (artifact === undefined) return <section className="twui-artifact-page twui-artifact-page-message">{backButton}<DocumentSkeleton /></section>;
  if (artifact === null || artifact === 'gone') {
    return <section className="twui-artifact-page twui-artifact-page-message">{backButton}
      <p className="twui-muted" role="alert">{artifact === 'gone' ? t('artifacts.unavailable') : t('artifacts.loadFailed')}
        {artifact === null && <Button size="sm" variant="ghost" onClick={reload}>{t('common.retry')}</Button>}</p>
    </section>;
  }
  const shown = chosen ?? artifact.currentVersion;
  const version = artifact.versions.find(v => v.number === shown);
  const owner = person(artifact.owner);
  const sharingNow = artifact.sharing === 'members' && artifact.members.length
    ? `${t('artifacts.share.membersLabel')} · ${artifact.members.length}` : t(`artifacts.share.${artifact.sharing}Label`);
  const copyLink = async () => {
    if (!consoleLink) return;
    try { await copyText(consoleLink); notify(t('artifacts.copied')); }
    catch { notify(t('artifacts.actionFailed'), 'danger'); }
  };
  const restore = () => api.team('POST', `${teamPath(team)}/artifacts/deleted/${encodeURIComponent(id)}/restore`);
  const archive = () => act(async () => {
    await api.team('POST', `${base}/archive`);
    notify(t('artifacts.deletedTab'), 'neutral', async () => { await restore(); onChanged(false); });
  }, true);
  const more: MenuAction[] = [];
  if (consoleLink) more.push({ label: t('artifacts.copyLink'), icon: 'copy', onSelect: copyLink });
  if (artifact.access !== 'reader') more.push(
    artifact.archived
      ? { label: t('artifacts.deleted.restore'), icon: 'restore', onSelect: () => void act(restore) }
      : { label: t('resource.archive'), icon: 'archive', onSelect: () => void archive() },
    { label: t('artifacts.deleted.purge'), icon: 'trash', danger: true, onSelect: () => setDeleting({ revision: artifact.revision }) },
  );
  return <section className="twui-artifact-page" aria-label={artifact.title}>
    <header className="twui-artifact-header">
      <div className="twui-artifact-heading">
        {backButton}
        <span className="twui-artifact-divider" aria-hidden="true" />
        {artifact.archived && <Badge outline>{t('artifacts.deletedTab')}</Badge>}
        <h2 title={artifact.title} className="twui-artifact-title">
          {artifact.access === 'owner'
            ? <TitleEditor title={artifact.title} onSave={title => void act(() => api.team('PATCH', base, { body: { title } }))} />
            : artifact.title}
        </h2>
        {shown !== artifact.currentVersion && <span className="twui-muted twui-artifact-current-version">{t('artifacts.versionN', { n: shown })}</span>}
      </div>
      <div className="twui-artifact-actions">
        {artifact.access !== 'reader' && <Button size="sm" variant="secondary" icon={artifact.sharing === 'private' ? 'lock' : artifact.sharing === 'members' ? 'users' : 'usersRound'}
          trailingIcon="chevronDown" disabled={acting} title={artifact.access === 'owner' ? t('artifacts.share') : t('artifacts.restrict')}
          aria-label={`${artifact.access === 'owner' ? t('artifacts.share') : t('artifacts.restrict')}: ${sharingNow}`} onClick={() => setSharing(true)}><span className="twui-action-label">{sharingNow}</span></Button>}
        <Button size="sm" variant="ghost" icon="external" aria-label={t('artifacts.openTab')} title={t('artifacts.openTab')} disabled={typeof view !== 'string'}
          onClick={() => { if (typeof view === 'string') open(view); }} />
        {against !== null && !rail && <Button title={t('artifacts.stopCompare')} aria-label={t('artifacts.stopCompare')} size="sm" variant="ghost" icon="columns" onClick={() => setAgainst(null)}><span className="twui-action-label">{t('artifacts.stopCompare')}</span></Button>}
        <div className="twui-detail-tools">
          <RailButton rail={rail} setRail={setRail} />
          <ActionMenu label={t('kb.more')} disabled={acting} items={more} />
        </div>
      </div>
    </header>
    <div className="twui-artifact-workspace" data-rail={rail ? '' : undefined}>
      <div className="twui-artifact-stage" data-compare={against !== null ? '' : undefined}>
        {against === null ? <Stage title={artifact.title} url={view} team={team} id={id} version={shown} />
          : [against, shown].map((n, side) => <div key={side} className="twui-artifact-compare-pane">
            <select className="twui-input" aria-label={t(side === 0 ? 'artifacts.compareLeft' : 'artifacts.compareRight')} value={n}
              onChange={e => (side === 0 ? setAgainst(Number(e.target.value)) : setChosen(Number(e.target.value)))}>
              {artifact.versions.map(v => <option key={v.number} value={v.number}>{t('artifacts.versionN', { n: v.number })}</option>)}
            </select>
            {side === 0 ? <AgainstStage team={team} id={id} title={artifact.title} n={n} />
              : <Stage title={artifact.title} url={view} team={team} id={id} version={shown} />}
          </div>)}
      </div>
      {rail && <aside className="twui-artifact-rail" aria-label={t('artifacts.provenance')}>
        {version && <section>
          <h3>{t('artifacts.provenance')}</h3>
          <Provenance t={t} version={version} person={person} />
        </section>}
        <section>
          <div className="twui-artifact-section-head">
            <h3>{t('artifacts.versions')}</h3>
            {artifact.versions.length > 1 && <Button size="sm" variant="ghost" icon="columns" aria-pressed={against !== null}
              onClick={() => setAgainst(against === null ? (artifact.versions.find(v => v.number < shown) ?? artifact.versions.find(v => v.number !== shown))!.number : null)}>
              {against === null ? t('artifacts.compare') : t('artifacts.stopCompare')}</Button>}
          </div>
          <ol className="twui-artifact-versions">
            {artifact.versions.map(v => <li key={v.number} aria-current={v.number === shown}>
              <span className="twui-artifact-timeline" aria-hidden="true"><span className="twui-artifact-dot" /></span>
              <div>
                <button type="button" className="twui-artifact-version" aria-current={v.number === shown} onClick={() => setChosen(v.number)}>
                  <span className="twui-artifact-version-line"><strong>{v.number === artifact.currentVersion ? t('artifacts.latest', { n: v.number }) : t('artifacts.versionN', { n: v.number })}</strong>
                    <span className="twui-subtle">{personName(person(v.author))} · <time dateTime={v.createdAt}>{new Date(v.createdAt).toLocaleString(t.locale, { dateStyle: 'medium', timeStyle: 'short' })}</time></span></span>
                  {v.note && <span className="twui-subtle">{v.note}</span>}
                </button>
                {artifact.access === 'owner' && v.number !== artifact.currentVersion && <Button size="sm" variant="ghost" icon="restore" disabled={acting}
                  onClick={() => void act(() => api.team('POST', `${base}/versions/${v.number}/restore`).then(() => setChosen(undefined)))}>{t('artifacts.restore', { n: v.number })}</Button>}
              </div>
            </li>)}
          </ol>
        </section>
        <section>
          <h3>{t('artifacts.readersTitle')}</h3>
          <div className="twui-artifact-head"><SharingBadge t={t} sharing={artifact.sharing} /><Byline person={owner}>{t('artifacts.owner', { name: personName(owner) ?? '' })}</Byline></div>
          {artifact.sharing === 'members' && !!artifact.members.length
            && <p className="twui-muted">{t('artifacts.readers', { names: artifact.members.map(m => personName(person(m)) ?? '').join(', ') })}</p>}
          <p className="twui-subtle">{t('artifacts.readersNote')}</p>
        </section>
        <ArtifactActivity key={`${artifact.title}/${artifact.sharing}/${artifact.members.length}/${artifact.currentVersion}`} base={base} person={person} />
      </aside>}
    </div>
    {!artifact.archived && <AskActions reference={t('agent.artifact', { title: referenceTitle(artifact.title), id, version: shown })} action="overview" />}
    {sharing && <ShareDialog team={team} artifact={artifact} person={person} onClose={() => setSharing(false)}
      onSaved={() => { setSharing(false); reload(); onChanged(false); }} />}
    {deleting && <Confirm tone="warning" confirmDanger title={t('artifacts.deleted.purgeTitle', { title: artifact.title })} description={t('artifacts.deleted.purgeConfirm')}
      confirmLabel={t('artifacts.deleted.purge')} cancelLabel={t('common.cancel')} busy={acting}
      onConfirm={() => void act(() => api.team('DELETE', `${teamPath(team)}/artifacts/permanent/${encodeURIComponent(id)}`, {query: {revision: deleting.revision ?? ''}}), true).then(() => setDeleting(undefined))} onCancel={() => setDeleting(undefined)} />}
  </section>;
}

/** The owner's title, renamed where it stands: Enter or leaving the field saves, Escape puts it back. */
function TitleEditor({ title, onSave }: { title: string; onSave(title: string): void }) {
  const t = useT();
  const [draft, setDraft] = useState<string | null>(null);
  const keep = useRef(true);
  if (draft === null) {
    return <button type="button" title={t('artifacts.renameTitle', { title })} aria-label={t('artifacts.renameTitle', { title })} onClick={() => { keep.current = true; setDraft(title); }}>{title}</button>;
  }
  const finish = () => {
    const next = draft.trim();
    setDraft(null);
    if (keep.current && next && next !== title) onSave(next);
  };
  return <Input autoFocus value={draft} maxLength={120} aria-label={t('artifacts.rename')} onChange={e => setDraft(e.target.value)}
    onFocus={e => e.target.select()} onBlur={finish}
    onKeyDown={e => { if (e.key === 'Escape') keep.current = false; if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur(); }} />;
}

/** Who made a version, a person or their agent, on which computer and when, and what it changed. */
function Provenance({ t, version, person }: { t: Translate; version: Version; person(p: Person): PanelPerson }) {
  const author = person(version.author);
  const name = personName(author) ?? t('inbox.someone');
  const agent = useAgent();
  const session = version.sessionId ? agent.session(version.sessionId) : undefined;
  return <>
    <Byline person={author}>
      {version.actor === 'agent' && <Icon name="bot" size={14} />}
      <strong>{version.actor === 'agent' ? t('artifacts.madeBy', { name }) : name}</strong>
    </Byline>
    <div className="twui-subtle">{version.computer && <>{t('artifacts.onComputer', { computer: version.computer })} · </>}{ago(t, version.createdAt)}</div>
    {version.note && <p className="twui-artifact-note"><span className="twui-subtle">{t('artifacts.whatChanged')}</span><br />{version.note}</p>}
    {session && <button type="button" className="twui-link twui-artifact-session-link" onClick={session.open}>{t('artifacts.openSessionLink')}</button>}
  </>;
}

/** An artifact's recorded changes, the newest first; nothing while it has none. */
function ArtifactActivity({ base, person }: { base: string; person(p: Person): PanelPerson }) {
  const t = useT();
  const [data] = useRead(() => api.team<{ entries: Activity[] }>('GET', `${base}/activity`), [base]);
  if (!data || !data.entries.length) return null;
  const what = (a: Activity) => {
    const known = ['renamed', 'sharing', 'deleted', 'restored'];
    return known.includes(a.action) ? t(`artifacts.activity.${a.action as 'renamed'}`, { before: a.before, after: a.after }) : t('artifacts.activity.other', { action: a.action });
  };
  return <section>
    <h3>{t('artifacts.activity.title')}</h3>
    <ol className="twui-artifact-versions">
      {data.entries.map(a => {
        const by = person(a.by);
        return <li key={a.id}>
          <span aria-hidden="true">{a.actor === 'agent' ? <Icon name="bot" size={14} /> : null}</span>
          <div>
            <div>{what(a)}</div>
            <div className="twui-subtle">{a.actor === 'agent' ? t('artifacts.madeBy', { name: personName(by) ?? t('inbox.someone') }) : personName(by)}
              {(a.computer || (a.actor === 'agent' && a.sessionId)) && <> · <AgentSource sessionId={a.actor === 'agent' ? a.sessionId : ''} computer={a.computer} /></>}
              {' · '}{ago(t, a.createdAt)}</div>
          </div>
        </li>;
      })}
    </ol>
  </section>;
}

/**
 * Who reads an artifact, as the console's share dialog sets it: its owner widens or narrows it; the team's admin only
 * narrows it, so they are offered nothing it does not admit now.
 */
function ShareDialog({ team, artifact, person, onClose, onSaved }: {
  team: string; artifact: Detail; person(p: Person): PanelPerson; onClose(): void; onSaved(): void;
}) {
  const t = useT();
  const narrowing = artifact.access === 'admin';
  const [members] = useRead(() => api.team<{ members: TeamMember[] }>('GET', teamPath(team)).then(x => x.members), [team]);
  const [mode, setMode] = useState<Sharing>(artifact.sharing);
  const [picked, setPicked] = useState<string[]>(artifact.members.map(m => m.id));
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string>();
  const before = useMemo(() => new Set(artifact.members.map(m => m.id)), [artifact.members]);
  const allowed = (id: string) => id !== artifact.owner.id && (!narrowing || artifact.sharing === 'team' || before.has(id));
  const available = (m: Sharing) => !narrowing || m === 'private' || m === artifact.sharing || (m === 'members' && artifact.sharing === 'team');
  const name = (id: string) => {
    const m = members?.find(x => x.userId === id);
    const p = m ? { id: m.userId, name: m.name ?? null, handle: m.handle, image: m.image } : artifact.members.find(x => x.id === id);
    return (p && personName(person(p))) ?? id;
  };
  const words = query.trim().toLocaleLowerCase();
  const matches = (members ?? []).filter(m => allowed(m.userId) && !picked.includes(m.userId)
    && (!words || `${m.name ?? ''} ${m.handle}`.toLocaleLowerCase().includes(words))).slice(0, 20);
  const save = async () => {
    setBusy(true);
    setFailed(undefined);
    try {
      await api.team('PUT', `${artifactPath(team, artifact.id)}/sharing`, { body: mode === 'members' ? { mode, members: picked } : { mode } });
      onSaved();
    } catch (error) {
      const code = error instanceof TeamApiError ? error.code : '';
      setFailed(code === 'artifact_sharing_widened' ? t('artifacts.share.widened') : code === 'artifact_member_not_in_team' ? t('artifacts.share.notInTeam') : t('artifacts.share.failed'));
    } finally {
      setBusy(false);
    }
  };
  return <Confirm title={t(narrowing ? 'artifacts.share.restrictTitle' : 'artifacts.share.title', { title: artifact.title })}
    description={t(narrowing ? 'artifacts.share.restrictNote' : 'artifacts.share.note')}
    confirmLabel={t('artifacts.share.save')} cancelLabel={t('common.cancel')} busy={busy}
    onConfirm={() => { if (mode === 'members' && !picked.length) setFailed(t('artifacts.share.pickSomeone')); else void save(); }} onCancel={onClose}>
    <fieldset className="twui-artifact-pick">
      {(['private', 'members', 'team'] as const).filter(available).map(m => <label key={m}>
        <input type="radio" name="teamwork-artifact-sharing" checked={mode === m} onChange={() => setMode(m)} />
        <span><strong>{t(`artifacts.share.${m}Label`)}</strong><br /><span className="twui-subtle">{t(`artifacts.share.${m}Note`)}</span></span>
      </label>)}
    </fieldset>
    {mode === 'members' && <div className="twui-stack">
      <Input icon="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={t('artifacts.share.find')} aria-label={t('artifacts.share.find')} />
      {members === undefined && <RowsSkeleton count={2} />}
      {!!matches.length && words && <ul className="twui-artifact-people">
        {matches.map(m => <li key={m.userId}>
          <span>{name(m.userId)}</span>
          <Button size="sm" variant="ghost" icon="plus" aria-label={t('artifacts.share.add', { name: name(m.userId) })} onClick={() => { setPicked([...picked, m.userId]); setQuery(''); }} />
        </li>)}
      </ul>}
      <ul className="twui-artifact-people">
        {picked.map(id => <li key={id}>
          <span>{name(id)}</span>
          <Button size="sm" variant="ghost" icon="close" aria-label={t('artifacts.share.remove', { name: name(id) })} onClick={() => setPicked(picked.filter(x => x !== id))} />
        </li>)}
      </ul>
    </div>}
    {failed && <p className="twui-muted" role="alert">{failed}</p>}
  </Confirm>;
}
