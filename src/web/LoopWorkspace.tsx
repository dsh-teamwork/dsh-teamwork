/** The panel's Loops workspace: the console's list, people rail and reviewed, bounded composers, using host-held credentials. */
import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Badge, Button, Confirm, Icon, Input, Portal, SectionTitle, Tabs, UIRoot } from '@dsh-teamwork/ui';
import type { PanelState } from '../panel.js';
import { accountImage } from '../team-icon.js';
import { api } from './api.js';
import { refreshAttention } from './attention.js';
import { ActionMenu, AgentSource, ago, HeaderSearch, personName, useAgent, useRead } from './common.js';
import { PersonAvatar } from './PersonAvatar.js';
import { dueLabel, later, loopQuestion, type HandoffSuggestion, type Draft, type Person, type Summary } from './Loops.js';
import { RowsSkeleton } from './Loading.js';
import { useT, type PanelMessage } from './messages.js';

const LOOP_BOXES = ['waiting', 'mine', 'done', 'archived'] as const;
type Box = typeof LOOP_BOXES[number];
type Member = Person & { userId: string };
type Event = { id: string; type: string; by: Person; body: string; refs?: string[]; to: Person | null; actor: string; computer: string; sessionId: string; createdAt: string };
type Detail = Summary & { assist: boolean; events: Event[]; participants: { person: Person; role: string; state: string }[]; unreadable: Draft['unreadable'] | null };
export type LoopView = { kind: 'list' } | { kind: 'loop'; id: string } | { kind: 'draft'; id: string } | { kind: 'new'; subject?: { type: 'document'; id: string; version: number; quote: string; anchor: string }; to?: string; everyone?: boolean; example?: Summary['kind'] };
type Intent = 'reply' | 'follow-up' | 'complete' | 'forward' | 'decline';
type Fields = { kind: Summary['kind']; title: string; body: string; everyone: boolean; to: string[]; due: string };
const kinds = ['ask', 'do', 'review', 'handoff'] as const;
const pathFor = (team: string) => `teams/${encodeURIComponent(team)}`;
const encoded = encodeURIComponent;
const isOpen = (l: Summary) => !l.archived && ['pending', 'in_progress', 'awaiting'].includes(l.state);
const answering = (l: Summary, me: string) => (l.role === 'responder' || (l.role === null && l.audience === 'everyone' && l.owner.id !== me)) && (l.myState === null || ['pending', 'in_progress'].includes(l.myState));
export function loopTiers(loops: Summary[], now = Date.now()) {
  const soon: Summary[] = [], rest: Summary[] = [], deferred: Summary[] = [];
  for (const l of loops) (l.snoozedUntil ? deferred : l.dueAt && Date.parse(l.dueAt) - now < 86400e3 ? soon : rest).push(l);
  return { soon, rest, deferred };
}
const localDate = (iso?: string | null) => iso ? new Date(Date.parse(iso) - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
const sent = (f: Fields) => ({ kind: f.kind, title: f.title.trim(), body: f.body.trim(), everyone: f.everyone, to: f.everyone ? [] : f.to, dueAt: f.due ? new Date(f.due).toISOString() : null });
const ready = (f: Fields) => !!(f.title.trim() && f.body.trim() && (f.everyone || f.to.length));

/** Keep all visible copy identical to the web console; the surrounding chrome follows DSH's locale and theme. */
function useWords() {
  const t = useT();
  return (key: string, values?: Record<string, string | number>) => t(`loopPage.${key}` as PanelMessage, values);
}

/** The web home's personal work: mine + waiting + private drafts, merged into one row per request. */
export function HomeCollaboration({ team, server, onOpen, start }: { team: string; server: string; onOpen(view?: LoopView): void; start(prompt: string): void }) {
  const t = useT();
  const quick = (key: string) => t(`home.work.quick.${key}` as PanelMessage);
  const [launchFailed, setLaunchFailed] = useState(false);
  const launch = (prompt: string) => { setLaunchFailed(false); try { start(prompt); } catch { setLaunchFailed(true); } };
  const base = pathFor(team);
  const [mine, reloadMine] = useRead(() => api.team<{ loops: Summary[] }>('GET', `${base}/loops`, { query: { box: 'mine' } }), [team]);
  const [waiting, reloadWaiting] = useRead(() => api.team<{ loops: Summary[] }>('GET', `${base}/loops`, { query: { box: 'waiting' } }), [team]);
  const [drafts, reloadDrafts] = useRead(() => api.team<{ drafts: Draft[] }>('GET', `${base}/loop-drafts`), [team]);
  const loaded = !!mine && !!waiting && !!drafts;
  const failed = mine === null || waiting === null || drafts === null;
  const reload = () => { reloadMine(); reloadWaiting(); reloadDrafts(); };
  const latest = useRef(reload); latest.current = reload;
  useEffect(() => {
    const again = () => { if (document.visibilityState === 'visible') latest.current(); };
    const timer = setInterval(again, 20000);
    window.addEventListener('focus', again); document.addEventListener('visibilitychange', again);
    return () => { clearInterval(timer); window.removeEventListener('focus', again); document.removeEventListener('visibilitychange', again); };
  }, []);
  type Row = { id: string; title: string; owner?: Person; view: LoopView; status: ReactNode; updatedAt: string; mine: boolean; waiting: boolean; draft: boolean };
  const rows = new Map<string, Row>();
  for (const box of ['mine', 'waiting'] as const) {
    for (const l of (box === 'mine' ? mine : waiting)?.loops ?? []) {
      const id = `loop-${l.id}`, old = rows.get(id);
      const active = l.state === 'in_progress';
      const status = <Badge tone={active ? 'accent' : l.state === 'done' ? 'success' : 'neutral'} dot>{t(`loopPage.state.${l.state}` as PanelMessage)}</Badge>;
      rows.set(id, { id, title: l.title, owner: l.owner, view: { kind: 'loop', id: l.id }, status, updatedAt: l.updatedAt, mine: box === 'mine' || !!old?.mine, waiting: box === 'waiting' || !!old?.waiting, draft: false });
    }
  }
  for (const d of drafts?.drafts ?? []) {
    const id = d.loop ? `loop-${d.loop.id}` : `draft-${d.id}`, old = rows.get(id);
    const status = <Badge outline>{t(d.actor === 'agent' ? 'loopPage.draft.byAgent' : 'loopPage.draft.byYou')}</Badge>;
    rows.set(id, { id, title: d.loop?.title || d.title, owner: d.loop?.owner, view: { kind: 'draft', id: d.id }, status, updatedAt: d.updatedAt, mine: !!old?.mine, waiting: true, draft: true });
  }
  const shown = [...rows.values()].sort((a, b) => Number(b.waiting) - Number(a.waiting) || Number(b.draft) - Number(a.draft) || b.updatedAt.localeCompare(a.updatedAt)).slice(0, 10);
  return <section className="twui-stack" aria-labelledby="teamwork-home-collaboration">
    <style>{styles}</style>
    <SectionTitle id="teamwork-home-collaboration" title={t('home.start')} action={<Button size="sm" icon="bot" onClick={() => start('')}>{t('questions.local')}</Button>} />
    {failed && <p className="twui-muted" role="alert">{t('home.collaborationFailed')} <Button size="sm" variant="ghost" onClick={reload}>{t('common.retry')}</Button></p>}
    {launchFailed && <p className="twui-muted" role="alert">{quick('failed')}</p>}
    {loaded && !failed && <div className="twlp-home-quick">
      <div className="twlp-home-shortcuts">{(['progress', 'pending', 'today'] as const).map(id => <button key={id} type="button" className="twlp-home-shortcut" onClick={() => launch(quick(`${id}.prompt`))}><Icon name="bot" size={16} /><strong>{quick(`${id}.title`)}</strong><span>{quick(`${id}.description`)}</span><Icon name="arrowRight" size={14} /></button>)}</div>
    </div>}
    {(!loaded || shown.length > 0) && <div className="twlp-home-table-wrap"><table className="twlp-home-table" aria-label={t('home.start')}>
      <thead><tr><th scope="col">{t('home.work.title')}</th><th scope="col">{t('home.work.category')}</th><th scope="col">{t('home.work.status')}</th><th scope="col">{t('home.work.updated')}</th></tr></thead>
      <tbody>{shown.map(row => <tr key={row.id}>
        <td><button type="button" className="twlp-home-title" onClick={() => onOpen(row.view)}>{row.owner ? <PersonAvatar id={row.owner.id} name={row.owner.name} image={accountImage(row.owner.image, server)} size={16} /> : <Icon name="bot" size={16} />}<span className="twlp-home-label">{row.title}</span></button></td>
        <td><span className="twlp-home-categories">{row.mine && <span>{t('home.work.mine')}</span>}{row.waiting && <span>{t('home.work.waiting')}</span>}</span></td>
        <td>{row.status}</td><td><time dateTime={row.updatedAt}>{ago(t, row.updatedAt)}</time></td>
      </tr>)}
      {!loaded && !failed && <tr><td colSpan={4}><span role="status">{t('loopPage.workspace.loading')}</span></td></tr>}
      </tbody>
    </table></div>}
  </section>;
}

type Source = NonNullable<Summary['subject']>;
type References = { team: string; base: string; titles?: Map<string, string>; visit(source: Source): void };
const ReferencesContext = createContext<References | null>(null);

function Reference({ source }: { source: Source }) {
  const { base, titles, visit } = useContext(ReferencesContext)!;
  const t = useT();
  const page = source.type === 'artifact';
  const [artifact] = useRead(() => page ? api.team<{ title: string }>('GET', `${base}/artifacts/${encoded(source.id)}`).then(item => item.title) : Promise.resolve(null), [base, page, source.id]);
  const title = page ? artifact : titles ? titles.get(source.id) ?? null : undefined;
  return <button type="button" className="twlp-reference" disabled={!title} onClick={() => visit(source)}>
    <span className="twlp-source-icon"><Icon name={page ? 'shapes' : 'fileText'} size={18} /></span>
    <span className="twlp-source-body">
      <span className="twui-muted">{t(page ? 'artifacts.title' : 'knowledge.title')}{!!source.version && ` · ${t('kb.versionN', { n: source.version })}`}</span>
      <strong>{title === undefined ? '…' : title || t('loopPage.sourceUnavailable')}</strong>
      {title && source.quote && <span className="twlp-source-quote">{source.quote}</span>}
    </span>
    {title && <Icon name="chevronRight" size={16} />}
  </button>;
}

function Sources({ subject, refs, remove }: { subject?: Source | null; refs?: string[]; remove?(key: string): void }) {
  const t = useWords();
  const items = new Map<string, Source>();
  if (subject) items.set(`${subject.type}:${subject.id}`, subject);
  for (const ref of refs ?? []) {
    const match = /^(artifact|document):([\w-]+)$/.exec(ref);
    if (match && !items.has(ref)) items.set(ref, { type: match[1] as Source['type'], id: match[2] });
  }
  return items.size ? <div className="twlp-sources">{Array.from(items, ([key, source]) => remove ? <div className="twlp-source-edit" key={key}>
    <Reference source={source} /><Button variant="ghost" size="sm" onClick={() => remove(key)}>{t('removeReference')}</Button>
  </div> : <Reference key={key} source={source} />)}</div> : null;
}

function ReferencePicker({ selected, add }: { selected: Set<string>; add(key: string): void }) {
  const { team, titles } = useContext(ReferencesContext)!;
  const t = useT();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [pages, reload] = useRead(async () => {
    if (!open) return [];
    return (await Promise.all((['mine', 'shared'] as const).map(async list => {
      const items: [string, string][] = [];
      let before: string | undefined;
      do {
        const page = await api.artifacts(team, list, before);
        for (const item of page.artifacts) items.push([`artifact:${item.id}`, item.title]);
        before = page.next ?? undefined;
      } while (before);
      return items;
    }))).flat();
  }, [open, team]);
  const choices = new Map<string, string>();
  for (const [id, title] of titles ?? []) choices.set(`document:${id}`, title);
  for (const [key, title] of pages ?? []) choices.set(key, title);
  const matches = [...choices].filter(([key, title]) => !selected.has(key) && title.toLowerCase().includes(query.trim().toLowerCase()));
  return <div>
    <Button size="sm" variant="ghost" aria-expanded={open} disabled={selected.size >= 10} onClick={() => { setOpen(!open); setQuery(''); }}>{t('loopPage.addReference')}</Button>
    {open && <div className="twlp-picker">
      <Input autoFocus aria-label={t('loopPage.searchReferences')} placeholder={t('loopPage.searchReferences')} value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }} />
      {matches.map(([key, title]) => <button type="button" key={key} onClick={() => { add(key); setOpen(false); }}><Icon name={key.startsWith('artifact:') ? 'shapes' : 'fileText'} size={16} />{title}</button>)}
      {pages === null ? <p role="alert">{t('artifacts.failed')} <Button size="sm" onClick={reload}>{t('common.retry')}</Button></p> : !pages || !titles ? <span role="status">{t('artifacts.loading')}</span> : !matches.length && <span role="status">{t('loopPage.noReferences')}</span>}
    </div>}
  </div>;
}

