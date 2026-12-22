/**
 * What waits for the member in the browsed team's loops (docs/tech/loops.md in the platform repository), on the
 * panel's home: first the drafts their agent kept, to read, change and send or throw away; then loops asked of them
 * that they have not answered and their own with replies to read, due first, each with its status
 * where it wrote one; then, folded, what they put off. A responder says "I'll handle it" (the loop is claimed, then a
 * session in the team's workspace opens with the loop typed in and not sent) or declines it with a reason; an owner
 * brings the replies into a session or closes the loop; either may put it off. Every step is the member's own
 * (platform ADR 0094); forwarding, following up and the full thread are the console's.
 *
 * Knowledge waits here too: each pending proposal the member may decide and did not write, read from knowledge and
 * never copied, opens in the panel's Knowledge to review.
 */

import { useEffect, useRef, useState } from 'react';
import { Badge, Button, Confirm, Input, Item, SectionTitle } from '@dsh-teamwork/ui';
import { RowsSkeleton } from './Loading.js';
import { accountImage } from '../team-icon.js';
import type { PanelState } from '../panel.js';
import { api, TeamApiError } from './api.js';
import { refreshAttention } from './attention.js';
import { ActionMenu, ago, Byline, open, personName, useAgent, useRead, type MenuAction } from './common.js';
import { useT, type PanelMessage, type Translate } from './messages.js';

type Notify = (message: string, tone?: 'neutral' | 'danger') => void;
export type Person = { id: string; name: string | null; handle: string; image: string | null };
export type Summary = {
  subject?: import('../loop-text.js').Subject | null;
  archived?: boolean; revision?: string;
  id: string; audience: 'members' | 'everyone'; kind: 'ask' | 'do' | 'review' | 'handoff'; title: string; state: string; owner: Person;
  role: 'owner' | 'responder' | 'watcher' | null; myState: string | null; progress: { replied: number; total: number }; updatedAt: string;
  snoozedUntil: string | null; dueAt: string | null;
};
export type Draft = {
  id: string; loop: Summary | null; kind: Summary['kind']; title: string; body: string; to: Person[]; everyone: boolean; refs: string[];
  subject: Summary['subject']; dueAt: string | null;
  actor: 'person' | 'agent'; unreadable: { ref: string; people: Person[] }[]; updatedAt: string;
};
type Detail = Summary & { assist?: boolean; events: { id: string; type: string; by: Person; body: string; refs?: string[] }[] };
type HandoffSuggestion = { text: string; evidence: { eventId: string; quote: string }[] };
type Proposal = { id: string; documentTitle: string; author: Person; actor: 'person' | 'agent'; canDecide: boolean; createdAt: string };

const loopPath = (team: string, id = '') => `teams/${encodeURIComponent(team)}/loops${id ? `/${encodeURIComponent(id)}` : ''}`;
const draftPath = (team: string, id = '') => `teams/${encodeURIComponent(team)}/loop-drafts${id ? `/${encodeURIComponent(id)}` : ''}`;

/** When a loop is due, from now: in hours within a day, else in days; or that it has passed. */
export function dueLabel(t: Translate, iso: string, now = Date.now()) {
  const hours = (Date.parse(iso) - now) / 3600e3;
  if (!Number.isFinite(hours)) return '';
  if (hours < 0) return t('loops.overdue');
  return hours < 24 ? t('loops.dueHours', { count: Math.max(1, Math.round(hours)) }) : t('loops.dueDays', { count: Math.round(hours / 24) });
}

/** Until when a loop may be put off, in the member's own time: an hour, or tomorrow at nine. */
export function later(now = new Date()) {
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(9, 0, 0, 0);
  return { hour: new Date(now.getTime() + 3600e3), tomorrow };
}

/** The prompt a session opens with: the loop and every reply so far, for the member to work on with their agent. */
export function loopPrompt(t: Translate, l: Detail, owner: boolean) {
  const replies = l.events.filter(e => e.type === 'replied').map(e => t('loops.prompt.reply', { who: personName(e.by) ?? t('inbox.someone'), body: e.body }));
  const first = l.events[0]?.body ?? '';
  const head = owner
    ? t('loops.prompt.bring', { title: l.title, body: first })
    : t('loops.prompt.handle', { id: l.id, kind: t(`loops.kind.${l.kind}` as PanelMessage), owner: personName(l.owner) ?? t('inbox.someone'), title: l.title, body: first });
  return [head, ...replies].join('\n\n');
}

