/**
 * The browsed team's knowledge in the panel, laid out as the web console's Knowledge screen (platform
 * apps/web/src/pages/team/knowledge): a home with a search over every document the member reads, what waits on them,
 * what changed lately and by whom, and the spaces; a space's documents in a tree beside the page; a document read as
 * the console draws it, with the platform's own editor (@dsh-teamwork/knowledge-ui, loaded as a chunk of its own),
 * its history and what each version changed; the proposals, the member's mentions and Recently deleted.
 *
 * The member changes it here too, as themself (./KnowledgeEdit.tsx): a document edited or a change proposed, its comments,
 * its place, its versions restored; proposals decided; what was deleted restored; spaces and folders made and set up.
 *
 * Everything says who did it and from where (platform ADR 0090): a version, a proposal or a change an agent made is
 * marked as that member's agent, with its computer. A document the knowledge copy on this computer holds opens from it
 * at once, and from the platform when it answers; its images and files come from the copy too, when it holds them
 * (src/knowledge-files.ts).
 */

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Badge, Button, Confirm, Icon, Input, Item, SegmentedTabs, Skeleton } from '@dsh-teamwork/ui';
import {
  findDocument, folderPaths, headingSlug, isAttachmentName, isImageName, nestSpace, readableLine, resolveWikiLink, splitFrontMatter, splitLeadingTitle,
  type FolderNode, type KnowledgeDocumentSummary, type KnowledgeSpace, type KnowledgeTree,
} from '@dsh-teamwork/knowledge-ui/format';
import { accountImage } from '../team-icon.js';
import type { PanelKnowledgeCopy, PanelPerson, PanelState } from '../panel.js';
import type { Quote } from './knowledge/chunk.js';
import { api, TeamApiError } from './api.js';
import { AgentMenu, AgentSource, ago, useAgent, type AgentTask, Byline, open, personName, servedAddress, useRead } from './common.js';
import { useKnowledge } from './knowledge/load.js';
import {
  CommentsRail, DocumentEditor, draftMode, FolderList, MoveDocument, NameEditor, NewInSpace, NewSpace, SpaceSettings, useAct, useComments, type Notify,
} from './KnowledgeEdit.js';
import { useT, type PanelMessage, type Translate } from './messages.js';

type Person = { id: string; name: string | null; handle: string; image: string | null };
type Actor = 'person' | 'agent';
type Origin = { actor: Actor; client: string; computer: string; sessionId: string };
type Version = Origin & { number: number; author: Person; note: string; createdAt: string };
type Doc = KnowledgeDocumentSummary & {
  spaceId: string; canEdit: boolean; version: number; text: string; updatedBy: Person;
  versions: Version[]; attachments: { name: string; contentType: string; size: number }[]; backlinks: { id: string; title: string; spaceId: string }[];
};
type Change = Origin & { documentId: string; title: string; spaceId: string; number: number; author: Person; note: string; createdAt: string };
type Found = { id: string; title: string; spaceId: string; version: number; titleMatch: boolean; heading: string; snippet: string; updatedAt: string };
type ProposalState = 'pending' | 'accepted' | 'declined' | 'withdrawn';
type Proposal = Origin & {
  id: string; documentId: string; documentTitle: string; spaceId: string; baseVersion: number; author: Person; note: string;
  state: ProposalState; stale: boolean; canDecide: boolean; reason: string; version: number; createdAt: string; decidedAt: string | null;
};
type ProposalDetail = Proposal & { text: string; baseText: string };
type Deleted = { id: string; title: string; spaceId: string; folderId: string; deletedBy: Person; deletedAt: string; purgedAt: string };
type Activity = Origin & {
  id: string; subject: 'space' | 'folder' | 'document' | 'artifact' | 'proposal'; subjectId: string; spaceId: string; title: string;
  action: string; before: string; after: string; by: Person; createdAt: string;
};
type Member = { userId: string; name?: string; handle: string; image: string | null };

type View =
  | { kind: 'home' }
  | { kind: 'space'; id: string }
  | { kind: 'document'; id: string; anchor?: string; version?: number; tab?: 'read' | 'history'; compare?: number }
  | { kind: 'proposals'; id?: string }
  | { kind: 'mentions' }
  | { kind: 'deleted' };

/** The address a link in a document is given, which the panel opens itself: `#teamwork-knowledge/{id}[/{anchor}]`. */
const LINK = '#teamwork-knowledge/';
const linkTo = (id: string, anchor = '') => `${LINK}${encodeURIComponent(id)}${anchor ? `/${encodeURIComponent(anchor)}` : ''}`;
function linkTarget(href: string): { id: string; anchor?: string } | null {
  const at = href.indexOf(LINK);
  if (at < 0) return null;
  const [id, anchor] = href.slice(at + LINK.length).split('/');
  try { return id ? { id: decodeURIComponent(id), anchor: anchor ? decodeURIComponent(anchor) : undefined } : null; } catch { return null; }
}

const knowledgePath = (team: string) => `teams/${encodeURIComponent(team)}/knowledge`;

/** The document's text as the reader shows it: no front matter, and no first heading that only repeats its title. */
export function readableBody(text: string, title: string) {
  return splitLeadingTitle(splitFrontMatter(text).body, title).rest;
}

/**
 * Who did something: a person by name, or their agent with where it ran; a session of this DSH is named and opens on a
 * click, another computer is named.
 */
function ByOrigin({ person, origin, children }: { person: PanelPerson; origin: Pick<Origin, 'actor' | 'computer' | 'sessionId'>; children?: ReactNode }) {
  const t = useT();
  const name = personName(person) ?? t('inbox.someone');
  const agent = origin.actor === 'agent';
  return <Byline person={person}>
    {agent && <Icon name="bot" size={14} label={t('kb.agent')} />}
    <span>{agent ? t('artifacts.madeBy', { name }) : name}{agent && (origin.computer || origin.sessionId) && <> · <AgentSource sessionId={origin.sessionId} computer={origin.computer} /></>}{children}</span>
  </Byline>;
}

