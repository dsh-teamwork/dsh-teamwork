import { AskActions, HeaderSearch, referenceTitle } from './common.js';
/**
 * The browsed team's knowledge in the panel, laid out as the web console's Knowledge screen (platform
 * apps/web/src/pages/team/knowledge): with a space, landing directly on the first one's search, recent documents and
 * waiting work; its documents in a tree beside the page; without one, a home that explains how to start; a document read as
 * the console draws it, with the platform's own editor (@dsh-teamwork/knowledge-ui, loaded as a chunk of its own),
 * its history and what each version changed; the proposals, the member's mentions and the archive.
 *
 * The member changes it here too, as themself (./KnowledgeEdit.tsx): a document edited or a change proposed,
 * its place, its versions restored; proposals decided; what was deleted restored; spaces and folders made and set up.
 *
 * Everything says who did it and from where (platform ADR 0090): a version, a proposal or a change an agent made is
 * marked as that member's agent, with its computer.
 */

import { RowsSkeleton, DocumentSkeleton } from './Loading.js';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Badge, Button, Confirm, EntityRow, Icon, Input, Portal, SectionTitle, SegmentedTabs, Skeleton, type IconName } from '@dsh-teamwork/ui';
import {
  findDocument, folderPaths, headingSlug, isImageName, nestSpace, readableLine, resolveWikiLink, splitFrontMatter, splitLeadingTitle,
  type FolderNode, type KnowledgeDocumentSummary, type KnowledgeSpace, type KnowledgeTree,
} from '@dsh-teamwork/knowledge-ui/format';
import { accountImage } from '../team-icon.js';
import type { PanelPerson, PanelState } from '../panel.js';
import type { Quote } from './knowledge/chunk.js';
import { api, TeamApiError, type Found, type SearchPage } from './api.js';
import { documentDots, refreshAttention, useAttention, useSeenMention, useSeenSummary } from './attention.js';
import { isNew } from './attention-rules.js';
import { ActionMenu, AgentSource, ago, useAgent, Byline, type MenuAction, open, personName, servedAddress, useRead, useResourceRefresh } from './common.js';
import { setKnowledgeServer, useKnowledge } from './knowledge/load.js';
import {
  DeleteFolder, DocumentEditor, draftMode, MoveDocument, NameEditor, NewInSpace, RenameFolder, SpaceSettings, useAct, type Notify,
} from './KnowledgeEdit.js';
import { catalogs, useT, type PanelMessage, type Translate } from './messages.js';
import { PersonAvatar } from './PersonAvatar.js';

type Person = { id: string; name: string | null; handle: string; image: string | null };
type Actor = 'person' | 'agent';
type Origin = { actor: Actor; client: string; computer: string; sessionId: string };
type Version = Origin & { number: number; author: Person; note: string; createdAt: string };
const automaticNotes = new Set(Object.values(catalogs).map(messages => messages['kb.edit.autoNote']));
const visibleNote = (note: string) => note && !automaticNotes.has(note);
type Doc = KnowledgeDocumentSummary & {
  archived?: boolean; revision?: string; canRestore?: boolean;
  spaceId: string; canEdit: boolean; version: number; text: string; updatedBy: Person;
  versions: Version[]; attachments: { name: string; contentType: string; size: number }[]; backlinks: { id: string; title: string; spaceId: string }[];
};
type Change = Origin & { documentId: string; title: string; spaceId: string; number: number; author: Person; note: string; createdAt: string };
type Mention = Found & { mentionedAt?: string; mentionSeen?: boolean };
type ProposalState = 'pending' | 'accepted' | 'declined' | 'withdrawn';
type Proposal = Origin & {
  id: string; documentId: string; documentTitle: string; spaceId: string; baseVersion: number; author: Person; note: string;
  state: ProposalState; stale: boolean; canDecide: boolean; reason: string; version: number; createdAt: string; decidedAt: string | null;
};
type ProposalDetail = Proposal & { text: string; baseText: string };
type Deleted = { revision?: string; id: string; title: string; spaceId: string; folderId: string; deletedBy: Person; deletedAt: string };
type Activity = Origin & {
  id: string; subject: 'space' | 'folder' | 'document' | 'artifact' | 'proposal'; subjectId: string; spaceId: string; title: string;
  action: string; before: string; after: string; by: Person; createdAt: string;
};
type Member = { userId: string; name?: string; handle: string; image: string | null };

export type KnowledgeView = View;
export type KnowledgePlace = { team: string; server: string; spaceId: string; loading: boolean; spacePage?: KnowledgeSpace };
type View = (
  | { kind: 'home' }
  | { kind: 'space'; id: string }
  | { kind: 'spaceSettings'; id: string }
  | { kind: 'document'; id: string; anchor?: string; version?: number; tab?: 'read' | 'history'; compare?: number }
  | { kind: 'proposals'; id?: string }
  | { kind: 'mentions' }
  | { kind: 'deleted'; spaceId?: string }
);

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

/** The navigation, home and browser share a single platform directory. Never show the previous identity's result. */
export function useKnowledgeDirectory(team: string, state: PanelState | undefined) {
  const scope = JSON.stringify([team, state?.server, state?.authRevision]);
  const [directory, reload] = useRead(async () => {
    if (!team) return null;
    try { return { scope, tree: await api.team<KnowledgeTree>('GET', knowledgePath(team)) }; }
    catch (error) {
      if (error instanceof TeamApiError && [401, 403, 404].includes(error.status)) return null;
      throw error;
    }
  }, [scope]);
  useResourceRefresh(reload, !!team);
  const tree = directory && directory.scope !== scope ? undefined : directory && directory.tree;
  return [tree, reload] as const;
}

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
export function TeamKnowledgeBrowser({ loopBack, openLoops, state, team, tree, reloadTree, notify, view: shownView, onView, onPlace, headerActionsTarget, onNewSpace }: {
  state: PanelState; team: string; tree: KnowledgeTree | null | undefined; reloadTree(): void; notify: Notify;
  loopBack?: ReactNode;
  openLoops?: Ctx['openLoops'];
  view?: View; onView?(view: View): void; onPlace?(place: KnowledgePlace | undefined): void;
  headerActionsTarget: Element | null;
  onNewSpace(): void;
}) {
  const t = useT();
  const [ownView, setOwnView] = useState<View>({ kind: 'home' });
  const view = shownView ?? ownView;
  const setView = onView ?? setOwnView;
  setKnowledgeServer(state.server);
  const base = knowledgePath(team);
  const [waiting, reloadWaiting] = useRead(() => api.team<{ proposals: Proposal[] }>('GET', `${base}/proposals`, { query: { state: 'pending' } }), [base]);
  const [mentions, reloadMentions] = useRead(() => api.team<{ documents: Mention[] }>('GET', `${base}/mentions`), [base]);
  const [members] = useRead(() => api.team<{ members: Member[] }>('GET', `teams/${encodeURIComponent(team)}`).then(x => x.members), [team]);
  const [profile] = useRead(() => api.profile(), []);
  const consoleUrl = state.teams.find(x => x.id === team)?.consoleUrl;
  const person = (p: Person): PanelPerson => ({ ...p, image: accountImage(p.image, state.server) });
  const first = view.kind === 'home' && tree ? tree.spaces[0] : undefined;
  const currentView: View = first ? { kind: 'space', id: first.id } : view;
  const fresh = useAttention().get(team)?.fresh;

  const openDocument = currentView.kind === 'document' && tree ? findDocument(tree, currentView.id) : null;
  const spaceId = currentView.kind === 'space' || currentView.kind === 'spaceSettings' ? currentView.id
    : currentView.kind === 'deleted' ? currentView.spaceId ?? '' : openDocument?.space.id ?? '';
  const go = (next: View) => {
    setView(next);
    document.querySelector('.twui-shell-body')?.scrollTo({ top: 0 });
    document.querySelector('.twui-kb-content')?.scrollTo({ top: 0 });
  };
  const spacePage = currentView.kind === 'space' ? tree?.spaces.find(s => s.id === spaceId) : undefined;
  const loading = tree === undefined;
  useEffect(() => { onPlace?.({ team, server: state.server, spaceId, loading, spacePage }); }, [onPlace, team, state.server, spaceId, loading, spacePage]);
  useEffect(() => () => onPlace?.(undefined), [onPlace]);

  if (tree === undefined) return <div className="twui-stack">{loopBack}
    {view.kind === 'home' || view.kind === 'space' ? <SpaceSkeleton />
      : <div className="twui-loading-space"><Skeleton width="35%" height={24} /><Skeleton width="60%" height={14} /><RowsSkeleton count={4} /></div>}
  </div>;
  if (tree === null) {
    return <div className="twui-stack">{loopBack}
      <p className="twui-muted" role="alert">{t('kb.failed')} <Button size="sm" variant="ghost" onClick={reloadTree}>{t('common.retry')}</Button></p>
    </div>;
  }

  const ctx: Ctx = { openLoops, newSpace: onNewSpace, team, tree, base, go, person, consoleUrl, members: members ?? [], me: profile?.id ?? '', notify, reloadTree, pending: waiting?.proposals ?? [], reloadPending: () => { reloadWaiting(); void refreshAttention(); }, mentions: mentions?.documents ?? [], reloadMentions,
    mentionsReady: !!mentions, dots: documentDots(profile?.id ?? '', waiting?.proposals ?? [], fresh) };
  const page = currentView.kind === 'home'
    ? <Home ctx={ctx} />
    : currentView.kind === 'space' ? <SpacePage key={currentView.id} ctx={ctx} id={currentView.id} headerActionsTarget={headerActionsTarget} />
    : currentView.kind === 'spaceSettings' ? <SpaceSettingsPage key={currentView.id} ctx={ctx} id={currentView.id} />
    : currentView.kind === 'document' ? <DocumentPage loopBack={loopBack} key={currentView.id} ctx={ctx} view={currentView} />
    : currentView.kind === 'proposals' ? <Proposals key={currentView.id ?? ''} ctx={ctx} id={currentView.id} />
    : currentView.kind === 'mentions' ? <Mentions ctx={ctx} />
    : <DeletedList ctx={ctx} spaceId={currentView.kind === 'deleted' ? currentView.spaceId : undefined} />;
  return <>
    <div className="twui-kb"><div className="twui-kb-grid" data-home={currentView.kind === 'home' || currentView.kind === 'space' ? '' : undefined}>
      <div className="twui-kb-page">{page}</div>
    </div></div>

  </>;
}

