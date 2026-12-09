/**
 * Changing the team's knowledge from the panel, as the web console does (platform apps/web/src/pages/team/knowledge),
 * as the member themself: the platform records each change as theirs, made from this computer (platform ADR 0090).
 *
 * - A document is edited in the platform's own editor; an editor reads the current version already open to change, as
 *   in the console, its icon, cover and properties too. An editor's change is saved as the next version a minute after
 *   they stop typing, on Ctrl+S, and when they leave it, the first save of a text the editor would rewrite recording
 *   that rewrite as a version of its own (`planSave`), as the console does; a reader's is sent as a proposal with a
 *   note. Until it is saved, the change is kept in this panel's storage, so closing DSH loses nothing. A save on a
 *   version that is no longer current keeps the member's text and shows what changed before they save it on top.
 * - Files pasted, dropped or attached are uploaded to the document (`knowledge-attach`, src/panel.ts) and named in the
 *   text where the cursor is; a name the document holds with other bytes is given the next free one.
 * - Comments open on words picked out in the text, and are answered, resolved and deleted beside it.
 * - A document is renamed, moved and deleted; a version is restored as the next one; a proposal is accepted, declined
 *   or withdrawn; what was deleted is restored or deleted for good; spaces and folders are made, renamed, set up and
 *   deleted. What the platform refuses is said in the panel's words (`failure`).
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Badge, Button, Confirm, Icon, Input, Portal, Select } from '@dsh-teamwork/ui';
import { RowsSkeleton } from './Loading.js';
import {
  attachmentNameOf, fillTemplate, folderPaths, isAttachmentName, isImageName, MAX_ATTACHMENT, pastedName, planSave, splitFrontMatter, splitLeadingTitle,
  suggestAttachmentName, type KnowledgeSpace,
} from '@dsh-teamwork/knowledge-ui/format';
import type { PanelPerson } from '../panel.js';
import { api, HostUnreachable, TeamApiError } from './api.js';
import { ago, Byline, personName, useRead } from './common.js';
import type { useKnowledge } from './knowledge/load.js';
import { useT, type PanelMessage, type Translate } from './messages.js';

type Chunk = NonNullable<ReturnType<typeof useKnowledge>>;
type EditorHandle = import('./knowledge/chunk.js').EditorHandle;
type Quote = import('./knowledge/chunk.js').Quote;
export type Notify = (message: string, tone?: 'neutral' | 'danger', undo?: () => Promise<void>) => void;

type Person = { id: string; name: string | null; handle: string; image: string | null };
type Origin = { actor: 'person' | 'agent'; client: string; computer: string; sessionId: string };
/** A document as the platform answers it, as far as changing it needs. */
export interface EditableDoc { id: string; title: string; spaceId: string; folderId: string; canEdit: boolean; version: number; currentVersion: number; text: string; attachments: { name: string; size: number }[] }
type Member = { userId: string; name?: string; handle: string; image: string | null; role?: 'admin' | 'member'; email?: string };

const CODES: Record<string, PanelMessage> = {
  knowledge_stale: 'kb.err.stale',
  knowledge_name_taken: 'kb.err.nameTaken',
  knowledge_folder_not_empty: 'kb.err.folderNotEmpty',
  knowledge_too_large: 'kb.err.tooLarge',
  knowledge_team_full: 'kb.err.teamFull',
  knowledge_not_editor: 'kb.err.notEditor',
  knowledge_not_author: 'kb.err.notAuthor',
  knowledge_not_found: 'kb.unavailable',
  knowledge_proposal_decided: 'kb.err.decided',
  knowledge_owner_not_editor: 'kb.err.ownerNotEditor',
  knowledge_member_not_in_team: 'kb.err.notInTeam',
  knowledge_comment_reply: 'kb.err.commentReply',
  knowledge_storage_unavailable: 'kb.err.storage',
  invalid_request: 'kb.err.invalid',
};

/** What went wrong, in the panel's words: the platform's refusal by its code, else the host's own message. */
export function failure(t: Translate, error: unknown): string {
  if (error instanceof TeamApiError) return t(CODES[error.code] ?? 'artifacts.actionFailed');
  if (error instanceof HostUnreachable) return t('kb.err.offline');
  return error instanceof Error && error.message ? error.message : t('artifacts.actionFailed');
}

/** Whether a key press only picks a candidate of an input method (Chinese, Japanese…), which Enter does too. */
const composing = (e: { nativeEvent: KeyboardEvent; keyCode: number }) => e.nativeEvent.isComposing || e.keyCode === 229;

/** Runs one change, saying what it did or why it did not; resolves whether it was made. */
export function useAct(notify: Notify) {
  const t = useT();
  const [busy, setBusy] = useState('');
  const act = async (id: string, run: () => Promise<unknown>, done?: string) => {
    setBusy(id);
    try {
      await run();
      if (done) notify(done);
      return true;
    } catch (error) {
      notify(failure(t, error), 'danger');
      return false;
    } finally {
      setBusy('');
    }
  };
  return { busy, act };
}

// ---------------------------------------------------------------------------------------------------------------------
// Editing a document

const DRAFT_AFTER = 800;
// As the console: a minute of rest saves, and Ctrl+S or leaving the document saves at once.
const SAVE_AFTER = 60_000;
/** The keys that save now, as the platform this DSH runs on writes them. */
const SAVE_KEYS = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘S' : 'Ctrl+S';
const draftKey = (team: string, id: string) => `teamwork.knowledge.draft.${team}.${id}`;
interface Draft { base: number; text: string; proposing: boolean }
function readDraft(team: string, id: string): Draft | null {
  try {
    const got = JSON.parse(localStorage.getItem(draftKey(team, id)) ?? 'null') as Draft | null;
    return got && typeof got.text === 'string' && typeof got.base === 'number' ? got : null;
  } catch { return null; }
}
function keepDraft(team: string, id: string, draft: Draft) { try { localStorage.setItem(draftKey(team, id), JSON.stringify(draft)); } catch { /* full: the save still runs */ } }
function forgetDraft(team: string, id: string) { try { localStorage.removeItem(draftKey(team, id)); } catch { /* nothing kept */ } }