export function TeamKnowledgeBrowser({ state, team, local, notify }: { state: PanelState; team: string; local: ReactNode; notify: Notify }) {
  const t = useT();
  const [view, setView] = useState<View>({ kind: 'home' });
  const base = knowledgePath(team);
  const [tree, reloadTree] = useRead(() => api.team<KnowledgeTree>('GET', base), [base]);
  const [waiting] = useRead(() => api.team<{ proposals: Proposal[] }>('GET', `${base}/proposals`, { query: { state: 'pending' } }), [base]);
  const [members] = useRead(() => api.team<{ members: Member[] }>('GET', `teams/${encodeURIComponent(team)}`).then(x => x.members), [team]);
  const [profile] = useRead(() => api.profile(), []);
  const consoleUrl = state.teams.find(x => x.id === team)?.consoleUrl;
  const person = (p: Person): PanelPerson => ({ ...p, image: accountImage(p.image, state.server) });
  const pending = waiting?.proposals.filter(p => p.canDecide).length ?? 0;

  const openDocument = view.kind === 'document' && tree ? findDocument(tree, view.id) : null;
  const spaceId = view.kind === 'space' ? view.id : openDocument?.space.id ?? '';
  const go = (next: View) => { setView(next); document.querySelector('.twui-shell-body')?.scrollTo({ top: 0 }); };

  // Without the server, the copy on this computer is still what agents read, so it stays on the page.
  if (tree === undefined) return <div className="twui-stack"><Skeleton height={160} />{local}</div>;
  if (tree === null) {
    return <div className="twui-stack">
      <p className="twui-muted" role="alert">{t('kb.failed')} <Button size="sm" variant="ghost" onClick={reloadTree}>{t('common.retry')}</Button></p>
      {local}
    </div>;
  }

  const ctx: Ctx = { team, tree, base, go, person, consoleUrl, members: members ?? [], me: profile?.id ?? '', notify, reloadTree };
  const page = view.kind === 'home'
    ? <Home ctx={ctx} pending={waiting?.proposals ?? []} local={local} />
    : view.kind === 'space' ? <SpacePage key={view.id} ctx={ctx} id={view.id} />
    : view.kind === 'document' ? <DocumentPage key={view.id} ctx={ctx} view={view} />
    : view.kind === 'proposals' ? <Proposals key={view.id ?? ''} ctx={ctx} id={view.id} />
    : view.kind === 'mentions' ? <Mentions ctx={ctx} />
    : <DeletedList ctx={ctx} />;
  return <div className="twui-kb" data-home={view.kind === 'home' ? '' : undefined}>
    {view.kind !== 'home' && <TreeColumn ctx={ctx} view={view} spaceId={spaceId} pending={pending} />}
    <div className="twui-kb-page">{page}</div>
  </div>;
}

interface Ctx {
  team: string;
  tree: KnowledgeTree;
  base: string;
  go(view: View): void;
  person(p: Person): PanelPerson;
  consoleUrl?: string;
  members: Member[];
  /** The member's own id, once read. */
  me: string;
  notify: Notify;
  /** Reads the spaces, folders and documents again, after a change to them. */
  reloadTree(): void;
}

/** The first column: the open space's folders and documents, or every space's; the pages beside them; a filter. */
function TreeColumn({ ctx, view, spaceId, pending }: { ctx: Ctx; view: View; spaceId: string; pending: number }) {
  const t = useT();
  const [query, setQuery] = useState('');
  const [folded, setFolded] = useState<Set<string>>(new Set());
  const toggle = (id: string) => setFolded(was => { const next = new Set(was); if (!next.delete(id)) next.add(id); return next; });
  const openId = view.kind === 'document' ? view.id : '';
  const spaces = spaceId && !query ? ctx.tree.spaces.filter(s => s.id === spaceId) : ctx.tree.spaces;
  const documentRow = (d: KnowledgeDocumentSummary, depth: number) => <li key={d.id}>
    <button type="button" className="twui-kb-row" style={{ paddingInlineStart: 8 + depth * 14 }} aria-current={d.id === openId ? 'page' : undefined}
      onClick={() => ctx.go({ kind: 'document', id: d.id })}>
      <span className="twui-kb-glyph" aria-hidden="true">{d.icon || <Icon name="fileText" size={14} />}</span>
      <span className="twui-kb-label">{d.title}</span>
    </button>
  </li>;
  const folderRows = (node: FolderNode, depth: number): ReactNode => {
    const shut = folded.has(node.folder.id) && !query;
    return <li key={node.folder.id}>
      <button type="button" className="twui-kb-row" style={{ paddingInlineStart: 8 + depth * 14 }} aria-expanded={!shut} onClick={() => toggle(node.folder.id)}>
        <span className="twui-kb-glyph" aria-hidden="true"><Icon name={shut ? 'chevronRight' : 'chevronDown'} size={14} /></span>
        <span className="twui-kb-label">{node.folder.name}</span>
      </button>
      {!shut && <ul>{node.folders.map(f => folderRows(f, depth + 1))}{node.documents.map(d => documentRow(d, depth + 1))}</ul>}
    </li>;
  };
  const nav = (icon: 'home' | 'pullRequest' | 'atSign' | 'trash', label: string, to: View, current: boolean, count?: number) =>
    <li><button type="button" className="twui-kb-row" aria-current={current ? 'page' : undefined} onClick={() => ctx.go(to)}>
      <span className="twui-kb-glyph" aria-hidden="true"><Icon name={icon} size={14} /></span>
      <span className="twui-kb-label">{label}</span>
      {!!count && <Badge tone="accent">{count}</Badge>}
    </button></li>;
  return <nav className="twui-kb-tree" aria-label={t('kb.tree')}>
    <ul>
      {nav('home', t('kb.home'), { kind: 'home' }, false)}
      {nav('pullRequest', t('kb.proposals'), { kind: 'proposals' }, view.kind === 'proposals', pending)}
      {nav('atSign', t('kb.mentions'), { kind: 'mentions' }, view.kind === 'mentions')}
      {ctx.tree.spaces.some(s => s.canEdit) && nav('trash', t('kb.deleted'), { kind: 'deleted' }, view.kind === 'deleted')}
    </ul>
    <Input icon="search" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={t('kb.filter')} aria-label={t('kb.filter')} />
    {spaces.map(space => {
      const node = nestSpace(space, query.trim() || undefined);
      const empty = !node.folders.length && !node.documents.length;
      if (query && empty) return null;
      return <section key={space.id} aria-label={space.name}>
        <button type="button" className="twui-kb-space" aria-current={view.kind === 'space' && view.id === space.id ? 'page' : undefined}
          onClick={() => ctx.go({ kind: 'space', id: space.id })}>
          <Icon name={space.reading === 'members' ? 'lock' : 'library'} size={14} /><span className="twui-kb-label">{space.name}</span>
        </button>
        <ul>{node.folders.map(f => folderRows(f, 0))}{node.documents.map(d => documentRow(d, 0))}</ul>
        {empty && <p className="twui-subtle">{t('kb.spaceEmpty')}</p>}
      </section>;
    })}
    {spaceId && !query && ctx.tree.spaces.length > 1 && <Button size="sm" variant="ghost" onClick={() => ctx.go({ kind: 'home' })}>{t('kb.allSpaces')}</Button>}
  </nav>;
}

/** The pages' common head: a title, a line under it, and the console's page for it. */
function Head({ title, note, link }: { title: ReactNode; note?: ReactNode; link?: string }) {
  const t = useT();
  return <div className="twui-kb-head">
    <div><h2>{title}</h2>{note && <p className="twui-muted">{note}</p>}</div>
    {link && <Button size="sm" variant="ghost" trailingIcon="external" onClick={() => open(link)}>{t('knowledge.console')}</Button>}
  </div>;
}

