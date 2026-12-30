import { useEffect, useLayoutEffect, useState } from 'react';
import { Button, Confirm, Icon, Input, Portal } from '@dsh-teamwork/ui';
import type { KnowledgeSpace } from '@dsh-teamwork/knowledge-ui/format';
import { DocumentCrumb, SpaceTree } from './Knowledge.js';
import { DocumentEditor, NewInSpace, type EditableDoc, type Notify } from './KnowledgeEdit.js';
import { api, TeamApiError } from './api.js';
import { ActionMenu, ago } from './common.js';
import { useT } from './messages.js';
import { useKnowledge } from './knowledge/load.js';

type PrivateRequest =
  | { action: 'tree' | 'archived' }
  | { action: 'read'; documentId: string; version?: number }
  | { action: 'search'; query: string }
  | { action: 'archive' | 'unarchive'; documentId: string }
  | { action: 'create'; folderId?: string; title: string; text: string }
  | { action: 'new_folder'; folderId?: string; title: string }
  | { action: 'update'; documentId: string; baseVersion: number; text: string; note?: string };

type Hit = { id: string; title: string; snippet?: string; folderPath?: string[] };
type Note = EditableDoc & Hit & { versions: { number: number; note: string; actor: string; createdAt: string }[] };
type Creation = { kind: 'document' | 'folder'; folderId?: string };