/**
 * The change to the document this panel keeps unsaved, so it opens again in the editor: as a suggestion when it was
 * written as one, so a reader made an editor meanwhile never has it saved unreviewed; null when there is none.
 */
export function draftMode(team: string, id: string): 'edit' | 'propose' | null {
  const draft = readDraft(team, id);
  return draft ? (draft.proposing ? 'propose' : 'edit') : null;
}

/** A text cut into the parts the editor leaves alone (front matter, a heading repeating the title) and its body. */
function partsOf(text: string, title: string) {
  const { frontMatter, body } = splitFrontMatter(text);
  const { lead, rest } = splitLeadingTitle(body, title);
  return { frontMatter, lead, body: rest };
}

export interface EditorProps {
  team: string;
  kui: Chunk;
  doc: EditableDoc;
  /** The document's route on the platform, `teams/{team}/knowledge/documents/{id}`. */
  path: string;
  /** A reader's change is a proposal. */
  proposing: boolean;
  members: Member[];
  documents: { id: string; title: string; detail: string }[];
  resolve(raw: string): string | null;
  attachment(name: string): { href: string; inline: boolean; size: string } | null;
  member(id: string): { name: string; handle: string; me: boolean } | null;
  onNavigate(href: string): void;
  notify: Notify;
  /** A version was saved or a proposal sent; the page reads the document again. */
  onSaved(): void;
  /** A file is now the document's. */
  onAttached(file: { name: string; size: number }): void;
  /** Editing is over: the change is saved, sent or given up. */
  onClose(): void;
  /** An editor's text open to change as it is read: no Done, and the save's state stands in `statusSlot`, the page's bar. */
  inPlace?: boolean;
  statusSlot?: HTMLElement | null;
  /** Where the page draws its top (cover, icon, title, properties), across the text and its rail, as the console's. */
  topSlot?: HTMLElement | null;
  /** The title, which stands on the cover; an image of the document by name, for the cover. */
  heading: ReactNode;
  coverImage(name: string): string | null;
  /** Words selected to comment on, from the format bar. */
  onComment?(quote: Quote): void;
  /** The block handle's copy of a link to a heading, by its id. */
  onCopyHeading?(id: string): void;
}

