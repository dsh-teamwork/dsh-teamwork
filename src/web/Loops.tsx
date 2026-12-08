/**
 * What waits for the member in the browsed team's loops (docs/tech/loops.md in the platform repository), on the
 * panel's home: loops asked of them that they have not answered, and their own with replies to read. A responder
 * handles one in DSH (the loop is claimed, then a session with the team's assistant opens with the loop typed in and
 * not sent) or declines it with a reason; an owner brings the replies into a session or closes the loop. Every step is
 * the member's own (platform ADR 0093); forwarding, following up and the full thread are the console's.
 *
 * Knowledge waits here too: each pending proposal the member may decide and did not write, read from knowledge and
 * never copied, opens in the panel's Knowledge to review.
 */

import { useState } from 'react';
import { Badge, Button, Confirm, Input, Item, SectionTitle } from '@dsh-teamwork/ui';
import { RowsSkeleton } from './Loading.js';
import { accountImage } from '../team-icon.js';
import type { PanelState } from '../panel.js';
import { api, TeamApiError } from './api.js';
import { ActionMenu, ago, Byline, open, personName, useAgent, useRead, type MenuAction } from './common.js';
import { useT, type PanelMessage, type Translate } from './messages.js';

type Notify = (message: string, tone?: 'neutral' | 'danger') => void;
type Person = { id: string; name: string | null; handle: string; image: string | null };
type Summary = {
  id: string; kind: 'ask' | 'do' | 'review' | 'handoff'; title: string; state: string; owner: Person;
  role: 'owner' | 'responder' | 'watcher' | null; myState: string | null; progress: { replied: number; total: number }; updatedAt: string;
};
type Detail = Summary & { events: { type: string; by: Person; body: string }[] };
type Proposal = { id: string; documentTitle: string; author: Person; actor: 'person' | 'agent'; canDecide: boolean; createdAt: string };

const loopPath = (team: string, id = '') => `teams/${encodeURIComponent(team)}/loops${id ? `/${encodeURIComponent(id)}` : ''}`;

/** The prompt a session opens with: the loop and every reply so far, for the member to work on with their agent. */
export function loopPrompt(t: Translate, l: Detail, owner: boolean) {
  const replies = l.events.filter(e => e.type === 'replied').map(e => t('loops.prompt.reply', { who: personName(e.by) ?? t('inbox.someone'), body: e.body }));
  const first = l.events[0]?.body ?? '';
  const head = owner
    ? t('loops.prompt.bring', { title: l.title, body: first })
    : t('loops.prompt.handle', { id: l.id, kind: t(`loops.kind.${l.kind}` as PanelMessage), owner: personName(l.owner) ?? t('inbox.someone'), title: l.title, body: first });
  return [head, ...replies].join('\n\n');
}

export function HomeLoops({ state, team, notify, onProposal }: { state: PanelState; team: string; notify: Notify; onProposal(id: string): void }) {
  const t = useT();
  const agent = useAgent();
  const [list, reload] = useRead(() => api.team<{ loops: Summary[] }>('GET', loopPath(team), { query: { box: 'waiting' } }), [team]);
  // A proposal the member may decide and did not make; their own wait on someone else. A server without knowledge has none.
  const [proposals] = useRead(() => Promise.all([
    api.team<{ proposals: Proposal[] }>('GET', `teams/${encodeURIComponent(team)}/knowledge/proposals`, { query: { state: 'pending' } }).catch(() => ({ proposals: [] })),
    api.profile(),
  ]).then(([got, me]) => got.proposals.filter(p => p.canDecide && p.author.id !== me.id)), [team]);
  const toDecide = proposals ?? [];
  const [busy, setBusy] = useState('');
  const [declining, setDeclining] = useState<Summary>();
  const [reason, setReason] = useState('');
  const inConsole = (l: Summary) => open(`${state.server}/teams/${encodeURIComponent(team)}/loops/${encodeURIComponent(l.id)}`);

  const step = async (l: Summary, action: 'claim' | 'decline' | 'complete', body = '') => {
    if (busy === l.id) return undefined;
    setBusy(l.id);
    try {
      return await api.team<Detail>('POST', `${loopPath(team, l.id)}/${action}`, { body: { body } });
    } catch (error) {
      const code = error instanceof TeamApiError ? error.code : '';
      notify(t(code === 'loop_state_changed' ? 'loops.changed' : code === 'loop_not_found' ? 'loops.gone' : 'loops.failed'), 'danger');
      return undefined;
    } finally {
      setBusy('');
      reload();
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
    agent.start?.(loopPrompt(t, claimed, false));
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
    { label: t('loops.openConsole'), icon: 'external' as const, onSelect: () => inConsole(l) },
  ];

  return <section className="twui-stack" aria-labelledby="teamwork-home-loops">
    <SectionTitle id="teamwork-home-loops" title={t('loops.title')} note={list?.loops.length || toDecide.length ? t('loops.count', { count: (list?.loops.length ?? 0) + toDecide.length }) : undefined}
      action={<Button size="sm" variant="ghost" onClick={() => open(`${state.server}/teams/${encodeURIComponent(team)}/loops`)}>{t('loops.all')}</Button>} />
    {list === undefined && <RowsSkeleton count={2} />}
    {list === null && <p className="twui-muted" role="alert">{t('loops.listFailed')} <Button size="sm" variant="ghost" onClick={reload}>{t('common.retry')}</Button></p>}
    {list && proposals !== undefined && !list.loops.length && !toDecide.length && <p className="twui-muted">{t('loops.none')}</p>}
    {!!(list?.loops.length || toDecide.length) && <div className="twui-stack">
      {(list?.loops ?? []).slice(0, 8).map(l => <Item key={l.id} icon="refresh" title={l.title}
        subtitle={<>
          <Byline person={{ ...l.owner, image: accountImage(l.owner.image, state.server) }}>{l.role === 'owner'
            ? t('loops.answered', { replied: l.progress.replied, total: l.progress.total })
            : t('loops.asked', { who: personName(l.owner) ?? t('inbox.someone'), kind: t(`loops.kind.${l.kind}` as PanelMessage) })} · {ago(t, l.updatedAt)}</Byline>
          {l.myState === 'in_progress' && <> <Badge tone="accent" dot>{t('loops.handling')}</Badge></>}
        </>}
        actions={<>{first(l)}<ActionMenu label={t('loops.actions', { title: l.title })} items={more(l)} /></>} />)}
      {toDecide.slice(0, 5).map(p => <Item key={`proposal-${p.id}`} icon="pencil"
        title={t(p.actor === 'agent' ? 'kb.suggestedByAgent' : 'kb.suggestedBy', { name: personName(p.author) ?? t('inbox.someone'), title: p.documentTitle })}
        subtitle={ago(t, p.createdAt)}
        actions={<Button size="sm" onClick={() => onProposal(p.id)}>{t('kb.reviewChanges')}</Button>} />)}
    </div>}
    {declining && <Confirm title={t('loops.declineTitle', { title: declining.title })} description={t('loops.declineNote')}
      confirmLabel={t('loops.decline')} cancelLabel={t('common.cancel')} busy={busy === declining.id} confirmDisabled={!reason.trim()}
      onConfirm={() => void step(declining, 'decline', reason.trim()).then(done => { if (done) setDeclining(undefined); })} onCancel={() => setDeclining(undefined)}>
      <Input autoFocus value={reason} maxLength={2000} placeholder={t('loops.declineReason')} aria-label={t('loops.declineReason')} onChange={e => setReason(e.target.value)} />
    </Confirm>}
  </section>;
}
