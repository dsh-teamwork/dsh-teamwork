/**
 * The browsed team's artifacts in the panel, laid out as the web console's Artifacts screen (platform
 * apps/web/src/pages/team/artifacts.tsx, artifact-stage.tsx, artifacts-deleted.tsx): the member's own, those shared
 * with them, or an admin's whole team, each tab with its count, filtered by title, a page at a time; then Recently
 * deleted. One artifact opens on a stage: its version in a sandboxed frame this DSH serves (src/team-api.ts), any two
 * versions side by side, and below it where the version came from (whose agent, on which computer, what it changed),
 * every version, who reads it, and what was done to it. Its owner renames, shares and restores it, and an owner or
 * admin deletes it, here as in the console; each change is the member's own, from this computer (platform ADR 0090).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Badge, Button, Confirm, Icon, Input, Item, SegmentedTabs, Skeleton } from '@dsh-teamwork/ui';
import { accountImage } from '../team-icon.js';
import type { PanelArtifactList, PanelArtifactListName, PanelPerson, PanelState } from '../panel.js';
import { api, TeamApiError } from './api.js';
import { AgentMenu, AgentSource, ago, Byline, open, personName, servedAddress, useRead, type AgentTask } from './common.js';
import { useT, type Translate } from './messages.js';

type Notify = (message: string, tone?: 'neutral' | 'danger') => void;
type Sharing = 'private' | 'members' | 'team';
/** A person as the platform's artifact routes name them; their picture is an address on its server. */
type Person = { id: string; name: string | null; handle: string; image: string | null };
type Version = { number: number; author: Person; createdAt: string; note: string; actor: 'person' | 'agent'; client: string; computer: string; sessionId: string; size: number };
type Detail = {
  id: string; title: string; kind: string; sharing: Sharing; owner: Person; currentVersion: number; updatedAt: string;
  access: 'owner' | 'reader' | 'admin'; members: Person[]; versions: Version[];
};
type Activity = { id: string; action: string; before: string; after: string; actor: 'person' | 'agent'; computer: string; sessionId?: string; createdAt: string; by: Person };
type Deleted = { id: string; title: string; kind: string; owner: Person; deletedBy: Person; deletedAt: string; purgedAt: string };
type TeamMember = { userId: string; name?: string; handle: string; image: string | null };

type View = { kind: 'list'; list: PanelArtifactListName } | { kind: 'deleted' } | { kind: 'artifact'; id: string; from: PanelArtifactListName };

/** What the agent is offered to do with an artifact: its owner's agent changes it; anyone's reads it. */
const ARTIFACT_TASKS: AgentTask[] = [
  { label: 'agent.artifact.summary', prompt: 'agent.artifact.summaryPrompt' },
  { label: 'agent.artifact.review', prompt: 'agent.artifact.reviewPrompt' },
];
const OWN_ARTIFACT_TASKS: AgentTask[] = [{ label: 'agent.artifact.change', prompt: 'agent.artifact.changePrompt' }, ...ARTIFACT_TASKS];

const teamPath = (team: string) => `teams/${encodeURIComponent(team)}`;
const artifactPath = (team: string, id: string) => `${teamPath(team)}/artifacts/${encodeURIComponent(id)}`;

export function TeamArtifacts({ state, team, notify }: { state: PanelState; team: string; notify: Notify }) {
  const [view, setView] = useState<View>({ kind: 'list', list: 'mine' });
  /** Bumped by a change a list would show, so it reads again when it is next shown. */
  const [changes, setChanges] = useState(0);
  const changed = () => setChanges(n => n + 1);
  const consoleUrl = state.teams.find(x => x.id === team)?.consoleUrl;
  const person = (p: Person): PanelPerson => ({ ...p, image: accountImage(p.image, state.server) });
  if (view.kind === 'artifact') {
    const back = () => setView({ kind: 'list', list: view.from });
    return <ArtifactStage key={view.id} team={team} id={view.id} consoleUrl={consoleUrl} person={person} notify={notify} back={back}
      onChanged={deleted => { changed(); if (deleted) back(); }} />;
  }
  return <ArtifactList key={changes} state={state} team={team} view={view} setView={setView} consoleUrl={consoleUrl} person={person} notify={notify} onChanged={changed} />;
}

