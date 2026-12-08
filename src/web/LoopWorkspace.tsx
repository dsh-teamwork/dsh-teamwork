/** The panel's Loops workspace: the console's list, people rail and reviewed, bounded composers, using host-held credentials. */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Badge, Button, Confirm, Icon, Input, Portal, Tabs } from '@dsh-teamwork/ui';
import type { PanelState } from '../panel.js';
import { accountImage } from '../team-icon.js';
import { api } from './api.js';
import { ActionMenu, AgentSource, ago, personName, useAgent, useRead } from './common.js';
import { PersonAvatar } from './PersonAvatar.js';
import { dueLabel, later, loopPrompt, type Draft, type Person, type Summary } from './Loops.js';
import { RowsSkeleton } from './Loading.js';
import { useT, type PanelMessage } from './messages.js';

type Box = 'waiting' | 'mine' | 'done' | 'all';
type Member = Person & { userId: string };
type Event = { id: string; type: string; by: Person; body: string; to: Person | null; actor: string; computer: string; sessionId: string; createdAt: string };
type Detail = Summary & { assist: boolean; digest: string | null; events: Event[]; participants: { person: Person; role: string; state: string }[]; unreadable: Draft['unreadable'] | null };
type View = { kind: 'list' } | { kind: 'loop'; id: string } | { kind: 'draft'; id: string } | { kind: 'new'; to?: string; everyone?: boolean; example?: Summary['kind'] };
type Intent = 'reply' | 'follow-up' | 'complete' | 'forward' | 'decline';
type Fields = { kind: Summary['kind']; title: string; body: string; everyone: boolean; to: string[]; due: string };
type Suggestion = { text: string; evidence: { eventId: string; quote: string }[] };
type Guidance = { basedOn: string; action: Suggestion | null; gaps: Suggestion[]; followUp: string; conclusion: Suggestion | null };
const kinds = ['ask', 'do', 'review', 'handoff'] as const;
const pathFor = (team: string) => `teams/${encodeURIComponent(team)}`;
const encoded = encodeURIComponent;
const isOpen = (l: Summary) => ['pending', 'in_progress', 'awaiting'].includes(l.state);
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