/** One document in the editor, saved as the console saves it: see the file's comment. */
export function DocumentEditor(props: EditorProps) {
  const { team, kui, doc, path, proposing, notify, onSaved, onClose } = props;
  const t = useT();
  const editor = useRef<EditorHandle>(null);
  // What the editor opened with: this panel's draft of the document when it kept one, else the text as stored. A
  // draft on an older version opens as a conflict, so the member sees what changed before saving theirs on top.
  const [start] = useState(() => {
    let draft = readDraft(team, doc.id);
    // A draft the document already holds (its save landed though the answer was lost) is done with.
    if (draft && draft.text === doc.text) { forgetDraft(team, doc.id); draft = null; }
    const text = draft && draft.text !== doc.text ? draft.text : doc.text;
    return { parts: partsOf(text, doc.title), restored: text !== doc.text, conflict: !!draft && draft.text !== doc.text && draft.base !== doc.version, base: draft?.base ?? doc.version };
  });
  const saved = useRef({ base: start.conflict ? start.base : doc.version, stored: doc.text, normalised: undefined as string | undefined });
  // The front matter, which the top's icon, cover and properties change; read through the ref by saves set earlier.
  const [front, setFront] = useState(start.parts.frontMatter);
  const frontNow = useRef(front);
  frontNow.current = front;
  const [status, setStatus] = useState<'saved' | 'dirty' | 'saving'>(start.restored ? 'dirty' : 'saved');
  const [conflict, setConflict] = useState<{ current: EditableDoc; mine: string } | null>(start.conflict ? { current: doc, mine: doc.text } : null);
  const conflictNow = useRef(conflict);
  conflictNow.current = conflict;
  const [comparing, setComparing] = useState(false);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [attached, setAttached] = useState<{ name: string; size: number }[]>([]);
  const picker = useRef<HTMLInputElement>(null);
  // The body last read from the editor; the front matter is the top's, so a change there never loses a body read.
  const last = useRef<string | null>(null);

  const mine = () => {
    try {
      const body = editor.current?.markdown();
      if (body !== undefined) last.current = body;
    } catch { /* the editor is gone: the last body read stands */ }
    return frontNow.current + start.parts.lead + (last.current ?? start.parts.body);
  };
  const unchanged = (text: string) => text === saved.current.stored || text === saved.current.normalised;
  // Saving is platform-first; only after it succeeds do we refresh the read-only copy agents use.
  const syncCopy = () => { void api.syncKnowledge().catch(() => notify(t('knowledge.failedTitle'), 'danger')); };
  const writeDraft = () => {
    const text = mine();
    if (unchanged(text)) {
      forgetDraft(team, doc.id);
      if (!committing.current) setStatus('saved');
    } else {
      keepDraft(team, doc.id, { base: saved.current.base, text, proposing });
    }
  };

  const idle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const drafting = useRef<ReturnType<typeof setTimeout>>(undefined);
  const committing = useRef<Promise<boolean> | null>(null);
  const changed = () => {
    setStatus('dirty');
    clearTimeout(drafting.current);
    drafting.current = setTimeout(writeDraft, DRAFT_AFTER);
    if (proposing) return;
    clearTimeout(idle.current);
    idle.current = setTimeout(() => void commit(), SAVE_AFTER);
  };

  // An editor's change as versions; resolves whether the text on screen is now saved: false while a conflict waits
  // on the member, or on an error.
  function commit(): Promise<boolean> {
    if (committing.current) return committing.current.then(() => commit());
    const run = async () => {
      clearTimeout(idle.current);
      if (proposing || conflictNow.current) return false;
      const edited = mine();
      if (unchanged(edited)) {
        forgetDraft(team, doc.id);
        setStatus('saved');
        return true;
      }
      setStatus('saving');
      try {
        const now = saved.current;
        let base = now.base;
        for (const step of planSave(now.stored, now.normalised ?? now.stored, edited, t('kb.edit.autoNote')))
          base = (await api.team<{ currentVersion: number }>('POST', `${path}/versions`, { body: { baseVersion: base, text: step.text, note: step.note } })).currentVersion;
        saved.current = { base, stored: edited, normalised: edited };
        forgetDraft(team, doc.id);
        setStatus(mine() === edited ? 'saved' : 'dirty');
        onSaved();
        syncCopy();
        return true;
      } catch (error) {
        setStatus('dirty');
        keepDraft(team, doc.id, { base: saved.current.base, text: edited, proposing });
        if (error instanceof TeamApiError && error.code === 'knowledge_stale') await showConflict(edited);
        else notify(failure(t, error), 'danger');
        return false;
      }
    };
    committing.current = run().finally(() => { committing.current = null; });
    return committing.current;
  }

  async function showConflict(edited: string) {
    try {
      const latest = await api.team<EditableDoc>('GET', path);
      setConflict({ current: latest, mine: edited });
      setComparing(false);
    } catch (error) {
      notify(failure(t, error), 'danger');
    }
  }

  // A reader's change, sent with their note as a proposal for an editor to decide.
  async function propose() {
    const edited = mine();
    if (unchanged(edited)) { notify(t('kb.edit.nothing')); return; }
    setSending(true);
    try {
      await api.team('POST', `${path}/proposals`, { body: { baseVersion: saved.current.base, text: edited, note: note.trim() } });
      forgetDraft(team, doc.id);
      notify(t('kb.edit.proposed'));
      onSaved();
      onClose();
    } catch (error) {
      keepDraft(team, doc.id, { base: saved.current.base, text: edited, proposing });
      if (error instanceof TeamApiError && error.code === 'knowledge_stale') await showConflict(edited);
      else notify(failure(t, error), 'danger');
    } finally {
      setSending(false);
    }
  }

  // Saving on top of the version that is current now: the text in the editor stays the member's.
  function rebase() {
    if (!conflict) return;
    saved.current = { base: conflict.current.version, stored: conflict.current.text, normalised: undefined };
    conflictNow.current = null;
    setConflict(null);
    keepDraft(team, doc.id, { base: conflict.current.version, text: mine(), proposing });
    if (!proposing) void commit();
  }
  function discard() {
    clearTimeout(idle.current);
    clearTimeout(drafting.current);
    forgetDraft(team, doc.id);
    saved.current = { ...saved.current, stored: mine() };
    onSaved();
    onClose();
  }
  const [giving, setGiving] = useState(false);
  function done() {
    // A suggestion not sent is given up only once the member says so.
    if (unchanged(mine())) onClose();
    else setGiving(true);
  }

  // Ctrl+S saves at once; closing DSH keeps the change for next time.
  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 's' || !(event.metaKey || event.ctrlKey) || event.altKey) return;
      event.preventDefault();
      if (!proposing) void commit();
    };
    const leaving = () => writeDraft();
    window.addEventListener('keydown', keys);
    window.addEventListener('beforeunload', leaving);
    return () => { window.removeEventListener('keydown', keys); window.removeEventListener('beforeunload', leaving); };
  });
  // Leaving the document saves an editor's change; the editor is read before it goes.
  useLayoutEffect(() => () => {
    clearTimeout(idle.current);
    clearTimeout(drafting.current);
    const text = mine();
    if (unchanged(text)) {
      if (!committing.current) forgetDraft(team, doc.id);
      return;
    }
    keepDraft(team, doc.id, { base: saved.current.base, text, proposing });
    if (!proposing) void commit();
  }, []);

  // Files pasted, dropped or picked: each uploaded under a name the document holds for no other bytes, then named
  // in the text where the cursor is.
  async function attach(files: File[], pasted: boolean, place = true) {
    const names: string[] = [];
    setUploading(n => n + files.length);
    try {
      for (const file of files) {
        let name = pasted && file.type.startsWith('image/') ? pastedName(new Date(), file.type.slice(6).replace('jpeg', 'jpg').replace('svg+xml', 'svg')) : attachmentNameOf(file.name);
        if (!isAttachmentName(name)) { notify(t('kb.attach.type', { name: name || file.name }), 'danger'); continue; }
        if (file.size > MAX_ATTACHMENT) { notify(t('kb.attach.tooLarge', { name }), 'danger'); continue; }
        const taken = new Set([...doc.attachments, ...attached].map(a => a.name));
        for (let tries = 0; ; tries++) {
          try {
            const got = await api.attachKnowledge(team, doc.id, new File([file], name, { type: file.type }));
            setAttached(list => [...list, { name: got.name, size: got.size }]);
            props.onAttached({ name: got.name, size: got.size });
            names.push(got.name);
            if (place) editor.current?.insert(got.name, isImageName(got.name));
            break;
          } catch (error) {
            if (error instanceof TeamApiError && error.code === 'knowledge_name_taken' && tries < 20) {
              taken.add(name);
              name = suggestAttachmentName(name, taken);
              continue;
            }
            notify(`${name}: ${failure(t, error)}`, 'danger');
            break;
          }
        }
      }
      if (names.length) syncCopy();
    } finally {
      setUploading(n => n - files.length);
      editor.current?.redraw();
    }
    return names;
  }
  const setFrontMatter = (next: string) => { frontNow.current = next; setFront(next); changed(); };
  const uploadCover = (file: File) => void attach([file], false, false).then(([name]) => {
    if (!name) return;
    const next = props.kui.withCover(frontNow.current, name);
    if (next !== null) setFrontMatter(next);
  });

  const mentionable = useMemo(() => props.members.map(m => ({ id: m.userId, name: m.name || m.handle, detail: `@${m.handle}` })), [props.members]);
  const locale = t.locale === 'zh-CN' ? 'zh-CN' : 'en';
  const statusWord = proposing ? t('kb.edit.proposing') : status === 'saving' ? t('kb.edit.saving') : status === 'dirty' ? t('kb.edit.unsaved') : t('kb.edit.saved');
  const theirs = conflict && partsOf(conflict.current.text, doc.title).body;
  // In place, the bar of the page says how the save stands, as the console's header: unsaved is the way to save now.
  const state = <span className="twui-kb-savestate" role="status">
    {!!uploading && <span className="twui-subtle">{t('kb.attach.uploading')}</span>}
    {status === 'dirty' && !conflict
      ? <Button size="sm" variant="secondary" onClick={() => void commit()} title={t('kb.edit.saveNow')} aria-keyshortcuts="Control+S Meta+S">
          {t('kb.edit.save')}<kbd className="twui-kbd">{SAVE_KEYS}</kbd></Button>
      : <span className="twui-subtle">{conflict ? t('kb.edit.unsaved') : status === 'saving' ? t('kb.edit.saving') : t('kb.edit.saved')}</span>}
  </span>;
  return <div className="twui-stack">
    <Portal into={props.topSlot}>
      <kui.EditTop locale={locale} frontMatter={front} coverImage={props.coverImage} members={props.members}
        uploading={!!uploading} onChange={setFrontMatter} onUpload={uploadCover}>{props.heading}</kui.EditTop>
    </Portal>
    {props.inPlace && <Portal into={props.statusSlot}>{state}</Portal>}
    {start.restored && props.inPlace && <p className="twui-subtle">{t('kb.edit.restored')}</p>}
    {!props.inPlace && <div className="twui-kb-editbar" role="status">
      <Badge tone={proposing ? 'accent' : status === 'saved' ? 'success' : 'neutral'} outline>{statusWord}</Badge>
      {start.restored && <span className="twui-subtle">{t('kb.edit.restored')}</span>}
      {!!uploading && <span className="twui-subtle">{t('kb.attach.uploading')}</span>}
      <span className="twui-kb-editbar-actions">
        {!proposing && <Button size="sm" variant="secondary" busy={status === 'saving'} disabled={status === 'saved' || !!conflict} onClick={() => void commit()}>{t('kb.edit.saveNow')}</Button>}
        {proposing && <Button size="sm" variant="ghost" onClick={done}>{t('common.cancel')}</Button>}
      </span>
    </div>}
    <input ref={picker} type="file" multiple hidden onChange={e => { const files = [...(e.target.files ?? [])]; e.target.value = ''; if (files.length) void attach(files, false); }} />
    {conflict && <div className="twui-kb-conflict" role="alert">
      <p><Icon name="alert" size={14} /> {t('kb.edit.conflict', { n: conflict.current.version })}</p>
      <div className="twui-kb-editbar-actions">
        <Button size="sm" variant="ghost" aria-pressed={comparing} onClick={() => setComparing(v => !v)}>{t('kb.edit.compare')}</Button>
        <Button size="sm" variant="primary" onClick={rebase}>{t(proposing ? 'kb.edit.rebasePropose' : 'kb.edit.rebase')}</Button>
        <Button size="sm" variant="ghost" onClick={discard}>{t('kb.edit.discard')}</Button>
      </div>
      {comparing && theirs !== null && <kui.Diff locale={locale} before={theirs} after={partsOf(mine(), doc.title).body}
        beforeLabel={t('kb.versionN', { n: conflict.current.version })} afterLabel={t('kb.edit.mine')} />}
    </div>}
    <div className="twui-kb-text" data-editing="">
      <kui.Editor ref={editor} locale={locale} body={start.parts.body} resolve={props.resolve} attachment={props.attachment} member={props.member}
        onNavigate={props.onNavigate} label={doc.title} members={mentionable} documents={props.documents}
        onReady={normalised => { saved.current.normalised ??= start.restored ? undefined : start.parts.frontMatter + start.parts.lead + normalised; }}
        onChange={changed} onFiles={(files, pasted) => void attach(files, pasted)} onAttach={() => picker.current?.click()} onComment={props.onComment} onCopyHeading={props.onCopyHeading} />
    </div>
    {proposing && <div className="twui-kb-propose">
      <Input value={note} maxLength={200} placeholder={t('kb.edit.notePlaceholder')} aria-label={t('kb.edit.note')} onChange={e => setNote(e.target.value)} />
      <Button size="sm" variant="primary" busy={sending} disabled={!note.trim() || !!conflict} onClick={() => void propose()}>{t('kb.edit.send')}</Button>
    </div>}
    {giving && <Confirm tone="warning" title={t('kb.edit.giveUpTitle')} description={t('kb.edit.giveUpNote')} confirmLabel={t('kb.edit.discard')}
      cancelLabel={t('kb.edit.keepEditing')} onConfirm={() => { setGiving(false); discard(); }} onCancel={() => setGiving(false)} />}
  </div>;
}