export function LoopWorkspace({ titles, visit, state, team, me, notify, actionsTarget, initialView }: Omit<References, 'base' | 'team'> & { initialView?: LoopView; actionsTarget: Element | null; state: PanelState; team: string; me?: string; notify(message: string, tone?: 'neutral' | 'danger', undo?: () => Promise<void>): void }) {
  const t = useWords();
  const common = useT();
  const agent = useAgent();
  const base = pathFor(team);
  const [view, setView] = useState<LoopView>(() => initialView ?? { kind: 'list' });
  useEffect(() => { if (initialView) setView(initialView); }, [initialView]);
  const [query, setQuery] = useState('');
  const [box, setBox] = useState<Box>('waiting');
  const [deleting, setDeleting] = useState<Summary>();
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [failure, setFailure] = useState(false);
  const [members, reloadMembers] = useRead(() => api.team<{ members: { userId: string; handle: string; name?: string; image: string | null }[] }>('GET', base).then(x => x.members.map(m => ({ ...m, id: m.userId, name: m.name ?? null }))), [team]);
  const [list, reloadList] = useRead(() => api.team<{ loops: Summary[]; assist: boolean; counts: Partial<Record<Box, number>> }>('GET', `${base}/loops`, { query: { box } }), [team, box]);
  // The list endpoint caps each response at 100, including archived items.
  const pageSize = 100;
  const searchAll = !!query.trim() && list?.loops.length === pageSize;
  const [extra, setExtra] = useState<Summary[] | null>();
  useEffect(() => {
    setExtra(undefined);
    if (!searchAll || !list) return;
    let active = true;
    const load = async () => {
      const rows = new Map(list.loops.map(item => [item.id, item]));
      for (let offset = pageSize; active; offset += pageSize) {
        const { loops } = await api.team<{ loops: Summary[] }>('GET', `${base}/loops`, { query: { box, offset: String(offset) } });
        if (!active) return;
        for (const item of loops) rows.set(item.id, item);
        if (loops.length < pageSize) { setExtra([...rows.values()]); return; }
      }
    };
    void load().catch(() => { if (active) setExtra(null); });
    return () => { active = false; };
  }, [base, box, searchAll, list]);
  const [drafts, reloadDrafts] = useRead(() => api.team<{ drafts: Draft[] }>('GET', `${base}/loop-drafts`).then(x => x.drafts), [team]);
  const [detail, reloadDetail] = useRead(() => view.kind === 'loop' ? api.team<Detail>('GET', `${base}/loops/${encoded(view.id)}`) : Promise.resolve(null), [team, view.kind === 'loop' ? view.id : '']);
  const [counts, setCounts] = useState<Partial<Record<Box, number>>>();
  useEffect(() => { if (list) setCounts(list.counts); }, [list]);
  const refresh = () => { reloadList(); reloadDrafts(); reloadDetail(); };
  const fresh = useRef(refresh); fresh.current = refresh;
  useEffect(() => {
    const again = () => { if (document.visibilityState === 'visible') fresh.current(); };
    const timer = setInterval(again, 20000);
    window.addEventListener('focus', again);
    document.addEventListener('visibilitychange', again);
    return () => { clearInterval(timer); window.removeEventListener('focus', again); document.removeEventListener('visibilitychange', again); };
  }, []);
  const run = async <T,>(work: () => Promise<T>, success?: string): Promise<T | undefined> => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setFailure(false);
    try { const got = await work(); if (success) notify(success); refresh(); void refreshAttention(); return got; }
    catch { setFailure(true); notify(common('loops.failed'), 'danger'); return undefined; }
    finally { lock.current = false; setBusy(false); }
  };
  const act = (l: Summary, action: string, body: Record<string, unknown> = {}) => run(() => api.team<Detail>('POST', `${base}/loops/${encoded(l.id)}/${action}`, { body }));
  const handle = (l: Summary) => agent.start?.(loopQuestion(common, l, l.kind));
  const back = () => { setView({ kind: 'list' }); setFailure(false); };
  const retry = () => { refresh(); reloadMembers(); };
  const error = <p role="alert" className="twui-muted">{common('loops.listFailed')} <Button size="sm" onClick={retry}>{common('common.retry')}</Button></p>;
  const avatar = (p: Person | Member) => <PersonAvatar id={'userId' in p ? p.userId : p.id} name={p.name} image={accountImage(p.image, state.server)} size={28} />;
  const openLoop = (id: string) => { setFailure(false); setView({ kind: 'loop', id }); };
  const others = (members ?? []).filter(m => m.userId !== me);
  const invite = <Invite state={state} team={team} me={me} />;
  const steps = <ol className="twlp-steps">{(['ask', 'work', 'close'] as const).map((step, i) => <li key={step}><span className="twui-muted">0{i + 1}</span><h3>{t(`guide.steps.${step}.title`)}</h3><p className="twui-muted">{t(`guide.steps.${step}.body`)}</p></li>)}</ol>;
  const [memberQuery, setMemberQuery] = useState('');
  const shownMembers = others.filter(m => `${m.name ?? ''} ${m.handle}`.toLocaleLowerCase().includes(memberQuery.trim().replace(/^@/, '').toLocaleLowerCase()));
  const canManage = (l: Summary) => l.owner.id === me || state.teams.find(x => x.id === team)?.role === 'admin';
  const table = (label: string, body: ReactNode, actions: boolean, draft = false) => <div className="twlp-home-table-wrap twlp-list-wrap">
    <table className="twlp-home-table twlp-list-table" aria-label={label}>
      <thead><tr><th scope="col">{common('home.work.title')}</th><th scope="col">{common(draft ? 'home.work.category' : 'home.work.status')}</th><th scope="col">{common('home.work.updated')}</th>{actions && <th scope="col">{common('phones.columnActions')}</th>}</tr></thead>
      <tbody>{body}</tbody>
    </table>
  </div>;
  const updated = (date: string) => <td><time dateTime={date} title={new Date(date).toLocaleString(common.locale)}>{ago(common, date)}</time></td>;
  const row = (l: Summary, actions: boolean) => <tr key={l.id}>
    <td><button className="twlp-home-title" aria-label={l.title} title={l.title} onClick={() => openLoop(l.id)}>{avatar(l.owner)}<span className="twlp-row-copy">
      <strong>{l.title}</strong><span>{t(l.owner.id === me ? 'workspace.yours' : 'workspace.from', { name: personName(l.owner) ?? '' })}</span>
    </span></button></td>
    <td><div className="twlp-state">
      <span title={t(l.state === 'done' ? 'workspace.closed' : l.state === 'declined' ? 'workspace.declined' : l.owner.id === me ? l.state === 'awaiting' ? 'workspace.reviewReply' : 'workspace.waitingReply' : answering(l, me ?? '') ? 'workspace.replyNeeded' : 'workspace.following')}>{t(`state.${l.state}`)}</span>
      {l.audience === 'everyone' && <span>{t('progress', l.progress)}</span>}
      {l.dueAt && isOpen(l) && <Badge outline tone={Date.parse(l.dueAt) < Date.now() ? 'warning' : 'neutral'}>{dueLabel(common, l.dueAt)}</Badge>}
    </div></td>
    {updated(l.updatedAt)}
    {actions && <td><div className="twlp-actions">
      {box === 'waiting' && <Button size="sm" disabled={busy} onClick={() => answering(l, me ?? '') && agent.start ? void handle(l) : openLoop(l.id)}>{answering(l, me ?? '') ? common(`questions.${l.kind}Label`) : t('readReplies')}</Button>}
      <ActionMenu label={t('more')} items={[
        ...(box === 'waiting' ? [
          ...(l.snoozedUntil ? [{ label: t('snooze.wake'), onSelect: () => void act(l, 'snooze', { until: null }) }] : []),
          { label: t('snooze.hour'), onSelect: () => void act(l, 'snooze', { until: later().hour.toISOString() }) },
          { label: t('snooze.tomorrow'), onSelect: () => void act(l, 'snooze', { until: later().tomorrow.toISOString() }) },
        ] : []),
        ...(canManage(l) ? [
          { label: common(box === 'archived' ? 'artifacts.deleted.restore' : 'resource.archive'), onSelect: () => void run(async () => {
            const path = `${base}/loops/${encoded(l.id)}`;
            await api.team('POST', `${path}/${box === 'archived' ? 'restore' : 'archive'}`);
            if (box !== 'archived') notify(common('artifacts.deletedTab'), 'neutral', async () => {
              await api.team('POST', `${path}/restore`); refresh(); void refreshAttention();
            });
          }) },
          { label: common('artifacts.deleted.purge'), danger: true, onSelect: () => setDeleting(l) },
        ] : []),
      ]} />
    </div></td>}
  </tr>;
  const loopTable = (title: string, rows: Summary[]) => {
    const actions = box === 'waiting' || rows.some(canManage);
    return rows.length > 0 && table(title, rows.map(l => row(l, actions)), actions);
  };
  const words = query.trim().toLocaleLowerCase();
  const matches = (...fields: (string | undefined | null)[]) => fields.some(field => field?.toLocaleLowerCase().includes(words));
  const shownLoops = words && list ? (extra ?? list.loops).filter(l => matches(l.title, personName(l.owner), l.owner.handle)) : list?.loops;
  const shownDrafts = box !== 'waiting' ? [] : words ? drafts?.filter(d => matches(d.title, d.loop?.title, d.body)) : drafts;
  const hasRows = !!shownLoops?.length || !!shownDrafts?.length;
  const tiers = loopTiers(shownLoops ?? []);
  const tier = (title: string, rows: Summary[]) => rows.length > 0 && <section className="twlp-tier"><h2>{title}</h2>{loopTable(title, rows)}</section>;
  const draftTitle = t('tier.drafts', { count: shownDrafts?.length ?? 0 });
  const laterTitle = t('tier.later', { count: tiers.deferred.length });
  const solo = !!members && others.length === 0;
  const draft = view.kind === 'draft' ? drafts?.find(d => d.id === view.id) : undefined;
  const archived = box === 'archived';
  return <div className="twlp">
    <style>{styles}</style>
    {deleting && <Confirm confirmDanger title={common('artifacts.deleted.purgeTitle', {title: deleting.title})} confirmLabel={common('artifacts.deleted.purge')} cancelLabel={common('common.cancel')} busy={busy} onCancel={() => setDeleting(undefined)} onConfirm={() => void run(async () => { await api.team('DELETE', `${base}/loops/${encoded(deleting.id)}`, {query:{revision:deleting.revision ?? ''}}); setDeleting(undefined); })} />}
    {view.kind === 'list' ? <>
      <Portal into={actionsTarget}>
        <HeaderSearch label={common(archived ? 'resource.search' : 'loops.search')} value={query} onChange={setQuery} />
        {!solo && <Button variant="ghost" icon="plus" aria-label={t('new')} title={t('new')} onClick={() => setView({ kind: 'new' })}><span className="twui-action-label">{t('new')}</span></Button>}
      </Portal>
      {members === null && error}
      {solo && !archived && !words && <section className="twlp-guide twlp-solo"><h2>{t('solo.title')}</h2><p className="twui-muted">{t('solo.lead')}</p>{steps}<div className="twlp-note"><h3>{t('solo.start')}</h3><p>{t('solo.invite')}</p>{invite}</div></section>}
      {(words || !solo || archived || !!list?.loops.length || !!drafts?.length) && <div className="twlp-grid" data-solo={solo || archived || undefined}><div className="twlp-main">
        <Tabs<Box> endAligned="archived" label={t('title')} value={box} onChange={setBox} items={LOOP_BOXES.map(id => ({ id, label: id === 'archived' ? <><Icon name="archive" size={14} />{common('artifacts.deletedTab')}</> : t(`box.${id}`), count: counts?.[id] }))} />
        {(list === null || (box === 'waiting' && drafts === null)) && error}
        {(list === undefined || (box === 'waiting' && drafts === undefined)) && <RowsSkeleton count={3} />}
        {searchAll && extra === null && <Button size="sm" onClick={reloadList}>{common('common.retry')}</Button>}
        {searchAll && extra === undefined && <RowsSkeleton count={1} />}
        {(archived || words) && list && shownDrafts && (!searchAll || extra) && !hasRows && <p className="twui-muted" role="status">{common(words ? 'empty.noMatch' : 'resource.archiveEmpty')}</p>}
        {!words && !archived && list && drafts && list.loops.length === 0 && (box !== 'waiting' || drafts.length === 0) && <section className="twlp-guide" aria-label={t('guide.label')}><h2>{t(`empty.${box}`)}</h2><p className="twui-muted">{t('guide.lead')}</p>{steps}<h3>{t('guide.try')}</h3><div className="twlp-examples">{kinds.map(kind => <button key={kind} className="twlp-example" onClick={() => setView({ kind: 'new', example: kind })}><strong>{t(`guide.examples.${kind}.title`)}</strong><span className="twui-muted">{t(`guide.examples.${kind}.hint`)}</span></button>)}</div><p className="twui-muted">{t('guide.unsent')}</p></section>}
        {list && hasRows && <>
          {!words && box === 'waiting' && <header><h2>{t(tiers.soon.length + tiers.rest.length + (shownDrafts?.length ?? 0) ? 'workspace.needsYou' : 'workspace.caughtUp')}</h2><p className="twui-muted">{t(tiers.soon.length + tiers.rest.length ? 'workspace.next' : 'workspace.laterHint')}</p></header>}
          {box === 'waiting' && !!shownDrafts?.length && <section className="twlp-tier"><h2>{draftTitle}</h2>{table(draftTitle, shownDrafts.map(d => {
            const title = d.loop ? t('draft.replyTo', { title: d.loop.title }) : d.title;
            return <tr key={d.id}>
              <td><button className="twlp-home-title" title={title} onClick={() => setView({ kind: 'draft', id: d.id })}><span className="twlp-row-copy"><strong>{title}</strong><span>{d.body}</span></span></button></td>
              <td>{t(d.actor === 'agent' ? 'draft.byAgent' : 'draft.byYou')}</td>{updated(d.updatedAt)}
            </tr>;
          }), false, true)}</section>}
          {box !== 'waiting' ? loopTable(archived ? common('artifacts.deletedTab') : t(`box.${box}`), shownLoops ?? []) : <>{tier(t('tier.soon'), tiers.soon)}{loopTable(t('tier.rest'), tiers.rest)}{tiers.deferred.length > 0 && <details key={words} open={!!words}><summary>{laterTitle}</summary>{loopTable(laterTitle, tiers.deferred)}</details>}</>}
        </>}
      </div>{!solo && !archived && <aside id="twlp-members" className="twlp-members" aria-label={t('members.title')}><header><h2>{t('members.title')}</h2><p className="twui-muted">{t('members.hint')}</p></header>
        <label className="twlp-members-search"><Icon name="search" size={14} /><input type="search" value={memberQuery} aria-label={t('members.search')} placeholder={t('members.search')} onChange={e => setMemberQuery(e.target.value)} /></label>
        {members === undefined && <RowsSkeleton count={3} />}
        <ul>{shownMembers.map(m => <li key={m.userId}><button className="twlp-person" aria-label={t('members.ask', { name: personName(m) ?? '' })} onClick={() => setView({ kind: 'new', to: m.userId })}>{avatar(m)}<span><strong>{personName(m)}</strong><span className="twui-muted">@{m.handle}</span></span><Icon name="chevronRight" size={14} /></button></li>)}</ul>
        {!!members && shownMembers.length === 0 && <p className="twui-muted">{t(others.length ? 'members.noMatch' : 'members.empty')}</p>}
        <button type="button" className="twlp-members-everyone" onClick={() => setView({ kind: 'new', everyone: true })}><Icon name="users" size={16} /><span>{t('members.everyone')}</span><Icon name="arrowRight" size={14} /></button>
        <Invite state={state} team={team} me={me} variant="ghost" />
      </aside>}</div>}
    </> : <>
      <Button variant="ghost" icon="arrowLeft" className="twlp-back" onClick={back}>{t('back')}</Button>
      {failure && <p role="alert" className="twui-muted">{common('loops.failed')}</p>}
      <ReferencesContext.Provider value={{ team, base, titles, visit }}>
      {view.kind === 'new' ? <Composer server={state.server} key={`new:${view.to}:${view.example}:${view.everyone}`} members={others} assist={!!list?.assist} busy={busy} initial={view} run={run} base={base} opened={openLoop} />
        : view.kind === 'draft' ? drafts === undefined ? <RowsSkeleton count={3} /> : drafts === null ? error : draft ? <Composer server={state.server} key={draft.id} members={others} assist={false} busy={busy} draft={draft} run={run} base={base} opened={openLoop} discarded={back} /> : <p>{t('draft.gone')}</p>
        : detail === undefined ? <RowsSkeleton count={4} /> : !detail ? error : <LoopThread key={`${detail.id}:${me}`} l={detail} me={me ?? ''} members={others} base={base} busy={busy} run={run} handle={() => void handle(detail)} draft={drafts?.find(d => d.loop?.id === detail.id)} draftsLoaded={drafts !== undefined} avatar={avatar} />}
      </ReferencesContext.Provider>
    </>}
  </div>;
}