function ArtifactList({ state, team, view, setView, consoleUrl, person, notify, onChanged }: {
  state: PanelState; team: string; view: Exclude<View, { kind: 'artifact' }>; setView(view: View): void; consoleUrl?: string;
  person(p: Person): PanelPerson; notify: Notify; onChanged(): void;
}) {
  const t = useT();
  const admin = state.teams.find(x => x.id === team)?.role === 'admin';
  // Recently deleted keeps the tabs' counts of the list it was opened from.
  const [list, setList] = useState<PanelArtifactListName>(view.kind === 'list' ? view.list : 'mine');
  const [page, reload] = useRead<PanelArtifactList>(() => api.artifacts(team, list), [team, list]);
  /** Later pages, appended as the member asks for more. */
  const [more, setMore] = useState<{ items: PanelArtifactList['artifacts']; next: string | null; loading?: boolean; failed?: boolean }>({ items: [], next: null });
  /** The page later pages continue; a page that answers after it changed is dropped. */
  const shown = useRef(page);
  useEffect(() => { shown.current = page; setMore({ items: [], next: null }); }, [team, list, page]);
  const [query, setQuery] = useState('');
  const next = more.items.length ? more.next : page?.next ?? null;
  const items = [...(page?.artifacts ?? []), ...more.items];
  const words = query.trim().toLocaleLowerCase();
  const matching = words ? items.filter(a => a.title.toLocaleLowerCase().includes(words)) : items;
  const loadMore = () => {
    if (!next) return;
    const from = page;
    setMore(m => ({ ...m, loading: true, failed: false }));
    api.artifacts(team, list, next).then(
      got => { if (shown.current === from) setMore(m => ({ items: [...m.items, ...got.artifacts], next: got.next })); },
      () => { if (shown.current === from) setMore(m => ({ ...m, loading: false, failed: true })); },
    );
  };
  const count = (n: number | null | undefined) => (n === undefined || n === null ? {} : { count: n });
  const deleted = view.kind === 'deleted';
  const tab = deleted ? 'deleted' : list;
  return <section className="twui-stack" aria-label={t('artifacts.title')}>
    <p className="twui-muted">{t('artifacts.lead')}</p>
    <div className="twui-resource-toolbar">
      <SegmentedTabs<PanelArtifactListName | 'deleted'> label={t('artifacts.lists')} value={tab} onChange={id => {
        if (id === 'deleted') setView({ kind: 'deleted' });
        else { setList(id); setView({ kind: 'list', list: id }); }
      }} items={[
        { id: 'mine', label: t('artifacts.mine'), ...count(page?.counts.mine) },
        { id: 'shared', label: t('artifacts.shared'), ...count(page?.counts.shared) },
        ...(admin ? [{ id: 'all' as const, label: t('artifacts.all'), ...count(page?.counts.all) }] : []),
        { id: 'deleted', label: t('artifacts.deletedTab') },
      ]} />
      <div className="twui-resource-toolbar-actions">
        {!deleted && !!items.length && <Input icon="search" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={t('artifacts.filter')} aria-label={t('artifacts.filter')} />}
        {consoleUrl && <Button size="sm" variant="ghost" trailingIcon="external" onClick={() => open(`${consoleUrl}/artifacts${deleted ? '?list=deleted' : ''}`)}>{t('knowledge.console')}</Button>}
      </div>
    </div>
    {deleted ? <DeletedArtifacts team={team} person={person} notify={notify} onChanged={onChanged} /> : <>
      {page === undefined && <Skeleton height={12} />}
      {page === null && <p className="twui-muted">{t('artifacts.failed')} <Button size="sm" variant="ghost" onClick={reload}>{t('common.retry')}</Button></p>}
      {page && !items.length && <p className="twui-muted">{t(list === 'shared' ? 'artifacts.noneShared' : 'artifacts.none')}</p>}
      {!!items.length && !matching.length && <p className="twui-muted">{t('artifacts.noMatch')}</p>}
      {!!matching.length && <div className="twui-resource-list">
        {matching.map(a => <Item key={a.id} icon="shapes" title={a.title} onActivate={() => setView({ kind: 'artifact', id: a.id, from: list })}
          subtitle={list === 'mine' ? t('artifacts.updated', { version: a.currentVersion, when: ago(t, a.updatedAt) })
            : <Byline person={a.owner}>{t('artifacts.updatedBy', { who: personName(a.owner) ?? t('inbox.someone'), version: a.currentVersion, when: ago(t, a.updatedAt) })}</Byline>}
          tags={<>
            <SharingBadge t={t} sharing={a.sharing as Sharing} />
            {a.via === 'team' ? <Badge outline>{t('artifacts.viaTeam')}</Badge> : a.via === 'you' ? <Badge outline>{t('artifacts.viaYou')}</Badge> : null}
          </>} />)}
      </div>}
      {more.failed && <p className="twui-muted">{t('artifacts.failed')}</p>}
      {next && <div><Button size="sm" variant="ghost" busy={more.loading} onClick={loadMore}>{t('artifacts.more')}</Button></div>}
    </>}
  </section>;
}