// ---------------------------------------------------------------------------------------------------------------------
// Comments

export interface Comment extends Origin {
  id: string; parentId: string; version: number; quote: string; anchor: string; body: string; author: Person;
  createdAt: string; resolvedBy: Person | null; resolvedAt: string | null; canResolve: boolean; canDelete: boolean;
}
interface Thread { head: Comment; replies: Comment[] }
function threadsOf(comments: Comment[]): Thread[] {
  const replies = new Map<string, Comment[]>();
  for (const c of comments) if (c.parentId) replies.set(c.parentId, [...(replies.get(c.parentId) ?? []), c]);
  return comments.filter(c => !c.parentId).map(head => ({ head, replies: replies.get(head.id) ?? [] }));
}

/** A document's comments, read once and again after each change; their marks go to the reader. */
export function useComments(path: string) {
  const [data, reload] = useRead(() => api.team<{ comments: Comment[] }>('GET', `${path}/comments`).then(x => x.comments), [path]);
  const threads = useMemo(() => (data ? threadsOf(data) : []), [data]);
  const marks = useMemo(() => threads.filter(x => !x.head.resolvedAt).map(x => ({ id: x.head.id, quote: x.head.quote })), [threads]);
  return { data, threads, marks, reload };
}

/** The threads beside the text: a new one on the words picked out, then each, open ones first. */
export function CommentsRail({ path, version, threads, failed, reload, quote, onQuoteDone, active, onActive, person, notify }: {
  path: string; version: number; threads: Thread[]; failed: boolean; reload(): void; quote: Quote | null; onQuoteDone(): void;
  active: string; onActive(id: string): void; person(p: Person): PanelPerson; notify: Notify;
}) {
  const t = useT();
  const { busy, act } = useAct(notify);
  const [body, setBody] = useState('');
  const [showResolved, setShowResolved] = useState(false);
  const base = path.replace(/\/documents\/[^/]+$/, '');
  const open = threads.filter(x => !x.head.resolvedAt);
  const resolved = threads.filter(x => x.head.resolvedAt);
  const post = (input: { parentId: string; quote: string; anchor: string; body: string }) => act('post', () => api.team('POST', `${path}/comments`, { body: { ...input, version } }).then(reload));
  return <section className="twui-kb-comments" aria-label={t('kb.comments.title')}>
    <h3>{t('kb.comments.title')} {!!open.length && <span className="twui-subtle">{open.length}</span>}</h3>
    {failed && <p className="twui-muted">{t('kb.loadFailed')} <Button size="sm" variant="ghost" onClick={reload}>{t('common.retry')}</Button></p>}
    {quote && <div className="twui-kb-thread" data-new="">
      <blockquote>{quote.quote}</blockquote>
      <textarea className="twui-input" rows={3} maxLength={4000} autoFocus value={body} placeholder={t('kb.comments.placeholder')} aria-label={t('kb.comments.new')} onChange={e => setBody(e.target.value)} />
      <div className="twui-kb-editbar-actions">
        <Button size="sm" variant="ghost" onClick={() => { setBody(''); onQuoteDone(); }}>{t('common.cancel')}</Button>
        <Button size="sm" variant="primary" busy={busy === 'post'} disabled={!body.trim()}
          onClick={() => void post({ parentId: '', quote: quote.quote, anchor: quote.anchor, body: body.trim() }).then(ok => { if (ok) { setBody(''); onQuoteDone(); } })}>{t('kb.comments.post')}</Button>
      </div>
    </div>}
    {!quote && !threads.length && !failed && <p className="twui-subtle">{t('kb.comments.none')}</p>}
    {open.map(x => <ThreadView key={x.head.id} thread={x} active={x.head.id === active} onActive={onActive} person={person} busy={busy}
      reply={text => post({ parentId: x.head.id, quote: '', anchor: '', body: text })}
      resolve={on => act(x.head.id, () => api.team('PATCH', `${base}/comments/${encodeURIComponent(x.head.id)}`, { body: { resolved: on } }).then(reload))}
      remove={id => act(id, () => api.team('DELETE', `${base}/comments/${encodeURIComponent(id)}`).then(reload))} />)}
    {!!resolved.length && <Button size="sm" variant="ghost" aria-expanded={showResolved} onClick={() => setShowResolved(v => !v)}>{t('kb.comments.resolved', { count: resolved.length })}</Button>}
    {showResolved && resolved.map(x => <ThreadView key={x.head.id} thread={x} active={false} onActive={onActive} person={person} busy={busy}
      reply={text => post({ parentId: x.head.id, quote: '', anchor: '', body: text })}
      resolve={on => act(x.head.id, () => api.team('PATCH', `${base}/comments/${encodeURIComponent(x.head.id)}`, { body: { resolved: on } }).then(reload))}
      remove={id => act(id, () => api.team('DELETE', `${base}/comments/${encodeURIComponent(id)}`).then(reload))} />)}
  </section>;
}