/** A cited starting plan is optional; the original context is always handed off. */
export async function prepareLoopHandoff(t: Translate, l: Detail, at: string, server: string) {
  const url = `${server.replace(/\/+$/, '')}/${at}`;
  let suggestion: HandoffSuggestion | null = null;
  if (l.assist) {
    try {
      const guidance = await api.team<{ basedOn: string; action: HandoffSuggestion | null }>('POST', `${at}/guidance`, { body: {} });
      if (guidance.basedOn === l.events.at(-1)?.id) suggestion = guidance.action;
    } catch { /* The original request still makes a usable draft. */ }
  }
  const parts = [t('loops.prompt.handle', { id: l.id, kind: t(`loops.kind.${l.kind}` as PanelMessage), owner: personName(l.owner) ?? t('inbox.someone'), title: l.title, body: l.events[0]?.body ?? '' }), url];
  if (l.dueAt) parts.push(t('loopPage.handoff.due', { at: l.dueAt }));
  const refs = [...new Set(l.events.flatMap(e => e.refs ?? []))];
  if (refs.length) parts.push(t('loopPage.handoff.refs', { refs: refs.join(', ') }));
  for (const e of l.events.slice(1)) if (e.body) parts.push(`${personName(e.by)} · ${e.type}\n${e.body}\n${url}#loop-event-${encodeURIComponent(e.id)}`);
  if (suggestion) parts.push(t('loopPage.handoff.suggested', { action: suggestion.text }) + '\n' + suggestion.evidence.map(e => `- “${e.quote}” (${url}#loop-event-${encodeURIComponent(e.eventId)})`).join('\n'));
  parts.push(t('loopPage.handoff.plan', { id: l.id }));
  return parts.join('\n\n');
}