function SharingBadge({ t, sharing }: { t: Translate; sharing: Sharing }) {
  if (sharing !== 'private' && sharing !== 'members' && sharing !== 'team') return null;
  return <Badge tone={sharing === 'private' ? 'neutral' : 'accent'} outline>{t(`artifacts.sharing.${sharing}`)}</Badge>;
}

/** Recently deleted: what the member owns, or deleted as the team's admin, in the last 30 days. */
function DeletedArtifacts({ team, person, notify, onChanged }: { team: string; person(p: Person): PanelPerson; notify: Notify; onChanged(): void }) {
  const t = useT();
  const base = `${teamPath(team)}/artifacts/deleted`;
  const [data, reload] = useRead(() => api.team<{ artifacts: Deleted[] }>('GET', base), [base]);
  const [busy, setBusy] = useState('');
  const [purging, setPurging] = useState<Deleted>();
  const act = async (p: Deleted, purge: boolean) => {
    setBusy(p.id);
    try {
      if (purge) await api.team('DELETE', `${base}/${encodeURIComponent(p.id)}`);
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
    {data === undefined && <Skeleton height={12} />}
    {data === null && <p className="twui-muted">{t('artifacts.loadFailed')} <Button size="sm" variant="ghost" onClick={reload}>{t('common.retry')}</Button></p>}
    {data && !data.artifacts.length && <p className="twui-muted">{t('artifacts.deleted.none')}</p>}
    {data && !!data.artifacts.length && <div className="twui-resource-list">
      {data.artifacts.map(p => {
        const by = person(p.deletedBy);
        return <Item key={p.id} icon="shapes" title={p.title}
          subtitle={<Byline person={by}>{[
            t('artifacts.deleted.by', { name: personName(by) ?? t('inbox.someone'), when: ago(t, p.deletedAt) }),
            p.owner.id !== p.deletedBy.id && t('artifacts.deleted.owner', { name: personName(person(p.owner)) ?? '' }),
            t('artifacts.deleted.purgedOn', { date: new Date(p.purgedAt).toLocaleDateString(t.locale) }),
          ].filter(Boolean).join(' · ')}</Byline>}
          actions={<>
            <Button size="sm" variant="secondary" icon="restore" busy={busy === p.id && !purging} disabled={!!busy} onClick={() => void act(p, false)}>{t('artifacts.deleted.restore')}</Button>
            <Button size="sm" variant="ghost" icon="trash" disabled={!!busy} onClick={() => setPurging(p)}>{t('artifacts.deleted.purge')}</Button>
          </>} />;
      })}
    </div>}
    {purging && <Confirm tone="warning" title={t('artifacts.deleted.purgeTitle', { title: purging.title })} description={t('artifacts.deleted.purgeConfirm')}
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

function ArtifactFrame({ title, url }: { title: string; url: string }) {
  // The platform's sandbox, without same-origin: the page runs in an opaque origin and cannot reach DSH.
  return <iframe key={url} className="twui-artifact-frame" title={title} src={url} referrerPolicy="no-referrer" allow="fullscreen"
    sandbox="allow-scripts allow-popups allow-forms allow-modals allow-downloads" />;
}

function Stage({ team, id, title, n, consoleLink }: { team: string; id: string; title: string; n: number; consoleLink?: string }) {
  const t = useT();
  const url = useArtifactFrame(team, id, n);
  if (url === null) return <Skeleton height={320} />;
  if (url === false) return <p className="twui-muted">{t('artifacts.noView')} {consoleLink && <Button size="sm" variant="ghost" trailingIcon="external" onClick={() => open(consoleLink)}>{t('artifacts.openConsole')}</Button>}</p>;
  return <ArtifactFrame title={title} url={url} />;
}

function ArtifactStage({ team, id, consoleUrl, person, notify, back, onChanged }: {
  team: string; id: string; consoleUrl?: string; person(p: Person): PanelPerson; notify: Notify; back(): void; onChanged(deleted: boolean): void;
}) {
  const t = useT();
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
  const [chosen, setChosen] = useState<number>();
  const [against, setAgainst] = useState<number | null>(null);
  const [acting, setActing] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const consoleLink = consoleUrl && `${consoleUrl}/artifacts/${encodeURIComponent(id)}`;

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

  const backButton = <Button size="sm" variant="ghost" icon="arrowLeft" onClick={back}>{t('artifacts.title')}</Button>;
  if (artifact === undefined) return <section className="twui-stack">{backButton}<Skeleton height={320} /></section>;
  if (artifact === null || artifact === 'gone') {
    return <section className="twui-stack">{backButton}
      <p className="twui-muted" role="alert">{artifact === 'gone' ? t('artifacts.unavailable') : t('artifacts.loadFailed')}
        {artifact === null && <Button size="sm" variant="ghost" onClick={reload}>{t('common.retry')}</Button>}</p>
    </section>;
  }
  const shown = chosen ?? artifact.currentVersion;
  const version = artifact.versions.find(v => v.number === shown);
  const owner = person(artifact.owner);
  const sharingNow = artifact.sharing === 'members' && artifact.members.length
    ? `${t('artifacts.share.membersLabel')} · ${artifact.members.length}` : t(`artifacts.share.${artifact.sharing}Label`);
  return <section className="twui-stack" aria-label={artifact.title}>
    <div className="twui-artifact-head">
      {backButton}
      <h2 className="twui-artifact-title">
        {artifact.access === 'owner'
          ? <TitleEditor title={artifact.title} onSave={title => void act(() => api.team('PATCH', base, { body: { title } }))} />
          : artifact.title}
      </h2>
      <span className="twui-muted">{shown === artifact.currentVersion ? t('artifacts.latest', { n: shown }) : t('artifacts.versionN', { n: shown })}</span>
    </div>
    <div className="twui-artifact-head">
      {artifact.access !== 'reader' && <Button size="sm" variant="secondary" icon={artifact.sharing === 'private' ? 'lock' : 'users'} disabled={acting}
        aria-label={`${artifact.access === 'owner' ? t('artifacts.share') : t('artifacts.restrict')}: ${sharingNow}`} onClick={() => setSharing(true)}>{sharingNow}</Button>}
      {artifact.versions.length > 1 && <Button size="sm" variant="ghost" icon="columns" aria-pressed={against !== null}
        onClick={() => setAgainst(against === null ? (artifact.versions.find(v => v.number < shown) ?? artifact.versions.find(v => v.number !== shown))!.number : null)}>
        {against === null ? t('artifacts.compare') : t('artifacts.stopCompare')}</Button>}
      {consoleLink && <Button size="sm" variant="ghost" trailingIcon="external" onClick={() => open(consoleLink)}>{t('artifacts.openConsole')}</Button>}
      <AgentMenu tasks={artifact.access === 'owner' ? OWN_ARTIFACT_TASKS : ARTIFACT_TASKS} subject={t('agent.artifact', { title: artifact.title, id, version: shown })} />
    </div>
    {against === null
      ? <div className="twui-artifact-stage"><Stage team={team} id={id} title={artifact.title} n={shown} consoleLink={consoleLink} /></div>
      : <div className="twui-artifact-stage" data-compare="">
        {[against, shown].map((n, side) => <div key={side} className="twui-stack">
          <select className="twui-input" aria-label={t(side === 0 ? 'artifacts.compareLeft' : 'artifacts.compareRight')} value={n}
            onChange={e => (side === 0 ? setAgainst(Number(e.target.value)) : setChosen(Number(e.target.value)))}>
            {artifact.versions.map(v => <option key={v.number} value={v.number}>{t('artifacts.versionN', { n: v.number })}</option>)}
          </select>
          <Stage team={team} id={id} title={artifact.title} n={n} consoleLink={consoleLink} />
        </div>)}
      </div>}
    <div className="twui-artifact-rail">
      {version && <section>
        <h3>{t('artifacts.provenance')}</h3>
        <Provenance t={t} version={version} person={person} />
      </section>}
      <section>
        <h3>{t('artifacts.versions')}</h3>
        <ol className="twui-artifact-versions">
          {artifact.versions.map(v => <li key={v.number} aria-current={v.number === shown}>
            <span className="twui-artifact-dot" aria-hidden="true" />
            <div>
              <button type="button" className="twui-artifact-version" onClick={() => setChosen(v.number)}>
                <span><strong>{v.number === artifact.currentVersion ? t('artifacts.latest', { n: v.number }) : t('artifacts.versionN', { n: v.number })}</strong>
                  <span className="twui-subtle"> · {v.actor === 'agent' ? t('artifacts.madeBy', { name: personName(person(v.author)) ?? '' }) : personName(person(v.author))} · {ago(t, v.createdAt)}</span></span>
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
      {artifact.access !== 'reader' && <div>
        <Button size="sm" variant="danger" icon="trash" disabled={acting} onClick={() => setDeleting(true)}>{t('artifacts.delete')}</Button>
      </div>}
    </div>
    {sharing && <ShareDialog team={team} artifact={artifact} person={person} onClose={() => setSharing(false)}
      onSaved={() => { setSharing(false); reload(); onChanged(false); }} />}
    {deleting && <Confirm tone="warning" title={t('artifacts.deleteTitle', { title: artifact.title })} description={t('artifacts.deleteConfirm')}
      confirmLabel={t('artifacts.delete')} cancelLabel={t('common.cancel')} busy={acting}
      onConfirm={() => void act(() => api.team('DELETE', base), true).then(() => setDeleting(false))} onCancel={() => setDeleting(false)} />}
  </section>;
}

/** The owner's title, renamed where it stands: Enter or leaving the field saves, Escape puts it back. */
function TitleEditor({ title, onSave }: { title: string; onSave(title: string): void }) {
  const t = useT();
  const [draft, setDraft] = useState<string | null>(null);
  const keep = useRef(true);
  if (draft === null) {
    return <button type="button" title={t('artifacts.rename')} aria-label={t('artifacts.renameTitle', { title })} onClick={() => { keep.current = true; setDraft(title); }}>{title}</button>;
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
  return <>
    <Byline person={author}>
      {version.actor === 'agent' && <Icon name="bot" size={14} />}
      <strong>{version.actor === 'agent' ? t('artifacts.madeBy', { name }) : name}</strong>
    </Byline>
    <div className="twui-subtle">{(version.computer || (version.actor === 'agent' && version.sessionId)) && <><AgentSource sessionId={version.actor === 'agent' ? version.sessionId : ''} computer={version.computer} /> · </>}{ago(t, version.createdAt)}</div>
    {version.note && <p className="twui-artifact-note"><span className="twui-subtle">{t('artifacts.whatChanged')}</span><br />{version.note}</p>}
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
      {members === undefined && <Skeleton height={12} />}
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