interface Ctx {
  openLoops?(view: import('./LoopWorkspace.js').LoopView): void;
  newSpace(): void;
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
  mentions: Mention[];
  mentionsReady: boolean;
  reloadMentions(): void;
  dots: ReturnType<typeof documentDots>;
}

function DocumentDot({ level }: { level?: 'action' | 'info' }) {
  const t = useT();
  if (!level) return null;
  const label = t(level === 'action' ? 'kb.attention' : 'kb.newUpdate');
  return <span className={`twui-kb-attention ${level === 'action' ? 'twui-signal-dot' : 'twui-info-dot'}`} title={label} role="img" aria-label={label} />;
}

/** A document's own icon everywhere a document is listed, with the same neutral fallback. */
export function KnowledgeGlyph({ icon }: { icon: string }) {
  const kui = useKnowledge();
  const fallback = <Icon name="fileText" size={22} />;
  return kui ? <kui.Glyph icon={icon} fallback={fallback} /> : icon && !icon.startsWith('tw:') ? <>{icon}</> : fallback;
}

/** The platform's newest document changes as the team home's compact table. */
export function HomeKnowledge({ state, team, tree, open: go }: { state: PanelState; team: string; tree: KnowledgeTree | null | undefined; open(view: KnowledgeView): void }) {
  const t = useT();
  const base = knowledgePath(team);
  const [changes, reload] = useRead(() => api.team<{ changes: Change[] }>('GET', `${base}/changes`).then(x => x.changes), [base]);
  const documents = new Map(tree && Array.isArray(tree.spaces) ? tree.spaces.flatMap(space => space.documents.map(document => [document.id, { icon: document.icon, space: space.name }] as const)) : []);
  // One row per document, its newest version: this is what changed, not each save.
  const shown = changes?.filter((change, index, all) => all.findIndex(other => other.documentId === change.documentId) === index).slice(0, 5);
  const person = (author: Person): PanelPerson => ({ ...author, image: accountImage(author.image, state.server) });
  return <section className="twui-stack" aria-labelledby="teamwork-home-knowledge">
    <SectionTitle id="teamwork-home-knowledge" title={t('knowledge.title')}
      action={<Button size="sm" variant="ghost" onClick={() => go({ kind: 'home' })}>{t('home.openKnowledge')}</Button>} />
    {changes === undefined && <RowsSkeleton count={2} />}
    {changes === null && <p className="twui-muted" role="alert">{t('kb.failed')} <Button size="sm" variant="ghost" onClick={reload}>{t('common.retry')}</Button></p>}
    {shown && !shown.length && <p className="twui-muted">{t('home.knowledgeEmpty')}</p>}
    {!!shown?.length && <ul className="twui-home-table">
      {shown.map(change => {
        const author = person(change.author);
        const name = personName(author) ?? t('inbox.someone');
        const document = documents.get(change.documentId);
        return <li key={change.documentId}><EntityRow media={<KnowledgeGlyph icon={document?.icon ?? ''} />} title={change.title}
          onActivate={() => go({ kind: 'document', id: change.documentId })}
          meta={<Byline person={author}>{[
            change.actor === 'agent' ? `${name} · ${t('kb.agent')}` : name,
            t('kb.versionN', { n: change.number }), document?.space, visibleNote(change.note) && change.note,
          ].filter(Boolean).join(' · ')}</Byline>}
          time={ago(t, change.createdAt)} /></li>;
      })}
    </ul>}
  </section>;
}

/** What the tree column has open over the page: a new document or folder, or a folder renamed or deleted. */
type TreeDialog =
  | { kind: 'new'; what: 'document' | 'folder'; space: KnowledgeSpace; folderId: string }
  | { kind: 'rename'; space: KnowledgeSpace; folderId: string; name: string }
  | { kind: 'delete'; space: KnowledgeSpace; folderId: string; name: string };

/** The space page's complete document hierarchy, formerly the second navigation column. */
export function SpaceTree({ space, ctx, open, actions }: {
  space: KnowledgeSpace; ctx?: Ctx; open(id: string): void; actions(id: string, name: string): ReactNode;
}) {
  const t = useT();
  const [folded, setFolded] = useState<Set<string>>(new Set());

  const toggle = (id: string) => setFolded(was => { const next = new Set(was); if (!next.delete(id)) next.add(id); return next; });
  const indent = (depth: number) => ({ '--tree-indent': `min(${depth * 26}px, 25cqi)` } as import('react').CSSProperties);
  const documentRow = (d: KnowledgeDocumentSummary, depth: number) => {
    const author = ctx?.person(d.updatedBy);
    return <li key={d.id} style={indent(depth)}>
      <EntityRow media={<KnowledgeGlyph icon={d.icon} />} tooltip={d.title} title={<><DocumentDot level={ctx?.dots.get(d.id)} />{d.title}</>}
        onActivate={() => open(d.id)}
        meta={!author ? <>{'updatedActor' in d && d.updatedActor === 'agent' && <>{t(d.currentVersion === 1 ? 'notes.created' : 'notes.updated')} · </>}{t('kb.versionN', { n: d.currentVersion })}</> : <Byline person={author}>{personName(author) ?? t('inbox.someone')} · {t('kb.versionN', { n: d.currentVersion })}</Byline>}
        time={ago(t, d.updatedAt)} />
    </li>;
  };
  const folderRows = (node: FolderNode, depth: number): ReactNode => {
    const shut = folded.has(node.folder.id);
    const { id, name } = node.folder;
    return <li key={id} style={indent(depth)}>
      <div className="twui-kb-folder">
        <button type="button" className="twui-kb-row" title={name} aria-expanded={!shut} onClick={() => toggle(id)}>
          <span className="twui-kb-glyph" aria-hidden="true"><Icon name="folder" size={18} /></span>
          <span className="twui-kb-label">{name}</span>
          <span className="twui-kb-glyph" aria-hidden="true"><Icon name={shut ? 'chevronRight' : 'chevronDown'} size={14} /></span>
        </button>
        {actions(id, name)}
      </div>
      {!shut && <ul>{node.folders.map(f => folderRows(f, depth + 1))}{node.documents.map(d => documentRow(d, depth + 1))}</ul>}
    </li>;
  };
  const node = nestSpace(space);
  return <ul className="twui-home-table twui-kb-table twui-document-tree">{node.folders.map(f => folderRows(f, 0))}{node.documents.map(d => documentRow(d, 0))}</ul>;
}

