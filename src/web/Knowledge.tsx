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
import { Badge, Button, Confirm, Icon, Input, Item, SegmentedTabs, Skeleton, type IconName } from '@dsh-teamwork/ui';
import {
  findDocument, folderPaths, headingSlug, isAttachmentName, isImageName, nestSpace, readableLine, resolveWikiLink, splitFrontMatter, splitLeadingTitle,
  type FolderNode, type KnowledgeDocumentSummary, type KnowledgeSpace, type KnowledgeTree,
} from '@dsh-teamwork/knowledge-ui/format';
import { accountImage } from '../team-icon.js';
import type { PanelKnowledgeCopy, PanelPerson, PanelState } from '../panel.js';
import type { Quote, TableRow } from './knowledge/chunk.js';
import { api, TeamApiError } from './api.js';
import { ActionMenu, AgentMenu, AgentSource, ago, useAgent, type AgentTask, Byline, type MenuAction, open, personName, servedAddress, useRead } from './common.js';
import { setKnowledgeServer, useKnowledge } from './knowledge/load.js';
import {
  CommentsRail, DeleteFolder, DocumentEditor, draftMode, MoveDocument, NameEditor, NewInSpace, NewSpace, RenameFolder, SpaceSettings, useAct, useComments, type Notify,
} from './KnowledgeEdit.js';
import { useT, type PanelMessage, type Translate } from './messages.js';
import { PersonAvatar } from './PersonAvatar.js';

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

export type KnowledgeView = View;
type View =
  | { kind: 'home'; newSpace?: boolean }
  | { kind: 'space'; id: string }
  | { kind: 'table'; spaceId: string; folderId: string }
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

/**
 * The team's knowledge in the panel. The page shown is the panel's (`view`, `onView`), so the side navigation opens a
 * space; `onPlace` hears which space is open and whether the member may make one, for that navigation to show.
 */
export function TeamKnowledgeBrowser({ state, team, local, notify, view: shownView, onView, onPlace }: {
  state: PanelState; team: string; local: ReactNode; notify: Notify;
  view?: View; onView?(view: View): void; onPlace?(place: { spaceId: string; canCreateSpace: boolean }): void;
}) {
  const t = useT();
  const [ownView, setOwnView] = useState<View>({ kind: 'home' });
  const view = shownView ?? ownView;
  const setView = onView ?? setOwnView;
  setKnowledgeServer(state.server);
  const base = knowledgePath(team);
  const [tree, reloadTree] = useRead(() => api.team<KnowledgeTree>('GET', base), [base]);
  const [waiting, reloadWaiting] = useRead(() => api.team<{ proposals: Proposal[] }>('GET', `${base}/proposals`, { query: { state: 'pending' } }), [base]);
  const [members] = useRead(() => api.team<{ members: Member[] }>('GET', `teams/${encodeURIComponent(team)}`).then(x => x.members), [team]);
  const [profile] = useRead(() => api.profile(), []);
  const consoleUrl = state.teams.find(x => x.id === team)?.consoleUrl;
  const person = (p: Person): PanelPerson => ({ ...p, image: accountImage(p.image, state.server) });
  const pending = waiting?.proposals.filter(p => p.canDecide).length ?? 0;

  const openDocument = view.kind === 'document' && tree ? findDocument(tree, view.id) : null;
  const spaceId = view.kind === 'space' ? view.id : view.kind === 'table' ? view.spaceId : openDocument?.space.id ?? '';
  const go = (next: View) => { setView(next); document.querySelector('.twui-shell-body')?.scrollTo({ top: 0 }); };
  const canCreateSpace = !!tree?.canCreateSpace;
  useEffect(() => { onPlace?.({ spaceId, canCreateSpace }); }, [spaceId, canCreateSpace]);

  // Without the server, the copy on this computer is still what agents read, so it stays on the page.
  if (tree === undefined) return <div className="twui-stack"><Skeleton height={160} />{local}</div>;
  if (tree === null) {
    return <div className="twui-stack">
      <p className="twui-muted" role="alert">{t('kb.failed')} <Button size="sm" variant="ghost" onClick={reloadTree}>{t('common.retry')}</Button></p>
      {local}
    </div>;
  }

  const ctx: Ctx = { team, tree, base, go, person, consoleUrl, members: members ?? [], me: profile?.id ?? '', notify, reloadTree, pending: waiting?.proposals ?? [], reloadPending: reloadWaiting };
  const page = view.kind === 'home'
    ? <Home key={view.newSpace ? 'new' : 'home'} ctx={ctx} local={local} newSpace={!!view.newSpace} />
    : view.kind === 'space' ? <SpacePage key={view.id} ctx={ctx} id={view.id} />
    : view.kind === 'table' ? <TablePage key={`${view.spaceId}/${view.folderId}`} ctx={ctx} spaceId={view.spaceId} folderId={view.folderId} />
    : view.kind === 'document' ? <DocumentPage key={view.id} ctx={ctx} view={view} />
    : view.kind === 'proposals' ? <Proposals key={view.id ?? ''} ctx={ctx} id={view.id} />
    : view.kind === 'mentions' ? <Mentions ctx={ctx} />
    : <DeletedList ctx={ctx} />;
  return <div className="twui-kb"><div className="twui-kb-grid" data-home={view.kind === 'home' ? '' : undefined}>
    {view.kind !== 'home' && <TreeColumn ctx={ctx} view={view} spaceId={spaceId} pending={pending} />}
    <div className="twui-kb-page">{page}</div>
  </div></div>;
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
  /** The suggested changes waiting on an editor, across the team's spaces, read again after one is decided. */
  pending: Proposal[];
  reloadPending(): void;
}

/** What the tree column has open over the page: a new document or folder, a folder renamed or deleted, a space's settings. */
type TreeDialog =
  | { kind: 'new'; what: 'document' | 'folder'; space: KnowledgeSpace; folderId: string }
  | { kind: 'rename'; space: KnowledgeSpace; folderId: string; name: string }
  | { kind: 'delete'; space: KnowledgeSpace; folderId: string; name: string }
  | { kind: 'settings'; space: KnowledgeSpace };

/**
 * The first column, laid out as the console's (platform apps/web/src/pages/team/knowledge/tree.tsx), itself DSH's
 * session column: the open space's name and who reads it, beside it the proposals (a dot while some wait on the
 * member), the mentions, Recently deleted and the space's settings; then a new document; then the list's own row,
 * "Documents" with a find and the space's "…"; then its folders, each with its "…", and documents. Finding looks in
 * every space.
 */