function ThreadView({ thread, active, onActive, person, busy, reply, resolve, remove }: {
  thread: Thread; active: boolean; onActive(id: string): void; person(p: Person): PanelPerson; busy: string;
  reply(text: string): Promise<boolean>; resolve(on: boolean): Promise<boolean>; remove(id: string): Promise<boolean>;
}) {
  const t = useT();
  const [text, setText] = useState('');
  const [deleting, setDeleting] = useState<Comment | null>(null);
  const { head } = thread;
  const one = (c: Comment) => {
    const who = person(c.author);
    return <div key={c.id} className="twui-kb-comment">
      <Byline person={who}>
        {c.actor === 'agent' && <Icon name="bot" size={14} label={t('kb.agent')} />}
        <span>{c.actor === 'agent' ? t('artifacts.madeBy', { name: personName(who) ?? '' }) : personName(who)} · {ago(t, c.createdAt)}</span>
      </Byline>
      <p>{c.body}</p>
      {c.canDelete && <Button size="sm" variant="ghost" icon="trash" disabled={!!busy} aria-label={t('kb.comments.delete')} onClick={() => setDeleting(c)} />}
    </div>;
  };
  return <div className="twui-kb-thread" data-active={active ? '' : undefined} onClick={() => onActive(head.id)}>
    {head.quote && <blockquote>{head.quote}</blockquote>}
    {one(head)}
    {thread.replies.map(one)}
    {head.resolvedAt && head.resolvedBy && <p className="twui-subtle">{t('kb.comments.resolvedBy', { name: personName(person(head.resolvedBy)) ?? '' })}</p>}
    {active && <div className="twui-kb-reply" onClick={e => e.stopPropagation()}>
      <Input value={text} maxLength={4000} placeholder={t('kb.comments.reply')} aria-label={t('kb.comments.reply')} onChange={e => setText(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' && !composing(e) && text.trim()) void reply(text.trim()).then(ok => { if (ok) setText(''); }); }} />
      {head.canResolve && <Button size="sm" variant="ghost" icon={head.resolvedAt ? 'restore' : 'check'} busy={busy === head.id}
        onClick={() => void resolve(!head.resolvedAt)}>{t(head.resolvedAt ? 'kb.comments.reopen' : 'kb.comments.resolve')}</Button>}
    </div>}
    {deleting && <Confirm tone="warning" title={t('kb.comments.deleteTitle')} description={deleting.body.slice(0, 140)} confirmLabel={t('kb.comments.delete')}
      cancelLabel={t('common.cancel')} busy={busy === deleting.id} onConfirm={() => void remove(deleting.id).then(() => setDeleting(null))} onCancel={() => setDeleting(null)} />}
  </div>;
}

// ---------------------------------------------------------------------------------------------------------------------
// A document's place: renamed, moved, deleted

/** Every folder of a space as a choice, its root first. */
export function folderChoices(t: Translate, space: KnowledgeSpace | undefined) {
  return [{ value: '', label: t('kb.manage.root') }, ...(space ? folderPaths(space).map(f => ({ value: f.id, label: f.path.join(' / ') })) : [])];
}

export function MoveDocument({ space, folderId, busy, onMove }: { space: KnowledgeSpace | undefined; folderId: string; busy: boolean; onMove(folderId: string): void }) {
  const t = useT();
  return <label className="twui-kb-field">
    <span className="twui-subtle">{t('kb.manage.folder')}</span>
    <Select value={folderId} disabled={busy} label={t('kb.manage.move')} options={folderChoices(t, space)} onChange={value => { if (value !== folderId) onMove(value); }} />
  </label>;
}

/** A name changed where it stands: Enter or leaving the field saves, Escape puts it back. */
export function NameEditor({ value, label, onSave, children }: { value: string; label: string; onSave(next: string): void; children?: ReactNode }) {
  const [draft, setDraft] = useState<string | null>(null);
  const keep = useRef(true);
  if (draft === null) return <button type="button" className="twui-kb-title-link" title={label} aria-label={label} onClick={() => { keep.current = true; setDraft(value); }}>{children ?? value}</button>;
  const finish = () => {
    const next = draft.trim();
    setDraft(null);
    if (keep.current && next && next !== value) onSave(next);
  };
  return <Input autoFocus value={draft} maxLength={120} aria-label={label} onChange={e => setDraft(e.target.value)} onFocus={e => e.target.select()} onBlur={finish}
    onKeyDown={e => { if (composing(e)) return; if (e.key === 'Escape') keep.current = false; if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur(); }} />;
}

// ---------------------------------------------------------------------------------------------------------------------
// A space's documents and folders, made and changed

/**
 * A new document or folder in a space: its name and where it goes; a document may start from a template, a document
 * in the templates folder of any space the member reads (the console's choice), `{{title}}` and `{{date}}` filled.
 */
export function NewInSpace({ base, space, spaces = [], kind, folderId, notify, onMade, onClose }: {
  base: string; space: KnowledgeSpace; spaces?: KnowledgeSpace[]; kind: 'document' | 'folder'; folderId?: string; notify: Notify; onMade(id: string): void; onClose(): void;
}) {
  const t = useT();
  const [name, setName] = useState('');
  const [where, setWhere] = useState(folderId ?? '');
  const [template, setTemplate] = useState('');
  const { busy, act } = useAct(notify);
  const templates = kind === 'document' ? [space, ...spaces.filter(s => s.id !== space.id)].filter(s => s.templatesFolderId)
    .flatMap(s => s.documents.filter(d => d.folderId === s.templatesFolderId).map(d => ({ value: d.id, label: s.id === space.id ? d.title : `${s.name} / ${d.title}` }))) : [];
  const make = () => act('make', async () => {
    const title = name.trim();
    const text = template ? fillTemplate((await api.team<{ text: string }>('GET', `${base}/documents/${encodeURIComponent(template)}`)).text, title, new Date()) : '';
    const made = kind === 'document'
      ? await api.team<{ id: string }>('POST', `${base}/documents`, { body: { spaceId: space.id, folderId: where, title, text, note: t('kb.manage.createdNote') } })
      : await api.team<{ id: string }>('POST', `${base}/folders`, { body: { spaceId: space.id, parentId: where, name: title } });
    onMade(made.id);
  });
  return <Confirm title={t(kind === 'document' ? 'kb.manage.newDocument' : 'kb.manage.newFolder')} confirmLabel={t('kb.manage.create')} cancelLabel={t('common.cancel')}
    busy={busy === 'make'} onConfirm={() => { if (name.trim() && !/[/\\]/.test(name)) void make(); }} onCancel={onClose}>
    <div className="twui-stack">
      <Input data-autofocus value={name} maxLength={120} placeholder={t(kind === 'document' ? 'kb.manage.titlePlaceholder' : 'kb.manage.folderPlaceholder')}
        aria-label={t('kb.manage.name')} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !composing(e) && name.trim()) void make(); }} />
      {/[/\\]/.test(name) && <p className="twui-muted" role="alert">{t('kb.manage.noSlash')}</p>}
      <label className="twui-kb-field"><span className="twui-subtle">{t('kb.manage.folder')}</span>
        <Select value={where} label={t('kb.manage.folder')} options={folderChoices(t, space)} onChange={setWhere} /></label>
      {!!templates.length && <label className="twui-kb-field"><span className="twui-subtle">{t('kb.template')}</span>
        <Select value={template} label={t('kb.template')} options={[{ value: '', label: t('kb.blankDocument') }, ...templates]} onChange={setTemplate} />
        <span className="twui-subtle">{t('kb.templateHint')}</span></label>}
    </div>
  </Confirm>;
}