function Failed({ retry }: { retry?: () => void }) {
  const t = useT();
  return <p className="twui-muted" role="alert">{t('kb.loadFailed')} {retry && <Button size="sm" variant="ghost" onClick={retry}>{t('common.retry')}</Button>}</p>;
}

/** "Ask the knowledge base": a question the team's assistant answers from the documents, in a session of its own. */
function AskKnowledge() {
  const t = useT();
  const agent = useAgent();
  const [question, setQuestion] = useState('');
  if (!agent.start) return null;
  const words = question.trim();
  return <form className="twui-kb-ask" onSubmit={e => { e.preventDefault(); if (words) { agent.start!(t('agent.askPrompt', { question: words })); setQuestion(''); } }}>
    <Input icon="bot" value={question} maxLength={2000} onChange={e => setQuestion(e.target.value)} placeholder={t('agent.askPlaceholder')} aria-label={t('agent.askLabel')} />
    <Button type="submit" size="sm" variant="secondary" disabled={!words}>{t('agent.askSend')}</Button>
  </form>;
}

/** The home: search, what waits on the member, what changed lately, and the spaces; then the copy on this computer. */
function Home({ ctx, pending, local }: { ctx: Ctx; pending: Proposal[]; local: ReactNode }) {
  const t = useT();
  const [query, setQuery] = useState('');
  const [making, setMaking] = useState(false);
  const [changes] = useRead(() => api.team<{ changes: Change[] }>('GET', `${ctx.base}/changes`), [ctx.base]);
  const [activity] = useRead(() => api.team<{ entries: Activity[] }>('GET', `${ctx.base}/activity`), [ctx.base]);
  const [mentions] = useRead(() => api.team<{ documents: Found[] }>('GET', `${ctx.base}/mentions`), [ctx.base]);
  const spaceName = new Map(ctx.tree.spaces.map(s => [s.id, s.name]));
  const toDecide = pending.filter(p => p.canDecide);
  // Each recorded change once: a version, or something done to a document or space, the newest first.
  const feed: Array<{ at: string; key: string } & ({ change: Change } | { activity: Activity })> = [
    ...(changes?.changes ?? []).map(c => ({ at: c.createdAt, key: `v:${c.documentId}:${c.number}`, change: c })),
    ...(activity?.entries ?? []).map(a => ({ at: a.createdAt, key: `a:${a.id}`, activity: a })),
  ].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 12);
  return <section className="twui-stack" aria-label={t('knowledge.title')}>
    <Head title={t('knowledge.title')} note={t('kb.lead')} link={ctx.consoleUrl && `${ctx.consoleUrl}/knowledge`} />
    <Input type="search" icon="search" size="lg" value={query} onChange={e => setQuery(e.target.value)} placeholder={t('kb.search')} aria-label={t('kb.search')} />
    <AskKnowledge />
    {query.trim() ? <SearchResults ctx={ctx} query={query} /> : <>
      {(!!toDecide.length || !!mentions?.documents.length) && <section className="twui-stack">
        <h3 className="twui-kb-h3">{t('kb.waiting')}</h3>
        <div className="twui-resource-list">
          {toDecide.slice(0, 5).map(p => <Item key={p.id} icon="pullRequest" title={p.documentTitle} onActivate={() => ctx.go({ kind: 'proposals', id: p.id })}
            subtitle={<ByOrigin person={ctx.person(p.author)} origin={p}> · {ago(t, p.createdAt)}</ByOrigin>}
            tags={<Badge tone="accent" outline>{t('kb.toDecide')}</Badge>} />)}
          {(mentions?.documents ?? []).slice(0, 5).map(d => <Item key={`m:${d.id}`} icon="atSign" title={d.title}
            onActivate={() => ctx.go({ kind: 'document', id: d.id, anchor: d.heading ? headingSlug(d.heading) : undefined })}
            subtitle={<span className="twui-subtle">{mentionLine(t, ctx, d.snippet)}</span>} />)}
        </div>
      </section>}
      <section className="twui-stack">
        <h3 className="twui-kb-h3">{t('kb.recent')}</h3>
        {changes === undefined && <Skeleton height={12} />}
        {changes === null && <Failed />}
        {changes && !feed.length && <p className="twui-muted">{t('kb.noChanges')}</p>}
        {!!feed.length && <ol className="twui-kb-feed">
          {feed.map(entry => <li key={entry.key}>{'change' in entry ? <>
            <button type="button" onClick={() => ctx.go({ kind: 'document', id: entry.change.documentId, tab: 'history', compare: entry.change.number > 1 ? entry.change.number : undefined })}>
              <strong>{entry.change.title}</strong>
              <span className="twui-subtle"> · {spaceName.get(entry.change.spaceId)} · {t('kb.versionN', { n: entry.change.number })}</span>
            </button>
            <ByOrigin person={ctx.person(entry.change.author)} origin={entry.change}> · {ago(t, entry.change.createdAt)}</ByOrigin>
            {entry.change.note && <span className="twui-subtle">{entry.change.note}</span>}
          </> : <>
            <span><strong>{entry.activity.title}</strong> <span className="twui-subtle">· {activityLine(t, entry.activity)}</span></span>
            <ByOrigin person={ctx.person(entry.activity.by)} origin={entry.activity}> · {ago(t, entry.activity.createdAt)}</ByOrigin>
          </>}</li>)}
        </ol>}
      </section>
      <section className="twui-stack">
        <div className="twui-kb-head"><h3 className="twui-kb-h3">{t('kb.spaces')}</h3>
          {ctx.tree.canCreateSpace && <Button size="sm" variant="ghost" icon="plus" onClick={() => setMaking(true)}>{t('kb.manage.newSpace')}</Button>}</div>
        {!ctx.tree.spaces.length && <p className="twui-muted">{t('knowledge.none')}</p>}
        <div className="twui-resource-list">
          {ctx.tree.spaces.map(s => {
            const last = s.documents.reduce<string | null>((at, d) => (!at || d.updatedAt > at ? d.updatedAt : at), null);
            return <Item key={s.id} icon={s.reading === 'members' ? 'lock' : 'library'} title={s.name} onActivate={() => ctx.go({ kind: 'space', id: s.id })}
              subtitle={[t('kb.documents', { count: s.documents.length }), last && t('kb.changed', { when: ago(t, last) })].filter(Boolean).join(' · ')}
              tags={<>
                <Badge outline>{t(s.reading === 'members' ? 'kb.readMembers' : 'kb.readTeam')}</Badge>
                {s.edits === 'review' && <Badge outline title={t('kb.reviewsHint')}>{t('kb.reviews')}</Badge>}
                {!s.canEdit && <Badge outline>{t('kb.readOnly')}</Badge>}
              </>} />;
          })}
        </div>
      </section>
    </>}
    {local}
    {making && <NewSpace base={ctx.base} notify={ctx.notify} onClose={() => setMaking(false)}
      onMade={made => { setMaking(false); ctx.reloadTree(); ctx.go({ kind: 'space', id: made }); }} />}
  </section>;
}