type Run = <T>(work: () => Promise<T>, success?: string) => Promise<T | undefined>;
/** The web's recipient chip and non-modal picker, portalled above the composer without moving its text. */
function Recipients({ f, change, members, server, disabled }: { f: Fields; change(f: Fields): void; members: Member[]; server: string; disabled: boolean }) {
  const t = useWords();
  const [query, setQuery] = useState(''), [shown, setShown] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null), popup = useRef<HTMLDivElement>(null), search = useRef<HTMLInputElement>(null);
  const id = useId();
  const [position, setPosition] = useState({ left: 16, top: 16, maxHeight: 400 });
  const selected = members.filter(m => f.to.includes(m.userId));
  const label = f.everyone ? t('members.everyone') : selected.map(m => personName(m)).join(', ') || t('compose.choose');
  const filtered = members.filter(m => `${m.name ?? ''} ${m.handle}`.toLocaleLowerCase().includes(query.trim().replace(/^@/, '').toLocaleLowerCase()));
  const close = (restore = false) => { setShown(false); if (restore) trigger.current?.focus(); };
  const picture = (m: Member) => <PersonAvatar id={m.userId} name={m.name} image={accountImage(m.image, server)} size={16} />;
  const open = shown && !disabled;
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const anchor = trigger.current?.getBoundingClientRect(), content = popup.current?.getBoundingClientRect();
      if (!anchor || !content) return;
      const below = window.innerHeight - anchor.bottom - 24, above = anchor.top - 24;
      const up = content.height > below && above > below;
      const maxHeight = Math.max(0, up ? above : below);
      setPosition({ left: Math.max(16, Math.min(anchor.left, window.innerWidth - content.width - 16)), top: up ? Math.max(16, anchor.top - Math.min(content.height, maxHeight) - 8) : anchor.bottom + 8, maxHeight });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
  }, [open, query, members.length]);
  useEffect(() => {
    if (!open) return;
    search.current?.focus();
    const outside = (event: globalThis.Event) => { if (!popup.current?.contains(event.target as Node) && !trigger.current?.contains(event.target as Node)) close(); };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('focusin', outside); };
  }, [open]);
  useEffect(() => { if (disabled) setShown(false); }, [disabled]);
  return <>
    <button type="button" ref={trigger} className="twlp-recipient-chip" disabled={disabled || members.length === 0} aria-label={`${t('toLabel')}: ${label}`} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined}
      onClick={() => setShown(v => !v)}>
      {selected.length === 1 && !f.everyone ? picture(selected[0]) : <Icon name="users" size={14} />}<span>{label}</span><Icon name="plus" size={12} />
    </button>
    {open && <Portal into={document.body}><UIRoot className="twlp-recipient-layer" style={{ left: position.left, top: position.top, maxHeight: position.maxHeight }}>
      <div ref={popup} id={id} role="dialog" aria-label={t('toLabel')} className="twlp-recipient-popup" onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); } }}>
        <Input ref={search} type="search" value={query} placeholder={t('members.search')} aria-label={t('members.search')} onChange={e => setQuery(e.target.value)} />
        <label><input type="checkbox" checked={f.everyone} onChange={e => change({ ...f, everyone: e.target.checked })} /><Icon name="users" size={16} /><span>{t('members.everyone')}</span></label>
        <ul>{filtered.map(m => <li key={m.userId}><label><input type="checkbox" checked={!f.everyone && f.to.includes(m.userId)} onChange={e => change({ ...f, everyone: false, to: e.target.checked ? [...new Set([...f.to, m.userId])] : f.to.filter(id => id !== m.userId) })} />{picture(m)}<span>{personName(m)}</span></label></li>)}</ul>
        {filtered.length === 0 && <p className="twui-muted">{t('members.noMatch')}</p>}
        <Button size="sm" onClick={() => close(true)}>{t('compose.done')}</Button>
      </div>
    </UIRoot></Portal>}
  </>;
}