// Share the presentation, but never give the team browser, copy or link resolver a private tree.
export function WorkNotes({ team, target, notify, onOpen }: {
  team: string; target: Element | null; notify: Notify; onOpen(open: boolean): void;
}) {
  const t = useT(), kui = useKnowledge();
  const path = `teams/${encodeURIComponent(team)}/knowledge/my-notes`;
  const request = <T,>(body: PrivateRequest) => api.team('POST', path, { body }) as Promise<T>;
  const [space, setSpace] = useState<KnowledgeSpace>();
  const [revision, setRevision] = useState(0);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [archived, setArchived] = useState(false);
  const [making, setMaking] = useState<Creation>();
  const [doc, setDoc] = useState<Note>();
  const [history, setHistory] = useState(false);
  const [compare, setCompare] = useState<Note>();
  const [deleting, setDeleting] = useState(false);
  const [pending, setPending] = useState(false);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [top, setTop] = useState<HTMLElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const open = !!doc;
  useLayoutEffect(() => { onOpen(open); return () => onOpen(false); }, [open, onOpen]);

  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setError('');
    try { await fn(); }
    catch (e) { setError(t(e instanceof TeamApiError && e.status === 409 ? 'notes.stale' : 'notes.failed')); }
    finally { setBusy(false); }
  }
  const read = (documentId: string, version?: number) => request<Note>({ action: 'read', documentId, version });
  const show = (id: string) => run(async () => { setDoc(await read(id)); setHistory(false); setCompare(undefined); });
  const home = () => {
    setDoc(undefined); setCompare(undefined); setHistory(false); setDeleting(false);
    setQuery(''); setArchived(false); setPending(false); setError('');
    setRevision(n => n + 1);
  };
  const term = query.trim();
  useEffect(() => {
    if (open) return;
    let active = true;
    setHits([]); setError('');
    const load = async () => {
      try {
        if (archived || term) {
          const found = archived
            ? (await request<{ documents: Hit[] }>({ action: 'archived' })).documents
            : await request<Hit[]>({ action: 'search', query: term });
          if (active) setHits(found);
        } else {
          const tree = await request<{ spaces: KnowledgeSpace[] }>({ action: 'tree' });
          if (active) setSpace(tree.spaces[0] ?? {
            id: '', name: t('notes.nav'), reading: 'members', canEdit: true, templatesFolderId: '',
            ownerId: '', edits: 'direct', documents: [], folders: [],
          });
        }
      } catch { if (active) setError(t('notes.failed')); }
    };
    const timer = term ? setTimeout(load, 250) : undefined;
    if (!term) void load();
    return () => { active = false; clearTimeout(timer); };
  }, [open, term, archived, team, revision]);
  const alert = error && <p role="alert">{error}</p>;
  const locale = t.locale === 'zh-CN' ? 'zh-CN' : 'en';
  if (doc) {
    const current = doc.versions.find(v => v.number === doc.currentVersion);
    const blocked = pending || busy;
    return <section className="twui-kb-doc" aria-label={doc.title}>
      <header className="twui-kb-doc-head">
        <DocumentCrumb space={t('notes.nav')} back={home} disabled={blocked} folders={doc.folderPath ?? []}
          title={doc.title} version={doc.currentVersion} current={current} />
        <Icon name="lock" size={14} label={t('notes.title')} />
        <div className="twui-kb-doc-actions">
          <span ref={setSlot} className="twui-kb-slot" />
          <Button size="sm" variant="ghost" icon="history" disabled={blocked} aria-pressed={history} title={t('kb.history')} aria-label={t('kb.history')}
            onClick={() => { setHistory(!history); setCompare(undefined); }} />
          <ActionMenu label={t('kb.more')} items={blocked ? [] : [
            { label: t('notes.archive'), icon: 'trash', danger: true, onSelect: () => setDeleting(true) },
          ]} />
        </div>
      </header>
      {alert}
      {deleting && <Confirm title={t('notes.archive')} description={t('notes.confirm')} confirmLabel={t('notes.archive')}
        cancelLabel={t('common.cancel')} busy={busy} onCancel={() => setDeleting(false)}
        onConfirm={() => void run(async () => { await request({ action: 'archive', documentId: doc.id }); home(); })} />}
      {history ? <div className="twui-kb-history">
        <h2 className="twui-kb-title">{t('kb.history')}</h2>
        {compare && kui && <kui.Diff key={compare.version} locale={locale} before={compare.text} after={doc.text}
          beforeLabel={t('kb.versionN', { n: compare.version })} afterLabel={t('kb.versionN', { n: doc.version })} />}
        <ol className="twui-artifact-versions">
          {[...doc.versions].sort((a,b) => b.number - a.number).map(v => <li key={v.number} aria-current={compare?.version === v.number}>
            <span className="twui-artifact-dot" aria-hidden="true" />
            <div>
              <button className="twui-artifact-version" disabled={busy} onClick={() => void run(async () => {
                setCompare(v.number === doc.currentVersion ? undefined : await read(doc.id, v.number));
              })}><strong>{t(v.number === doc.currentVersion ? 'kb.latest' : 'kb.versionN', { n: v.number })}</strong>
                <span className="twui-subtle"> · {ago(t, v.createdAt)}</span></button>
              <div className="twui-subtle">{v.actor === 'agent' && t('kb.agent')} {v.note}</div>
              {compare?.version === v.number && <Button size="sm" icon="restore" disabled={busy} onClick={() => void run(async () => {
                // DSH can update a note, but only the console and app can call the restore action.
                // Keep the same optimistic lock as a normal edit, including when the web page changed it.
                const restored = await request<Note>({ action: 'update', documentId: doc.id,
                  text: compare.text, baseVersion: doc.currentVersion, note: t('kb.manage.restoreVersion', { n: v.number }) });
                setDoc(restored); setCompare(undefined); setHistory(false);
              })}>{t('kb.manage.restoreVersion', { n: v.number })}</Button>}
            </div>
          </li>)}
        </ol>
      </div> : <>
        <div className="twui-kb-top"><div ref={setTop} /></div>
        <div className="twui-kb-doc-body"><div className="twui-kb-main">
          {kui === null && <p role="alert">{t('notes.failed')}</p>}
          {kui && <DocumentEditor key={doc.id} team={team} kui={kui} doc={doc} path={path} proposing={false} inPlace
            statusSlot={slot} topSlot={top} heading={<h2 className="twui-kb-title">{doc.title}</h2>}
            members={[]} documents={[]} resolve={() => null} attachment={() => null} member={() => null} coverImage={() => null}
            onNavigate={() => {}} onAttached={() => {}} notify={notify} onSaved={() => {}}
            onClose={() => { setPending(false); home(); }}
            privateNote={{
              onPending: setPending, read: () => read(doc.id),
              save: async (baseVersion, text, note) => {
                const saved = await request<Note>({ action: 'update', documentId: doc.id, baseVersion, text, note });
                setDoc(saved);
                return saved;
              },
            }} />}
        </div></div>
      </>}
    </section>;
  }

  return <section className="twui-stack" aria-label={t('notes.nav')}>
    <Portal into={target}>
      <Button size="sm" variant="secondary" icon="filePlus" disabled={!space} onClick={() => setMaking({ kind: 'document' })}>{t('kb.manage.newDocument')}</Button>
      <Button size="sm" variant="ghost" icon="folderPlus" disabled={!space} onClick={() => setMaking({ kind: 'folder' })}>{t('kb.manage.newFolder')}</Button>
    </Portal>
    {!archived && <Input type="search" icon="search" value={query} onChange={e => setQuery(e.target.value)}
      placeholder={t('notes.search')} aria-label={t('notes.search')} />}
    {alert}
    <section className="twui-stack twui-kb-space-documents">
      <div className="twui-kb-head">
        <h3 className="twui-kb-h3">{t(archived ? 'notes.archived' : 'kb.documentList')}</h3>
        <ActionMenu icon="slidersHorizontal" label={t('kb.viewOptions')} items={[
          { label: t('kb.documentList'), heading: t('kb.filterBy'), checked: !archived, onSelect: home },
          { label: t('notes.archived'), checked: archived, onSelect: () => { setQuery(''); setArchived(true); } },
        ]} />
      </div>
      {archived || term ? <>
        {!hits.length && !error && <p className="twui-muted">{t('notes.empty')}</p>}
        {hits.map(h => <button key={h.id} disabled={busy} className="twui-kb-row" onClick={() => archived ? void run(async () => {
          await request({ action: 'unarchive', documentId: h.id }); home();
        }) : void show(h.id)}>{archived && t('kb.manage.restore') + ' · '}{[...(h.folderPath ?? []), h.title].join(' / ')}{h.snippet && ' · ' + h.snippet}</button>)}
      </> : space && <>
        {!space.documents.length && <p className="twui-muted">{t('notes.intro')}</p>}
        <SpaceTree space={space} open={show} actions={(folderId, name) =>
          <ActionMenu label={t('kb.folderActions', { name })} items={[
            { label: t('kb.manage.newDocument'), icon: 'filePlus', onSelect: () => setMaking({ kind: 'document', folderId }) },
            { label: t('kb.manage.newFolder'), icon: 'folderPlus', onSelect: () => setMaking({ kind: 'folder', folderId }) },
          ]} />} />
      </>}
    </section>
    {space && making && <NewInSpace {...making} space={space} base={path} notify={notify} onClose={() => setMaking(undefined)}
      createPrivate={async (title, folderId) => (await request<{ id: string }>(making.kind === 'document'
        ? { action: 'create', folderId, title, text: '# ' + title + '\n' }
        : { action: 'new_folder', folderId, title })).id}
      onMade={id => { setMaking(undefined); if (making.kind === 'document') void show(id); else home(); }} />}
  </section>;
}