/** A folder renamed, from its "…" in the tree. */
export function RenameFolder({ base, folderId, name, notify, onDone, onClose }: {
  base: string; folderId: string; name: string; notify: Notify; onDone(): void; onClose(): void;
}) {
  const t = useT();
  const [draft, setDraft] = useState(name);
  const { busy, act } = useAct(notify);
  const next = draft.trim();
  const bad = /[/\\]/.test(draft);
  const save = () => {
    if (!next || bad) return;
    if (next === name) { onClose(); return; }
    void act('rename', () => api.team('PATCH', `${base}/folders/${encodeURIComponent(folderId)}`, { body: { name: next } })).then(ok => { if (ok) onDone(); });
  };
  return <Confirm title={t('kb.manage.renameFolder')} confirmLabel={t('kb.manage.rename')} cancelLabel={t('common.cancel')} busy={busy === 'rename'} onConfirm={save} onCancel={onClose}>
    <Input data-autofocus value={draft} maxLength={120} aria-label={t('kb.manage.name')} onChange={e => setDraft(e.target.value)} onFocus={e => e.target.select()}
      onKeyDown={e => { if (e.key === 'Enter' && !composing(e)) save(); }} />
    {bad && <p className="twui-muted" role="alert">{t('kb.manage.noSlash')}</p>}
  </Confirm>;
}