export function HomeLoops({ state, team, me, notify, onProposal, onOpen }: { state: PanelState; team: string; me: string | undefined; notify: Notify; onProposal(id: string): void; onOpen(): void }) {
  const t = useT();
  const agent = useAgent();
  const [list, reloadList] = useRead(() => api.team<{ loops: Summary[] }>('GET', loopPath(team), { query: { box: 'waiting' } }), [team]);
  const [drafts, reloadDrafts] = useRead(() => api.team<{ drafts: Draft[] }>('GET', draftPath(team)).then(got => got.drafts), [team]);
  const reload = () => { reloadList(); reloadDrafts(); };
  /** After the member acted: the lists and the dots that say what waits on them. */
  const changed = () => { reload(); void refreshAttention(); };
  // The agent keeps a draft beside this panel, which nothing tells: read again when the member comes back, and now and then.
  const fresh = useRef(reload);
  fresh.current = reload;
  useEffect(() => {
    const again = () => { if (document.visibilityState === 'visible') fresh.current(); };
    const timer = setInterval(again, 20000);
    window.addEventListener('focus', again);
    document.addEventListener('visibilitychange', again);
    return () => { clearInterval(timer); window.removeEventListener('focus', again); document.removeEventListener('visibilitychange', again); };
  }, []);
  // A proposal the member may decide and did not make; their own wait on someone else. A server without knowledge has none.
  const [proposals] = useRead(() => api.team<{ proposals: Proposal[] }>('GET', `teams/${encodeURIComponent(team)}/knowledge/proposals`, { query: { state: 'pending' } })
    .then(got => got.proposals, () => []), [team]);
  // The member is the panel's profile, read once for the panel: none of theirs until it is known.
  const toDecide = me ? (proposals ?? []).filter(p => p.canDecide && p.author.id !== me) : [];
  const [busy, setBusy] = useState('');
  const [declining, setDeclining] = useState<Summary>();
  const [reason, setReason] = useState('');
  const [editing, setEditing] = useState<Draft>();
  const [text, setText] = useState('');
  const [showLater, setShowLater] = useState(false);
  const inConsole = (l: Summary) => open(`${state.server}/teams/${encodeURIComponent(team)}/loops/${encodeURIComponent(l.id)}`);

  const step = async (l: Summary, action: 'claim' | 'decline' | 'complete' | 'snooze', body: Record<string, unknown> = {}) => {
    if (busy === l.id) return undefined;
    setBusy(l.id);
    try {
      return await api.team<Detail>('POST', `${loopPath(team, l.id)}/${action}`, { body });
    } catch (error) {
      const code = error instanceof TeamApiError ? error.code : '';
      notify(t(code === 'loop_state_changed' ? 'loops.changed' : code === 'loop_not_found' ? 'loops.gone' : 'loops.failed'), 'danger');
      return undefined;
    } finally {
      setBusy('');
      changed();
    }
  };
  /**
   * Claims the loop when it waits for the member (a loop to everyone they have not acted on has no state of theirs
   * yet), then opens a session with it typed in.
   */
  const handle = async (l: Summary) => {
    const unclaimed = l.myState === null || l.myState === 'pending';
    const claimed = unclaimed ? await step(l, 'claim') : await api.team<Detail>('GET', loopPath(team, l.id)).catch(() => undefined);
    if (!claimed) { if (!unclaimed) notify(t('loops.failed'), 'danger'); return; }
    agent.start?.(await prepareLoopHandoff(t, claimed, loopPath(team, l.id), state.server));
  };
  const snooze = (l: Summary, until: Date | null) => void step(l, 'snooze', { until: until?.toISOString() ?? null }).then(done => { if (done && until) notify(t('loops.snoozed')); });
  /** Sends a draft as the member left it: its events keep who drafted it. */
  const send = async (d: Draft) => {
    setBusy(d.id);
    try {
      if (text.trim() !== d.body) await api.team('PUT', draftPath(team, d.id), {
        body: d.loop ? { body: text.trim(), refs: d.refs } : {
          kind: d.kind, title: d.title, body: text.trim(), to: d.to.map(p => p.id), everyone: d.everyone, refs: d.refs, dueAt: d.dueAt, ...(d.subject ? { subject: d.subject } : {}),
        },
      });
      await api.team('POST', `${draftPath(team, d.id)}/send`, { body: {} });
      notify(t(d.loop ? 'loops.draft.replied' : 'loops.draft.opened'));
      setEditing(undefined);
    } catch (error) {
      const code = error instanceof TeamApiError ? error.code : '';
      notify(t(code === 'loop_state_changed' ? 'loops.changed' : code === 'loop_draft_not_found' ? 'loops.draft.gone' : 'loops.failed'), 'danger');
    } finally {
      setBusy('');
      changed();
    }
  };
  const discard = async (d: Draft) => {
    await api.team('DELETE', draftPath(team, d.id)).then(() => notify(t('loops.draft.discarded')), () => notify(t('loops.failed'), 'danger'));
    setEditing(undefined);
    changed();
  };
  const bring = async (l: Summary) => {
    const got = await api.team<Detail>('GET', loopPath(team, l.id)).catch(() => undefined);
    if (!got) { notify(t('loops.failed'), 'danger'); return; }
    agent.start?.(loopPrompt(t, got, true));
  };

  /** The step the member most likely takes, as a button; the rest in the row's menu. */
  const first = (l: Summary) => !agent.start ? undefined : l.role === 'owner'
    ? <Button size="sm" icon="bot" disabled={busy === l.id} onClick={() => void bring(l)}>{t('loops.bring')}</Button>
    : <Button size="sm" icon="bot" disabled={busy === l.id} onClick={() => void handle(l)}>{t('loops.handle')}</Button>;
  const more = (l: Summary): MenuAction[] => [
    ...(l.role === 'owner'
      ? [{ label: t('loops.close'), icon: 'check' as const, onSelect: () => void step(l, 'complete').then(done => { if (done) notify(t('loops.closed')); }) }]
      : [{ label: t('loops.decline'), icon: 'close' as const, onSelect: () => { setReason(''); setDeclining(l); } }]),
    ...(l.snoozedUntil
      ? [{ label: t('loops.wake'), icon: 'history' as const, onSelect: () => snooze(l, null) }]
      : [
        { label: t('loops.inHour'), icon: 'history' as const, heading: t('loops.later'), onSelect: () => snooze(l, later().hour) },
        { label: t('loops.tomorrow'), icon: 'history' as const, onSelect: () => snooze(l, later().tomorrow) },
      ]),
    { label: t('loops.openConsole'), icon: 'external' as const, onSelect: () => inConsole(l) },
  ];
  const now = list?.loops ?? [];
  const waiting = now.filter(l => !l.snoozedUntil), put = now.filter(l => l.snoozedUntil);
  const mine = drafts ?? [];
  const row = (l: Summary) => <Item key={l.id} icon="loops" title={l.title}
    subtitle={<>
      <Byline person={{ ...l.owner, image: accountImage(l.owner.image, state.server) }}>{l.role === 'owner'
        ? t('loops.answered', { replied: l.progress.replied, total: l.progress.total })
        : t('loops.asked', { who: personName(l.owner) ?? t('inbox.someone'), kind: t(`loops.kind.${l.kind}` as PanelMessage) })} · {ago(t, l.updatedAt)}</Byline>
      {l.dueAt && <> <Badge tone={Date.parse(l.dueAt) < Date.now() ? 'warning' : 'neutral'} outline>{dueLabel(t, l.dueAt)}</Badge></>}
      {l.myState === 'in_progress' && <> <Badge tone="accent" dot>{t('loops.handling')}</Badge></>}
    </>}
    actions={<>{first(l)}<ActionMenu label={t('loops.actions', { title: l.title })} items={more(l)} /></>} />;
  const total = waiting.length + toDecide.length;

  return <section className="twui-stack" aria-labelledby="teamwork-home-loops">
    <SectionTitle id="teamwork-home-loops" title={t('loops.title')} note={total ? t('loops.count', { count: total }) : undefined}
      action={<Button size="sm" variant="ghost" onClick={onOpen}>{t('loops.all')}</Button>} />
    {(list === undefined || drafts === undefined) && <RowsSkeleton count={2} />}
    {(list === null || drafts === null) && <p className="twui-muted" role="alert">{t('loops.listFailed')} <Button size="sm" variant="ghost" onClick={reload}>{t('common.retry')}</Button></p>}
    {list && proposals !== undefined && drafts !== undefined && !total && !mine.length && !put.length && <p className="twui-muted">{t('loops.none')}</p>}
    {(total > 0 || mine.length > 0) && <div className="twui-stack">
      {mine.map(d => <Item key={`draft-${d.id}`} icon="pencil"
        title={d.loop ? t('loops.draft.replyTo', { title: d.loop.title }) : d.title}
        subtitle={<>
          <Badge tone={d.actor === 'agent' ? 'brand' : 'neutral'} outline>{t(d.actor === 'agent' ? 'loops.draft.byAgent' : 'loops.draft.byYou')}</Badge>
          {d.unreadable.length > 0 && <> <Badge tone="warning" outline>{t('loops.draft.warn')}</Badge></>}
          {' '}<span className="twui-muted">{d.body.slice(0, 120)}</span>
        </>}
        actions={<>
          <Button size="sm" disabled={busy === d.id} onClick={() => { setText(d.body); setEditing(d); }}>{t('loops.draft.review')}</Button>
          <ActionMenu label={t('loops.actions', { title: d.title || d.loop?.title || '' })} items={[
            { label: t('loops.draft.inConsole'), icon: 'external', onSelect: () => open(`${state.server}/teams/${encodeURIComponent(team)}/loops/drafts/${encodeURIComponent(d.id)}`) },
            { label: t('loops.draft.discard'), icon: 'trash', danger: true, onSelect: () => void discard(d) },
          ]} />
        </>} />)}
      {waiting.slice(0, 8).map(row)}
      {toDecide.slice(0, 5).map(p => <Item key={`proposal-${p.id}`} icon="pencil"
        title={t(p.actor === 'agent' ? 'kb.suggestedByAgent' : 'kb.suggestedBy', { name: personName(p.author) ?? t('inbox.someone'), title: p.documentTitle })}
        subtitle={ago(t, p.createdAt)}
        actions={<Button size="sm" onClick={() => onProposal(p.id)}>{t('kb.reviewChanges')}</Button>} />)}
    </div>}
    {!!put.length && <Button size="sm" variant="ghost" icon={showLater ? 'chevronUp' : 'chevronDown'} onClick={() => setShowLater(v => !v)}>{t('loops.putOff', { count: put.length })}</Button>}
    {showLater && !!put.length && <div className="twui-stack">{put.map(row)}</div>}
    {editing && <Confirm wide title={editing.loop ? t('loops.draft.replyTo', { title: editing.loop.title }) : editing.title}
      description={t(editing.actor === 'agent' ? 'loops.draft.agentNote' : 'loops.draft.note', { to: editing.loop ? personName(editing.loop.owner) ?? '' : editing.everyone ? t('loops.draft.everyone') : editing.to.map(p => personName(p) ?? p.handle).join(', ') })}
      confirmLabel={t('loops.draft.send')} cancelLabel={t('common.cancel')} busy={busy === editing.id} confirmDisabled={!text.trim()}
      onConfirm={() => void send(editing)} onCancel={() => setEditing(undefined)}>
      <textarea className="twui-input" rows={8} maxLength={20000} autoFocus value={text} aria-label={t('loops.draft.body')} onChange={e => setText(e.target.value)} />
      {editing.unreadable.map(u => <p key={u.ref} className="twui-muted" role="alert">{t('loops.draft.cannotRead', { people: u.people.map(p => personName(p) ?? p.handle).join(', ') })}</p>)}
    </Confirm>}
    {declining && <Confirm title={t('loops.declineTitle', { title: declining.title })} description={t('loops.declineNote')}
      confirmLabel={t('loops.decline')} cancelLabel={t('common.cancel')} busy={busy === declining.id} confirmDisabled={!reason.trim()}
      onConfirm={() => void step(declining, 'decline', { body: reason.trim() }).then(done => { if (done) setDeclining(undefined); })} onCancel={() => setDeclining(undefined)}>
      <Input autoFocus value={reason} maxLength={2000} placeholder={t('loops.declineReason')} aria-label={t('loops.declineReason')} onChange={e => setReason(e.target.value)} />
    </Confirm>}
  </section>;
}