function TreeColumn({ ctx, view, spaceId, pending }: { ctx: Ctx; view: View; spaceId: string; pending: number }) {
  const t = useT();
  const kui = useKnowledge();
  const [query, setQuery] = useState('');
  const [finding, setFinding] = useState(false);
  const [folded, setFolded] = useState<Set<string>>(new Set());
  const [dialog, setDialog] = useState<TreeDialog | null>(null);
  const toggle = (id: string) => setFolded(was => { const next = new Set(was); if (!next.delete(id)) next.add(id); return next; });
  const openId = view.kind === 'document' ? view.id : '';
  const searching = query.trim() !== '';
  const [lastSpaceId, setLastSpaceId] = useState(spaceId);
  useEffect(() => { if (spaceId) setLastSpaceId(spaceId); }, [spaceId]);
  const current = ctx.tree.spaces.find(s => s.id === (spaceId || (view.kind === 'deleted' ? lastSpaceId : '')));
  const spaces = searching || !current ? ctx.tree.spaces : [current];
  const deletedView = view.kind === 'deleted';
  const [deleted, reloadDeleted] = useRead(() => deletedView
    ? api.team<{ documents: Deleted[] }>('GET', `${ctx.base}/deleted`)
    : Promise.resolve({ documents: [] as Deleted[] }), [ctx.base, deletedView, ctx.tree]);
  const deletedDocuments = deleted?.documents.filter(d => (!current || d.spaceId === current.id)
    && d.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const stopFinding = () => { setQuery(''); setFinding(false); };
  const glyph = (icon: string) => {
    const file = <Icon name="fileText" size={14} />;
    if (kui) return <kui.Glyph icon={icon} fallback={file} />;
    // Until the editor's chunk is here, Teamwork's own icons wait as the file glyph; an emoji shows as written.
    return icon && !icon.startsWith('tw:') ? icon : file;
  };
  const spaceActions = (space: KnowledgeSpace, withSettings: boolean): MenuAction[] => [
    { label: t('kb.openTable'), icon: 'table', onSelect: () => ctx.go({ kind: 'table', spaceId: space.id, folderId: '' }) },
    ...(space.canEdit ? [
      ...(withSettings ? [{ label: t('kb.manage.newDocument'), icon: 'filePlus' as const, onSelect: () => setDialog({ kind: 'new', what: 'document', space, folderId: '' }) }] : []),
      { label: t('kb.manage.newFolder'), icon: 'folderPlus' as const, onSelect: () => setDialog({ kind: 'new', what: 'folder', space, folderId: '' }) },
      ...(withSettings ? [{ label: t('kb.manage.settings'), icon: 'settings' as const, onSelect: () => setDialog({ kind: 'settings', space }) }] : []),
    ] : []),
  ];
  const documentRow = (d: KnowledgeDocumentSummary, depth: number) => <li key={d.id}>
    <button type="button" className="twui-kb-row" style={{ paddingInlineStart: 8 + depth * 14 }} aria-current={d.id === openId ? 'page' : undefined}
      onClick={() => ctx.go({ kind: 'document', id: d.id })}>
      <span className="twui-kb-glyph" aria-hidden="true">{glyph(d.icon)}</span>
      <span className="twui-kb-label">{d.title}</span>
    </button>
  </li>;
  const folderRows = (space: KnowledgeSpace, node: FolderNode, depth: number): ReactNode => {
    const shut = folded.has(node.folder.id) && !searching;
    const { id, name } = node.folder;
    return <li key={id}>
      <div className="twui-kb-folder" style={{ paddingInlineStart: 4 + depth * 14 }}>
        <button type="button" className="twui-kb-row" aria-expanded={!shut} onClick={() => toggle(id)}>
          <span className="twui-kb-glyph" aria-hidden="true"><Icon name={shut ? 'chevronRight' : 'chevronDown'} size={14} /></span>
          <span className="twui-kb-glyph" aria-hidden="true"><Icon name="folder" size={14} /></span>
          <span className="twui-kb-label">{name}</span>
        </button>
        <ActionMenu label={t('kb.folderActions', { name })} items={[
          { label: t('kb.openTable'), icon: 'table', onSelect: () => ctx.go({ kind: 'table', spaceId: space.id, folderId: id }) },
          ...(space.canEdit ? [
            { label: t('kb.manage.newDocument'), icon: 'filePlus' as const, onSelect: () => setDialog({ kind: 'new', what: 'document', space, folderId: id }) },
            { label: t('kb.manage.newFolder'), icon: 'folderPlus' as const, onSelect: () => setDialog({ kind: 'new', what: 'folder', space, folderId: id }) },
            { label: t('kb.manage.rename'), icon: 'pencil' as const, onSelect: () => setDialog({ kind: 'rename', space, folderId: id, name }) },
            { label: t('kb.manage.deleteFolder'), icon: 'trash' as const, danger: true, onSelect: () => setDialog({ kind: 'delete', space, folderId: id, name }) },
          ] : []),
        ]} />
      </div>
      {!shut && <ul>{node.folders.map(f => folderRows(space, f, depth + 1))}{node.documents.map(d => documentRow(d, depth + 1))}</ul>}
    </li>;
  };
  const columnButton = (icon: IconName, label: string, to: View | (() => void), current: boolean, dot = false) =>
    <button type="button" className="twui-kb-column-button" aria-label={label} title={label} aria-current={current ? 'page' : undefined}
      onClick={() => (typeof to === 'function' ? to() : ctx.go(to))}>
      <Icon name={icon} size={16} />{dot && <span className="twui-kb-dot" aria-hidden="true" />}
    </button>;
  const changed = () => ctx.reloadTree();
  return <nav className="twui-kb-tree" aria-label={t('kb.tree')}>
    <div className="twui-kb-tree-head">
      <div className="twui-kb-tree-title">
        <h2><button type="button" className="twui-kb-title-link" onClick={() => ctx.go(current ? { kind: 'space', id: current.id } : { kind: 'home' })}>
          {current?.name ?? t('kb.title')}</button></h2>
        {current && <p className="twui-subtle"><Icon name={current.reading === 'members' ? 'lock' : 'users'} size={12} />
          <span>{t(current.reading === 'members' ? 'kb.readMembers' : 'kb.readTeam')}</span></p>}
      </div>
      {columnButton('pullRequest', pending ? t('kb.proposalsWaiting', { n: pending }) : t('kb.proposals'), { kind: 'proposals' }, view.kind === 'proposals', pending > 0)}
      {columnButton('atSign', t('kb.mentions'), { kind: 'mentions' }, view.kind === 'mentions')}
      {current?.canEdit && columnButton('settings', t('kb.manage.settings'), () => setDialog({ kind: 'settings', space: current }), false)}
    </div>
    {current?.canEdit && <Button block variant="secondary" icon="plus" onClick={() => setDialog({ kind: 'new', what: 'document', space: current, folderId: '' })}>
      {t('kb.manage.newDocument')}</Button>}
    <div className="twui-kb-tree-bar">
      {finding
        ? <Input autoFocus icon="search" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={t('kb.find')} aria-label={t('kb.find')}
            onKeyDown={e => { if (e.key === 'Escape') stopFinding(); }} onBlur={() => { if (!query) setFinding(false); }} />
        : <>
          <span className="twui-kb-tree-bar-label">{t(view.kind === 'deleted' ? 'kb.deleted' : 'kb.documentList')}</span>
          <Button size="sm" variant="ghost" icon="search" aria-label={t('kb.find')} title={t('kb.find')} onClick={() => setFinding(true)} />
          <ActionMenu icon="slidersHorizontal" label={t('kb.viewOptions')} items={[
            { label: t('kb.documentList'), heading: t('kb.filterBy'), checked: view.kind !== 'deleted', onSelect: () => ctx.go(current ? { kind: 'space', id: current.id } : { kind: 'home' }) },
            ...(ctx.tree.spaces.some(s => s.canEdit) ? [{ label: t('kb.deleted'), checked: view.kind === 'deleted', onSelect: () => ctx.go({ kind: 'deleted' }) }] : []),
            ...(current ? spaceActions(current, false).map((action, index) => ({ ...action, ...(index === 0 ? { heading: t('kb.spaceActions', { name: current.name }) } : {}) })) : []),
          ]} />
        </>}
      {finding && <Button size="sm" variant="ghost" icon="close" aria-label={t('kb.clearFind')} title={t('kb.clearFind')} onClick={stopFinding} />}
    </div>
    {deletedView ? <div className="twui-kb-deleted-tree">
      {deleted === undefined && <Skeleton height={12} />}
      {deleted === null && <Failed retry={reloadDeleted} />}
      {deletedDocuments && !deletedDocuments.length && <p className="twui-subtle">{t('kb.noDeleted')}</p>}
      {!!deletedDocuments?.length && <ul>{deletedDocuments.map(d => <li key={d.id}>
        <button type="button" className="twui-kb-row" onClick={() => document.getElementById(`twui-deleted-${d.id}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })}>
          <span className="twui-kb-glyph" aria-hidden="true"><Icon name="fileText" size={14} /></span>
          <span className="twui-kb-label">{d.title}</span>
        </button>
      </li>)}</ul>}
    </div> : spaces.map(space => {
      const node = nestSpace(space, query.trim() || undefined);
      const empty = !node.folders.length && !node.documents.length;
      if (searching && empty) return null;
      return <section key={space.id} aria-label={space.name}>
        {spaces.length > 1 && <div className="twui-kb-folder">
          <button type="button" className="twui-kb-space" aria-current={view.kind === 'space' && view.id === space.id ? 'page' : undefined}
            onClick={() => ctx.go({ kind: 'space', id: space.id })}>
            <span className="twui-kb-label">{space.name}</span>{space.reading === 'members' && <Icon name="lock" size={12} />}
          </button>
          <ActionMenu label={t('kb.spaceActions', { name: space.name })} items={spaceActions(space, true)} />
        </div>}
        <ul>{node.folders.map(f => folderRows(space, f, 0))}{node.documents.map(d => documentRow(d, 0))}</ul>
        {empty && <p className="twui-subtle">{t('kb.spaceEmpty')}</p>}
      </section>;
    })}
    {dialog?.kind === 'new' && <NewInSpace base={ctx.base} space={dialog.space} spaces={ctx.tree.spaces} kind={dialog.what} folderId={dialog.folderId} notify={ctx.notify}
      onClose={() => setDialog(null)} onMade={made => {
        const document = dialog.what === 'document';
        setDialog(null); changed();
        if (document) ctx.go({ kind: 'document', id: made });
      }} />}
    {dialog?.kind === 'rename' && <RenameFolder base={ctx.base} folderId={dialog.folderId} name={dialog.name} notify={ctx.notify}
      onClose={() => setDialog(null)} onDone={() => { setDialog(null); changed(); }} />}
    {dialog?.kind === 'delete' && <DeleteFolder base={ctx.base} folderId={dialog.folderId} name={dialog.name} notify={ctx.notify}
      onClose={() => setDialog(null)} onDone={() => { setDialog(null); changed(); }} />}
    {dialog?.kind === 'settings' && <SpaceSettingsDialog ctx={ctx} space={dialog.space} onClose={() => setDialog(null)} />}
  </nav>;
}

/** A space's settings over the page, as the console opens them. */
function SpaceSettingsDialog({ ctx, space, onClose }: { ctx: Ctx; space: KnowledgeSpace; onClose(): void }) {
  const t = useT();
  // The tree read again carries the space's new name and settings.
  const now = ctx.tree.spaces.find(s => s.id === space.id) ?? space;
  return <Confirm wide title={t('kb.manage.settings')} description={now.name} cancelLabel={t('common.close')} onCancel={onClose}>
    <SpaceSettings base={ctx.base} space={now} members={ctx.members} notify={ctx.notify} onChanged={ctx.reloadTree}
      onDeleted={() => { onClose(); ctx.reloadTree(); ctx.go({ kind: 'home' }); }} />
  </Confirm>;
}

/** The pages' common head: a title, a line under it, and the console's page for it. */
function Head({ title, note, link }: { title?: ReactNode; note?: ReactNode; link?: string }) {
  const t = useT();
  return <div className="twui-kb-head">
    <div>{title && <h2>{title}</h2>}{note && <p className="twui-muted">{note}</p>}</div>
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

/**
 * The home, as the console's: search over every document, and under it two columns, what changed lately by day
 * beside what waits on the member and the spaces; a narrow panel stacks them. Then the copy on this computer.
 */
function Home({ ctx, local, newSpace }: { ctx: Ctx; local: ReactNode; newSpace: boolean }) {
  const t = useT();
  const [query, setQuery] = useState('');
  const [making, setMaking] = useState(newSpace && ctx.tree.canCreateSpace);
  const [changes, reloadChanges] = useRead(() => api.team<{ changes: Change[] }>('GET', `${ctx.base}/changes`), [ctx.base]);
  const [activity, reloadActivity] = useRead(() => api.team<{ entries: Activity[] }>('GET', `${ctx.base}/activity`), [ctx.base]);
  const edits = ctx.tree.spaces.some(s => s.canEdit);
  const [deleted, reloadDeleted] = useRead(() => (edits ? api.team<{ documents: Deleted[] }>('GET', `${ctx.base}/deleted`).then(x => x.documents) : Promise.resolve([])), [ctx.base, edits]);
  const changed = () => { reloadChanges(); reloadActivity(); reloadDeleted(); ctx.reloadTree(); ctx.reloadPending(); };
  return <section className="twui-stack" aria-label={t('knowledge.title')}>
    <Head note={t('kb.lead')} link={ctx.consoleUrl && `${ctx.consoleUrl}/knowledge`} />
    <Input type="search" icon="search" size="lg" value={query} onChange={e => setQuery(e.target.value)} placeholder={t('kb.search')} aria-label={t('kb.search')} />
    <AskKnowledge />
    {query.trim() ? <SearchResults ctx={ctx} query={query} /> : <div className="twui-kb-home">
      <Changes ctx={ctx} changes={changes} activity={activity?.entries} />
      <aside className="twui-stack">
        <Waiting ctx={ctx} pending={ctx.pending} changes={changes?.changes ?? []} activity={activity?.entries ?? []} deleted={deleted ?? []} onChanged={changed} />
        <section className="twui-stack">
          <div className="twui-kb-head"><h3 className="twui-kb-h3">{t('kb.spaces')}</h3>
            {ctx.tree.canCreateSpace && <Button size="sm" variant="ghost" icon="plus" onClick={() => setMaking(true)}>{t('kb.manage.newSpace')}</Button>}</div>
          {!ctx.tree.spaces.length && <p className="twui-muted">{t('knowledge.none')}</p>}
          <ul className="twui-kb-spaces">
            {ctx.tree.spaces.map(s => {
              const last = s.documents.reduce<string | null>((at, d) => (!at || d.updatedAt > at ? d.updatedAt : at), null);
              return <li key={s.id}><button type="button" onClick={() => ctx.go({ kind: 'space', id: s.id })}>
                <span className="twui-kb-spaces-name"><strong>{s.name}</strong><Reading space={s} /></span>
                <span className="twui-subtle">{[t('kb.holds', { documents: s.documents.length, folders: s.folders.length }), last && t('kb.changed', { when: ago(t, last) })]
                  .filter(Boolean).join(' · ')}</span>
              </button></li>;
            })}
          </ul>
        </section>
      </aside>
    </div>}
    {local}
    {making && <NewSpace base={ctx.base} notify={ctx.notify} onClose={() => { setMaking(false); if (newSpace) ctx.go({ kind: 'home' }); }}
      onMade={made => { setMaking(false); ctx.reloadTree(); ctx.go({ kind: 'space', id: made }); }} />}
  </section>;
}

/** Who reads a space: the whole team, or chosen members. */
function Reading({ space }: { space: KnowledgeSpace }) {
  const t = useT();
  return <span className="twui-kb-reading twui-subtle"><Icon name={space.reading === 'members' ? 'lock' : 'users'} size={12} />
    {t(space.reading === 'members' ? 'kb.readMembers' : 'kb.readTeam')}</span>;
}

/** A day's heading: today, yesterday, else the date. */
function dayOf(t: Translate, at: string, now = new Date()) {
  const d = new Date(at);
  const midnight = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((midnight(now) - midnight(d)) / 86_400_000);
  if (days === 0) return t('kb.today');
  if (days === 1) return t('kb.yesterday');
  return d.toLocaleDateString(t.locale, { month: 'long', day: 'numeric', weekday: 'short' });
}

type FeedEntry = { at: string; key: string } & ({ change: Change } | { activity: Activity });

/**
 * The newest versions of the documents the member reads, with what the team's activity records (renames, moves,
 * deletions, decisions), by day: an agent's change on the brand's tile, a person's by their face; each opens what
 * it changed.
 */
function Changes({ ctx, changes, activity }: { ctx: Ctx; changes: { changes: Change[] } | null | undefined; activity?: Activity[] }) {
  const t = useT();
  const spaceName = new Map(ctx.tree.spaces.map(s => [s.id, s.name]));
  const live = new Set(ctx.tree.spaces.flatMap(s => s.documents.map(d => d.id)));
  const feed: FeedEntry[] = [
    ...(changes?.changes ?? []).map(c => ({ at: c.createdAt, key: `v:${c.documentId}:${c.number}`, change: c })),
    ...(activity ?? []).map(a => ({ at: a.createdAt, key: `a:${a.id}`, activity: a })),
  ].sort((a, b) => (a.at < b.at ? 1 : -1));
  const days: { day: string; entries: FeedEntry[] }[] = [];
  for (const entry of feed) {
    const day = dayOf(t, entry.at);
    if (days[days.length - 1]?.day === day) days[days.length - 1]!.entries.push(entry);
    else days.push({ day, entries: [entry] });
  }
  const by = (origin: Origin, person: Person) => {
    const name = personName(ctx.person(person)) ?? t('inbox.someone');
    return origin.actor === 'agent' ? t('artifacts.madeBy', { name }) : name;
  };
  return <section className="twui-stack twui-kb-changes" aria-label={t('kb.changesTitle')}>
    <h3 className="twui-kb-h3">{t('kb.changesTitle')}</h3>
    {changes === undefined && <Skeleton height={12} />}
    {changes === null && <Failed />}
    {changes && !feed.length && <p className="twui-muted">{t('kb.noChanges')}</p>}
    {days.map(({ day, entries }) => <div key={day}>
      <h4 className="twui-kb-day twui-subtle">{day}</h4>
      <ol className="twui-kb-feed">
        {entries.map(entry => {
          if ('change' in entry) {
            const c = entry.change;
            return <li key={entry.key}><button type="button"
              onClick={() => ctx.go(c.number > 1 ? { kind: 'document', id: c.documentId, tab: 'history', compare: c.number } : { kind: 'document', id: c.documentId })}>
              {c.actor === 'agent'
                ? <span className="twui-kb-tile" data-agent=""><Icon name="bot" size={16} /></span>
                : <span className="twui-kb-tile" data-person=""><PersonAvatar id={c.author.id} name={c.author.name} image={ctx.person(c.author).image} size={32} /></span>}
              <span className="twui-kb-feed-text">
                <span><strong>{c.title}</strong> <span className="twui-subtle">{spaceName.get(c.spaceId)}</span></span>
                <span className="twui-muted">{c.number === 1 ? t('kb.created') : c.note || t('kb.noNote')}</span>
                <span className="twui-subtle">{by(c, c.author)}{c.actor === 'agent' && (c.sessionId || c.computer) && <> · <AgentSource sessionId={c.sessionId} computer={c.computer} /></>}
                  {` · ${t('kb.versionN', { n: c.number })} · ${ago(t, c.createdAt)}`}</span>
              </span>
            </button></li>;
          }
          const a = entry.activity;
          const opens = a.subject === 'document' && live.has(a.subjectId);
          const inner = <>
            <span className="twui-kb-tile"><Icon name={a.action === 'deleted' || a.action === 'purged' ? 'trash' : a.action === 'restored' ? 'restore' : 'history'} size={16} /></span>
            <span className="twui-kb-feed-text">
              <span><strong>{a.title}</strong> <span className="twui-subtle">{spaceName.get(a.spaceId)}</span></span>
              <span className="twui-muted">{activityLine(t, a)}</span>
              <span className="twui-subtle">{by(a, a.by)}{a.actor === 'agent' && (a.sessionId || a.computer) && <> · <AgentSource sessionId={a.sessionId} computer={a.computer} /></>}
                {` · ${ago(t, a.createdAt)}`}</span>
            </span>
          </>;
          return <li key={entry.key}>{opens ? <button type="button" onClick={() => ctx.go({ kind: 'document', id: a.subjectId })}>{inner}</button> : <div>{inner}</div>}</li>;
        })}
      </ol>
    </div>)}
  </section>;
}

/** How long a change an agent made directly stays among what waits on the space's owner. */
const TOLD_FOR = 14 * 86_400_000;

/**
 * What waits on the member, as the console's card: proposals to decide; what another member's agent did directly in
 * a space they own (platform ADR 0090), a saved change undone by restoring the version before it while it is still
 * current, a deleted document restored while it is in Recently deleted; then the documents mentioning them.
 */
function Waiting({ ctx, pending, changes, activity, deleted, onChanged }: {
  ctx: Ctx; pending: Proposal[]; changes: Change[]; activity: Activity[]; deleted: Deleted[]; onChanged(): void;
}) {
  const t = useT();
  const [mentions] = useRead(() => api.team<{ documents: Found[] }>('GET', `${ctx.base}/mentions`), [ctx.base]);
  const { busy, act } = useAct(ctx.notify);
  const [undoing, setUndoing] = useState<Change | null>(null);
  const me = ctx.me;
  const now = Date.now();
  const owned = new Map(ctx.tree.spaces.filter(s => s.ownerId === me && s.edits === 'direct').map(s => [s.id, s]));
  const current = (c: Change) => owned.get(c.spaceId)?.documents.find(d => d.id === c.documentId)?.currentVersion === c.number;
  const told = changes.filter(c => c.actor === 'agent' && c.author.id !== me && owned.has(c.spaceId) && c.number > 1 && now - Date.parse(c.createdAt) < TOLD_FOR);
  const acted = activity.filter(a => a.actor === 'agent' && a.by.id !== me && owned.has(a.spaceId) && a.action !== 'restored' && a.subject !== 'proposal'
    && now - Date.parse(a.createdAt) < TOLD_FOR);
  const restorable = new Set(deleted.map(d => d.id));
  const live = new Set(ctx.tree.spaces.flatMap(s => s.documents.map(d => d.id)));
  const toDecide = pending.filter(p => p.canDecide && p.author.id !== me);
  const named = mentions?.documents.slice(0, 3) ?? [];
  const name = (p: Person) => personName(ctx.person(p)) ?? t('inbox.someone');
  const nothing = !toDecide.length && !told.length && !acted.length && !named.length;
  const icon = (icon: IconName, label: string, to: View) =>
    <button type="button" className="twui-kb-column-button" aria-label={label} title={label} onClick={() => ctx.go(to)}><Icon name={icon} size={16} /></button>;
  return <section className="twui-kb-card" aria-label={t('kb.waiting')}>
    <div className="twui-kb-card-head">
      <h3 className="twui-kb-h3">{!!toDecide.length && <span className="twui-kb-dot-inline" aria-hidden="true" />}{t('kb.waiting')}</h3>
      {icon('pullRequest', t('kb.proposals'), { kind: 'proposals' })}
      {icon('atSign', t('kb.mentions'), { kind: 'mentions' })}
      {ctx.tree.spaces.some(s => s.canEdit) && icon('trash', t('kb.deleted'), { kind: 'deleted' })}
    </div>
    {nothing && mentions !== undefined && <p className="twui-muted twui-kb-card-note">{t('kb.nothingWaiting')}</p>}
    <ul className="twui-kb-card-list">
      {toDecide.slice(0, 5).map(p => <li key={p.id}><button type="button" onClick={() => ctx.go({ kind: 'proposals', id: p.id })}>
        <Icon name="pullRequest" size={14} />
        <span><span>{t(p.actor === 'agent' ? 'kb.suggestedByAgent' : 'kb.suggestedBy', { name: name(p.author), title: p.documentTitle })}</span>
          <span className="twui-subtle">{ago(t, p.createdAt)}</span></span>
      </button></li>)}
      {told.slice(0, 5).map(c => <li key={`${c.documentId}-${c.number}`}><div>
        <span className="twui-kb-brand"><Icon name="bot" size={14} /></span>
        <span><span>{t('kb.savedByAgent', { name: name(c.author), title: c.title })}</span>
          <span className="twui-subtle">{[t('kb.versionN', { n: c.number }), ago(t, c.createdAt)].join(' · ')}</span>
          <span className="twui-kb-card-actions">
            <button type="button" className="twui-link" onClick={() => ctx.go({ kind: 'document', id: c.documentId, tab: 'history', compare: c.number })}>{t('kb.seeChange')}</button>
            {current(c) && <button type="button" className="twui-link" disabled={!!busy} onClick={() => setUndoing(c)}>{t('kb.undo')}</button>}
          </span></span>
      </div></li>)}
      {acted.slice(0, 5).map(a => <li key={a.id}><div>
        <span className="twui-kb-brand"><Icon name="bot" size={14} /></span>
        <span><span>{t('kb.actedByAgent', { name: name(a.by), title: a.title })}</span>
          <span className="twui-subtle">{[activityLine(t, a), ago(t, a.createdAt)].join(' · ')}</span>
          <span className="twui-kb-card-actions">
            {a.subject === 'document' && live.has(a.subjectId) && <button type="button" className="twui-link" onClick={() => ctx.go({ kind: 'document', id: a.subjectId })}>{t('kb.seeChange')}</button>}
            {a.subject === 'document' && a.action === 'deleted' && restorable.has(a.subjectId) && <button type="button" className="twui-link" disabled={!!busy}
              onClick={() => void act(a.id, () => api.team('POST', `${ctx.base}/deleted/${encodeURIComponent(a.subjectId)}/restore`).then(onChanged),
                t('kb.manage.restored', { title: a.title }))}>{t('kb.manage.restore')}</button>}
          </span></span>
      </div></li>)}
      {named.map(d => <li key={`m:${d.id}`}><button type="button" onClick={() => ctx.go({ kind: 'document', id: d.id, anchor: d.heading ? headingSlug(d.heading) : undefined })}>
        <Icon name="fileText" size={14} />
        <span><span>{t('kb.mentioned', { title: d.title })}</span>
          {d.snippet && !/^owner\s*:/.test(d.snippet) && <span className="twui-subtle twui-kb-clamp">{mentionLine(t, ctx, d.snippet)}</span>}</span>
      </button></li>)}
    </ul>
    {(toDecide.length > 5 || (mentions?.documents.length ?? 0) > 3) && <div className="twui-kb-card-foot">
      {toDecide.length > 5 && <button type="button" className="twui-link" onClick={() => ctx.go({ kind: 'proposals' })}>{t('kb.allSuggested')}</button>}
      {(mentions?.documents.length ?? 0) > 3 && <button type="button" className="twui-link" onClick={() => ctx.go({ kind: 'mentions' })}>{t('kb.allMentions')}</button>}
    </div>}
    {undoing && <Confirm title={t('kb.undoTitle', { title: undoing.title })} description={t('kb.undoNote', { n: undoing.number - 1 })}
      confirmLabel={t('kb.undo')} cancelLabel={t('common.cancel')} busy={!!busy} onCancel={() => setUndoing(null)}
      onConfirm={() => void act('undo', () => api.team('POST', `${ctx.base}/documents/${encodeURIComponent(undoing.documentId)}/versions/${undoing.number - 1}/restore`)
        .then(onChanged), t('kb.undone', { title: undoing.title })).then(() => setUndoing(null))} />}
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
  const kui = useKnowledge();
  const space = ctx.tree.spaces.find(s => s.id === id);
  const [making, setMaking] = useState<'document' | 'folder' | null>(null);
  const [settings, setSettings] = useState(false);
  const { busy, act } = useAct(ctx.notify);
  if (!space) return <p className="twui-muted" role="alert">{t('kb.unavailable')}</p>;
  const paths = new Map(folderPaths(space).map(f => [f.id, f.path.join(' / ')]));
  const recent = [...space.documents].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)).slice(0, 12);
  // The guide first, then the first document, which opens ready to write in.
  const start = (documents: { title: string; text: string }[]) => void act('start', async () => {
    let first = '';
    for (const d of documents) {
      first = (await api.team<{ id: string }>('POST', `${ctx.base}/documents`, { body: { spaceId: space.id, folderId: '', title: d.title, text: d.text, note: t('kb.manage.createdNote') } })).id;
    }
    ctx.reloadTree();
    ctx.go({ kind: 'document', id: first });
  });
  return <section className="twui-stack" aria-label={space.name}>
    <div className="twui-kb-head">
      <div>
        <h2>{space.name}</h2>
        <p className="twui-kb-meta"><Reading space={space} /><span className="twui-subtle">{t('kb.holds', { documents: space.documents.length, folders: space.folders.length })}</span>
          {space.edits === 'review' && <Badge outline title={t('kb.reviewsHint')}>{t('kb.reviews')}</Badge>}
          {!space.canEdit && <Badge outline>{t('kb.readOnly')}</Badge>}</p>
      </div>
      <div className="twui-kb-editbar-actions">
        <Button size="sm" variant="secondary" icon="table" onClick={() => ctx.go({ kind: 'table', spaceId: space.id, folderId: '' })}>{t('kb.openTable')}</Button>
        <ActionMenu label={t('kb.spaceActions', { name: space.name })} items={[
          ...(space.canEdit ? [
            { label: t('kb.manage.newDocument'), icon: 'filePlus' as const, onSelect: () => setMaking('document') },
            { label: t('kb.manage.newFolder'), icon: 'folderPlus' as const, onSelect: () => setMaking('folder') },
            { label: t('kb.manage.settings'), icon: 'settings' as const, onSelect: () => setSettings(true) },
          ] : []),
          ...(ctx.consoleUrl ? [{ label: t('knowledge.console'), icon: 'external' as const, onSelect: () => open(`${ctx.consoleUrl}/knowledge/spaces/${encodeURIComponent(space.id)}`) }] : []),
        ]} />
        <AgentMenu tasks={SPACE_TASKS} subject={t('agent.space', { name: space.name, id: space.id })} />
      </div>
    </div>
    {!recent.length && (space.canEdit
      ? kui === undefined ? <Skeleton height={160} />
        : kui ? <kui.Starter locale={t.locale === 'zh-CN' ? 'zh-CN' : 'en'} space={space.name} busy={busy === 'start'} onStart={start} />
        : <p className="twui-muted">{t('kb.spaceEmpty')}</p>
      : <p className="twui-muted">{t('kb.spaceEmpty')}</p>)}
    {!!recent.length && <section className="twui-stack">
      <h3 className="twui-kb-h3">{t('kb.recentlyChanged')}</h3>
      <ul className="twui-kb-recent">
        {recent.map(d => <li key={d.id}><button type="button" onClick={() => ctx.go({ kind: 'document', id: d.id })}>
          <span className="twui-kb-glyph" aria-hidden="true">{kui ? <kui.Glyph icon={d.icon} fallback={<Icon name="fileText" size={14} />} /> : <Icon name="fileText" size={14} />}</span>
          <span className="twui-kb-label">{paths.get(d.folderId) && <span className="twui-subtle">{paths.get(d.folderId)} / </span>}{d.title}</span>
          <span className="twui-subtle">{ago(t, d.updatedAt)}</span>
        </button></li>)}
      </ul>
    </section>}
    {settings && <SpaceSettingsDialog ctx={ctx} space={space} onClose={() => setSettings(false)} />}
    {making && <NewInSpace base={ctx.base} space={space} spaces={ctx.tree.spaces} kind={making} notify={ctx.notify} onClose={() => setMaking(null)}
      onMade={made => { setMaking(null); ctx.reloadTree(); if (making === 'document') ctx.go({ kind: 'document', id: made }); }} />}
  </section>;
}

/** A folder, or a space's root, as a table: its documents with their properties, filtered and sorted as in the console. */
function TablePage({ ctx, spaceId, folderId }: { ctx: Ctx; spaceId: string; folderId: string }) {
  const t = useT();
  const kui = useKnowledge();
  const [rows] = useRead(() => api.team<{ rows: TableRow[] }>('GET', `${ctx.base}/spaces/${encodeURIComponent(spaceId)}/documents`, folderId ? { query: { folderId } } : {})
    .then(x => x.rows), [ctx.base, spaceId, folderId]);
  const space = ctx.tree.spaces.find(s => s.id === spaceId);
  if (!space) return <p className="twui-muted" role="alert">{t('kb.unavailable')}</p>;
  if (kui === undefined) return <Skeleton height={240} />;
  if (kui === null) return <Failed />;
  return <section className="twui-stack" aria-label={place(space, folderId).join(' / ')}>
    <kui.Table locale={t.locale === 'zh-CN' ? 'zh-CN' : 'en'} heading={place(space, folderId).join(' / ')} rows={rows ?? undefined} members={ctx.members}
      error={rows === null ? t('kb.loadFailed') : undefined} onOpen={id => ctx.go({ kind: 'document', id })} />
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
  // The right rail: the comments, or the outline while they are shut.
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [moving, setMoving] = useState(false);
  const { busy, act } = useAct(ctx.notify);
  const [deleting, setDeleting] = useState(false);

  const summary = findDocument(ctx.tree, view.id);
  const doc = online && online !== 'gone' ? online : null;
  const latestShown = !!doc && !view.version && doc.version === doc.currentVersion;
  const tab = view.tab ?? 'read';
  // As in the console, an editor reads the current version already open to change (it saves a minute after they stop,
  // and on leaving it); a reader's change, kept from before, opens again as a suggestion.
  const inPlace = latestShown && tab === 'read' && !!doc?.canEdit && !!kui;
  useEffect(() => {
    if (editing) return;
    const kept = latestShown ? draftMode(ctx.team, view.id) : null;
    if (inPlace) setEditing('edit');
    else if (kept) setEditing(doc!.canEdit ? kept : 'propose');
  }, [latestShown, inPlace]);
  // A version past, or the history, closes the editor; it saves as it goes.
  const editingNow = editing && latestShown && tab === 'read' ? editing : null;
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [topSlot, setTopSlot] = useState<HTMLElement | null>(null);
  // Words picked out for a comment, with where to put the button that starts one; a heading's link to copy.
  const [picked, setPicked] = useState<Quote | null>(null);
  const [hovered, setHovered] = useState<{ id: string; top: number; left: number } | null>(null);
  // The copy stands in only for the current version, and only while it is as new as what the platform answered.
  const fromCopy = !view.version && copy && (!doc || copy.version > doc.version) ? copy : null;
  const title = doc?.title ?? summary?.document.title ?? '';
  const text = fromCopy ? fromCopy.text : doc?.text;
  const shownVersion = fromCopy ? fromCopy.version : doc?.version;
  const spaceId = doc?.spaceId ?? summary?.space.id ?? '';
  const space = ctx.tree.spaces.find(s => s.id === spaceId);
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
  const copySection = (id: string) => {
    if (!consoleLink) return;
    void navigator.clipboard.writeText(`${consoleLink}#${encodeURIComponent(id)}`).then(() => ctx.notify(t('kb.sectionCopied')), () => {});
  };
  const comment = (next: Quote) => {
    setQuote(next);
    setPicked(null);
    setCommentsOpen(true);
    window.getSelection()?.removeAllRanges();
  };
  if (online === 'gone' && !fromCopy) return <section className="twui-stack"><p className="twui-muted" role="alert">{t('kb.unavailable')}</p></section>;
  if (text === undefined) return online === null && !fromCopy ? <Failed retry={reload} /> : <Skeleton height={240} />;
  const current = doc?.versions.find(v => v.number === shownVersion);
  const canChange = !!doc && doc.canEdit;
  const locale = t.locale === 'zh-CN' ? 'zh-CN' : 'en';
  const body = readableBody(text, title);
  const folders = place(space, doc?.folderId ?? summary?.document.folderId ?? '').slice(1);
  const reading = tab === 'read' && !editingNow;
  const waiting = ctx.pending.filter(p => p.documentId === view.id);
  const toDecide = waiting.filter(p => p.canDecide).length;
  const openThreads = comments.marks.length;
  const rename = (next: string) => void act('rename', () => api.team('PATCH', path, { body: { title: next } }).then(() => { reload(); ctx.reloadTree(); }));
  const coverImage = (name: string) => (files && known.has(name) && isImageName(name) ? `${files}${encodeURIComponent(name)}` : null);
  const heading = <h2 className="twui-kb-title">{canChange && latestShown && editingNow !== 'propose' ? <NameEditor value={title} label={t('kb.manage.rename')} onSave={rename} /> : title}</h2>;
  const more: MenuAction[] = [
    ...(consoleLink ? [{ label: t('knowledge.console'), icon: 'external' as const, onSelect: () => open(consoleLink) }] : []),
    ...(canChange && latestShown ? [
      { label: t('kb.manage.move'), icon: 'folderInput' as const, onSelect: () => setMoving(true) },
      { label: t('kb.manage.delete'), icon: 'trash' as const, danger: true, onSelect: () => setDeleting(true) },
    ] : []),
  ];
  const rail = commentsOpen && latestShown || (kui && kui.hasOutline(body));
  // A heading read, as the console's: a link to it to copy, beside it while the pointer is over it.
  const overHeading = (event: React.MouseEvent<HTMLElement>) => {
    if (!consoleLink) return;
    const target = (event.target as HTMLElement).closest<HTMLElement>('h1[id], h2[id], h3[id], h4[id]');
    if (!target) { if (!(event.target as HTMLElement).closest('.twui-kb-anchor')) setHovered(null); return; }
    const box = target.getBoundingClientRect();
    const top = box.top + box.height / 2;
    if (hovered?.id !== target.id || hovered.top !== top) setHovered({ id: target.id, top, left: box.left });
  };
  return <section className="twui-kb-doc" aria-label={title}>
    {/* As the console's: back to the space, where the document is, which version and when, then what to do with it. */}
    <header className="twui-kb-doc-head">
      {space && <><button type="button" className="twui-kb-back" onClick={() => ctx.go({ kind: 'space', id: space.id })}>
        <Icon name="arrowLeft" size={14} /><span>{space.name}</span></button><span className="twui-kb-sep" aria-hidden="true" /></>}
      <div className="twui-kb-crumb">
        {folders.map((name, i) => <span key={i} className="twui-subtle">{name}<Icon name="chevronRight" size={12} /></span>)}
        <strong>{title}</strong>
      </div>
      <span className="twui-kb-version twui-subtle">
        {t('kb.versionN', { n: view.version ?? shownVersion ?? '' })}
        {current && <> · {ago(t, current.createdAt)}</>}
        {current?.actor === 'agent' && <Icon name="bot" size={14} label={t('kb.agent')} />}
      </span>
      {fromCopy && <Badge outline title={t('kb.fromCopyHint')}>{t('kb.fromCopy')}</Badge>}
      {online === null && <Badge tone="warning" outline>{t('kb.offline')}</Badge>}
      {doc && !doc.canEdit && <Badge outline>{t('kb.readOnly')}</Badge>}
      <div className="twui-kb-doc-actions">
        {editingNow === 'edit' && <span ref={setSlot} className="twui-kb-slot" />}
        {view.version && <Button size="sm" variant="ghost" onClick={() => set({ version: undefined })}>{t('kb.backToLatest')}</Button>}
        {latestShown && reading && kui && doc && (doc.canEdit
          ? <Button size="sm" variant="primary" icon="pencil" onClick={() => setEditing('edit')}>{t('kb.edit.start')}</Button>
          : <Button size="sm" variant="secondary" icon="pullRequest" onClick={() => setEditing('propose')}>{t('kb.edit.suggest')}</Button>)}
        {latestShown && tab === 'read' && editingNow !== 'propose' && <span className="twui-kb-toggle">
          <Button size="sm" variant="ghost" icon="messageSquare" aria-pressed={commentsOpen} aria-label={t('kb.comments.title')} title={t('kb.comments.title')}
            onClick={() => setCommentsOpen(x => !x)} />
          {openThreads > 0 && <span className="twui-kb-count" aria-hidden="true">{openThreads}</span>}
        </span>}
        {doc && editingNow !== 'propose' && <Button size="sm" variant="ghost" icon="history" aria-pressed={tab === 'history'} aria-label={t('kb.history')} title={t('kb.history')}
          onClick={() => set({ tab: tab === 'history' ? 'read' : 'history', compare: undefined })} />}
        {latestShown && editingNow !== 'propose' && <AgentMenu tasks={DOCUMENT_TASKS} subject={t('agent.document', { title, citation: `knowledge:${view.id}@${doc.version}` })} />}
        <ActionMenu label={t('kb.more')} items={more} />
      </div>
    </header>
    {latestShown && !!waiting.length && <div className="twui-kb-notice" role="status">
      <Icon name="pullRequest" size={14} />
      <span>{toDecide ? t('kb.pendingToDecide', { n: toDecide }) : t('kb.pendingMine', { n: waiting.length })}</span>
      <Button size="sm" variant="ghost" onClick={() => ctx.go({ kind: 'proposals', id: waiting.length === 1 ? waiting[0]!.id : undefined })}>{t('kb.pendingOpen')}</Button>
    </div>}
    {tab === 'history' && doc ? <div className="twui-kb-history">
      <h2 className="twui-kb-title">{t('kb.history')}</h2>
      <History ctx={ctx} doc={doc} path={path} compare={view.compare} kui={kui} onRestored={reload}
        onView={n => set({ version: n === doc.currentVersion ? undefined : n, tab: 'read', compare: undefined })} onCompare={n => set({ compare: n })} />
    </div> : <>
    {/* As the console's: the cover across the page, the icon, title and properties over the text and its rail. */}
    <div className="twui-kb-top">
      {editingNow ? <div ref={setTopSlot} /> : kui ? <kui.Top locale={locale} text={text} coverImage={coverImage} members={ctx.members}>{heading}</kui.Top> : heading}
    </div>
    <div className="twui-kb-doc-body" data-rail={editingNow !== 'propose' && rail ? '' : undefined}>
      <div className="twui-kb-main">
        {kui === undefined && <Skeleton height={240} />}
        {kui === null && <pre className="twui-kb-plain">{body}</pre>}
        {kui && editingNow && doc && <DocumentEditor key={view.id} team={ctx.team} kui={kui} doc={doc} path={path} proposing={editingNow === 'propose'}
          inPlace={editingNow === 'edit'} statusSlot={slot} topSlot={topSlot} heading={heading} coverImage={coverImage}
          onComment={editingNow === 'edit' ? comment : undefined} onCopyHeading={consoleLink ? copySection : undefined}
          members={ctx.members} documents={linkable} resolve={resolve} attachment={attachment} member={member} onNavigate={navigate} notify={ctx.notify}
          onSaved={() => { reload(); ctx.reloadTree(); }} onAttached={file => setAdded(list => [...list, file])} onClose={() => setEditing(null)} />}
        {kui && !editingNow && <div className="twui-kb-text" onMouseOver={overHeading} onMouseLeave={() => setHovered(null)}>
          <kui.CommentedReader key={`${view.id}@${shownVersion}:${files ? 1 : 0}:${doc ? 1 : 0}`} locale={locale} body={body}
            resolve={resolve} attachment={attachment} member={member} onNavigate={navigate} label={title}
            comments={latestShown ? comments.marks : []} activeComment={activeComment} onCommentClick={id => { setActiveComment(id); setCommentsOpen(true); }}
            onQuote={next => setPicked(latestShown ? next : null)} />
          {hovered && <button type="button" className="twui-kb-anchor" style={{ top: hovered.top, left: hovered.left }}
            aria-label={t('kb.sectionLink')} title={t('kb.sectionLink')} onClick={() => { copySection(hovered.id); setHovered(null); }}>
            <Icon name="link" size={13} /></button>}
        </div>}
        {!editingNow && <div className="twui-kb-below">
          {current && <section>
            <h3>{t('kb.lastChange')}</h3>
            <ByOrigin person={ctx.person(current.author)} origin={current}> · {ago(t, current.createdAt)}</ByOrigin>
            {current.note && <p className="twui-artifact-note">{current.note}</p>}
          </section>}
          {!!known.size && files && <section>
            <h3>{t('kb.attachments')}</h3>
            <ul className="twui-kb-links">{[...known.values()].map(a => <li key={a.name}>
              <a href={`${files}${encodeURIComponent(a.name)}`} target="_blank" rel="noopener noreferrer">{a.name}</a> <span className="twui-subtle">{size(a.size)}</span>
            </li>)}</ul>
          </section>}
          {!!doc?.backlinks.length && <section>
            <h3>{t('kb.backlinks')}</h3>
            <ul className="twui-kb-links">{doc.backlinks.map(b => <li key={b.id}><button type="button" onClick={() => ctx.go({ kind: 'document', id: b.id })}>{b.title}</button></li>)}</ul>
          </section>}
        </div>}
      </div>
      {editingNow !== 'propose' && rail && <aside className="twui-kb-rail">
        {commentsOpen && latestShown
          ? <CommentsRail path={path} version={doc!.version} threads={comments.threads} failed={comments.data === null} reload={comments.reload}
              quote={quote} onQuoteDone={() => setQuote(null)} active={activeComment} onActive={setActiveComment} person={ctx.person} notify={ctx.notify} />
          : kui && <div className="twui-kb-outline"><kui.Outline key={shownVersion} locale={locale} body={body} scroller={document.querySelector<HTMLElement>('.twui-shell-body')} /></div>}
      </aside>}
    </div></>}
    {picked && !editingNow && <Button size="sm" variant="secondary" icon="messageSquare" className="twui-kb-quote" style={{ top: picked.top + 6, left: picked.left }}
      onMouseDown={e => e.preventDefault()} onClick={() => comment(picked)}>{t('kb.comment')}</Button>}
    {moving && doc && <Confirm title={t('kb.manage.moveTitle', { title })} cancelLabel={t('common.close')} onCancel={() => setMoving(false)}>
      <MoveDocument space={space} folderId={doc.folderId} busy={busy === 'move'}
        onMove={folderId => void act('move', () => api.team('PATCH', path, { body: { folderId } }).then(() => { setMoving(false); reload(); ctx.reloadTree(); }), t('kb.manage.moved'))} />
    </Confirm>}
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
  const [showAs, setShowAs] = useState<'text' | 'lines'>('text');
  const decide = (how: 'accept' | 'decline' | 'withdraw', done: PanelMessage) =>
    act(how, () => api.team('POST', `${ctx.base}/proposals/${encodeURIComponent(id)}/${how}`, how === 'decline' ? { body: { reason: reason.trim() } } : {}).then(() => { reload(); ctx.reloadTree(); ctx.reloadPending(); }), t(done));
  const back = <Button size="sm" variant="ghost" icon="arrowLeft" onClick={() => ctx.go({ kind: 'proposals' })}>{t('kb.proposals')}</Button>;
  if (p === undefined) return <section className="twui-stack">{back}<Skeleton height={240} /></section>;
  if (p === null) return <section className="twui-stack">{back}<Failed retry={reload} /></section>;
  const consoleLink = ctx.consoleUrl && `${ctx.consoleUrl}/knowledge/proposals/${encodeURIComponent(p.id)}`;
  const pending = p.state === 'pending';
  const mine = p.author.id === ctx.me;
  const locale = t.locale === 'zh-CN' ? 'zh-CN' : 'en';
  const before = readableBody(p.baseText, p.documentTitle), after = readableBody(p.text, p.documentTitle);
  const name = personName(ctx.person(p.author)) ?? t('inbox.someone');
  return <section className="twui-stack" aria-label={p.documentTitle}>
    {back}
    {/* As the console's: the document and the proposal's state, who and when, and the decision beside them. */}
    <div className="twui-kb-head">
      <div>
        <h2><button type="button" className="twui-kb-title-link" onClick={() => ctx.go({ kind: 'document', id: p.documentId })}>{p.documentTitle}</button></h2>
        <div className="twui-kb-meta"><ProposalBadges p={p} /><span className="twui-subtle">{[t('kb.onVersion', { n: p.baseVersion }), ago(t, p.createdAt)].join(' · ')}</span></div>
      </div>
      <div className="twui-kb-editbar-actions">
        {pending && mine && <Button size="sm" variant="ghost" icon="restore" busy={busy === 'withdraw'} disabled={!!busy} onClick={() => void decide('withdraw', 'kb.decide.withdrawn')}>{t('kb.decide.withdraw')}</Button>}
        {pending && p.canDecide && <Button size="sm" variant="secondary" icon="close" disabled={!!busy} onClick={() => setDeclining(true)}>{t('kb.decide.decline')}</Button>}
        {pending && p.canDecide && <Button size="sm" variant="primary" icon="check" busy={busy === 'accept'} disabled={!!busy || p.stale} onClick={() => void decide('accept', 'kb.decide.accepted')}>{t('kb.decide.accept')}</Button>}
        <ActionMenu label={t('kb.more')} items={consoleLink ? [{ label: t('knowledge.console'), icon: 'external', onSelect: () => open(consoleLink) }] : []} />
      </div>
    </div>
    {p.stale && pending && <p className="twui-kb-notice" role="alert">{t('kb.staleNote')}</p>}
    {p.state === 'declined' && p.reason && <p className="twui-kb-notice">{t('kb.declinedWhy', { reason: p.reason })}</p>}
    {p.state === 'accepted' && p.version > 0 && <p className="twui-muted">{t('kb.acceptedAs', { n: p.version })}{' '}
      <button type="button" className="twui-link" onClick={() => ctx.go({ kind: 'document', id: p.documentId, version: p.version })}>{t('kb.versionN', { n: p.version })}</button></p>}
    <div className="twui-kb-proposal">
      <div className="twui-stack">
        <SegmentedTabs<'text' | 'lines'> label={t('kb.showAs')} value={showAs} onChange={setShowAs}
          items={[{ id: 'text', label: t('kb.inText') }, { id: 'lines', label: t('kb.byLine') }]} />
        {kui === undefined && <Skeleton height={160} />}
        {kui === null && <Failed />}
        {kui && (showAs === 'text'
          ? <kui.InlineDiff locale={locale} before={before} after={after} />
          : <kui.Diff locale={locale} before={before} after={after} beforeLabel={t('kb.versionN', { n: p.baseVersion })} afterLabel={t('kb.proposed')} />)}
      </div>
      <aside className="twui-kb-proposal-side">
        <div className="twui-kb-proposer">
          {p.actor === 'agent'
            ? <span className="twui-kb-tile" data-agent=""><Icon name="bot" size={18} /></span>
            : <PersonAvatar id={p.author.id} name={p.author.name} image={ctx.person(p.author).image} size={36} />}
          <div>
            <strong>{p.actor === 'agent' ? t('artifacts.madeBy', { name }) : name}</strong>
            <span className="twui-subtle">{p.actor === 'agent' && (p.sessionId || p.computer) && <><AgentSource sessionId={p.sessionId} computer={p.computer} /> · </>}{ago(t, p.createdAt)}</span>
          </div>
        </div>
        {p.note && <section><h3>{t('kb.why')}</h3><p>{p.note}</p></section>}
      </aside>
    </div>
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
  const purge = (d: Deleted) => act(d.id, () => api.team('DELETE', `${ctx.base}/deleted/${encodeURIComponent(d.id)}`).then(() => { reload(); ctx.reloadTree(); }), t('kb.manage.purged', { title: d.title }));
  return <section className="twui-stack" aria-label={t('kb.deleted')}>
    <Head title={t('kb.deleted')} note={t('kb.deletedNote')} link={ctx.consoleUrl && `${ctx.consoleUrl}/knowledge/deleted`} />
    {data === undefined && <Skeleton height={12} />}
    {data === null && <Failed retry={reload} />}
    {data && !data.documents.length && <p className="twui-muted">{t('kb.noDeleted')}</p>}
    {data && !!data.documents.length && <div className="twui-resource-list">
      {data.documents.map(d => {
        const by = ctx.person(d.deletedBy);
        return <div key={d.id} id={`twui-deleted-${d.id}`}><Item icon="fileText" title={d.title}
          subtitle={<Byline person={by}>{[
            t('kb.deletedBy', { name: personName(by) ?? t('inbox.someone'), when: ago(t, d.deletedAt) }),
            place(spaces.get(d.spaceId), d.folderId).join(' / '),
            t('kb.purgedOn', { date: new Date(d.purgedAt).toLocaleDateString(t.locale) }),
          ].filter(Boolean).join(' · ')}</Byline>}
          actions={<>
            <Button size="sm" variant="secondary" icon="restore" busy={busy === d.id && !purging} disabled={!!busy} onClick={() => void restore(d)}>{t('kb.manage.restore')}</Button>
            <Button size="sm" variant="ghost" icon="trash" disabled={!!busy} onClick={() => setPurging(d)}>{t('kb.manage.purge')}</Button>
          </>} /></div>;
      })}
    </div>}
    {purging && <Confirm tone="warning" title={t('kb.manage.purgeTitle', { title: purging.title })} description={t('kb.manage.purgeNote')}
      confirmLabel={t('kb.manage.purge')} cancelLabel={t('common.cancel')} busy={busy === purging.id}
      onConfirm={() => void purge(purging).then(() => setPurging(null))} onCancel={() => setPurging(null)} />}
  </section>;
}