function SpaceDocuments({ ctx, space }: { ctx: Ctx; space: KnowledgeSpace }) {
  const t = useT();
  const kui = useKnowledge();
  const [dialog, setDialog] = useState<TreeDialog | null>(null);
  const changed = () => ctx.reloadTree();
  return <section className="twui-stack twui-kb-space-documents" aria-label={t('kb.documentList')}>
    <div className="twui-kb-head">
      <h3 className="twui-kb-h3">{t('kb.documentList')}</h3>
      <ActionMenu icon="slidersHorizontal" label={t('kb.viewOptions')} items={[
        { label: t('kb.documentList'), heading: t('kb.filterBy'), checked: true, onSelect: () => ctx.go({ kind: 'space', id: space.id }) },
        ...(space.canEdit ? [{ label: t('kb.deleted'), checked: false, onSelect: () => ctx.go({ kind: 'deleted', spaceId: space.id }) }] : []),
      ]} />
    </div>
    <SpaceTree space={space} ctx={ctx} open={id => ctx.go({ kind: 'document', id })} actions={(id, name) =>
        <ActionMenu label={t('kb.folderActions', { name })} items={space.canEdit ? [
          { label: t('kb.manage.newDocument'), icon: 'filePlus' as const, onSelect: () => setDialog({ kind: 'new', what: 'document', space, folderId: id }) },
          { label: t('kb.manage.newFolder'), icon: 'folderPlus' as const, onSelect: () => setDialog({ kind: 'new', what: 'folder', space, folderId: id }) },
          { label: t('kb.manage.rename'), icon: 'pencil' as const, onSelect: () => setDialog({ kind: 'rename', space, folderId: id, name }) },
          { label: t('kb.manage.deleteFolder'), icon: 'trash' as const, danger: true, onSelect: () => setDialog({ kind: 'delete', space, folderId: id, name }) },
        ] : []} />
    } />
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
  </section>;
}

/** The full space settings page beside its document tree, rather than a dialog over the content. */
function SpaceSettingsPage({ ctx, id }: { ctx: Ctx; id: string }) {
  const t = useT();
  const space = ctx.tree.spaces.find(s => s.id === id);
  if (!space || !space.canManage) return <p className="twui-muted" role="alert">{t('kb.unavailable')}</p>;
  return <section className="twui-stack twui-kb-settings-page" aria-label={t('kb.manage.spaceSettings', { name: space.name })}>
    <div className="twui-kb-head"><div>
      <Button size="sm" variant="ghost" icon="arrowLeft" onClick={() => ctx.go({ kind: 'space', id: space.id })}>{space.name}</Button>
      <h2>{t('kb.manage.spaceSettings', { name: space.name })}</h2>
      <p className="twui-muted">{t('kb.manage.settingsNote')}</p>
    </div></div>
    <SpaceSettings base={ctx.base} space={space} members={ctx.members} notify={ctx.notify} onChanged={ctx.reloadTree}
      onCancel={() => ctx.go({ kind: 'space', id: space.id })}
      onDeleted={() => { ctx.reloadTree(); ctx.go({ kind: 'home' }); }} />
  </section>;
}

/** The pages' common head: a title, a line under it, and the console's page for it. */
function Head({ title, note, link, children }: { title?: ReactNode; note?: ReactNode; link?: string; children?: ReactNode }) {
  const t = useT();
  return <div className="twui-kb-head">
    <div>{title && <h2>{title}</h2>}{note && <p className="twui-muted">{note}</p>}</div>
    {children}
    {link && <Button size="sm" variant="ghost" trailingIcon="external" onClick={() => open(link)}>{t('knowledge.console')}</Button>}
  </div>;
}

function Failed({ retry }: { retry?: () => void }) {
  const t = useT();
  return <p className="twui-muted" role="alert">{t('kb.loadFailed')} {retry && <Button size="sm" variant="ghost" onClick={retry}>{t('common.retry')}</Button>}</p>;
}

/** The only all-space home: a guide when the team has no space. Otherwise Knowledge lands on its first space. */
function Home({ ctx }: { ctx: Ctx }) {
  const t = useT();
  return <section className="twui-kb-empty-guide" aria-label={t('knowledge.title')}>
    <Icon name="library" size={24} />
    <h2>{t('kb.emptyTitle')}</h2>
    <p>{t('kb.emptyHow')}</p>
    <p>{t(ctx.tree.canCreateSpace ? 'kb.noSpacesAdmin' : 'kb.noSpaces')}</p>
    {ctx.tree.canCreateSpace && <Button variant="primary" icon="plus" onClick={ctx.newSpace}>{t('kb.manage.newSpace')}</Button>}
  </section>;
}

/** Match the search, document list and waiting card without repeating the shell heading. */
function SpaceSkeleton() {
  return <div className="twui-kb twui-kb-space-skeleton twui-stack">
    <Skeleton height={32} />
    <div className="twui-kb-home">
      <div className="twui-stack">
        <div className="twui-kb-head" aria-hidden="true"><Skeleton width={80} height={16} /><Skeleton width={24} height={24} /></div>
        <RowsSkeleton count={4} />
      </div>
      <div className="twui-kb-card" aria-hidden="true">
        <Skeleton width={72} height={16} />
        <Skeleton width="70%" height={14} />
      </div>
    </div>
  </div>;
}

/** The space's permissions and contents, shown beside its name in the shell. */
export function SpaceHeaderMeta({ space }: { space: KnowledgeSpace }) {
  const t = useT();
  return <span className="twui-kb-space-meta">
    <span className="twui-kb-reading" title={t(space.reading === 'members' ? 'kb.readMembers' : 'kb.readTeam')}><Icon name={space.reading === 'members' ? 'lock' : 'users'} size={12} />
      {t(space.reading === 'members' ? 'kb.readMembers' : 'kb.readTeam')}</span>
    <span>{t('kb.holds', { documents: space.documents.length, folders: space.folders.length })}</span>
    {space.edits === 'review' && <Badge outline title={t('kb.reviewsHint')}>{t('kb.reviews')}</Badge>}
    {!space.canEdit && <Badge outline>{t('kb.readOnly')}</Badge>}
  </span>;
}

/** How long a change an agent made directly stays among what waits on the space's owner. */
const TOLD_FOR = 14 * 86_400_000;

/**
 * What waits on the member, as the console's card: proposals to decide; what another member's agent did directly in
 * a space they own (platform ADR 0090), a saved change undone by restoring the version before it while it is still
 * current, an archived document restored; then the documents mentioning them.
 */