/** A folder deleted, from its "…" in the tree: only an empty one is. */
export function DeleteFolder({ base, folderId, name, notify, onDone, onClose }: {
  base: string; folderId: string; name: string; notify: Notify; onDone(): void; onClose(): void;
}) {
  const t = useT();
  const { busy, act } = useAct(notify);
  return <Confirm tone="warning" title={t('kb.manage.deleteFolderTitle', { name })} description={t('kb.manage.deleteFolderNote')}
    confirmLabel={t('kb.manage.deleteFolder')} cancelLabel={t('common.cancel')} busy={busy === 'delete'} onCancel={onClose}
    onConfirm={() => void act('delete', () => api.team('DELETE', `${base}/folders/${encodeURIComponent(folderId)}`)).then(ok => { if (ok) onDone(); })} />;
}

interface Access { reading: 'team' | 'members'; readers: string[]; editors: string[] }

/**
 * A space's settings, for its editors: its name, its owner, whether an editor's agent changes it directly or
 * proposes, who reads and who edits it; and deleting it.
 */
export function SpaceSettings({ base, space, members, notify, onChanged, onDeleted, onCancel }: {
  base: string; space: KnowledgeSpace; members: Member[]; notify: Notify; onChanged(): void; onDeleted(): void; onCancel(): void;
}) {
  const t = useT();
  const path = `${base}/spaces/${encodeURIComponent(space.id)}`;
  const [access, reloadAccess] = useRead(() => api.team<Access>('GET', `${path}/access`), [path]);
  const [draft, setDraft] = useState<Access | null>(null);
  const [name, setName] = useState(space.name);
  const [templates, setTemplates] = useState(space.templatesFolderId);
  const [owner, setOwner] = useState(space.ownerId);
  const [edits, setEdits] = useState(space.edits);
  const { busy, act } = useAct(notify);
  const [deleting, setDeleting] = useState(false);
  const [typed, setTyped] = useState('');
  const [mismatch, setMismatch] = useState(false);
  useEffect(() => { if (access) setDraft(access); }, [access]);
  const nameOf = (id: string) => { const m = members.find(x => x.userId === id); return m ? m.name || `@${m.handle}` : id; };
  const admins = new Set(members.filter(m => m.role === 'admin').map(m => m.userId));
  const choosable = members.filter(m => !admins.has(m.userId));
  const owners = draft ? members.filter(m => admins.has(m.userId) || draft.editors.includes(m.userId) || m.userId === space.ownerId) : [];
  const save = () => act('save', async () => {
    if (!draft) return;
    await api.team('PUT', `${path}/access`, { body: draft.reading === 'team' ? { ...draft, readers: [] } : draft });
    const patch = {
      ...(name.trim() !== space.name ? { name: name.trim() } : {}),
      ...(templates !== space.templatesFolderId ? { templatesFolderId: templates } : {}),
      ...(owner !== space.ownerId ? { ownerId: owner } : {}),
      ...(edits !== space.edits ? { edits } : {}),
    };
    if (Object.keys(patch).length) await api.team('PATCH', path, { body: patch });
    reloadAccess(); onChanged();
  }, t('kb.manage.saved'));
  return <section className="twui-stack twui-kb-settings" aria-label={t('kb.manage.settings')}>
    <label className="twui-kb-field"><span className="twui-field-label">{t('kb.manage.spaceName')}</span>
      <Input value={name} maxLength={80} disabled={busy === 'save'} aria-label={t('kb.manage.spaceName')} onChange={event => setName(event.target.value)} /></label>
    <label className="twui-kb-field"><span className="twui-field-label">{t('kb.manage.templates')}</span>
      <Select value={templates} disabled={busy === 'save'} label={t('kb.manage.templates')}
        options={[{ value: '', label: t('kb.manage.noTemplates') }, ...folderPaths(space).map(f => ({ value: f.id, label: f.path.join(' / ') }))]} onChange={setTemplates} />
      <span className="twui-subtle">{t('kb.manage.templatesNote')}</span></label>
    {access === undefined && <RowsSkeleton count={3} />}
    {access === null && <p className="twui-muted">{t('kb.loadFailed')} <Button size="sm" variant="ghost" onClick={reloadAccess}>{t('common.retry')}</Button></p>}
    {draft && <>
      <fieldset className="twui-kb-field"><legend className="twui-field-label">{t('kb.manage.reading')}</legend>
        <div role="radiogroup" aria-label={t('kb.manage.reading')} className="twui-kb-choice-list">
          {(['team', 'members'] as const).map(mode => <button key={mode} type="button" role="radio" aria-checked={draft.reading === mode}
            data-active={draft.reading === mode || undefined} onClick={() => setDraft({ ...draft, reading: mode })}>
            <Icon name={mode === 'team' ? 'users' : 'user'} size={16} /><span><strong>{t(mode === 'team' ? 'kb.readTeam' : 'kb.readMembers')}</strong>
              <small>{t(mode === 'team' ? 'kb.manage.readingTeamNote' : 'kb.manage.readingMembersNote')}</small></span>
            {draft.reading === mode && <Icon name="check" size={14} />}</button>)}
        </div>
      </fieldset>
      {draft.reading === 'members' && <MemberPicker label={t('kb.manage.readers')} hint={t('kb.manage.readersHint')}
        members={choosable.filter(m => !draft.editors.includes(m.userId))} picked={draft.readers} all={members}
        change={readers => setDraft({ ...draft, readers })} />}
      <MemberPicker label={t('kb.manage.editors')} hint={t('kb.manage.editorsHint')} members={choosable} picked={draft.editors} all={members}
        change={editors => setDraft({ ...draft, editors, readers: draft.readers.filter(id => !editors.includes(id)) })} />
      <label className="twui-kb-field"><span className="twui-field-label">{t('kb.manage.owner')}</span>
        <Select value={owner} disabled={busy === 'save'} label={t('kb.manage.owner')}
          options={[...(owners.some(m => m.userId === owner) ? [] : [{ value: owner, label: nameOf(owner) }]),
            ...owners.map(m => ({ value: m.userId, label: [m.name, `@${m.handle}`].filter(Boolean).join(' · ') }))]} onChange={setOwner} />
        <span className="twui-subtle">{t('kb.manage.ownerHint')}</span></label>
      <fieldset className="twui-kb-field"><legend className="twui-field-label">{t('kb.manage.agentEdits')}</legend>
        <div role="radiogroup" aria-label={t('kb.manage.agentEdits')} className="twui-kb-choice-list">
          {(['direct', 'review'] as const).map(mode => <button key={mode} type="button" role="radio" aria-checked={edits === mode}
            data-active={edits === mode || undefined} onClick={() => setEdits(mode)}>
            <Icon name={mode === 'direct' ? 'pencil' : 'pullRequest'} size={16} /><span><strong>{t(mode === 'direct' ? 'kb.manage.editsDirect' : 'kb.manage.editsReview')}</strong>
              <small>{t(mode === 'direct' ? 'kb.manage.editsDirectNote' : 'kb.manage.editsReviewNote')}</small></span>
            {edits === mode && <Icon name="check" size={14} />}</button>)}
        </div>
      </fieldset>
    </>}
    <div className="twui-kb-settings-footer">
      <Button size="sm" variant="danger" icon="trash" disabled={busy === 'save'} onClick={() => setDeleting(true)}>{t('kb.manage.deleteSpace')}</Button>
      <div className="twui-kb-editbar-actions">
        <Button size="sm" variant="ghost" onClick={onCancel}>{t('common.cancel')}</Button>
        <Button size="sm" variant="primary" busy={busy === 'save'} disabled={!draft || !name.trim()} onClick={() => void save()}>{t('kb.manage.save')}</Button>
      </div>
    </div>
    {deleting && <Confirm tone="warning" confirmDanger title={t('kb.manage.deleteSpaceTitle', { name: space.name })} description={t('kb.manage.deleteSpaceNote')}
      confirmLabel={t('kb.manage.deleteSpace')} cancelLabel={t('common.cancel')} busy={busy === 'delete'}
      onConfirm={() => { if (typed.trim() === space.name) void act('delete', () => api.team('DELETE', path).then(onDeleted)).then(() => setDeleting(false)); else setMismatch(true); }}
      onCancel={() => { setDeleting(false); setTyped(''); setMismatch(false); }}>
      <Input data-autofocus value={typed} placeholder={space.name} aria-label={t('kb.manage.typeName')} onChange={e => { setTyped(e.target.value); setMismatch(false); }} />
      {mismatch && <p className="twui-muted" role="alert">{t('kb.manage.nameMismatch', { name: space.name })}</p>}
    </Confirm>}
  </section>;
}