/** How a line of text names a member: by their name now, else their handle. */
const nameOf = (ctx: Ctx) => (id: string) => {
  const m = ctx.members.find(x => x.userId === id);
  return m ? m.name || `@${m.handle}` : null;
};

/** The line that mentions the member; one in the owner property reads as their being its owner. */
function mentionLine(t: Translate, ctx: Ctx, snippet: string) {
  return /^owner\s*:/.test(snippet) ? t('kb.mentionOwner') : readableLine(snippet, nameOf(ctx));
}

const ACTIVITY = ['document_renamed', 'document_moved', 'document_deleted', 'document_restored', 'document_purged', 'folder_renamed', 'folder_deleted',
  'space_renamed', 'space_settings', 'space_access', 'space_deleted', 'proposal_accepted', 'proposal_declined'];
/** What a recorded change did, in a line, as the console words it. */
function activityLine(t: Translate, a: Activity) {
  const key = `${a.subject}_${a.action}`;
  const values = { before: a.before || t('kb.activity.root'), after: a.after || t('kb.activity.root') };
  if (key === 'proposal_declined' && a.after) return t('kb.activity.proposal_declinedWhy', { reason: a.after });
  return ACTIVITY.includes(key) ? t(`kb.activity.${key}` as PanelMessage, values) : t('kb.activity.other', { action: a.action });
}

/** The platform's search over every document the member reads, a moment after they stop typing. */
function SearchResults({ ctx, query }: { ctx: Ctx; query: string }) {
  const t = useT();
  const q = query.trim();
  const [found, setFound] = useState<{ q: string; results: Found[] | null }>();
  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => {
      api.team<{ results: Found[] }>('GET', `${ctx.base}/search`, { query: { q } }).then(
        got => { if (live) setFound({ q, results: got.results }); },
        () => { if (live) setFound({ q, results: null }); },
      );
    }, 250);
    return () => { live = false; clearTimeout(timer); };
  }, [ctx.base, q]);
  const spaceName = new Map(ctx.tree.spaces.map(s => [s.id, s.name]));
  if (!found || found.q !== q) return <Skeleton height={12} />;
  if (found.results === null) return <p className="twui-muted" role="status">{t('knowledge.searchFailed')}</p>;
  if (!found.results.length) return <p className="twui-muted" role="status">{t('knowledge.noHits')}</p>;
  return <div className="twui-resource-list" aria-label={t('knowledge.hits', { count: found.results.length })}>
    {found.results.map(f => <Item key={f.id} icon="fileText" title={f.title}
      onActivate={() => ctx.go({ kind: 'document', id: f.id, anchor: f.heading ? headingSlug(f.heading) : undefined })}
      subtitle={<span className="twui-subtle">{[spaceName.get(f.spaceId), f.heading, ago(t, f.updatedAt)].filter(Boolean).join(' · ')}</span>}
      description={f.snippet ? readableLine(f.snippet, nameOf(ctx)) : undefined} />)}
  </div>;
}

/** A space's own page: who reads it, how it is edited, and its documents, the most recently changed first. */
/** What the agent is offered to do with a space, a document. */
const SPACE_TASKS: AgentTask[] = [
  { label: 'agent.space.overview', prompt: 'agent.space.overviewPrompt' },
  { label: 'agent.space.stale', prompt: 'agent.space.stalePrompt' },
  { label: 'agent.space.tidy', prompt: 'agent.space.tidyPrompt' },
];
const DOCUMENT_TASKS: AgentTask[] = [
  { label: 'agent.document.summary', prompt: 'agent.document.summaryPrompt' },
  { label: 'agent.document.review', prompt: 'agent.document.reviewPrompt' },
  { label: 'agent.document.improve', prompt: 'agent.document.improvePrompt' },
];

function SpacePage({ ctx, id }: { ctx: Ctx; id: string }) {
  const t = useT();
  const space = ctx.tree.spaces.find(s => s.id === id);
  const [making, setMaking] = useState<'document' | 'folder' | null>(null);
  const [settings, setSettings] = useState(false);
  if (!space) return <p className="twui-muted" role="alert">{t('kb.unavailable')}</p>;
  const paths = new Map(folderPaths(space).map(f => [f.id, f.path.join(' / ')]));
  const documents = [...space.documents].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  return <section className="twui-stack" aria-label={space.name}>
    <Head title={space.name} link={ctx.consoleUrl && `${ctx.consoleUrl}/knowledge/spaces/${encodeURIComponent(space.id)}`}
      note={[t(space.reading === 'members' ? 'kb.readMembers' : 'kb.readTeam'), space.edits === 'review' ? t('kb.reviewsHint') : t('kb.direct'),
        !space.canEdit && t('kb.readOnly')].filter(Boolean).join(' · ')} />
    {space.canEdit && <div className="twui-kb-editbar-actions">
      <Button size="sm" variant="primary" icon="plus" onClick={() => setMaking('document')}>{t('kb.manage.newDocument')}</Button>
      <Button size="sm" variant="secondary" icon="plus" onClick={() => setMaking('folder')}>{t('kb.manage.newFolder')}</Button>
      <Button size="sm" variant="ghost" icon="settings" aria-expanded={settings} onClick={() => setSettings(v => !v)}>{t('kb.manage.settings')}</Button>
      <AgentMenu tasks={SPACE_TASKS} subject={t('agent.space', { name: space.name, id: space.id })} />
    </div>}
    {!space.canEdit && <div className="twui-kb-editbar-actions"><AgentMenu tasks={SPACE_TASKS} subject={t('agent.space', { name: space.name, id: space.id })} /></div>}
    {settings && space.canEdit && <SpaceSettings base={ctx.base} space={space} members={ctx.members} notify={ctx.notify} onChanged={ctx.reloadTree}
      onDeleted={() => { ctx.reloadTree(); ctx.go({ kind: 'home' }); }} />}
    {!documents.length && <p className="twui-muted">{t('kb.spaceEmpty')}</p>}
    <div className="twui-resource-list">
      {documents.map(d => <Item key={d.id} icon="fileText" title={`${d.icon ? `${d.icon} ` : ''}${d.title}`} onActivate={() => ctx.go({ kind: 'document', id: d.id })}
        subtitle={<span className="twui-subtle">{[paths.get(d.folderId), t('kb.versionN', { n: d.currentVersion }), ago(t, d.updatedAt)].filter(Boolean).join(' · ')}</span>} />)}
    </div>
    {space.canEdit && <FolderList base={ctx.base} space={space} notify={ctx.notify} onChanged={ctx.reloadTree} />}
    {making && <NewInSpace base={ctx.base} space={space} kind={making} notify={ctx.notify} onClose={() => setMaking(null)}
      onMade={made => { setMaking(null); ctx.reloadTree(); if (making === 'document') ctx.go({ kind: 'document', id: made }); }} />}
  </section>;
}