export function LoopWorkspace({ state, team, me, notify, actionsTarget }: { actionsTarget: Element | null; state: PanelState; team: string; me?: string; notify(message: string, tone?: 'neutral' | 'danger'): void }) {
  const t = useWords();
  const common = useT();
  const agent = useAgent();
  const base = pathFor(team);
  const [view, setView] = useState<View>({ kind: 'list' });
  const [box, setBox] = useState<Box>('waiting');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [failure, setFailure] = useState(false);
  const [members, reloadMembers] = useRead(() => api.team<{ members: Omit<Member, 'id'>[] }>('GET', base).then(x => x.members.map(m => ({ ...m, id: m.userId }))), [team]);
  const [list, reloadList] = useRead(() => api.team<{ loops: Summary[]; assist: boolean; counts: Partial<Record<Box, number>> }>('GET', `${base}/loops`, { query: { box } }), [team, box]);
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
    try { const got = await work(); if (success) notify(success); refresh(); return got; }
    catch { setFailure(true); notify(common('loops.failed'), 'danger'); return undefined; }
    finally { lock.current = false; setBusy(false); }
  };
  const act = (l: Summary, action: string, body: Record<string, unknown> = {}) => run(() => api.team<Detail>('POST', `${base}/loops/${encoded(l.id)}/${action}`, { body }));
  const handle = async (l: Summary) => {
    const got = await run(async () => {
      if (l.myState !== 'in_progress') await api.team('POST', `${base}/loops/${encoded(l.id)}/claim`, { body: {} });
      return api.team<Detail>('GET', `${base}/loops/${encoded(l.id)}`);
    });
    if (got) agent.start?.(loopPrompt(common, got, false));
  };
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
  const row = (l: Summary) => <li className="twlp-row" key={l.id}>
    <button className="twlp-row-main" aria-label={l.title} onClick={() => openLoop(l.id)}>{avatar(l.owner)}<span className="twlp-row-copy">
      <span className="twui-muted">{t(l.owner.id === me ? 'workspace.yours' : 'workspace.from', { name: personName(l.owner) ?? '' })}</span><strong>{l.title}</strong>
      <span className="twui-muted">{l.brief || t(l.state === 'done' ? 'workspace.closed' : l.state === 'declined' ? 'workspace.declined' : l.owner.id === me ? l.state === 'awaiting' ? 'workspace.reviewReply' : 'workspace.waitingReply' : answering(l, me ?? '') ? 'workspace.replyNeeded' : 'workspace.following')}</span>
    </span></button>
    {l.audience === 'everyone' && <span className="twui-muted">{t('progress', l.progress)}</span>}
    {box !== 'waiting' ? <><Badge outline>{t(`state.${l.state}`)}</Badge><span className="twui-muted">{ago(common, l.updatedAt)}</span></> : <>
      <Button size="sm" disabled={busy} onClick={() => answering(l, me ?? '') && agent.start ? void handle(l) : openLoop(l.id)}>{t(answering(l, me ?? '') ? 'handle' : 'readReplies')}</Button>
      <ActionMenu label={t('more')} items={[
        ...(l.snoozedUntil ? [{ label: t('snooze.wake'), onSelect: () => void act(l, 'snooze', { until: null }) }] : []),
        { label: t('snooze.hour'), onSelect: () => void act(l, 'snooze', { until: later().hour.toISOString() }) },
        { label: t('snooze.tomorrow'), onSelect: () => void act(l, 'snooze', { until: later().tomorrow.toISOString() }) },
      ]} />
    </>}
    {l.dueAt && isOpen(l) && <Badge outline tone={Date.parse(l.dueAt) < Date.now() ? 'warning' : 'neutral'}>{dueLabel(common, l.dueAt)}</Badge>}
  </li>;
  const tiers = loopTiers(list?.loops ?? []);
  const tier = (title: string, rows: Summary[]) => rows.length > 0 && <section className="twlp-tier"><h2>{title}</h2><ul>{rows.map(row)}</ul></section>;
  const solo = !!members && others.length === 0;
  const draft = view.kind === 'draft' ? drafts?.find(d => d.id === view.id) : undefined;
  return <div className="twlp">
    <style>{styles}</style>
    {view.kind === 'list' ? <>
      {!solo && <Portal into={actionsTarget}><Button variant="primary" icon="plus" onClick={() => setView({ kind: 'new' })}>{t('new')}</Button></Portal>}
      {members === null && error}
      {solo && <section className="twlp-guide twlp-solo"><h2>{t('solo.title')}</h2><p className="twui-muted">{t('solo.lead')}</p>{steps}<div className="twlp-note"><h3>{t('solo.start')}</h3><p>{t('solo.invite')}</p>{invite}</div></section>}
      {(!solo || !!list?.loops.length || !!drafts?.length) && <div className="twlp-grid" data-solo={solo || undefined}><div className="twlp-main">
        <Tabs<Box> label={t('title')} value={box} onChange={setBox} items={(state.teams.find(x => x.id === team)?.role === 'admin' ? ['waiting', 'mine', 'done', 'all'] as const : ['waiting', 'mine', 'done'] as const).map(id => ({ id, label: t(`box.${id}`), count: counts?.[id] }))} />
        {(list === null || (box === 'waiting' && drafts === null)) && error}
        {(list === undefined || (box === 'waiting' && drafts === undefined)) && <RowsSkeleton count={3} />}
        {list && drafts && list.loops.length === 0 && (box !== 'waiting' || drafts.length === 0) && <section className="twlp-guide" aria-label={t('guide.label')}><h2>{t(`empty.${box}`)}</h2><p className="twui-muted">{t('guide.lead')}</p>{steps}<h3>{t('guide.try')}</h3><div className="twlp-examples">{kinds.map(kind => <button key={kind} className="twlp-example" onClick={() => setView({ kind: 'new', example: kind })}><strong>{t(`guide.examples.${kind}.title`)}</strong><span className="twui-muted">{t(`guide.examples.${kind}.hint`)}</span></button>)}</div><p className="twui-muted">{t('guide.unsent')}</p></section>}
        {list && (list.loops.length > 0 || (box === 'waiting' && !!drafts?.length)) && <>
          {box === 'waiting' && <header><h2>{t(tiers.soon.length + tiers.rest.length + (drafts?.length ?? 0) ? 'workspace.needsYou' : 'workspace.caughtUp')}</h2><p className="twui-muted">{t(tiers.soon.length + tiers.rest.length ? 'workspace.next' : 'workspace.laterHint')}</p></header>}
          {box === 'waiting' && !!drafts?.length && <section className="twlp-tier"><h2>{t('tier.drafts', { count: drafts.length })}</h2><ul>{drafts.map(d => <li key={d.id}><button className="twlp-draft" onClick={() => setView({ kind: 'draft', id: d.id })}><Badge outline>{t(d.actor === 'agent' ? 'draft.byAgent' : 'draft.byYou')}</Badge><span className="twlp-row-copy"><strong>{d.loop ? t('draft.replyTo', { title: d.loop.title }) : d.title}</strong><span className="twui-muted">{d.body}</span></span><span className="twui-muted">{ago(common, d.updatedAt)}</span></button></li>)}</ul></section>}
          {box !== 'waiting' ? <ul>{list.loops.map(row)}</ul> : <>{tier(t('tier.soon'), tiers.soon)}{tier(t('tier.rest'), tiers.rest)}{tiers.deferred.length > 0 && <details><summary>{t('tier.later', { count: tiers.deferred.length })}</summary><ul>{tiers.deferred.map(row)}</ul></details>}</>}
        </>}
      </div>{!solo && <aside id="twlp-members" className="twlp-members" aria-label={t('members.title')}><header><h2>{t('members.title')}</h2><p className="twui-muted">{t('members.hint')}</p></header>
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
      {view.kind === 'new' ? <Composer key={`new:${view.to}:${view.example}:${view.everyone}`} members={others} assist={!!list?.assist} busy={busy} initial={view} run={run} base={base} opened={openLoop} />
        : view.kind === 'draft' ? drafts === undefined ? <RowsSkeleton count={3} /> : drafts === null ? error : draft ? <Composer key={draft.id} members={others} assist={false} busy={busy} draft={draft} run={run} base={base} opened={openLoop} discarded={back} /> : <p>{t('draft.gone')}</p>
        : detail === undefined ? <RowsSkeleton count={4} /> : !detail ? error : <LoopThread key={`${detail.id}:${me}`} l={detail} me={me ?? ''} members={others} base={base} busy={busy} run={run} handle={() => void handle(detail)} draft={drafts?.find(d => d.loop?.id === detail.id)} draftsLoaded={drafts !== undefined} avatar={avatar} />}
    </>}
  </div>;
}

type Run = <T>(work: () => Promise<T>, success?: string) => Promise<T | undefined>;
function Recipients({ f, change, members }: { f: Fields; change(f: Fields): void; members: Member[] }) {
  const t = useWords(); const [query, setQuery] = useState('');
  return <details className="twlp-recipients"><summary>{f.everyone ? t('members.everyone') : members.filter(m => f.to.includes(m.userId)).map(m => personName(m)).join(', ') || t('compose.choose')}</summary><div>
    <Input type="search" value={query} placeholder={t('members.search')} aria-label={t('members.search')} onChange={e => setQuery(e.target.value)} />
    <label><input type="checkbox" checked={f.everyone} onChange={e => change({ ...f, everyone: e.target.checked })} />{t('members.everyone')}</label>
    {members.filter(m => `${m.name ?? ''} ${m.handle}`.toLocaleLowerCase().includes(query.replace(/^@/, '').toLocaleLowerCase())).map(m => <label key={m.userId}><input type="checkbox" checked={!f.everyone && f.to.includes(m.userId)} onChange={e => change({ ...f, everyone: false, to: e.target.checked ? [...new Set([...f.to, m.userId])] : f.to.filter(id => id !== m.userId) })} />{personName(m)}</label>)}
  </div></details>;
}
function Warnings({ list }: { list: Draft['unreadable'] }) {
  const t = useT();
  return <>{list.map(u => <p key={u.ref} role="alert" className="twlp-note">{t('loops.draft.cannotRead', { people: u.people.map(p => personName(p) ?? p.handle).join(', ') })}</p>)}</>;
}
function Composer({ members, assist, busy, initial, draft, run, base, opened, discarded }: { members: Member[]; assist: boolean; busy: boolean; initial?: Extract<View, { kind: 'new' }>; draft?: Draft; run: Run; base: string; opened(id: string): void; discarded?(): void }) {
  const t = useWords();
  const [f, setF] = useState<Fields>(() => ({ kind: draft?.kind ?? initial?.example ?? 'ask', title: draft?.title ?? (initial?.example ? t(`guide.examples.${initial.example}.title`) : ''), body: draft?.body ?? (initial?.example ? t(`guide.examples.${initial.example}.body`) : ''), everyone: draft?.everyone ?? initial?.everyone ?? false, to: draft?.to.map(p => p.id) ?? (initial?.to ? [initial.to] : []), due: localDate(draft?.dueAt) }));
  const [review, setReview] = useState(!!draft);
  const [discarding, setDiscarding] = useState(false);
  const [warnings, setWarnings] = useState(draft?.unreadable ?? []);
  const at = draft ? `${base}/loop-drafts/${encoded(draft.id)}` : `${base}/loops`;
  const preview = () => { setF(old => ({ ...old, title: old.title.trim() || Array.from(old.body.trim().split('\n')[0]).slice(0, 120).join('') })); setReview(true); };
  const shape = async () => {
    const got = await run(() => api.team<{ kind: Summary['kind']; title: string; body: string; everyone: boolean; to: string[]; dueAt: string | null }>('POST', `${base}/loops/read`, { body: { text: f.body.trim(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone } }));
    if (got) { setF(old => ({ ...got, everyone: got.everyone || (!got.to.length && old.everyone), to: got.everyone ? [] : got.to.length ? got.to : old.to, due: localDate(got.dueAt) })); setReview(true); }
  };
  const send = async () => {
    const got = await run(async () => {
      if (draft) {
        const updated = await api.team<Draft>('PUT', at, { body: draft.loop ? { body: f.body.trim(), refs: draft.refs } : { ...sent(f), refs: draft.refs, ...(draft.subject ? { subject: draft.subject } : {}) } });
        if (JSON.stringify(updated.unreadable) !== JSON.stringify(warnings) && updated.unreadable.length) { setWarnings(updated.unreadable); return null; }
        return api.team<Detail>('POST', `${at}/send`, { body: {} });
      }
      return api.team<Detail>('POST', at, { body: sent(f) });
    });
    if (got) opened(got.id);
  };
  return <section className="twlp-bounded twlp-compose"><header><h2>{t(draft ? draft.loop ? 'lifecycle.draftReply' : 'lifecycle.draftOpening' : 'compose.title')}</h2><p className="twui-muted">{t(draft ? draft.actor === 'agent' ? 'draft.agentHint' : 'draft.hint' : assist ? 'compose.lead' : 'compose.manualLead')}</p></header>
    <fieldset disabled={busy || discarding} className="twlp-editor">
      <div className="twlp-editor-head">{draft?.loop ? <span>{t('lifecycle.replyingTo', { name: personName(draft.loop.owner) ?? '' })}</span> : <Recipients f={f} change={setF} members={members} />}{review && <span className="twui-muted">{t('compose.reviewing')}</span>}</div>
      {review && !draft?.loop && <Input aria-label={t('titleLabel')} maxLength={120} value={f.title} placeholder={t('workspace.titlePlaceholder')} onChange={e => setF({ ...f, title: e.target.value })} />}
      <textarea className="twui-input" rows={7} maxLength={20000} value={f.body} aria-label={t(draft?.loop ? 'reply' : review ? 'bodyLabel' : 'compose.input')} placeholder={t('compose.placeholder')} onChange={e => setF({ ...f, body: e.target.value })} onKeyDown={e => { if (!review && !busy && !e.repeat && !e.nativeEvent.isComposing && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (f.body.trim()) assist && Array.from(f.body.trim()).length <= 2000 && members.length ? void shape() : preview(); } }} />
      {review && !draft?.loop && <details><summary>{t('compose.settings')}</summary><div className="twui-row"><label>{t('kindLabel')}<select className="twui-input" value={f.kind} onChange={e => setF({ ...f, kind: e.target.value as Fields['kind'] })}>{kinds.map(k => <option key={k} value={k}>{t(`kind.${k}`)}</option>)}</select></label><label>{t('dueLabel')}<Input type="datetime-local" value={f.due} onChange={e => setF({ ...f, due: e.target.value })} /></label></div></details>}
    </fieldset><Warnings list={warnings} />
    {!members.length && !draft?.loop && <p className="twui-muted">{t('compose.noPeople')}</p>}
    <div className="twlp-heading"><div className="twui-row">{draft ? <Button variant="ghost" disabled={busy} onClick={() => setDiscarding(true)}>{t('draft.discard')}</Button> : review ? <Button variant="ghost" disabled={busy} onClick={() => setReview(false)}>{t('compose.back')}</Button> : assist && <Button variant="ghost" disabled={busy || !f.body.trim()} onClick={preview}>{t('compose.manual')}</Button>}</div>
      <Button variant="primary" busy={busy} disabled={review ? draft?.loop ? !f.body.trim() : !ready(f) || !members.length : !f.body.trim() || (assist && (Array.from(f.body.trim()).length > 2000 || !members.length))} onClick={() => review ? void send() : assist ? void shape() : preview()}>{t(review ? 'compose.send' : assist ? 'compose.organize' : 'compose.preview')}</Button></div>
    <p className="twui-muted twlp-send-hint">{t(review ? 'compose.sendHint' : 'compose.hint')}</p>
    {discarding && draft && <Confirm title={t('draft.discard')} description={t('lifecycle.discardHint')} confirmLabel={t('lifecycle.confirmDiscard')} cancelLabel={t('cancel')} busy={busy} onCancel={() => setDiscarding(false)} onConfirm={() => void run(async () => { await api.team('DELETE', at); discarded?.(); return true; })} />}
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
  const reviewing = review === last;
  const text = texts[intent];
  const write = (v: string) => setTexts(old => ({ ...old, [intent]: v }));
  const select = (v: Intent) => { setIntent(v); setReview(null); };
  const canAct = (intent === 'complete' || intent === 'forward' || !!text.trim()) && (intent !== 'forward' || !!to);
  const at = `${base}/loops/${encoded(l.id)}`;
  const send = async () => {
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
  const event = (e: Event) => <li id={`twlp-event-${e.id}`} key={e.id} className="twlp-event">{avatar(e.by)}<div><div className="twui-row"><strong>{personName(e.by)}</strong><span className="twui-muted">{t(`event.${e.type}`, { to: e.to ? personName(e.to) ?? '' : '' })}</span><span className="twui-muted">{ago(common, e.createdAt)}</span></div>{e.actor === 'agent' && <p className="twui-muted">{t('drafted')} <AgentSource sessionId={e.sessionId} computer={e.computer} /></p>}{e.body && <p className="twlp-text">{e.body}</p>}</div></li>;
  return <>
    <header><div className="twui-row"><h2>{l.title}</h2><Badge outline>{t(`state.${l.state}`)}</Badge>{l.dueAt && isOpen(l) && <Badge outline>{dueLabel(common, l.dueAt)}</Badge>}</div><p className="twui-muted">{t('line', { kind: t(`kind.${l.kind}`), owner: personName(l.owner) ?? '' })}</p>{l.brief && <div className="twlp-note"><small>{t('briefLabel')}</small><p>{l.brief}</p></div>}</header>
    <Warnings list={l.unreadable ?? []} />
    <div className="twlp-bounded">
      {l.state === 'done' && <section className="twlp-result"><h3>{t('lifecycle.result')}</h3><p className="twlp-text">{[...l.events].reverse().find(e => e.type === 'completed')?.body || t('lifecycle.closedWithoutNote')}</p></section>}
      <section aria-label={t('workspace.request')}><ol>{l.events[0] && event(l.events[0])}</ol></section>
      {isOpen(l) && (owner || asked) && <section className="twlp-compose" aria-label={t('lifecycle.next')}><div className="twlp-heading"><h3>{t(owner ? 'workspace.ownerAction' : 'workspace.responderAction')}</h3>{agent.start && <Button disabled={busy} icon="bot" onClick={asked ? handle : () => agent.start?.(loopPrompt(common, l, true))}>{t(asked ? 'handle' : 'bring')}</Button>}</div>
        {l.assist && <Advice key={`${l.id}:${last}`} l={l} at={at} owner={owner} disabled={busy} canConclude={!texts.complete} fill={(mode, value) => { setTexts(old => ({ ...old, [mode]: old[mode] ? `${old[mode]}\n\n${value}` : value })); select(mode); }} />}
        {owner && l.digest && <details><summary>{t('digestLabel')}</summary><p className="twlp-text">{l.digest}</p><Button variant="ghost" disabled={busy || !!texts.complete} onClick={() => { setTexts(old => ({ ...old, complete: l.digest ?? '' })); select('complete'); }}>{t('useDigest')}</Button></details>}
        <div className="twui-row" role="group" aria-label={t('lifecycle.next')}>{(owner ? l.state === 'awaiting' ? ['complete', 'follow-up'] as const : ['complete'] as const : ['reply'] as const).map(mode => <Button key={mode} variant="ghost" disabled={busy} aria-pressed={intent === mode} onClick={() => select(mode)}>{t(`lifecycle.mode.${mode}`)}</Button>)}
          {asked && <ActionMenu label={t('workspace.otherActions')} items={[
            ...(l.audience === 'members' ? [{ label: t('forward'), onSelect: () => select('forward') }] : []),
            { label: t('decline'), onSelect: () => select('decline') },
          ]} />}
          {(intent === 'forward' || intent === 'decline') && <Badge>{t(`lifecycle.mode.${intent}`)}</Badge>}
        </div>
        <fieldset disabled={busy || !draftsLoaded} className="twlp-editor"><p className="twui-muted">{t(reviewing ? 'compose.reviewing' : `lifecycle.caption.${intent}`)}{intent === 'reply' && draft?.actor === 'agent' && ` · ${t('draft.inReply')}`}</p>
          {intent === 'forward' && <label>{t('forwardTo')}<select className="twui-input" value={to} onChange={e => { setTo(e.target.value); setReview(null); }}><option value="">{t('compose.choose')}</option>{members.filter(m => m.userId !== l.owner.id && !l.participants.some(p => p.person.id === m.userId && p.role === 'responder')).map(m => <option value={m.userId} key={m.userId}>{personName(m)}</option>)}</select></label>}
          <textarea className="twui-input" rows={5} maxLength={20000} value={text} aria-label={t(`lifecycle.mode.${intent}`)} placeholder={t(`lifecycle.placeholder.${intent}`)} onChange={e => write(e.target.value)} />
        </fieldset>
        {reviewing && <p className="twui-muted" role="status">{t(`lifecycle.effect.${intent}`, { name: personName(members.find(m => m.userId === to) ?? { id: '', name: null, handle: '', image: null }) ?? '' })}</p>}
        <div className="twlp-heading"><div className="twui-row">{reviewing && <Button variant="ghost" disabled={busy} onClick={() => setReview(null)}>{t('compose.back')}</Button>}{intent === 'reply' && draft && <Button variant="ghost" disabled={busy} onClick={() => setDiscarding(true)}>{t('draft.discard')}</Button>}</div><Button variant="primary" busy={busy} disabled={!canAct || !draftsLoaded} onClick={() => reviewing ? void send() : setReview(last)}>{t(`lifecycle.${reviewing ? 'confirm' : 'preview'}.${intent}`)}</Button></div>
        {discarding && draft && <Confirm title={t('draft.discard')} description={t('lifecycle.discardHint')} confirmLabel={t('lifecycle.confirmDiscard')} cancelLabel={t('cancel')} busy={busy} onCancel={() => setDiscarding(false)} onConfirm={() => void run(async () => { await api.team('DELETE', `${base}/loop-drafts/${encoded(draft.id)}`); setTexts(old => ({ ...old, reply: '' })); setDiscarding(false); setReview(null); return true; })} />}
      </section>}
      <details className="twlp-divider"><summary>{t('people')} · {l.participants.length}</summary><ul>{l.participants.map(p => <li key={p.person.id} className="twlp-person">{avatar(p.person)}<span>{personName(p.person)}</span><span className="twui-muted">{t(p.role === 'responder' ? `state.${p.state}` : `role.${p.role}`)}</span></li>)}</ul></details>
      <section className="twlp-divider" aria-label={t('workspace.replies')}><h3>{t('workspace.replies')}</h3>{l.events.length <= 1 && <p className="twui-muted">{t('workspace.noReplies')}</p>}<ol className="twlp-events">{l.events.slice(1).map(event)}</ol></section>
    </div>
  </>;
}
function Advice({ l, at, owner, disabled, canConclude, fill }: { l: Detail; at: string; owner: boolean; disabled: boolean; canConclude: boolean; fill(mode: 'complete' | 'follow-up', value: string): void }) {
  const t = useWords(); const [result, setResult] = useState<Guidance>(); const [pending, setPending] = useState(false); const [failed, setFailed] = useState(false);
  const generate = async () => {
    if (pending) return; setPending(true); setFailed(false);
    try { const got = await api.team<Guidance>('POST', `${at}/guidance`, { body: {} }); if (got.basedOn !== l.events[l.events.length - 1]?.id) throw new Error('Stale guidance'); setResult(got); }
    catch { setFailed(true); setResult(undefined); } finally { setPending(false); }
  };
  const evidence = (s: Suggestion) => <div><p>{s.text}</p>{s.evidence.map((e, i) => <a key={i} className="twui-link" href={`#twlp-event-${e.eventId}`}>{t('guidance.source', { who: personName(l.events.find(v => v.id === e.eventId)?.by ?? { id: '', name: null, handle: '', image: null }) ?? '' })}: “{e.quote}” </a>)}</div>;
  return <div className="twlp-advice"><Button variant="ghost" busy={pending} disabled={disabled} onClick={() => void generate()}>{t(owner ? 'guidance.check' : 'guidance.extract')}</Button>{(result || failed) && <p className="twui-muted">{t('guidance.hint')}</p>}{failed && <p role="alert">{t('guidance.failed')}</p>}{result && <div aria-live="polite">{result.action && evidence(result.action)}{result.gaps.map((g, i) => <div key={i}>{evidence(g)}</div>)}{owner && result.conclusion && <details><summary>{t('guidance.previewConclusion')}</summary>{evidence(result.conclusion)}</details>}<div className="twui-row">{owner && result.followUp && l.state === 'awaiting' && <Button disabled={disabled} onClick={() => fill('follow-up', result.followUp)}>{t('guidance.followUp')}</Button>}{owner && result.conclusion && <Button disabled={disabled || !canConclude} onClick={() => fill('complete', result.conclusion!.text)}>{t('guidance.conclusion')}</Button>}</div></div>}</div>;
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
    {own.length > 0 && <details className="twlp-invite-history"><summary>{t('invitation.mine', { count: own.length })}</summary><ul>{own.map(i => <li key={i.id} className="twlp-heading"><span>{t('invites.expires', { at: new Date(i.expiresAt).toLocaleString(common.locale) })}</span><Button variant="ghost" disabled={busy} onClick={() => void run(async () => { await api.team('DELETE', `${path}/${encoded(i.id)}`); if (created?.id === i.id) setCreated(undefined); })}>{t('invites.revoke')}</Button></li>)}</ul></details>}
    <p className="twui-muted">{t('invitation.private')}</p>
  </Confirm>;
}

const styles = `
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
.twlp button.twlp-person:hover,.twlp-example:hover{background:var(--twui-hover)}
.twlp-row{display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:20px 0;border-bottom:1px solid var(--twui-border)}
.twlp-row-main,.twlp-draft{display:flex;align-items:flex-start;gap:12px;min-width:0;flex:1;text-align:left;background:transparent;border:0;padding:0;color:inherit;cursor:pointer}
.twlp-row-main:hover{opacity:.8}
.twlp-row-copy{display:flex;flex:1;min-width:0;flex-direction:column;gap:4px}
.twlp-row-copy strong{font-weight:500;overflow-wrap:anywhere}
.twlp-row-copy>.twui-muted{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.twlp-draft{width:100%;align-items:center;padding:16px 0;border-bottom:1px solid var(--twui-border)}
.twlp-tier{display:flex;flex-direction:column;gap:8px}
.twlp-tier>h2{font-size:14px;color:var(--twui-fg-muted);font-weight:500}
.twlp-steps{display:grid;gap:20px}
.twlp-steps li{display:flex;flex-direction:column;gap:8px;border-top:1px solid var(--twui-border);padding-top:16px}
.twlp-examples{display:grid;gap:12px}
.twlp-example{display:flex;flex-direction:column;gap:6px;border:0;border-radius:8px;text-align:left;color:inherit;background:transparent;padding:16px 8px;cursor:pointer}
.twlp-note{display:flex;flex-direction:column;gap:8px;background:var(--twui-surface-muted);padding:20px;border-radius:12px}
.twlp-back{align-self:flex-start}
.twlp-compose{display:flex;flex-direction:column;gap:16px}
.twlp-compose>header{display:flex;flex-direction:column;gap:8px}
.twlp-editor{display:flex;flex-direction:column;gap:16px;min-width:0;margin:0;border:1px solid var(--twui-border);border-radius:16px;padding:20px;background:var(--twui-bg);box-shadow:0 1px 2px #00000005}
.twlp-editor:focus-within{border-color:var(--twui-border-strong)}
.twlp-editor-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}
.twlp-editor>textarea,.twlp-editor>input{border:0;background:transparent;border-radius:0;padding:4px 0;box-shadow:none}
.twlp-editor>textarea{resize:vertical;min-height:160px;line-height:1.65;font-size:14px}
.twlp-recipients{max-width:100%}
.twlp-recipients>summary{border-radius:999px;background:var(--twui-surface-muted);padding:8px 12px;cursor:pointer}
.twlp-recipients>div{display:flex;flex-direction:column;gap:8px;max-height:260px;overflow:auto;padding-top:12px}
.twlp-recipients label{display:flex;align-items:center;gap:8px;min-height:32px}
.twlp-editor details>div{padding-top:12px}
.twlp-send-hint{text-align:right}
.twlp-text{white-space:pre-wrap;overflow-wrap:anywhere}
.twlp-event{display:flex;align-items:flex-start;gap:12px;scroll-margin-top:24px}
.twlp-event>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
.twlp-event:target{background:var(--twui-surface-muted)}
.twlp-events{display:flex;flex-direction:column;gap:20px!important}
.twlp-divider{border-top:1px solid var(--twui-border);padding-top:20px;display:flex;flex-direction:column;gap:20px}
.twlp-result{border-left:2px solid var(--twui-border-strong);padding-left:16px;display:flex;flex-direction:column;gap:8px}
.twlp-advice{display:flex;flex-direction:column;gap:8px}
.twlp-advice>div{display:flex;flex-direction:column;gap:12px}
.twlp summary{cursor:pointer;color:var(--twui-fg-muted);font-size:12px}
.twlp button:focus-visible,.twlp a:focus-visible,.twlp summary:focus-visible{outline:2px solid var(--twui-focus);outline-offset:2px}
.twlp button[aria-pressed=true]{background:var(--twui-active);font-weight:500}

@container(min-width:560px){.twlp-steps{grid-template-columns:repeat(3,minmax(0,1fr))}
.twlp-examples{grid-template-columns:repeat(2,minmax(0,1fr))}
}

@container(min-width:960px){.twlp-grid:not([data-solo]){grid-template-columns:minmax(0,1fr) 256px}
.twlp-members{position:sticky;top:24px;border-top:0;border-left:1px solid var(--twui-border);padding:0 0 0 24px}
}

@container(max-width:559px){.twlp-row-main{flex-basis:100%}
.twlp-draft{flex-wrap:wrap}
.twlp-draft .twlp-row-copy{flex-basis:60%}
.twlp-editor{padding:16px}
}

`;