/** Searchable member selection, matching the web console's space settings. */
function MemberPicker({ label, hint, members, picked, change, all }: {
  label: string; hint: string; members: Member[]; picked: string[]; change(ids: string[]): void; all: Member[];
}) {
  const t = useT();
  const [query, setQuery] = useState('');
  const nameOf = (id: string) => { const m = all.find(x => x.userId === id); return m ? m.name || `@${m.handle}` : id; };
  const q = query.trim().toLocaleLowerCase();
  const matches = members.filter(m => !picked.includes(m.userId) && `${m.name ?? ''} ${m.handle} ${m.email ?? ''}`.toLocaleLowerCase().includes(q));
  return <div className="twui-kb-field">
    <div><span className="twui-field-label">{label}</span><p className="twui-subtle">{hint}</p></div>
    <div className="twui-kb-member-picker">
      <Input icon="search" value={query} placeholder={t('kb.manage.find')} aria-label={`${label}: ${t('kb.manage.find')}`}
        onChange={event => setQuery(event.target.value)} />
      {!!q && !matches.length && <p className="twui-subtle">{t('kb.manage.noMatch')}</p>}
      {(!!q || !picked.length) && !!matches.length && <ul className="twui-kb-member-options">{matches.map(m => <li key={m.userId}>
        <button type="button" onClick={() => { change([...picked, m.userId]); setQuery(''); }}>{nameOf(m.userId)}</button></li>)}</ul>}
      {!!picked.length && <ul className="twui-kb-member-selected">{picked.map(id => <li key={id}><span>{nameOf(id)}</span>
        <Button size="sm" variant="ghost" icon="close" aria-label={t('kb.manage.remove', { name: nameOf(id) })} onClick={() => change(picked.filter(x => x !== id))} />
      </li>)}</ul>}
    </div>
  </div>;
}

/** A new space, for an administrator of the team. */
export function NewSpace({ base, notify, onMade, onClose }: { base: string; notify: Notify; onMade(id: string): void; onClose(): void }) {
  const t = useT();
  const [name, setName] = useState('');
  const { busy, act } = useAct(notify);
  const make = () => act('make', async () => onMade((await api.team<{ id: string }>('POST', `${base}/spaces`, { body: { name: name.trim() } })).id));
  return <Confirm title={t('kb.manage.newSpace')} description={t('kb.manage.newSpaceNote')} confirmLabel={t('kb.manage.create')} cancelLabel={t('common.cancel')}
    busy={busy === 'make'} confirmDisabled={!name.trim()}
    onConfirm={() => { if (name.trim()) void make(); }} onCancel={onClose}>
    <label className="twui-kb-field"><span className="twui-field-label">{t('kb.manage.newSpaceName')}</span>
      <Input data-autofocus className="twui-kb-create-space-input" value={name} maxLength={80} aria-label={t('kb.manage.newSpaceName')}
        onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !composing(e) && name.trim()) void make(); }} />
      <span className="twui-subtle">{t('kb.manage.spaceNameHint')}</span>
    </label>
  </Confirm>;
}