/** Where a document is: its space, then its folders. */
function place(space: KnowledgeSpace | undefined, folderId: string) {
  if (!space) return [];
  return [space.name, ...(folderPaths(space).find(f => f.id === folderId)?.path ?? [])];
}

/** A file's size, worded for the reader. */
function size(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * One document: from the copy on this computer first when it holds it, then as the platform has it now. Its history
 * lists every version, by whom (a person or their agent, and where), any one opened read-only, what any one changed
 * from the one before it, and for an editor, any one restored as the next. An editor edits it (./KnowledgeEdit.tsx)
 * and renames, moves or deletes it; a reader suggests a change; anyone comments on words they pick out.
 */
function DocumentPage({ ctx, view }: { ctx: Ctx; view: Extract<View, { kind: 'document' }> }) {
  const t = useT();
  const kui = useKnowledge();
  const path = `${ctx.base}/documents/${encodeURIComponent(view.id)}`;
  const [copy] = useRead<PanelKnowledgeCopy | null>(() => api.knowledgeCopy(ctx.team, view.id).catch(() => null), [ctx.team, view.id]);
  const [online, setOnline] = useState<Doc | null | 'gone'>();
  const [attempt, setAttempt] = useState(0);
  const shownKey = useRef('');
  useEffect(() => {
    let live = true;
    // Another version starts empty; the same one read again after a change stays on the page meanwhile.
    const key = `${path}@${view.version ?? ''}`;
    if (shownKey.current !== key) setOnline(undefined);
    shownKey.current = key;
    api.team<Doc>('GET', path, view.version ? { query: { version: String(view.version) } } : {}).then(
      got => { if (live) setOnline(got); },
      error => { if (live) setOnline(was => (error instanceof TeamApiError && (error.status === 404 || error.status === 403) ? 'gone' : was && was !== 'gone' ? was : null)); },
    );
    return () => { live = false; };
  }, [path, view.version, attempt]);
  const reload = () => setAttempt(n => n + 1);
  const [files, setFiles] = useState<string | null>(null);
  useEffect(() => {
    // The key holds for an hour: a new one is asked for before it ends, so a page left open keeps its files.
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const mint = () => api.knowledgeFiles(ctx.team, view.id).then(got => {
      if (!live) return;
      setFiles(servedAddress(got));
      timer = setTimeout(() => void mint(), Math.max(60_000, Date.parse(got.expiresAt) - Date.now() - 5 * 60_000));
    }, () => { if (live) setFiles(null); });
    void mint();
    return () => { live = false; clearTimeout(timer); };
  }, [ctx.team, view.id]);
  // Editing: an editor's change, or a reader's proposal. A change this panel kept unsaved opens again in the editor.
  const [editing, setEditing] = useState<'edit' | 'propose' | null>(null);
  const [added, setAdded] = useState<{ name: string; size: number }[]>([]);
  const comments = useComments(path);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [activeComment, setActiveComment] = useState('');
  const { busy, act } = useAct(ctx.notify);
  const [deleting, setDeleting] = useState(false);

  const summary = findDocument(ctx.tree, view.id);
  const doc = online && online !== 'gone' ? online : null;
  const latestShown = !!doc && !view.version && doc.version === doc.currentVersion;
  useEffect(() => {
    const kept = latestShown && !editing ? draftMode(ctx.team, view.id) : null;
    if (kept) setEditing(doc!.canEdit ? kept : 'propose');
  }, [latestShown]);
  // The copy stands in only for the current version, and only while it is as new as what the platform answered.
  const fromCopy = !view.version && copy && (!doc || copy.version > doc.version) ? copy : null;
  const title = doc?.title ?? summary?.document.title ?? '';
  const text = fromCopy ? fromCopy.text : doc?.text;
  const shownVersion = fromCopy ? fromCopy.version : doc?.version;
  const spaceId = doc?.spaceId ?? summary?.space.id ?? '';
  const space = ctx.tree.spaces.find(s => s.id === spaceId);
  const tab = view.tab ?? 'read';
  const set = (next: Partial<Extract<View, { kind: 'document' }>>) => ctx.go({ ...view, ...next });

  const resolve = (raw: string) => {
    const link = resolveWikiLink(ctx.tree, raw, { spaceId, documentId: view.id });
    return link ? linkTo(link.documentId, link.anchor) : null;
  };
  const known = new Map([...(doc?.attachments ?? []), ...added].map(a => [a.name, a]));
  const attachment = (name: string) => {
    const file = known.get(name);
    // Read from the copy, a file is taken to be there (the copy serves it, or the platform says it is gone); the
    // platform's answer for the version it shows says whether it is.
    if (!files || (!file && (!fromCopy || !isAttachmentName(name)))) return null;
    return { href: `${files}${encodeURIComponent(name)}`, inline: isImageName(name) || /\.pdf$/i.test(name), size: file ? size(file.size) : '' };
  };
  const member = (id: string) => {
    const m = ctx.members.find(x => x.userId === id);
    return m ? { name: m.name || m.handle, handle: m.handle, me: m.userId === ctx.me } : null;
  };
  const navigate = (href: string) => {
    const target = linkTarget(href);
    if (target) {
      if (target.id === view.id) scrollToAnchor(target.anchor);
      else ctx.go({ kind: 'document', id: target.id, anchor: target.anchor });
    } else if (/^https?:/i.test(href)) open(href);
  };
  const linkable = useMemo(() => ctx.tree.spaces.flatMap(s => s.documents.filter(d => d.id !== view.id).map(d => ({ id: d.id, title: d.title, detail: s.name }))), [ctx.tree, view.id]);
  useEffect(() => { if (text !== undefined && kui && view.anchor) scrollToAnchor(view.anchor); }, [text !== undefined, kui, view.anchor]);

  const consoleLink = ctx.consoleUrl && `${ctx.consoleUrl}/knowledge/${encodeURIComponent(view.id)}`;
  if (online === 'gone' && !fromCopy) return <section className="twui-stack"><p className="twui-muted" role="alert">{t('kb.unavailable')}</p></section>;
  if (text === undefined) return online === null && !fromCopy ? <Failed retry={reload} /> : <Skeleton height={240} />;
  const current = doc?.versions.find(v => v.number === shownVersion);
  const canChange = !!doc && doc.canEdit;
  const locale = t.locale === 'zh-CN' ? 'zh-CN' : 'en';
  const rename = (next: string) => void act('rename', () => api.team('PATCH', path, { body: { title: next } }).then(() => { reload(); ctx.reloadTree(); }));
  return <section className="twui-stack" aria-label={title}>
    <div className="twui-kb-crumbs twui-subtle">{place(space, doc?.folderId ?? summary?.document.folderId ?? '').join(' / ')}</div>
    <div className="twui-kb-head">
      <div>
        <h2>{summary?.document.icon && <span aria-hidden="true">{summary.document.icon} </span>}
          {canChange && latestShown && !editing ? <NameEditor value={title} label={t('kb.manage.rename')} onSave={rename} /> : title}</h2>
        <div className="twui-kb-meta">
          <span className="twui-subtle">{view.version && doc && view.version !== doc.currentVersion ? t('kb.versionN', { n: view.version }) : t('kb.latest', { n: shownVersion ?? '' })}</span>
          {fromCopy && <Badge outline title={t('kb.fromCopyHint')}>{t('kb.fromCopy')}</Badge>}
          {online === null && <Badge tone="warning" outline>{t('kb.offline')}</Badge>}
          {doc && !doc.canEdit && <Badge outline>{t('kb.readOnly')}</Badge>}
          {view.version && <Button size="sm" variant="ghost" onClick={() => set({ version: undefined })}>{t('kb.backToLatest')}</Button>}
        </div>
      </div>
      <div className="twui-kb-editbar-actions">
        {latestShown && !editing && tab === 'read' && kui && (doc!.canEdit
          ? <Button size="sm" variant="primary" icon="fileText" onClick={() => setEditing('edit')}>{t('kb.edit.start')}</Button>
          : <Button size="sm" variant="secondary" icon="pullRequest" onClick={() => setEditing('propose')}>{t('kb.edit.suggest')}</Button>)}
        {consoleLink && <Button size="sm" variant="ghost" trailingIcon="external" onClick={() => open(consoleLink)}>{t('knowledge.console')}</Button>}
        {latestShown && !editing && <AgentMenu tasks={DOCUMENT_TASKS} subject={t('agent.document', { title, citation: `knowledge:${view.id}@${doc.version}` })} />}
      </div>
    </div>
    {doc && !editing && <SegmentedTabs<'read' | 'history'> label={t('kb.documentTabs')} value={tab} onChange={next => set({ tab: next, compare: undefined })}
      items={[{ id: 'read', label: t('kb.read') }, { id: 'history', label: t('kb.history'), count: doc.versions.length }]} />}
    {tab === 'history' && doc && !editing ? <History ctx={ctx} doc={doc} path={path} compare={view.compare} kui={kui} onRestored={reload}
      onView={n => set({ version: n === doc.currentVersion ? undefined : n, tab: 'read', compare: undefined })} onCompare={n => set({ compare: n })} /> : <>
      {kui === undefined && <Skeleton height={240} />}
      {kui === null && <pre className="twui-kb-plain">{readableBody(text, title)}</pre>}
      {kui && editing && doc && <DocumentEditor key={view.id} team={ctx.team} kui={kui} doc={doc} path={path} proposing={editing === 'propose'}
        members={ctx.members} documents={linkable} resolve={resolve} attachment={attachment} member={member} onNavigate={navigate} notify={ctx.notify}
        onSaved={() => { reload(); ctx.reloadTree(); }} onAttached={file => setAdded(list => [...list, file])} onClose={() => setEditing(null)} />}
      {kui && !editing && <div className="twui-kb-text">
        <kui.CommentedReader key={`${view.id}@${shownVersion}:${files ? 1 : 0}:${doc ? 1 : 0}`} locale={locale} body={readableBody(text, title)}
          resolve={resolve} attachment={attachment} member={member} onNavigate={navigate} label={title}
          comments={latestShown ? comments.marks : []} activeComment={activeComment} onCommentClick={setActiveComment}
          onQuote={next => { if (latestShown && next) setQuote(next); }} />
      </div>}
      {!editing && <div className="twui-artifact-rail">
        {current && <section>
          <h3>{t('kb.lastChange')}</h3>
          <ByOrigin person={ctx.person(current.author)} origin={current}> · {ago(t, current.createdAt)}</ByOrigin>
          {current.note && <p className="twui-artifact-note">{current.note}</p>}
        </section>}
        {latestShown && <CommentsRail path={path} version={doc!.version} threads={comments.threads} failed={comments.data === null} reload={comments.reload}
          quote={quote} onQuoteDone={() => setQuote(null)} active={activeComment} onActive={setActiveComment} person={ctx.person} notify={ctx.notify} />}
        {!!doc?.backlinks.length && <section>
          <h3>{t('kb.backlinks')}</h3>
          <ul className="twui-kb-links">{doc.backlinks.map(b => <li key={b.id}><button type="button" onClick={() => ctx.go({ kind: 'document', id: b.id })}>{b.title}</button></li>)}</ul>
        </section>}
        {!!known.size && files && <section>
          <h3>{t('kb.attachments')}</h3>
          <ul className="twui-kb-links">{[...known.values()].map(a => <li key={a.name}>
            <a href={`${files}${encodeURIComponent(a.name)}`} target="_blank" rel="noopener noreferrer">{a.name}</a> <span className="twui-subtle">{size(a.size)}</span>
          </li>)}</ul>
        </section>}
        {canChange && latestShown && <section>
          <h3>{t('kb.manage.place')}</h3>
          <MoveDocument space={space} folderId={doc!.folderId} busy={busy === 'move'}
            onMove={folderId => void act('move', () => api.team('PATCH', path, { body: { folderId } }).then(() => { reload(); ctx.reloadTree(); }), t('kb.manage.moved'))} />
          <div><Button size="sm" variant="danger" icon="trash" disabled={!!busy} onClick={() => setDeleting(true)}>{t('kb.manage.delete')}</Button></div>
        </section>}
      </div>}
    </>}
    {deleting && <Confirm tone="warning" title={t('kb.manage.deleteTitle', { title })} description={t('kb.manage.deleteNote')}
      confirmLabel={t('kb.manage.delete')} cancelLabel={t('common.cancel')} busy={busy === 'delete'}
      onConfirm={() => void act('delete', () => api.team('DELETE', path), t('kb.manage.deleted')).then(ok => {
        setDeleting(false);
        if (ok) { ctx.reloadTree(); ctx.go(spaceId ? { kind: 'space', id: spaceId } : { kind: 'home' }); }
      })} onCancel={() => setDeleting(false)} />}
  </section>;
}

function scrollToAnchor(anchor?: string) {
  if (!anchor) return;
  setTimeout(() => document.getElementById(anchor)?.scrollIntoView({ block: 'start' }), 50);
}

/** Every version, the newest first, and what one changed from the one before it. */
function History({ ctx, doc, path, compare, kui, onView, onCompare, onRestored }: {
  ctx: Ctx; doc: Doc; path: string; compare?: number; kui: ReturnType<typeof useKnowledge>; onView(n: number): void; onCompare(n: number): void; onRestored(): void;
}) {
  const t = useT();
  const { busy, act } = useAct(ctx.notify);
  const versions = [...doc.versions].sort((a, b) => b.number - a.number);
  return <div className="twui-stack">
    {compare && <Compare path={path} n={compare} title={doc.title} kui={kui} />}
    <ol className="twui-artifact-versions">
      {versions.map(v => <li key={v.number} aria-current={v.number === compare}>
        <span className="twui-artifact-dot" aria-hidden="true" />
        <div>
          <button type="button" className="twui-artifact-version" onClick={() => onView(v.number)}>
            <span><strong>{v.number === doc.currentVersion ? t('kb.latest', { n: v.number }) : t('kb.versionN', { n: v.number })}</strong>
              <span className="twui-subtle"> · {ago(t, v.createdAt)}</span></span>
          </button>
          <ByOrigin person={ctx.person(v.author)} origin={v} />
          {v.note && <div className="twui-subtle">{v.note}</div>}
          <div className="twui-kb-editbar-actions">
            {v.number > 1 && <Button size="sm" variant="ghost" icon="columns" aria-pressed={v.number === compare} onClick={() => onCompare(v.number)}>{t('kb.whatChanged')}</Button>}
            {doc.canEdit && v.number !== doc.currentVersion && <Button size="sm" variant="ghost" icon="restore" busy={busy === String(v.number)} disabled={!!busy}
              onClick={() => void act(String(v.number), () => api.team('POST', `${path}/versions/${v.number}/restore`).then(onRestored), t('kb.manage.restoredVersion', { n: v.number }))}>
              {t('kb.manage.restoreVersion', { n: v.number })}</Button>}
          </div>
        </div>
      </li>)}
    </ol>
  </div>;
}

function Compare({ path, n, title, kui }: { path: string; n: number; title: string; kui: ReturnType<typeof useKnowledge> }) {
  const t = useT();
  const [texts] = useRead(() => Promise.all([n - 1, n].map(v => api.team<Doc>('GET', path, { query: { version: String(v) } }).then(d => d.text))), [path, n]);
  return <section className="twui-stack" aria-label={t('kb.compareTitle', { n })}>
    <h3 className="twui-kb-h3">{t('kb.compareTitle', { n })}</h3>
    {(texts === undefined || kui === undefined) && <Skeleton height={120} />}
    {(texts === null || kui === null) && <Failed />}
    {texts && kui && <kui.Diff locale={t.locale === 'zh-CN' ? 'zh-CN' : 'en'} before={readableBody(texts[0], title)} after={readableBody(texts[1], title)}
      beforeLabel={t('kb.versionN', { n: n - 1 })} afterLabel={t('kb.versionN', { n })} />}
  </section>;
}

/** The proposals the member sees: those to spaces they edit, and their own; one opened shows what it would change. */
function Proposals({ ctx, id }: { ctx: Ctx; id?: string }) {
  return id ? <ProposalDetailView ctx={ctx} id={id} /> : <ProposalList ctx={ctx} />;
}

function ProposalList({ ctx }: { ctx: Ctx }) {
  const t = useT();
  const [list, setList] = useState<'pending' | 'all'>('pending');
  const [data, reload] = useRead(() => api.team<{ proposals: Proposal[] }>('GET', `${ctx.base}/proposals`, list === 'pending' ? { query: { state: 'pending' } } : {}), [ctx.base, list]);
  return <section className="twui-stack" aria-label={t('kb.proposals')}>
    <Head title={t('kb.proposals')} note={t('kb.proposalsNote')} link={ctx.consoleUrl && `${ctx.consoleUrl}/knowledge/proposals`} />
    <SegmentedTabs<'pending' | 'all'> label={t('kb.proposals')} value={list} onChange={setList}
      items={[{ id: 'pending', label: t('kb.state.pending') }, { id: 'all', label: t('kb.allProposals') }]} />
    {data === undefined && <Skeleton height={12} />}
    {data === null && <Failed retry={reload} />}
    {data && !data.proposals.length && <p className="twui-muted">{t(list === 'pending' ? 'kb.noPending' : 'kb.noProposals')}</p>}
    {data && !!data.proposals.length && <div className="twui-resource-list">
      {data.proposals.map(p => <Item key={p.id} icon="pullRequest" title={p.documentTitle} onActivate={() => ctx.go({ kind: 'proposals', id: p.id })}
        subtitle={<ByOrigin person={ctx.person(p.author)} origin={p}> · {t('kb.onVersion', { n: p.baseVersion })} · {ago(t, p.createdAt)}</ByOrigin>}
        description={p.note || undefined}
        tags={<ProposalBadges p={p} />} />)}
    </div>}
  </section>;
}

function ProposalBadges({ p }: { p: Proposal }) {
  const t = useT();
  return <>
    <Badge tone={p.state === 'pending' ? 'accent' : p.state === 'accepted' ? 'success' : 'neutral'} outline>{t(`kb.state.${p.state}`)}</Badge>
    {p.stale && p.state === 'pending' && <Badge tone="warning" outline>{t('kb.stale')}</Badge>}
    {p.canDecide && p.state === 'pending' && <Badge tone="accent">{t('kb.toDecide')}</Badge>}
  </>;
}

function ProposalDetailView({ ctx, id }: { ctx: Ctx; id: string }) {
  const t = useT();
  const kui = useKnowledge();
  const [p, reload] = useRead(() => api.team<ProposalDetail>('GET', `${ctx.base}/proposals/${encodeURIComponent(id)}`), [ctx.base, id]);
  const { busy, act } = useAct(ctx.notify);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState('');
  const decide = (how: 'accept' | 'decline' | 'withdraw', done: PanelMessage) =>
    act(how, () => api.team('POST', `${ctx.base}/proposals/${encodeURIComponent(id)}/${how}`, how === 'decline' ? { body: { reason: reason.trim() } } : {}).then(() => { reload(); ctx.reloadTree(); }), t(done));
  const back = <Button size="sm" variant="ghost" icon="arrowLeft" onClick={() => ctx.go({ kind: 'proposals' })}>{t('kb.proposals')}</Button>;
  if (p === undefined) return <section className="twui-stack">{back}<Skeleton height={240} /></section>;
  if (p === null) return <section className="twui-stack">{back}<Failed retry={reload} /></section>;
  const consoleLink = ctx.consoleUrl && `${ctx.consoleUrl}/knowledge/proposals/${encodeURIComponent(p.id)}`;
  return <section className="twui-stack" aria-label={p.documentTitle}>
    {back}
    <div className="twui-kb-head">
      <div>
        <h2><button type="button" className="twui-kb-title-link" onClick={() => ctx.go({ kind: 'document', id: p.documentId })}>{p.documentTitle}</button></h2>
        <div className="twui-kb-meta"><ProposalBadges p={p} /><span className="twui-subtle">{t('kb.onVersion', { n: p.baseVersion })}</span></div>
      </div>
      {consoleLink && <Button size="sm" variant="ghost" trailingIcon="external" onClick={() => open(consoleLink)}>{t('knowledge.console')}</Button>}
    </div>
    <div className="twui-artifact-rail">
      <section>
        <h3>{t('kb.proposedBy')}</h3>
        <ByOrigin person={ctx.person(p.author)} origin={p}> · {ago(t, p.createdAt)}</ByOrigin>
        {p.note && <p className="twui-artifact-note"><span className="twui-subtle">{t('kb.why')}</span><br />{p.note}</p>}
        {p.state === 'declined' && p.reason && <p className="twui-artifact-note">{t('kb.declinedWhy', { reason: p.reason })}</p>}
        {p.state === 'accepted' && <p className="twui-muted">{t('kb.acceptedAs', { n: p.version })}</p>}
        {p.stale && p.state === 'pending' && <p className="twui-muted">{t('kb.staleNote')}</p>}
        {p.state === 'pending' && (p.canDecide || p.author.id === ctx.me) && <div className="twui-kb-editbar-actions">
          {p.canDecide && <Button size="sm" variant="primary" icon="check" busy={busy === 'accept'} disabled={!!busy || p.stale} onClick={() => void decide('accept', 'kb.decide.accepted')}>{t('kb.decide.accept')}</Button>}
          {p.canDecide && <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => setDeclining(true)}>{t('kb.decide.decline')}</Button>}
          {p.author.id === ctx.me && <Button size="sm" variant="ghost" busy={busy === 'withdraw'} disabled={!!busy} onClick={() => void decide('withdraw', 'kb.decide.withdrawn')}>{t('kb.decide.withdraw')}</Button>}
        </div>}
      </section>
    </div>
    {kui === undefined && <Skeleton height={160} />}
    {kui === null && <Failed />}
    {kui && <kui.Diff locale={t.locale === 'zh-CN' ? 'zh-CN' : 'en'} before={readableBody(p.baseText, p.documentTitle)} after={readableBody(p.text, p.documentTitle)}
      beforeLabel={t('kb.versionN', { n: p.baseVersion })} afterLabel={t('kb.proposed')} />}
    {declining && <Confirm title={t('kb.decide.declineTitle', { title: p.documentTitle })} description={t('kb.decide.declineNote')}
      confirmLabel={t('kb.decide.decline')} cancelLabel={t('common.cancel')} busy={busy === 'decline'}
      onConfirm={() => void decide('decline', 'kb.decide.declined').then(() => { setDeclining(false); setReason(''); })} onCancel={() => setDeclining(false)}>
      <Input data-autofocus value={reason} maxLength={500} placeholder={t('kb.decide.reason')} aria-label={t('kb.decide.reason')} onChange={e => setReason(e.target.value)} />
    </Confirm>}
  </section>;
}