function Warnings({ list }: { list: Draft['unreadable'] }) {
  const t = useT();
  return <>{list.map(u => <p key={u.ref} role="alert" className="twlp-note">{t('loops.draft.cannotRead', { people: u.people.map(p => personName(p) ?? p.handle).join(', ') })}</p>)}</>;
}
function Composer({ members, assist, busy, initial, draft, run, base, opened, discarded, server }: { server: string; members: Member[]; assist: boolean; busy: boolean; initial?: Extract<LoopView, { kind: 'new' }>; draft?: Draft; run: Run; base: string; opened(id: string): void; discarded?(): void }) {
  const t = useWords();
  const [f, setF] = useState<Fields>(() => ({ kind: draft?.kind ?? initial?.example ?? 'ask', title: draft?.title ?? (initial?.example ? t(`guide.examples.${initial.example}.title`) : ''), body: draft?.body ?? (initial?.example ? t(`guide.examples.${initial.example}.body`) : ''), everyone: draft?.everyone ?? initial?.everyone ?? false, to: draft?.to.map(p => p.id) ?? (initial?.to ? [initial.to] : []), due: localDate(draft?.dueAt) }));
  const [review, setReview] = useState(!!draft);
  const [confirming, setConfirming] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [warnings, setWarnings] = useState(draft?.unreadable ?? []);
  const [subject, setSubject] = useState<Source | undefined>(draft?.subject ?? initial?.subject);
  const sourceKey = subject && `${subject.type}:${subject.id}`;
  const [refs, setRefs] = useState(() => [...new Set(draft?.refs)].filter(key => key !== sourceKey));
  const selected = new Set(refs);
  if (sourceKey) selected.add(sourceKey);
  const remove = (key: string) => {
    if (key === sourceKey) setSubject(undefined);
    else setRefs(refs.filter(item => item !== key));
    setWarnings(warnings.filter(item => item.ref !== key));
  };
  const at = draft ? `${base}/loop-drafts/${encoded(draft.id)}` : `${base}/loops`;
  const preview = () => { setF(old => ({ ...old, title: old.title.trim() || Array.from(old.body.trim().split('\n')[0]).slice(0, 120).join('') })); setReview(true); };
  const shape = async () => {
    const got = await run(() => api.team<{ kind: Summary['kind']; title: string; body: string; everyone: boolean; to: string[]; dueAt: string | null }>('POST', `${base}/loops/read`, { body: { text: f.body.trim(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone } }));
    if (got) { setF(old => ({ ...got, everyone: got.everyone || (!got.to.length && old.everyone), to: got.everyone ? [] : got.to.length ? got.to : old.to, due: localDate(got.dueAt) })); setReview(true); }
  };
  const send = async () => {
    const got = await run(async () => {
      if (draft) {
        const updated = await api.team<Draft>('PUT', at, { body: draft.loop ? { body: f.body.trim(), refs } : { ...sent(f), refs, ...(subject ? { subject } : {}) } });
        if (JSON.stringify(updated.unreadable) !== JSON.stringify(warnings) && updated.unreadable.length) { setWarnings(updated.unreadable); return null; }
        return api.team<Detail>('POST', `${at}/send`, { body: {} });
      }
      return api.team<Detail>('POST', at, { body: { ...sent(f), subject, refs } });
    });
    if (got) opened(got.id);
  };
  return <section className="twlp-bounded twlp-compose"><header><h2>{t(draft ? draft.loop ? 'lifecycle.draftReply' : 'lifecycle.draftOpening' : 'compose.title')}</h2><p className="twui-muted">{t(draft ? draft.actor === 'agent' ? 'draft.agentHint' : 'draft.hint' : assist ? 'compose.lead' : 'compose.manualLead')}</p></header>
    <fieldset disabled={busy || discarding} className="twlp-editor">
      <div className="twlp-editor-head">{draft?.loop ? <span>{t('lifecycle.replyingTo', { name: personName(draft.loop.owner) ?? '' })}</span> : <Recipients f={f} change={setF} members={members} server={server} disabled={busy || discarding} />}</div>
      <Sources subject={subject} refs={refs} remove={remove} />
      <ReferencePicker selected={selected} add={key => setRefs([...refs, key])} />
      {review && !draft?.loop && <Input aria-label={t('titleLabel')} maxLength={120} value={f.title} placeholder={t('workspace.titlePlaceholder')} onChange={e => setF({ ...f, title: e.target.value })} />}
      <textarea className="twui-input" rows={7} maxLength={20000} value={f.body} aria-label={t(draft?.loop ? 'reply' : review ? 'bodyLabel' : 'compose.input')} placeholder={t('compose.placeholder')} onChange={e => setF({ ...f, body: e.target.value })} onKeyDown={e => { if (!review && !busy && !e.repeat && !e.nativeEvent.isComposing && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (f.body.trim()) assist && Array.from(f.body.trim()).length <= 2000 && members.length ? void shape() : preview(); } }} />
      {review && !draft?.loop && <details><summary>{t('compose.settings')}</summary><div className="twui-row"><label>{t('kindLabel')}<select className="twui-input" value={f.kind} onChange={e => setF({ ...f, kind: e.target.value as Fields['kind'] })}>{kinds.map(k => <option key={k} value={k}>{t(`kind.${k}`)}</option>)}</select></label><label>{t('dueLabel')}<Input type="datetime-local" value={f.due} onChange={e => setF({ ...f, due: e.target.value })} /></label></div></details>}
    </fieldset><Warnings list={warnings} />
    {!members.length && !draft?.loop && <p className="twui-muted">{t('compose.noPeople')}</p>}
    <div className="twlp-heading"><div className="twui-row">{draft ? <Button variant="danger" disabled={busy} onClick={() => setDiscarding(true)}>{t('draft.discard')}</Button> : review ? <Button variant="ghost" disabled={busy} onClick={() => setReview(false)}>{t('compose.back')}</Button> : assist && <Button variant="ghost" disabled={busy || !f.body.trim()} onClick={preview}>{t('compose.manual')}</Button>}</div>
      <Button variant="primary" busy={busy} disabled={review ? draft?.loop ? !f.body.trim() : !ready(f) || !members.length : !f.body.trim() || (assist && (Array.from(f.body.trim()).length > 2000 || !members.length))} onClick={() => review ? setConfirming(true) : assist ? void shape() : preview()}>{t(review ? 'compose.previewSend' : assist ? 'compose.organize' : 'compose.preview')}</Button></div>
    {!review && <p className="twui-muted twlp-send-hint">{t('compose.hint')}</p>}
    {confirming && <Confirm title={t('compose.reviewing')} description={t('compose.sendHint')}
      confirmLabel={t(warnings.length ? 'sendAnyway' : 'compose.send')} cancelLabel={t('compose.back')} busy={busy}
      confirmDisabled={draft?.loop ? !f.body.trim() : !ready(f) || !members.length}
      onCancel={() => setConfirming(false)} onConfirm={() => void send()}>
      <p className="twui-muted">{t('toLabel')}: {draft?.loop ? personName(draft.loop.owner) : f.everyone ? t('members.everyone') : members.filter(m => f.to.includes(m.userId)).map(personName).join(', ')}</p>
      <div className="twlp-review-text">{!draft?.loop && <p><strong>{f.title.trim()}</strong></p>}<p className="twlp-text">{f.body.trim()}</p></div>
      <Sources subject={subject} refs={refs} />
      <Warnings list={warnings} />
    </Confirm>}
    {discarding && draft && <Confirm confirmDanger title={t('draft.discard')} description={t('lifecycle.discardHint')} confirmLabel={t('lifecycle.confirmDiscard')} cancelLabel={t('cancel')} busy={busy} onCancel={() => setDiscarding(false)} onConfirm={() => void run(async () => { await api.team('DELETE', at); discarded?.(); return true; })} />}
  </section>;
}

function LoopThread({ l, me, members, base, busy, run, handle, draft, draftsLoaded, avatar }: { l: Detail; me: string; members: Member[]; base: string; busy: boolean; run: Run; handle(): void; draft?: Draft; draftsLoaded: boolean; avatar(p: Person): ReactNode }) {
  const t = useWords(); const common = useT(); const agent = useAgent();
  const owner = l.owner.id === me, asked = answering(l, me);
  const [intent, setIntent] = useState<Intent>(owner ? 'complete' : 'reply');
  const [texts, setTexts] = useState<Record<Intent, string>>({ reply: '', 'follow-up': '', complete: '', forward: '', decline: '' });
  const loadedDraft = useRef('');
  useEffect(() => { if (draft && loadedDraft.current !== draft.id) { loadedDraft.current = draft.id; setTexts(old => ({ ...old, reply: old.reply || draft.body })); } }, [draft]);
  const [to, setTo] = useState('');
  const [review, setReview] = useState<string | null>(null);
  const [discarding, setDiscarding] = useState(false);
  const last = l.events[l.events.length - 1]?.id ?? '';
  const [plan, setPlan] = useState<{ event: string; action: HandoffSuggestion | null }>();
  const reviewing = review === last;
  const text = texts[intent];
  const write = (v: string) => setTexts(old => ({ ...old, [intent]: v }));
  const select = (v: Intent) => { setIntent(v); setReview(null); };
  const canAct = (intent === 'complete' || intent === 'forward' || !!text.trim()) && (intent !== 'forward' || !!to);
  const at = `${base}/loops/${encoded(l.id)}`;
  const send = async () => {
    if (busy || !reviewing || !canAct || !draftsLoaded) return;
    const got = await run(async () => {
      if (intent === 'reply' && draft) {
        const path = `${base}/loop-drafts/${encoded(draft.id)}`;
        await api.team('PUT', path, { body: { body: text.trim(), refs: draft.refs } });
        return api.team<Detail>('POST', `${path}/send`, { body: {} });
      }
      return api.team<Detail>('POST', `${at}/${intent}`, { body: { ...(text.trim() ? { body: text.trim() } : {}), ...(intent === 'forward' ? { to } : {}) } });
    });
    if (got) { write(''); setReview(null); }
  };
  const event = (e: Event) => <li id={`twlp-event-${e.id}`} key={e.id} className="twlp-event" data-first={e.id === l.events[0]?.id} data-last={e.id === l.events.at(-1)?.id}>{avatar(e.by)}<div><div className="twui-row"><strong>{personName(e.by)}</strong><span className="twui-muted">{t(`event.${e.type}`, { to: e.to ? personName(e.to) ?? '' : '' })}</span><span className="twui-muted">{ago(common, e.createdAt)}</span></div>{e.actor === 'agent' && <p className="twui-muted">{t('drafted')} <AgentSource sessionId={e.sessionId} computer={e.computer} /></p>}{e.body && <p className="twlp-text">{e.body}</p>}{e !== l.events[0] && <Sources refs={e.refs} />}</div></li>;
  return <>
    <header>
      <div className="twui-row twui-loop-heading">
        <h2 title={l.title}>{l.title}</h2>
        <Badge outline dot tone={l.state === 'in_progress' ? 'accent' : 'neutral'}>{t(`state.${l.state}`)}</Badge>
      </div>
      <p className="twui-row twui-muted">
        {l.archived && <Badge outline>{common('artifacts.deletedTab')}</Badge>}
        {l.dueAt && isOpen(l) && <Badge outline>{dueLabel(common, l.dueAt)}</Badge>}
        {t('line', { kind: t(`kind.${l.kind}`), owner: personName(l.owner) ?? '' })}
      </p>
    </header>
    {asked && !l.archived && isOpen(l) && l.myState !== 'in_progress' &&
      <Button size="sm" disabled={busy} onClick={() => void run(() => api.team('POST', `${at}/claim`, { body: {} }))}>{common('questions.claim')}</Button>}
    {asked && l.assist && !l.archived && isOpen(l) && <>
      <Button size="sm" variant="ghost" disabled={busy} onClick={() => void run(async () => {
        const result = await api.team<{ basedOn: string; action: HandoffSuggestion | null }>('POST', `${at}/guidance`, { body: {} });
        setPlan({ event: last, action: result.basedOn === last ? result.action : null });
      })}>{common('questions.plan')}</Button>
      {plan?.event === last && <div role="status" className="twlp-text">{plan.action
        ? [t('handoff.suggested', { action: plan.action.text }), ...plan.action.evidence.map(e => e.quote)].join('\n')
        : common('questions.noPlan')}</div>}
    </>}
    <Sources subject={l.subject} refs={l.events[0]?.refs} />
    <Warnings list={l.unreadable ?? []} />
    <div className="twlp-thread-grid">
      <div className="twlp-thread-history">
        <section aria-label={t('workspace.request')}><ol className="twlp-events">{l.events[0] && event(l.events[0])}</ol></section>
        <section className="twlp-thread-progress" aria-label={t('workspace.replies')}><h3>{t('workspace.replies')}</h3>{l.events.length <= 1 && <p className="twui-muted">{t('workspace.noReplies')}</p>}<ol className="twlp-events">{l.events.slice(1).map(event)}</ol></section>
        {l.state === 'done' && <section className="twlp-result"><h3>{t('lifecycle.result')}</h3><p className="twlp-text">{[...l.events].reverse().find(e => e.type === 'completed')?.body || t('lifecycle.closedWithoutNote')}</p></section>}
        <section className="twlp-divider"><h3>{t('people')} · {l.participants.length}</h3><ul>{l.participants.map(p => <li key={p.person.id} className="twlp-person">{avatar(p.person)}<span>{personName(p.person)}</span><span className="twui-muted">{t(p.role === 'responder' ? `state.${p.state}` : `role.${p.role}`)}</span></li>)}</ul></section>
      </div>
      {isOpen(l) && (owner || asked) && <section className="twlp-compose" aria-label={t('lifecycle.next')}><div className="twlp-heading"><h3>{t(owner ? 'workspace.ownerAction' : 'workspace.responderAction')}</h3>{owner && l.state === 'awaiting' && agent.start && <Button disabled={busy} icon="bot" onClick={() => agent.start?.(loopQuestion(common, l, 'bring'))}>{common('questions.bringLabel')}</Button>}</div>

        <div className="twui-row" role="group" aria-label={t('lifecycle.next')}>{(owner ? l.state === 'awaiting' ? ['complete', 'follow-up'] as const : ['complete'] as const : l.audience === 'members' ? ['reply', 'forward', 'decline'] as const : ['reply', 'decline'] as const).map(mode => <Button key={mode} variant="ghost" disabled={busy} aria-pressed={intent === mode} onClick={() => select(mode)}>{t(`lifecycle.mode.${mode}`)}</Button>)}</div>
        <fieldset disabled={busy || !draftsLoaded} className="twlp-editor">{intent === 'reply' && <Sources refs={draft?.refs} />}{intent === 'reply' && draft?.actor === 'agent' && <p className="twui-muted">{t('draft.inReply')}</p>}
          {intent === 'forward' && <label>{t('forwardTo')}<select className="twui-input" value={to} onChange={e => { setTo(e.target.value); setReview(null); }}><option value="">{t('compose.choose')}</option>{members.filter(m => m.userId !== l.owner.id && !l.participants.some(p => p.person.id === m.userId && p.role === 'responder')).map(m => <option value={m.userId} key={m.userId}>{personName(m)}</option>)}</select></label>}
          <textarea className="twui-input" rows={5} maxLength={20000} value={text} aria-label={t(`lifecycle.mode.${intent}`)} placeholder={t(`lifecycle.placeholder.${intent}`)} onChange={e => write(e.target.value)} />
        </fieldset>
        <div className="twlp-heading"><div className="twui-row">{asked && agent.start && <Button disabled={busy} icon="bot" onClick={handle}>{common(`questions.${l.kind}Label`)}</Button>}{intent === 'reply' && draft && <Button variant="danger" disabled={busy} onClick={() => setDiscarding(true)}>{t('draft.discard')}</Button>}</div><Button variant="primary" busy={busy} disabled={!canAct || !draftsLoaded} onClick={() => setReview(last)}>{t(`lifecycle.preview.${intent}`)}</Button></div>
        {reviewing && <Confirm
          title={t(`lifecycle.preview.${intent}`)} description={t(`lifecycle.effect.${intent}`, { name: personName(members.find(m => m.userId === to) ?? { id: '', name: null, handle: '', image: null }) ?? '' })}
          confirmLabel={t(`lifecycle.confirm.${intent}`)} cancelLabel={t('compose.back')}
          busy={busy} confirmDisabled={!canAct || !draftsLoaded} onCancel={() => setReview(null)} onConfirm={() => void send()}>
          {text.trim() && <div className="twlp-review-text twlp-text">{text.trim()}</div>}
        </Confirm>}
        {discarding && draft && <Confirm confirmDanger title={t('draft.discard')} description={t('lifecycle.discardHint')} confirmLabel={t('lifecycle.confirmDiscard')} cancelLabel={t('cancel')} busy={busy} onCancel={() => setDiscarding(false)} onConfirm={() => void run(async () => { await api.team('DELETE', `${base}/loop-drafts/${encoded(draft.id)}`); setTexts(old => ({ ...old, reply: '' })); setDiscarding(false); setReview(null); return true; })} />}
      </section>}

    </div>
  </>;
}
type Invitation = { id: string; inviterId: string; usedAt: string | null; expiresAt: string };
function Invite({ state, team, me, variant = 'primary' }: { state: PanelState; team: string; me?: string; variant?: 'primary' | 'ghost' }) {
  const t = useWords();
  const [shown, setShown] = useState(false);
  return <><Button variant={variant} icon="mailPlus" className={variant === 'ghost' ? 'twlp-members-invite' : undefined} onClick={() => setShown(true)}>{t('invitation.action')}</Button>{shown && <InvitationDialog state={state} team={team} me={me} close={() => setShown(false)} />}</>;
}
function InvitationDialog({ state, team, me, close }: { state: PanelState; team: string; me?: string; close(): void }) {
  const t = useWords(); const common = useT(); const path = `${pathFor(team)}/invites`;
  const linkId = useId();
  const [invites, reload] = useRead(() => api.team<Invitation[]>('GET', path), [team]);
  const [created, setCreated] = useState<(Invitation & { token: string })>();
  const [busy, setBusy] = useState(false), [failed, setFailed] = useState(false), [copied, setCopied] = useState(false);
  const link = created ? `${state.server}/teams?${new URLSearchParams({ invite: created.token })}` : '';
  const run = async (work: () => Promise<void>) => { if (busy) return; setBusy(true); setFailed(false); try { await work(); reload(); } catch { setFailed(true); } finally { setBusy(false); } };
  const own = (invites ?? []).filter(i => i.inviterId === me && !i.usedAt && Date.parse(i.expiresAt) > Date.now());
  return <Confirm title={t('invitation.title', { team: state.teams.find(x => x.id === team)?.name ?? '' })} description={t('invitation.approval')} confirmLabel={t('compose.done')} cancelLabel={common('common.cancel')} busy={busy} onConfirm={close} onCancel={close}>
    {created ? <section className="twlp-invite-link" aria-label={t('invites.link')}>
      <label htmlFor={linkId}>{t('invites.link')}</label>
      <div className="twlp-invite-copy">
        <Input id={linkId} readOnly value={link} onFocus={e => e.currentTarget.select()} />
        <Button disabled={busy} onClick={() => void run(async () => { await navigator.clipboard.writeText(link); setCopied(true); })}>{copied ? common('artifacts.copied') : common('artifacts.copyLink')}</Button>
      </div>
      <p className="twui-muted">{t('invitation.oneUse')}</p>
    </section> : <Button busy={busy} onClick={() => void run(async () => { setCreated(await api.team<Invitation & { token: string }>('POST', path, { body: {} })); })}>{t('invitation.create')}</Button>}
    {(failed || invites === null) && <p role="alert">{common('loops.failed')} <Button onClick={reload}>{common('common.retry')}</Button></p>}
    {own.length > 0 && <details className="twlp-invite-history"><summary>{t('invitation.mine', { count: own.length })}</summary><ul>{own.map(i => <li key={i.id} className="twlp-heading"><span>{t('invites.expires', { at: new Date(i.expiresAt).toLocaleString(common.locale) })}</span><Button variant="danger" disabled={busy} onClick={() => void run(async () => { await api.team('DELETE', `${path}/${encoded(i.id)}`); if (created?.id === i.id) setCreated(undefined); })}>{t('invites.revoke')}</Button></li>)}</ul></details>}
    <p className="twui-muted">{t('invitation.private')}</p>
  </Confirm>;
}

const styles = `
.twlp-home-quick{display:flex;flex-direction:column;gap:12px;container-type:inline-size}
.twlp-home-quick p{margin:0;font-size:12px;line-height:1.65;color:var(--twui-fg-muted)}
.twlp-home-shortcuts{display:grid;gap:12px}
.twlp-home-shortcut{display:flex;flex-direction:column;align-items:flex-start;gap:8px;min-width:0;padding:16px;border:1px solid var(--twui-border);border-radius:8px;background:var(--twui-surface);color:var(--twui-fg);font:inherit;text-align:left;cursor:pointer}
.twlp-home-shortcut>strong{font-size:14px;font-weight:500}
.twlp-home-shortcut>span{font-size:12px;line-height:1.65;color:var(--twui-fg-muted)}
.twlp-home-shortcut>svg{color:var(--twui-fg-muted)}
.twlp-home-shortcut>svg:last-child{align-self:flex-end;margin-top:auto}
.twlp-home-shortcut:enabled:hover{border-color:var(--twui-border-strong);background:var(--twui-hover)}
.twlp-home-shortcut:disabled{opacity:.5;cursor:default}
.twlp-home-shortcut:focus-visible{outline:2px solid var(--twui-focus);outline-offset:2px}
@container(min-width:520px){.twlp-home-shortcuts{grid-template-columns:repeat(3,minmax(0,1fr))}}

.twlp-home-table-wrap{min-width:0;overflow-x:auto;border:1px solid var(--twui-border);border-radius:8px}
.twlp-home-table{width:100%;min-width:512px;border-collapse:collapse;text-align:left;font-size:12px;line-height:1.5}
.twlp-home-table th,.twlp-home-table td{padding:12px 16px;vertical-align:middle}
.twlp-home-table th{font-weight:500;color:var(--twui-fg-muted);background:var(--twui-surface-muted);border-bottom:1px solid var(--twui-border)}
.twlp-home-table tbody tr+tr{border-top:1px solid var(--twui-border)}
.twlp-home-table tbody tr:hover{background:var(--twui-hover)}
.twlp-home-table td{color:var(--twui-fg-muted)}
.twlp-home-table td:first-child:not([colspan]){width:100%;max-width:0}
.twlp-home-table td:nth-child(n+3),.twlp-home-table th:last-child{white-space:nowrap}
.twlp-home-table td:last-child:not([colspan]),.twlp-home-table th:last-child{text-align:right}
.twlp-home-title{display:flex;align-items:center;gap:8px;width:100%;min-width:0;padding:0;border:0;background:transparent;color:var(--twui-fg);font:inherit;font-size:14px;text-align:left;cursor:pointer}
.twlp-home-title>.twlp-home-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}
.twlp-home-title>svg{color:var(--twui-fg-muted)}
.twlp-home-title:hover>.twlp-home-label{text-decoration:underline}
.twlp-home-title:focus-visible{outline:2px solid var(--twui-focus);outline-offset:2px}
.twlp-home-categories{display:flex;flex-wrap:wrap;gap:4px 8px}
.twlp-home-categories>span{white-space:nowrap}

.twlp-recipient-chip{display:flex;align-items:center;gap:8px;min-height:36px;max-width:100%;padding:0 12px;border:0;border-radius:999px;background:var(--twui-surface-muted);color:var(--twui-fg);cursor:pointer}
.twlp-recipient-chip>span{max-width:256px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.twlp-recipient-chip:hover{background:var(--twui-hover)}
.twlp-recipient-chip:disabled{opacity:.5;cursor:default}
.twlp-recipient-layer{position:fixed;z-index:1000;width:288px;max-width:calc(100vw - 32px);overflow:auto;border:1px solid var(--twui-border);border-radius:12px;background:var(--twui-surface);color:var(--twui-fg);box-shadow:0 10px 24px #00000020}
.twlp-recipient-popup{display:flex;flex-direction:column;gap:8px;padding:12px;min-width:0}
.twlp-recipient-popup>input.twui-input{width:100%;flex:none;height:36px;min-height:36px}
.twlp-recipient-popup ul{list-style:none;margin:0;padding:0;max-height:208px;overflow:auto}
.twlp-recipient-popup label{display:flex;align-items:center;gap:8px;min-height:44px;padding:0 8px;border-radius:6px;font-size:14px;cursor:pointer}
.twlp-recipient-popup>label{min-height:40px}
.twlp-recipient-popup label:hover{background:var(--twui-hover)}
.twlp-recipient-popup label>input{flex:none;margin:0;accent-color:var(--twui-primary);cursor:pointer}
.twlp-recipient-popup label>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.twlp-recipient-popup>p{margin:0;font-size:12px}
.twlp-recipient-popup>.twui-btn{width:100%}

.twlp-invite-history>summary{cursor:pointer;user-select:none}
.twlp-invite-link{display:flex;flex-direction:column;gap:12px;min-width:0;padding:16px;border:1px solid var(--twui-border);border-radius:12px;background:var(--twui-surface-muted)}
.twlp-invite-link>label{font-size:12px;font-weight:500;color:var(--twui-fg-muted)}
.twlp-invite-link>p{margin:0;font-size:12px;line-height:1.5}
.twlp-invite-copy{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;min-width:0}
.twlp-invite-copy>.twui-input{width:100%;min-width:0;font-family:var(--twui-mono);font-size:12px}
.twlp-invite-copy>.twui-btn{white-space:nowrap}
@media(max-width:480px){.twlp-invite-copy{grid-template-columns:minmax(0,1fr)}.twlp-invite-copy>.twui-btn{justify-self:start}}
.twlp{display:flex;flex-direction:column;gap:28px;min-width:0;container-type:inline-size}
.twlp h2,.twlp h3,.twlp p{margin:0}
.twlp h2{font-size:20px;line-height:1.4;font-weight:600;letter-spacing:-.02em}
.twlp h3{font-size:14px;font-weight:500}
.twlp p{line-height:1.65}
.twlp ul,.twlp ol{list-style:none;padding:0;margin:0}
.twlp button{font:inherit}
.twlp .twui-muted{font-size:12px}
.twlp-heading{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}
.twlp-grid{display:grid;gap:40px;align-items:start;min-width:0}
.twlp-main,.twlp-guide,.twlp-bounded{display:flex;min-width:0;flex-direction:column;gap:28px}
.twlp-solo{max-width:768px;padding:16px 0}
.twlp-solo>.twlp-note{border:1px solid var(--twui-border)}
.twlp-solo>h2,.twlp-solo>p{max-width:576px}
.twlp-solo>h2{font-size:28px}
.twlp-note>.twui-btn{align-self:flex-start}
.twlp-main>header{display:flex;flex-direction:column;gap:4px}
.twlp-bounded{width:100%;max-width:672px;align-self:flex-start;padding-bottom:32px}
.twlp-members{display:flex;flex-direction:column;gap:16px;border-top:1px solid var(--twui-border);padding-top:24px;scroll-margin-top:24px}
.twlp .twlp-members>header{display:flex;flex-direction:column;gap:4px}
.twlp .twlp-members h2{font-size:14px;font-weight:500;letter-spacing:normal}
.twlp-members-search{display:flex;align-items:center;gap:8px;height:36px;border-bottom:1px solid var(--twui-border);color:var(--twui-fg-muted)}
.twlp-members-search>input{flex:1;min-width:0;width:100%;padding:0;border:0;border-radius:0;background:transparent;color:var(--twui-fg);font:inherit;font-size:14px;outline:none}
.twlp-members-search>input::placeholder{color:var(--twui-fg-muted);opacity:1}
.twlp-members-search:focus-within{outline:2px solid var(--twui-focus);outline-offset:2px}
.twlp-members .twlp-person>span{overflow:hidden}
.twlp-members .twlp-person strong,.twlp-members .twlp-person .twui-muted{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.twlp-members .twlp-person>svg:last-child{color:var(--twui-fg-muted)}
.twlp-members .twlp-person:hover>svg:last-child{color:var(--twui-fg)}
.twlp-members-everyone{display:flex;align-items:center;gap:8px;min-height:44px;padding:0 8px;border:0;border-radius:6px;background:transparent;color:var(--twui-fg-muted);text-align:left;cursor:pointer}
.twlp-members-everyone>svg:last-child{margin-left:auto}
.twlp-members-everyone:hover{background:var(--twui-hover);color:var(--twui-fg)}
.twlp-members>.twlp-members-invite{justify-content:flex-start;min-height:36px}
.twlp-members>ul{max-height:320px;overflow-y:auto}
.twlp-person{display:flex;align-items:center;gap:10px;min-height:56px;padding:8px;width:100%;text-align:left;border:0;background:transparent;color:inherit;border-radius:6px}
.twlp-person>span{display:flex;flex:1;min-width:0;flex-direction:column}
.twlp-person strong{font-weight:500}
.twlp button.twlp-person{cursor:pointer}
.twlp button.twlp-person:hover,.twlp-example:hover{background:var(--twui-hover)}
.twlp-main{container:loop-list / inline-size}
.twlp-list-wrap{overflow:visible}
.twlp-list-table{min-width:0}
.twlp-list-table :is(td,th){padding:9px 12px;white-space:nowrap}
.twlp-list-table th:first-child{border-top-left-radius:8px}
.twlp-list-table th:last-child{border-top-right-radius:8px}
.twlp-row-copy{display:grid;flex:1;min-width:0;gap:1px}
.twlp-row-copy>*{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.twlp-row-copy strong{font-weight:500}
.twlp-row-copy>span{font-size:12px;color:var(--twui-fg-muted)}
.twlp-home-title:hover .twlp-row-copy strong{text-decoration:underline}
.twlp-state{display:flex;align-items:flex-start;flex-direction:column;gap:2px;white-space:normal;max-width:15em;overflow-wrap:anywhere}
@container loop-list (min-width:601px){.twlp-state{width:max-content;min-width:8em}}
.twlp-actions{display:flex;align-items:center;justify-content:flex-end;gap:4px}
@container loop-list (max-width:600px){
.twlp-list-table,.twlp-list-table tbody{display:block}
.twlp-list-table thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.twlp-list-table tbody tr{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;padding:10px 12px;gap:6px 8px}
.twlp-list-table tbody td:first-child:not([colspan]){max-width:none;grid-column:1/-1}
.twlp-list-table tbody td{padding:0;min-width:0;white-space:normal;overflow-wrap:anywhere}
.twlp-list-table tbody td:nth-child(3){text-align:right}
.twlp-list-table tbody td:nth-child(4){grid-column:1/-1}
.twlp-list-table tbody td:nth-child(4):has(.twlp-actions:empty){display:none}
.twlp-state{max-width:none;flex-direction:row;flex-wrap:wrap;gap:4px 8px}
}
.twlp-tier{display:flex;flex-direction:column;gap:8px}
.twlp-tier>h2{font-size:14px;color:var(--twui-fg-muted);font-weight:500}
.twlp-steps{display:grid;gap:20px}
.twlp-steps li{display:flex;flex-direction:column;gap:8px;border-top:1px solid var(--twui-border);padding-top:16px}
.twlp-examples{display:grid;gap:12px}
.twlp-example{display:flex;flex-direction:column;gap:6px;border:0;border-radius:8px;text-align:left;color:inherit;background:transparent;padding:16px 8px;cursor:pointer}
.twlp-note{display:flex;flex-direction:column;gap:8px;background:var(--twui-surface-muted);padding:20px;border-radius:12px}
.twlp-source-edit{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px}
.twlp-picker{display:grid;gap:4px;max-height:220px;overflow:auto;padding:6px;border:1px solid var(--twui-border);border-radius:10px}
.twlp-picker>button{display:flex;align-items:center;gap:8px;text-align:left;overflow-wrap:anywhere;background:none;color:inherit;font:inherit;border:0;padding:8px;cursor:pointer}
.twlp-picker>button:hover{background:var(--twui-hover)}
.twlp-sources{display:grid;gap:8px;min-width:0;container-type:inline-size}
.twlp-event>div:last-child{min-width:0}
.twlp-event .twlp-sources{margin-top:8px}
.twlp .twlp-reference{display:flex;align-items:center;text-align:left;color:var(--twui-fg);font:inherit;gap:12px;min-width:0;width:100%;padding:12px 14px;background:var(--twui-surface-muted);border:1px solid var(--twui-border);border-radius:12px;cursor:pointer}
.twlp .twlp-reference:enabled:hover{background:var(--twui-hover);border-color:var(--twui-fg-muted)}
.twlp .twlp-reference:disabled{cursor:default;color:var(--twui-fg-muted)}
.twlp-source-icon{align-self:flex-start;display:grid;place-items:center;width:34px;height:34px;border-radius:9px;background:var(--twui-surface);border:1px solid var(--twui-border);flex:none}
.twlp-source-body{flex:1;min-width:0;display:grid;gap:3px;overflow-wrap:anywhere;line-height:1.5}
.twlp-source-body>.twui-muted{font-size:12px}
.twlp-source-quote{margin-top:5px;border-left:2px solid var(--twui-border);padding-left:10px;white-space:pre-wrap;font-size:13px}
@container(max-width:340px){.twlp .twlp-reference{padding:10px;gap:8px}.twlp-source-icon{width:26px;height:26px}}
@container(max-width:230px){.twlp-reference>.twlp-source-icon,.twlp-reference>svg{display:none}.twlp-source-quote{padding-left:6px}}
.twlp-back{align-self:flex-start}
.twlp-compose{display:flex;flex-direction:column;gap:16px}
.twlp-compose>header{display:flex;flex-direction:column;gap:8px}
.twlp-editor{display:flex;flex-direction:column;gap:16px;min-width:0;margin:0;border:1px solid var(--twui-border);border-radius:16px;padding:20px;background:var(--twui-bg);box-shadow:0 1px 2px #00000005}
.twlp-editor:focus-within{border-color:var(--twui-border-strong)}
.twlp-editor-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}
.twlp-editor>textarea,.twlp-editor>input{border:0;background:transparent;border-radius:0;padding:4px 0;box-shadow:none}
.twlp-editor>textarea{resize:vertical;min-height:160px;line-height:1.65;font-size:14px}
.twlp-editor details>div{padding-top:12px}
.twlp-send-hint{text-align:right}
.twlp-text{white-space:pre-wrap;overflow-wrap:anywhere}
.twlp-review-text{max-height:45vh;overflow:auto;padding:12px;border-radius:var(--twui-radius-md);background:var(--twui-surface-muted);overflow-wrap:anywhere}
.twlp-thread-grid{display:grid;align-items:start;gap:16px;grid-template-columns:minmax(0,1fr)}
@media(min-width:900px){.twlp-thread-grid:has(.twlp-compose){grid-template-columns:minmax(0,1fr) minmax(0,.9fr)}}
.twlp-thread-history{min-width:0}
.twlp-thread-history .twlp-divider{padding-left:24px}
.twlp-event{position:relative;display:flex;align-items:flex-start;gap:10px;padding:8px 8px 8px 24px;scroll-margin-top:24px}
.twlp-event::before{content:'';position:absolute;left:5px;top:0;bottom:0;border-left:1px solid var(--twui-border)}
.twlp-event[data-first=true]::before{top:17px}.twlp-event[data-last=true]::before{bottom:auto;height:17px}.twlp-event[data-first=true][data-last=true]::before{display:none}
.twlp-event::after{content:'';position:absolute;left:1px;top:12px;width:9px;height:9px;border:2px solid var(--twui-fg-muted);border-radius:50%;background:var(--twui-surface)}
.twlp-event[data-first=true]::after{background:var(--twui-fg);border-color:var(--twui-fg)}
.twlp-thread-progress>h3{position:relative;padding:6px 0 6px 24px}
.twlp-thread-progress:has(.twlp-event)>h3::before{content:'';position:absolute;left:5px;inset-block:0;border-left:1px solid var(--twui-border)}
.twlp-thread-progress>p{padding-left:24px}
.twlp-thread-grid>.twlp-compose{min-width:0;border:1px solid var(--twui-border);border-radius:var(--twui-radius-lg);padding:14px}
.twlp-event>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
.twlp-event:target{background:var(--twui-surface-muted)}
.twlp-events{display:flex;flex-direction:column;gap:0!important}
.twlp-divider{border-top:1px solid var(--twui-border);padding-top:20px;display:flex;flex-direction:column;gap:20px}
.twlp-result{border-left:2px solid var(--twui-border-strong);padding-left:16px;display:flex;flex-direction:column;gap:8px}
.twlp summary{cursor:pointer;color:var(--twui-fg-muted);font-size:12px}
.twlp button:focus-visible,.twlp a:focus-visible,.twlp summary:focus-visible{outline:2px solid var(--twui-focus);outline-offset:2px}
.twlp button[aria-pressed=true]{background:var(--twui-active);font-weight:500}

@container(min-width:560px){.twlp-steps{grid-template-columns:repeat(3,minmax(0,1fr))}
.twlp-examples{grid-template-columns:repeat(2,minmax(0,1fr))}
}

@container(min-width:960px){.twlp-grid:not([data-solo]){grid-template-columns:minmax(0,1fr) 256px}
.twlp-members{position:sticky;top:24px;border-top:0;border-left:1px solid var(--twui-border);padding:0 0 0 24px}
}

@container(max-width:559px){
.twlp-editor{padding:16px}
}

`;