function Waiting({ ctx, pending, changes, activity, deleted, onChanged, spaceId = '' }: {
  ctx: Ctx; pending: Proposal[]; changes: Change[]; activity: Activity[]; deleted: Deleted[]; onChanged(): void; spaceId?: string;
}) {
  const t = useT();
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
  const named = ctx.mentions.filter(d => !spaceId || d.spaceId === spaceId).slice(0, 3);
  const name = (p: Person) => personName(ctx.person(p)) ?? t('inbox.someone');
  const nothing = !toDecide.length && !told.length && !acted.length && !named.length;
  const icon = (icon: IconName, label: string, to: View) =>
    <button type="button" className="twui-kb-column-button" aria-label={label} title={label} onClick={() => ctx.go(to)}><Icon name={icon} size={16} /></button>;
  return <section className="twui-stack" aria-label={t('kb.waiting')}>
    <div className="twui-kb-card-head">
      <h3 className="twui-kb-h3">{!!toDecide.length && <span className="twui-kb-dot-inline" aria-hidden="true" />}{t('kb.waiting')}</h3>
      {!spaceId && <>
        {icon('pullRequest', t('kb.proposals'), { kind: 'proposals' })}
        {icon('atSign', t('kb.mentions'), { kind: 'mentions' })}
        {ctx.tree.spaces.some(s => s.canEdit) && icon('trash', t('kb.deleted'), { kind: 'deleted' })}
      </>}
    </div>
    {nothing && ctx.mentionsReady && <p className="twui-muted twui-kb-card-note">{t('kb.nothingWaiting')}</p>}
    {!nothing && <ul className="twui-home-table twui-kb-table twui-kb-waiting">
      {toDecide.slice(0, 5).map(p => <li key={p.id}><EntityRow icon="pullRequest" onActivate={() => ctx.go({ kind: 'proposals', id: p.id })}
        title={t(p.actor === 'agent' ? 'kb.suggestedByAgent' : 'kb.suggestedBy', { name: name(p.author), title: p.documentTitle })}
        time={ago(t, p.createdAt)} /></li>)}
      {told.slice(0, 5).map(c => <li key={`${c.documentId}-${c.number}`}><EntityRow icon="bot" time={ago(t, c.createdAt)}
        title={t('kb.savedByAgent', { name: name(c.author), title: c.title })}
        meta={<>{t('kb.versionN', { n: c.number })}
          <span className="twui-kb-card-actions">
            <button type="button" className="twui-link" onClick={() => ctx.go({ kind: 'document', id: c.documentId, tab: 'history', compare: c.number })}>{t('kb.seeChange')}</button>
            {current(c) && <button type="button" className="twui-link" disabled={!!busy} onClick={() => setUndoing(c)}>{t('kb.undo')}</button>}
          </span></>} /></li>)}
      {acted.slice(0, 5).map(a => <li key={a.id}><EntityRow icon="bot" time={ago(t, a.createdAt)}
        title={t('kb.actedByAgent', { name: name(a.by), title: a.title })}
        meta={<>{activityLine(t, a)}
          <span className="twui-kb-card-actions">
            {a.subject === 'document' && live.has(a.subjectId) && <button type="button" className="twui-link" onClick={() => ctx.go({ kind: 'document', id: a.subjectId })}>{t('kb.seeChange')}</button>}
            {a.subject === 'document' && a.action === 'deleted' && restorable.has(a.subjectId) && <button type="button" className="twui-link" disabled={!!busy}
              onClick={() => void act(a.id, () => api.team('POST', `${ctx.base}/deleted/${encodeURIComponent(a.subjectId)}/restore`).then(onChanged),
                t('kb.manage.restored', { title: a.title }))}>{t('kb.manage.restore')}</button>}
          </span></>} /></li>)}
      {named.map(d => <li key={`m:${d.id}`}><EntityRow icon="fileText" onActivate={() => ctx.go({ kind: 'document', id: d.id, anchor: d.heading ? headingSlug(d.heading) : undefined })}
        title={t('kb.mentioned', { title: d.title })}
        meta={d.snippet && !/^owner\s*:/.test(d.snippet) ? <span className="twui-kb-clamp">{mentionLine(t, ctx, d.snippet)}</span> : undefined} /></li>)}
    </ul>}
    {!spaceId && (toDecide.length > 5 || ctx.mentions.length > 3) && <div className="twui-kb-card-foot">
      {toDecide.length > 5 && <button type="button" className="twui-link" onClick={() => ctx.go({ kind: 'proposals' })}>{t('kb.allSuggested')}</button>}
      {ctx.mentions.length > 3 && <button type="button" className="twui-link" onClick={() => ctx.go({ kind: 'mentions' })}>{t('kb.allMentions')}</button>}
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

// Search is team-wide. Skip pages containing only other spaces before offering “more”.
async function spaceHits(team: string, q: string, spaceId: string, signal: AbortSignal, before?: string) {
  for (;;) {
    const page = await api.searchKnowledge(team, q, before);
    signal.throwIfAborted();
    const results = page.results.filter(f => f.spaceId === spaceId);
    if (results.length || !page.next) return { ...page, results };
    before = page.next;
  }
}

function SearchResults({ ctx, query, spaceId }: { ctx: Ctx; query: string; spaceId: string }) {
  const t = useT();
  const q = query.trim();
  const [found, setFound] = useState<SearchPage | null>();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const search = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = search.current = new AbortController();
    const timer = setTimeout(() => {
      spaceHits(ctx.team, q, spaceId, controller.signal).then(
        got => setFound(got),
        () => { if (!controller.signal.aborted) setFound(null); },
      );
    }, 250);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [ctx.team, q, spaceId]);
  const more = async () => {
    if (!found?.next || loading || !search.current) return;
    setLoading(true); setFailed(false);
    try {
      const page = await spaceHits(ctx.team, q, spaceId, search.current.signal, found.next);
      setFound({ ...page, results: [...found.results, ...page.results] });
    } catch { setFailed(true); }
    finally { setLoading(false); }
  };
  const spaceName = new Map(ctx.tree.spaces.map(s => [s.id, s.name]));
  const icons = new Map(ctx.tree.spaces.flatMap(s => s.documents.map(d => [d.id, d.icon] as const)));
  if (found === undefined) return <RowsSkeleton count={2} />;
  if (found === null) return <p className="twui-muted" role="status">{t('knowledge.searchFailed')}</p>;
  const results = found.results;
  if (!results.length && !found.next) return <p className="twui-muted" role="status">{t('knowledge.noHits')}</p>;
  return <>{!!results.length && <ul className="twui-home-table twui-kb-table" aria-label={t('knowledge.hits', { count: results.length })}>
    {results.map(f => <li key={f.id}><EntityRow media={<KnowledgeGlyph icon={icons.get(f.id) ?? ''} />} title={f.title}
      onActivate={() => ctx.go({ kind: 'document', id: f.id, anchor: f.heading ? headingSlug(f.heading) : undefined })}
      meta={<><span>{[spaceName.get(f.spaceId), f.heading, t('kb.versionN', { n: f.version })].filter(Boolean).join(' · ')}</span>
        {f.snippet && <span className="twui-kb-clamp">{readableLine(f.snippet, nameOf(ctx))}</span>}</>}
      time={ago(t, f.updatedAt)} /></li>)}
  </ul>}
  {failed && <p className="twui-muted" role="alert">{t('knowledge.searchFailed')}</p>}
  {found.next && <div className="twui-artifact-more"><Button size="sm" variant="ghost" busy={loading} onClick={() => void more()}>{t('artifacts.more')}</Button></div>}
  </>;
}

/** A space's own page: who reads it, how it is edited, and its documents, the most recently changed first. */
function SpacePage({ ctx, id, headerActionsTarget }: { ctx: Ctx; id: string; headerActionsTarget: Element | null }) {
  const t = useT();
  const kui = useKnowledge();
  const space = ctx.tree.spaces.find(s => s.id === id);
  const [making, setMaking] = useState<'document' | 'folder' | null>(null);
  const [query, setQuery] = useState('');
  const [changes, reloadChanges] = useRead(() => api.team<{ changes: Change[] }>('GET', `${ctx.base}/changes`).then(x => x.changes), [ctx.base]);
  const [activity, reloadActivity] = useRead(() => api.team<{ entries: Activity[] }>('GET', `${ctx.base}/activity`).then(x => x.entries), [ctx.base]);
  const editable = !!space?.canEdit;
  const [deleted, reloadDeleted] = useRead(() => editable ? api.team<{ documents: Deleted[] }>('GET', `${ctx.base}/deleted`).then(x => x.documents) : Promise.resolve([]), [ctx.base, editable]);
  const changed = () => { reloadChanges(); reloadActivity(); reloadDeleted(); ctx.reloadTree(); ctx.reloadPending(); };
  const { busy, act } = useAct(ctx.notify);
  const overview = !!space && !query.trim();
  const attention = useAttention().get(ctx.team);
  const mentions = attention?.fresh.knowledgeMentions.count ?? 0;
  const edits = useSeenSummary(ctx.team, 'knowledgeEdits', overview && !!changes && space.ownerId === ctx.me && space.edits === 'direct');
  // A proposal to create a document has no row to mark, especially in an empty first space.
  const reviews = attention?.actions.proposals ?? 0;
  if (!space) return <p className="twui-muted" role="alert">{t('kb.unavailable')}</p>;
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
    {(reviews > 0 || mentions > 0 || edits.count > 0) && <div className="twui-row twui-subtle">
      {reviews > 0 && <button type="button" className="twui-link" onClick={() => ctx.go({ kind: 'proposals' })}>{t('nav.review', { count: reviews })}</button>}
      {mentions > 0 && <button type="button" className="twui-link" onClick={() => ctx.go({ kind: 'mentions' })}>{t('kb.newMentions', { count: mentions })}</button>}
      {!!edits.count && <span ref={edits.ref}>{t('kb.newEdits', { count: edits.count })}</span>}
    </div>}
    {space.description && <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{space.description}</p>}
    <Portal into={headerActionsTarget}>
      <HeaderSearch value={query} onChange={setQuery} label={t('kb.searchSpace', { space: space.name })} />
      {space.canEdit && <>
      <Button title={t('kb.manage.newDocument')} aria-label={t('kb.manage.newDocument')} size="sm" variant="ghost" icon="filePlus" onClick={() => setMaking('document')}><span className="twui-action-label">{t('kb.manage.newDocument')}</span></Button>
      <Button title={t('kb.manage.newFolder')} aria-label={t('kb.manage.newFolder')} size="sm" variant="ghost" icon="folderPlus" onClick={() => setMaking('folder')}><span className="twui-action-label">{t('kb.manage.newFolder')}</span></Button>
      {space.canManage && <Button title={t('kb.manage.settings')} aria-label={t('kb.manage.settings')} size="sm" variant="ghost" icon="settings" onClick={() => ctx.go({ kind: 'spaceSettings', id: space.id })}><span className="twui-action-label">{t('kb.manage.settings')}</span></Button>}
      </>}
    </Portal>
    {query.trim() ? <SearchResults key={`${ctx.team}:${space.id}:${query.trim()}`} ctx={ctx} query={query} spaceId={space.id} />
    : !recent.length ? (space.canEdit
      ? kui === undefined ? <DocumentSkeleton />
        : kui ? <kui.Starter locale={t.locale === 'zh-CN' ? 'zh-CN' : 'en'} space={space.name} busy={busy === 'start'} onStart={start} />
        : <p className="twui-muted">{t('kb.spaceEmpty')}</p>
      : <p className="twui-muted">{t('kb.spaceEmpty')}</p>)
    : <div className="twui-kb-home">
      <SpaceDocuments ctx={ctx} space={space} />
      <Waiting ctx={ctx} spaceId={space.id} pending={ctx.pending.filter(p => p.spaceId === space.id)}
        changes={(changes ?? []).filter(c => c.spaceId === space.id)} activity={(activity ?? []).filter(a => a.spaceId === space.id)}
        deleted={(deleted ?? []).filter(d => d.spaceId === space.id)} onChanged={changed} />
    </div>}
    {making && <NewInSpace base={ctx.base} space={space} spaces={ctx.tree.spaces} kind={making} notify={ctx.notify} onClose={() => setMaking(null)}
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
 * One document from the platform. Its history
 * lists every version, by whom (a person or their agent, and where), any one opened read-only, what any one changed
 * from the one before it, and for an editor, any one restored as the next. An editor edits it (./KnowledgeEdit.tsx)
 * and renames, moves or deletes it; a reader suggests a change; passages link to their version.
 */
function DocumentPage({ loopBack, ctx, view }: { loopBack?: ReactNode; ctx: Ctx; view: Extract<View, { kind: 'document' }> }) {
  const t = useT();
  const kui = useKnowledge();
  const agent = useAgent();
  const path = `${ctx.base}/documents/${encodeURIComponent(view.id)}`;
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
  useResourceRefresh(reload);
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
  const [moving, setMoving] = useState(false);
  const { busy, act } = useAct(ctx.notify);
  const [deleting, setDeleting] = useState<{revision?: string}>();

  const summary = findDocument(ctx.tree, view.id);
  const doc = online && online !== 'gone' ? online : null;
  const latestShown = !!doc && !view.version && doc.version === doc.currentVersion;
  const [panel, setPanel] = useState<HTMLElement | null>(null);
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
  const [compact, setCompact] = useState(false);
  const [details, setDetails] = useState(false);
  useEffect(() => {
    if (!panel || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setCompact(entry.contentRect.width <= 760);
    });
    observer.observe(panel);
    return () => observer.disconnect();
  }, [panel]);
  useEffect(() => setDetails(false), [compact, view.id]);
  const tab = view.tab ?? 'read';
  // As in the console, an editor reads the current version already open to change (it saves a minute after they stop,
  // and on leaving it); a reader's change, kept from before, opens again as a suggestion.
  const inPlace = latestShown && tab === 'read' && !!doc?.canEdit && !!kui;
  useEffect(() => {
    if (editing) return;
    const kept = latestShown ? draftMode(ctx.team, view.id) : null;
    if (inPlace) setEditing('edit');
    else if (kept) setEditing(doc!.canEdit ? kept : 'propose');
  }, [latestShown, inPlace, editing]);
  // A version past, or the history, closes the editor; it saves as it goes.
  const editingNow = editing && latestShown && tab === 'read' ? editing : null;
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [topSlot, setTopSlot] = useState<HTMLElement | null>(null);
  const [picked, setPicked] = useState<Quote | null>(null);
  const [hovered, setHovered] = useState<{ id: string; top: number; left: number } | null>(null);
  const title = doc?.title ?? summary?.document.title ?? '';
  const shownVersion = doc?.version;
  const current = doc?.versions.find(v => v.number === shownVersion);
  const readRef = useSeenMention(ctx.team, view.id, latestShown && !doc.archived && tab === 'read' && kui !== undefined ? current?.createdAt : undefined);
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
    if (!files || !file) return null;
    return { href: `${files}${encodeURIComponent(name)}`, inline: isImageName(name) || /\.pdf$/i.test(name), size: size(file.size) };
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
  useEffect(() => { if (doc && kui && view.anchor) scrollToAnchor(view.anchor); }, [!!doc, kui, view.anchor]);

  const consoleLink = ctx.consoleUrl && `${ctx.consoleUrl}/knowledge/${encodeURIComponent(view.id)}`;
  const copySection = (id: string) => {
    if (!consoleLink) return;
    void navigator.clipboard.writeText(`${consoleLink}#${encodeURIComponent(id)}`).then(() => ctx.notify(t('kb.sectionCopied')), () => {});
  };
  if (online === 'gone') return <section className="twui-stack">{loopBack}<p className="twui-muted" role="alert">{t('kb.unavailable')}</p></section>;
  if (!doc) return <>{loopBack}{online === null ? <Failed retry={reload} /> : <DocumentSkeleton />}</>;
  const { text, canEdit: canChange } = doc;
  const locale = t.locale === 'zh-CN' ? 'zh-CN' : 'en';
  const body = readableBody(text, title);
  const folders = place(space, doc?.folderId ?? summary?.document.folderId ?? '').slice(1);
  const reading = tab === 'read' && !editingNow;
  const waiting = ctx.pending.filter(p => p.documentId === view.id);
  const toDecide = waiting.filter(p => p.canDecide).length;
  const rename = (next: string) => void act('rename', () => api.team('PATCH', path, { body: { title: next } }).then(() => { reload(); ctx.reloadTree(); }));
  const coverImage = (name: string) => (files && known.has(name) && isImageName(name) ? `${files}${encodeURIComponent(name)}` : null);
  const heading = <h2 className="twui-kb-title">{canChange && latestShown && editingNow !== 'propose' ? <NameEditor value={title} label={t('kb.manage.rename')} onSave={rename} /> : title}</h2>;
  const more: MenuAction[] = [
    ...(canChange && latestShown ? [
      { label: t('kb.manage.move'), icon: 'folderInput' as const, onSelect: () => setMoving(true) },
      { label: t('resource.archive'), icon: 'archive' as const, onSelect: () => void act('archive', () => api.team('POST', `${path}/archive`)).then(ok => { if (ok) { ctx.reloadTree(); ctx.go({kind: 'space', id: spaceId});
          ctx.notify(t('artifacts.deletedTab'), 'neutral', async () => {
            await api.team('POST', `${ctx.base}/deleted/${encodeURIComponent(view.id)}/restore`); ctx.reloadTree();
          }); } }) },
      { label: t('kb.manage.purge'), icon: 'trash' as const, danger: true, onSelect: () => setDeleting({revision: doc?.revision}) },
    ] : []),
    // Archived, it is read-only: an editor of its space may only bring it back or delete it for good.
    ...(doc?.archived && doc.canRestore ? [
      { label: t('artifacts.deleted.restore'), onSelect: () => void act('restore', () => api.team('POST', `${ctx.base}/deleted/${encodeURIComponent(view.id)}/restore`, { body: {} }), t('kb.manage.restored', { title })).then(ok => { if (ok) { reload(); ctx.reloadTree(); } }) },
      { label: t('kb.manage.purge'), icon: 'trash' as const, danger: true, onSelect: () => setDeleting({revision: doc.revision}) },
    ] : []),
  ];
  const hasDetails = editingNow !== 'propose' && !!(doc || (files && known.size));
  const rail = hasDetails && details;
  const outline = !rail && !compact && tab === 'read' && editingNow !== 'propose' && kui?.hasOutline(body);
  const selectVersion = (version?: number, compare?: number) => {
    if (compact) setDetails(false);
    set({ version, compare, tab: compare ? 'history' : 'read' });
  };
  const passageActions = (select: () => Quote | null) => {
    const open = (loop: boolean, action?: 'explain' | 'example') => {
      const q = select();
      if (!q || !shownVersion) return;
      const subject = { type: 'document' as const, id: view.id, version: shownVersion, quote: q.quote, anchor: q.anchor };
      setPicked(null);
      window.getSelection()?.removeAllRanges();
      if (loop) ctx.openLoops?.({ kind: 'new', subject });
      else agent.start?.(`${t('agent.document', { title: referenceTitle(title), citation: `knowledge:${view.id}@${shownVersion}` })}\n${t('kb.passage', { quote: JSON.stringify(q.quote).replaceAll('@', '\\u0040') })}\n\n${action ? t(`questions.${action}Prompt`) : ''}`);
    };
    return <>{agent.start && <Button size="sm" onMouseDown={e => e.preventDefault()} onClick={() => open(false)}>{t('questions.local')}</Button>}
      {agent.start && (['explain', 'example'] as const).map(action => <Button key={action} size="sm" onMouseDown={e => e.preventDefault()} onClick={() => open(false, action)}>{t(`questions.${action}Label`)}</Button>)}
      {ctx.openLoops && <Button size="sm" onMouseDown={e => e.preventDefault()} onClick={() => open(true)}>{t('kb.loop')}</Button>}</>;
  };
  // A heading read, as the console's: a link to it to copy, beside it while the pointer is over it.
  const overHeading = (event: React.MouseEvent<HTMLElement>) => {
    if (!consoleLink) return;
    const target = (event.target as HTMLElement).closest<HTMLElement>('h1[id], h2[id], h3[id], h4[id]');
    if (!target) { if (!(event.target as HTMLElement).closest('.twui-kb-anchor')) setHovered(null); return; }
    const box = target.getBoundingClientRect();
    const top = box.top + box.height / 2;
    if (hovered?.id !== target.id || hovered.top !== top) setHovered({ id: target.id, top, left: box.left });
  };
  return <section ref={setPanel} className="twui-kb-doc" aria-label={title}>
    {/* As the console's: back to the space, where the document is, which version and when, then what to do with it. */}
    <header className="twui-kb-doc-head">
      {loopBack ? <>{loopBack}<span className="twui-kb-sep" aria-hidden="true" /></> : space && <><button type="button" className="twui-kb-back" title={space.name} aria-label={space.name} onClick={() => ctx.go({ kind: 'space', id: space.id })}>
        <Icon name="arrowLeft" size={14} /><span>{space.name}</span></button><span className="twui-kb-sep" aria-hidden="true" /></>}
      <div className="twui-kb-crumb">
        {!!folders.length && <span className="twui-subtle" title={folders.join(" / ")}><span>{folders.join(" / ")}</span><Icon name="chevronRight" size={12} /></span>}
        <strong title={title}>{title}</strong>
      </div>
      {view.version && <span className="twui-kb-version twui-subtle">{t('kb.versionN', { n: view.version })}</span>}
      {doc?.archived && <Badge outline>{t('artifacts.deletedTab')}</Badge>}
      {doc && !doc.canEdit && <Badge outline>{t('kb.readOnly')}</Badge>}
      <div className="twui-kb-doc-actions twui-detail-tools">
        {editingNow === 'edit' && <span ref={setSlot} className="twui-kb-slot" />}
        {view.version && <Button title={t('kb.backToLatest')} aria-label={t('kb.backToLatest')} size="sm" variant="ghost" icon="arrowLeft" onClick={() => set({ version: undefined })}><span className="twui-action-label">{t('kb.backToLatest')}</span></Button>}
        {latestShown && reading && kui && doc && !doc.archived && !doc.canEdit &&
          <Button title={t('kb.edit.suggest')} aria-label={t('kb.edit.suggest')} size="sm" variant="ghost" icon="pullRequest" onClick={() => setEditing('propose')}><span className="twui-action-label">{t('kb.edit.suggest')}</span></Button>}
        {tab === 'history' && <Button title={t('artifacts.stopCompare')} aria-label={t('artifacts.stopCompare')} size="sm" variant="ghost" icon="columns" onClick={() => selectVersion()}><span className="twui-action-label">{t('artifacts.stopCompare')}</span></Button>}
        {hasDetails && <Button size="sm" variant="ghost" icon={rail ? 'panelRightClose' : 'panelRightOpen'} aria-pressed={rail}
          aria-label={t(rail ? 'kb.hideDetails' : 'kb.showDetails')} title={t(rail ? 'kb.hideDetails' : 'kb.showDetails')} onClick={() => setDetails(!rail)} />}
        <ActionMenu label={t('kb.more')} items={more} />
      </div>
    </header>
    {doc && shownVersion && tab === 'read' && <AskActions reference={t('agent.document', { title: referenceTitle(title), citation: `knowledge:${view.id}@${shownVersion}` })} action="summary" />}
    <div className="twui-kb-workspace" data-rail={rail ? '' : undefined}>
    <div className="twui-kb-content" ref={setScroller}>
    {latestShown && !!waiting.length && <div className="twui-kb-notice" role="status">
      <Icon name="pullRequest" size={14} />
      <span>{toDecide ? t('kb.pendingToDecide', { n: toDecide }) : t('kb.pendingMine', { n: waiting.length })}</span>
      <Button size="sm" variant="ghost" onClick={() => ctx.go({ kind: 'proposals', id: waiting.length === 1 ? waiting[0]!.id : undefined })}>{t(toDecide ? 'kb.reviewChanges' : 'kb.pendingOpen')}</Button>
    </div>}
    {tab === 'history' && view.compare ? <div className="twui-kb-history">
      <Compare path={path} n={view.compare} title={title} kui={kui} />
    </div> : <>
    <div className="twui-kb-top">
      {editingNow ? <div ref={setTopSlot} /> : kui ? <kui.Top locale={locale} text={text} coverImage={coverImage} members={ctx.members}>{heading}</kui.Top> : heading}
    </div>
    <div className="twui-kb-doc-body">
      {outline && kui && scroller && <div className="twui-kb-outline"><kui.Outline key={shownVersion} locale={locale} body={body} scroller={scroller} /></div>}
      <div className="twui-kb-main" ref={readRef}>
        {kui === undefined && <DocumentSkeleton />}
        {kui === null && <pre className="twui-kb-plain">{body}</pre>}
        {kui && editingNow && doc && <DocumentEditor key={view.id} team={ctx.team} kui={kui} doc={doc} path={path} proposing={editingNow === 'propose'}
          inPlace={editingNow === 'edit'} statusSlot={slot} topSlot={topSlot} heading={heading} coverImage={coverImage}
          selectionActions={editingNow === 'edit' ? ({ selection }) => passageActions(selection) : undefined} onCopyHeading={consoleLink ? copySection : undefined}
          members={ctx.members} documents={linkable} resolve={resolve} attachment={attachment} member={member} onNavigate={navigate} notify={ctx.notify}
          onSaved={() => { reload(); ctx.reloadTree(); ctx.reloadMentions(); }} onAttached={file => setAdded(list => [...list, file])} onClose={() => setEditing(null)} />}
        {kui && !editingNow && <div className="twui-kb-text" onMouseOver={overHeading} onMouseLeave={() => setHovered(null)}>
          <kui.Reader key={`${view.id}@${shownVersion}:${files ? 1 : 0}:${doc ? 1 : 0}`} locale={locale} body={body}
            resolve={resolve} attachment={attachment} member={member} onNavigate={navigate} label={title}
            sourceOffset={text.lastIndexOf(body)} onQuote={setPicked} />
          {hovered && <button type="button" className="twui-kb-anchor" style={{ top: hovered.top, left: hovered.left }}
            aria-label={t('kb.sectionLink')} title={t('kb.sectionLink')} onClick={() => { copySection(hovered.id); setHovered(null); }}>
            <Icon name="link" size={13} /></button>}
        </div>}
      </div>
    </div></>}
    </div>
    {rail && <aside className="twui-artifact-rail twui-kb-rail" aria-label={t('kb.history')}>

          {current && <section>
            <h3>{t('kb.lastChange')}</h3>
            <ByOrigin person={ctx.person(current.author)} origin={current}> · {ago(t, current.createdAt)}</ByOrigin>
             {visibleNote(current.note) && <p className="twui-artifact-note">{current.note}</p>}
          </section>}
          {doc && <section>
            <h3>{t('kb.history')}</h3>
            <History ctx={ctx} doc={doc} path={path} compare={view.compare} editing={!!editingNow} onRestored={() => { reload(); ctx.reloadTree(); selectVersion(); }}
              onView={n => selectVersion(n === doc.currentVersion ? undefined : n)} onCompare={n => selectVersion(undefined, n)} />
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
    </aside>}
    </div>
    {picked && !editingNow && <div className="twui-kb-quote" style={{ top: Math.min(window.innerHeight - 44, picked.top + 6), left: Math.max(112, Math.min(window.innerWidth - 112, picked.left)) }}>{passageActions(() => picked)}</div>}
    {moving && doc && <Confirm title={t('kb.manage.moveTitle', { title })} cancelLabel={t('common.close')} onCancel={() => setMoving(false)}>
      <MoveDocument space={space} folderId={doc.folderId} busy={busy === 'move'}
        onMove={folderId => void act('move', () => api.team('PATCH', path, { body: { folderId } }).then(() => { setMoving(false); reload(); ctx.reloadTree(); }), t('kb.manage.moved'))} />
    </Confirm>}
    {deleting && <Confirm tone="warning" confirmDanger title={t('kb.manage.purgeTitle', { title })} description={t('kb.manage.purgeNote')}
      confirmLabel={t('kb.manage.purge')} cancelLabel={t('common.cancel')} busy={busy === 'delete'}
      onConfirm={() => void act('delete', () => api.team('DELETE', `${path}/permanent`, {query: {revision: deleting.revision ?? ''}}), t('kb.manage.purged', {title})).then(ok => {
        setDeleting(undefined);
        if (ok) { ctx.reloadTree(); ctx.go(spaceId ? { kind: 'space', id: spaceId } : { kind: 'home' }); }
      })} onCancel={() => setDeleting(undefined)} />}
  </section>;
}

function scrollToAnchor(anchor?: string) {
  if (!anchor) return;
  setTimeout(() => document.getElementById(anchor)?.scrollIntoView({ block: 'start' }), 50);
}

/** Every version, the newest first, and what one changed from the one before it. */
function History({ ctx, doc, path, compare, editing, onView, onCompare, onRestored }: {
  ctx: Ctx; doc: Doc; path: string; compare?: number; editing: boolean; onView(n: number): void; onCompare(n: number): void; onRestored(): void;
}) {
  const t = useT();
  const { busy, act } = useAct(ctx.notify);
  const versions = [...doc.versions].sort((a, b) => b.number - a.number);
  return <div className="twui-stack">
    <ol className="twui-artifact-versions">
      {versions.map(v => <li key={v.number} aria-current={v.number === (compare ?? doc.version)}>
        <span className="twui-artifact-timeline" aria-hidden="true"><span className="twui-artifact-dot" /></span>
        <div>
          <button type="button" className="twui-artifact-version" onClick={() => onView(v.number)}>
            <span><strong>{v.number === doc.currentVersion ? t('kb.latest', { n: v.number }) : t('kb.versionN', { n: v.number })}</strong>
              <span className="twui-subtle"> · {ago(t, v.createdAt)}</span></span>
          </button>
          <ByOrigin person={ctx.person(v.author)} origin={v} />
          {visibleNote(v.note) && <div className="twui-subtle">{v.note}</div>}
          <div className="twui-kb-editbar-actions">
            {v.number > 1 && <Button size="sm" variant="ghost" icon="columns" aria-pressed={v.number === compare} onClick={() => onCompare(v.number)}>{t('kb.whatChanged')}</Button>}
            {!editing && doc.canEdit && v.number !== doc.currentVersion && <Button size="sm" variant="ghost" icon="restore" busy={busy === String(v.number)} disabled={!!busy}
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
    {(texts === undefined || kui === undefined) && <DocumentSkeleton />}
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
    {data === undefined && <RowsSkeleton count={2} />}
    {data === null && <Failed retry={reload} />}
    {data && !data.proposals.length && <p className="twui-muted">{t(list === 'pending' ? 'kb.noPending' : 'kb.noProposals')}</p>}
    {data && !!data.proposals.length && <ul className="twui-home-table twui-kb-table">
      {data.proposals.map(p => <li key={p.id} className="twui-kb-proposal-row"><EntityRow icon="pullRequest"
        title={<button type="button" onClick={() => ctx.go({ kind: 'proposals', id: p.id })}>{p.documentTitle}</button>}
        meta={<><ByOrigin person={ctx.person(p.author)} origin={p}> · {t('kb.onVersion', { n: p.baseVersion })}</ByOrigin>
          <ProposalBadges p={p} />{p.note && <span className="twui-kb-clamp">{p.note}</span>}</>}
        time={ago(t, p.createdAt)} /></li>)}
    </ul>}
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
  if (p === undefined) return <section className="twui-stack">{back}<DocumentSkeleton /></section>;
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
        {pending && mine && <Button size="sm" variant="danger" busy={busy === 'withdraw'} disabled={!!busy} onClick={() => void decide('withdraw', 'kb.decide.withdrawn')}>{t('kb.decide.withdraw')}</Button>}
        {pending && p.canDecide && <Button size="sm" variant="ghost" icon="close" disabled={!!busy} onClick={() => setDeclining(true)}>{t('kb.decide.decline')}</Button>}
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
        {kui === undefined && <DocumentSkeleton />}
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
  const [data, reload] = useRead(() => api.team<{ documents: Mention[] }>('GET', `${ctx.base}/mentions`), [ctx.base]);
  const mentions = useSeenSummary(ctx.team, 'knowledgeMentions', !!data);
  const unread = mentions.documents && new Map(mentions.documents.map(d => [d.documentId, d.through]));
  const isUnread = (d: Mention) => !d.mentionSeen && (unread ? !!d.mentionedAt && unread.get(d.id) === d.mentionedAt : isNew(d.mentionedAt, mentions.seen));
  const spaceName = new Map(ctx.tree.spaces.map(s => [s.id, s.name]));
  return <section className="twui-stack" aria-label={t('kb.mentions')}>
    <Head title={t('kb.mentions')} note={t('kb.mentionsNote')} link={ctx.consoleUrl && `${ctx.consoleUrl}/knowledge/mentions`} />
    {!!mentions.count && <span className="twui-subtle" ref={mentions.ref}>{t('kb.newMentions', { count: mentions.count })}</span>}
    {data === undefined && <RowsSkeleton count={2} />}
    {data === null && <Failed retry={reload} />}
    {data && !data.documents.length && <p className="twui-muted">{t('kb.noMentions')}</p>}
    {data && !!data.documents.length && <ul className="twui-home-table twui-kb-table">
      {data.documents.map(d => <li key={d.id}><EntityRow icon="atSign" title={isUnread(d) ? <><DocumentDot level="info" /><strong>{d.title}</strong></> : d.title}
        onActivate={() => ctx.go({ kind: 'document', id: d.id, anchor: d.heading ? headingSlug(d.heading) : undefined })}
        meta={<>{spaceName.get(d.spaceId)}<span className="twui-kb-clamp">{mentionLine(t, ctx, d.snippet)}</span></>}
        time={d.mentionedAt && ago(t, d.mentionedAt)} /></li>)}
    </ul>}
  </section>;
}

/** The archive: what was archived in the spaces the member edits, newest first. */
function DeletedList({ ctx, spaceId }: { ctx: Ctx; spaceId?: string }) {
  const t = useT();
  const [data, reload] = useRead(() => api.team<{ documents: Deleted[] }>('GET', `${ctx.base}/deleted`), [ctx.base]);
  useResourceRefresh(reload);
  const spaces = new Map(ctx.tree.spaces.map(s => [s.id, s]));
  const current = spaces.get(spaceId ?? '');
  const [query, setQuery] = useState('');
  const documents = data?.documents.filter(d => (!spaceId || d.spaceId === spaceId) && d.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const { busy, act } = useAct(ctx.notify);
  const [destinations, setDestinations] = useState<Record<string, string>>({});
  const [purging, setPurging] = useState<Deleted | null>(null);
  const restore = (d: Deleted) => act(d.id, () => api.team('POST', `${ctx.base}/deleted/${encodeURIComponent(d.id)}/restore`, {body: destinations[d.id] === undefined ? undefined : {folderId: destinations[d.id]}}).then(() => { reload(); ctx.reloadTree(); }), t('kb.manage.restored', { title: d.title }));
  const purge = (d: Deleted) => act(d.id, () => api.team('DELETE', `${ctx.base}/deleted/${encodeURIComponent(d.id)}`, {query: {revision: d.revision ?? ''}}).then(() => { reload(); ctx.reloadTree(); }), t('kb.manage.purged', { title: d.title }));
  return <section className="twui-stack" aria-label={t('kb.deleted')}>
    {current && <div><Button size="sm" variant="ghost" icon="arrowLeft" onClick={() => ctx.go({ kind: 'space', id: current.id })}>{current.name}</Button></div>}
    <Head title={t('kb.deleted')} note={t('kb.deletedNote')} link={ctx.consoleUrl && `${ctx.consoleUrl}/knowledge/deleted`}>
      <HeaderSearch value={query} onChange={setQuery} label={t('resource.search')} />
    </Head>
    {data === undefined && <RowsSkeleton count={2} />}
    {data === null && <Failed retry={reload} />}
    {documents && !documents.length && <p className="twui-muted">{t(query.trim() ? 'empty.noMatch' : 'kb.noDeleted')}</p>}
    {documents && !!documents.length && <ul className="twui-home-table twui-kb-table twui-archive-list">
      {documents.map(d => {
        const by = ctx.person(d.deletedBy);
        const space = spaces.get(d.spaceId);
        const missing = !!d.folderId && !space?.folders.some(folder => folder.id === d.folderId);
        return <li key={d.id} id={`twui-deleted-${d.id}`}><EntityRow icon="fileText" title={d.title}
          meta={<Byline person={by}>{[
            t('kb.deletedBy', { name: personName(by) ?? t('inbox.someone'), when: ago(t, d.deletedAt) }),
            place(spaces.get(d.spaceId), d.folderId).join(' / '),
          ].filter(Boolean).join(' · ')}</Byline>}
          trailing={<span className="twui-archive-actions">
            <Button size="sm" variant="ghost" icon="restore" busy={busy === d.id && !purging} disabled={!!busy || missing && destinations[d.id] === undefined} onClick={() => void restore(d)}>{t('kb.manage.restore')}</Button>
            <Button size="sm" variant="danger" disabled={!!busy} onClick={() => setPurging(d)}>{t('kb.manage.purge')}</Button>
          </span>} />
          {missing && <div className="twui-archive-destination">
            <label htmlFor={`twui-restore-folder-${d.id}`}>{t('resource.destination')}</label>
            <select id={`twui-restore-folder-${d.id}`} aria-describedby={`twui-restore-access-${d.id}`}
              value={destinations[d.id] ?? '-'} onChange={e => setDestinations(old => ({ ...old, [d.id]: e.target.value }))}>
              <option disabled value="-">—</option><option value="">{space?.name}</option>
              {space?.folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            <small id={`twui-restore-access-${d.id}`}>{t(space?.reading === 'team' ? 'resource.teamAccess' : 'resource.memberAccess')}</small>
          </div>}
        </li>;
      })}
    </ul>}
    {purging && <Confirm confirmDanger tone="warning" title={t('kb.manage.purgeTitle', { title: purging.title })} description={t('kb.manage.purgeNote')}
      confirmLabel={t('kb.manage.purge')} cancelLabel={t('common.cancel')} busy={busy === purging.id}
      onConfirm={() => void purge(purging).then(() => setPurging(null))} onCancel={() => setPurging(null)} />}
  </section>;
}

export function DocumentCrumb({ space, disabled, back, folders, title, version, current }: {
  space?: string; disabled?: boolean; back(): void; folders: string[]; title: string; version: number | string;
  current?: { createdAt: string; actor?: string };
}) {
  const t = useT();
  return <>
      {space && <><button type="button" className="twui-kb-back" disabled={disabled} onClick={back}>
        <Icon name="arrowLeft" size={14} /><span>{space}</span></button><span className="twui-kb-sep" aria-hidden="true" /></>}
      <div className="twui-kb-crumb">
        {folders.map((name, i) => <span key={i} className="twui-subtle">{name}<Icon name="chevronRight" size={12} /></span>)}
        <strong>{title}</strong>
      </div>
      <span className="twui-kb-version twui-subtle">
        {t('kb.versionN', { n: version })}
        {current && <> · {ago(t, current.createdAt)}</>}
        {current?.actor === 'agent' && <Icon name="bot" size={14} label={t('kb.agent')} />}
      </span>
  </>;
}