/** The documents the member reads whose text mentions them, the newest change first. */
function Mentions({ ctx }: { ctx: Ctx }) {
  const t = useT();
  const [data, reload] = useRead(() => api.team<{ documents: Found[] }>('GET', `${ctx.base}/mentions`), [ctx.base]);
  const spaceName = new Map(ctx.tree.spaces.map(s => [s.id, s.name]));
  return <section className="twui-stack" aria-label={t('kb.mentions')}>
    <Head title={t('kb.mentions')} note={t('kb.mentionsNote')} link={ctx.consoleUrl && `${ctx.consoleUrl}/knowledge/mentions`} />
    {data === undefined && <Skeleton height={12} />}
    {data === null && <Failed retry={reload} />}
    {data && !data.documents.length && <p className="twui-muted">{t('kb.noMentions')}</p>}
    {data && !!data.documents.length && <div className="twui-resource-list">
      {data.documents.map(d => <Item key={d.id} icon="atSign" title={d.title}
        onActivate={() => ctx.go({ kind: 'document', id: d.id, anchor: d.heading ? headingSlug(d.heading) : undefined })}
        subtitle={<span className="twui-subtle">{[spaceName.get(d.spaceId), ago(t, d.updatedAt)].filter(Boolean).join(' · ')}</span>}
        description={mentionLine(t, ctx, d.snippet)} />)}
    </div>}
  </section>;
}

/** Recently deleted: what was deleted in the last 30 days from the spaces the member edits. */
function DeletedList({ ctx }: { ctx: Ctx }) {
  const t = useT();
  const [data, reload] = useRead(() => api.team<{ documents: Deleted[] }>('GET', `${ctx.base}/deleted`), [ctx.base]);
  const spaces = new Map(ctx.tree.spaces.map(s => [s.id, s]));
  const { busy, act } = useAct(ctx.notify);
  const [purging, setPurging] = useState<Deleted | null>(null);
  const restore = (d: Deleted) => act(d.id, () => api.team('POST', `${ctx.base}/deleted/${encodeURIComponent(d.id)}/restore`).then(() => { reload(); ctx.reloadTree(); }), t('kb.manage.restored', { title: d.title }));
  const purge = (d: Deleted) => act(d.id, () => api.team('DELETE', `${ctx.base}/deleted/${encodeURIComponent(d.id)}`).then(reload), t('kb.manage.purged', { title: d.title }));
  return <section className="twui-stack" aria-label={t('kb.deleted')}>
    <Head title={t('kb.deleted')} note={t('kb.deletedNote')} link={ctx.consoleUrl && `${ctx.consoleUrl}/knowledge/deleted`} />
    {data === undefined && <Skeleton height={12} />}
    {data === null && <Failed retry={reload} />}
    {data && !data.documents.length && <p className="twui-muted">{t('kb.noDeleted')}</p>}
    {data && !!data.documents.length && <div className="twui-resource-list">
      {data.documents.map(d => {
        const by = ctx.person(d.deletedBy);
        return <Item key={d.id} icon="fileText" title={d.title}
          subtitle={<Byline person={by}>{[
            t('kb.deletedBy', { name: personName(by) ?? t('inbox.someone'), when: ago(t, d.deletedAt) }),
            place(spaces.get(d.spaceId), d.folderId).join(' / '),
            t('kb.purgedOn', { date: new Date(d.purgedAt).toLocaleDateString(t.locale) }),
          ].filter(Boolean).join(' · ')}</Byline>}
          actions={<>
            <Button size="sm" variant="secondary" icon="restore" busy={busy === d.id && !purging} disabled={!!busy} onClick={() => void restore(d)}>{t('kb.manage.restore')}</Button>
            <Button size="sm" variant="ghost" icon="trash" disabled={!!busy} onClick={() => setPurging(d)}>{t('kb.manage.purge')}</Button>
          </>} />;
      })}
    </div>}
    {purging && <Confirm tone="warning" title={t('kb.manage.purgeTitle', { title: purging.title })} description={t('kb.manage.purgeNote')}
      confirmLabel={t('kb.manage.purge')} cancelLabel={t('common.cancel')} busy={busy === purging.id}
      onConfirm={() => void purge(purging).then(() => setPurging(null))} onCancel={() => setPurging(null)} />}
  </section>;
}
