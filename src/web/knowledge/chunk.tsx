/**
 * The knowledge editor's chunk (`lib/web/client.knowledge.js`): the platform's own editor and comparison
 * (@dsh-teamwork/knowledge-ui, vendor/knowledge-ui), with Milkdown, loaded only when the panel first shows a document,
 * so the panel itself starts without them. Its stylesheet, every rule under `.kui` and mapped to DSH's tokens, goes in
 * the page once, with the chunk; Mermaid is a chunk of its own again (`client.mermaid.js`), loaded by the first
 * diagram through what `setup` is handed.
 */
/// <reference path="./css.d.ts" />
import {
  configureKnowledgeUI, coverLook, KnowledgeDiff, KnowledgeInlineDiff, KnowledgeEditor, KnowledgeTable, KnowledgeUIProvider, NO_PROPERTIES, Outline as KnowledgeOutline, PageIcon, PageTop,
  PropertiesForm, PropertiesRow, headingsOf, readProperties, SpaceStarter, splitFrontMatter, writeProperties,
  type AttachmentResolver, type Member, type StarterDocument, type TableRow, type KnowledgeEditorHandle, type Linkable, type MemberResolver, type Mentionable, type Mermaid, type Quote, type WikiResolver,
} from '@dsh-teamwork/knowledge-ui';
import css from '@dsh-teamwork/knowledge-ui/style.css';
import { forwardRef, useMemo, type ReactNode } from 'react';

export type { KnowledgeEditorHandle as EditorHandle, Quote };

const STYLE_ID = 'teamwork-knowledge-ui';
if (!document.getElementById(STYLE_ID)) {
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = css;
  document.head.append(style);
}

/**
 * Hands the chunk how it loads Mermaid, which only the panel's own module can ask DSH for, and where Teamwork's covers
 * are drawn from: the platform serves them beside its console.
 */
export function setup(options: { loadMermaid(): Promise<Mermaid>; coverUrl?(id: string): string }) {
  configureKnowledgeUI({ loadMermaid: options.loadMermaid, coverUrl: options.coverUrl });
}

export type Locale = 'en' | 'zh-CN';

function Scope({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <KnowledgeUIProvider locale={locale}><div className="kui teamwork-kui">{children}</div></KnowledgeUIProvider>;
}

export interface ReaderProps {
  locale: Locale;
  /** The document's body, front matter split off. */
  body: string;
  resolve: WikiResolver;
  attachment: AttachmentResolver;
  member?: MemberResolver;
  onNavigate(href: string): void;
  label?: string;
}

/** A document's text, read-only, drawn as the console draws it. */
export function Reader({ locale, ...props }: ReaderProps) {
  return <Scope locale={locale}><KnowledgeEditor readOnly {...props} /></Scope>;
}

export interface CommentMark { id: string; quote: string }

export interface ReaderWithCommentsProps extends ReaderProps {
  /** The threads to mark, and the one open beside the text. */
  comments?: CommentMark[];
  activeComment?: string;
  onCommentClick?(id: string): void;
  /** Words selected, to comment on, or null once none are. */
  onQuote?(quote: Quote | null): void;
}

/** A document's text, read-only, with its comment threads marked and words to comment on picked out. */
export function CommentedReader({ locale, ...props }: ReaderWithCommentsProps) {
  return <Scope locale={locale}><KnowledgeEditor readOnly {...props} /></Scope>;
}

export interface EditorProps extends ReaderProps {
  /** The body as it would save with no edit, once the editor has it. */
  onReady?(normalised: string): void;
  onChange?(): void;
  /** Files pasted or dropped, and the block menu's Attach; the cursor is already where they go. */
  onFiles?(files: File[], pasted: boolean): void;
  onAttach?(): void;
  /** Who `@` may mention, and what `[[` may link to. */
  members?: Mentionable[];
  documents?: Linkable[];
  /** Comment on the selected words from the format bar. */
  onComment?(quote: Quote): void;
  /** The block handle's copy of a link to a heading, by its id. */
  onCopyHeading?(id: string): void;
}

/** A document's text, editable as in the console: `markdown()` on the handle is the body to save. */
export const Editor = forwardRef<KnowledgeEditorHandle, EditorProps>(function Editor({ locale, ...props }, ref) {
  return <Scope locale={locale}><KnowledgeEditor ref={ref} readOnly={false} {...props} /></Scope>;
});

/** Two texts of a document as one text, what was taken out struck through and what was put in marked. */
export function InlineDiff({ locale, ...props }: { locale: Locale; before: string; after: string }) {
  return <Scope locale={locale}><KnowledgeInlineDiff {...props} /></Scope>;
}

/** Two texts of a document, line by line. */
export function Diff({ locale, ...props }: { locale: Locale; before: string; after: string; beforeLabel: string; afterLabel: string }) {
  return <Scope locale={locale}><KnowledgeDiff {...props} /></Scope>;
}

/** A document's properties as its front matter gives them, or none when it gives none the console reads. */
function propertiesOf(text: string) {
  return readProperties(splitFrontMatter(text).frontMatter) ?? NO_PROPERTIES;
}

/**
 * The top of a document's page as the console draws it for a reader: its cover across the page, its icon beside the
 * title (`children`), and the properties under them. The page's column is a width container, which the cover spans.
 */
export function Top({ locale, text, coverImage, members, children }: {
  locale: Locale; text: string; coverImage(name: string): string | null; members: readonly Member[]; children: ReactNode;
}) {
  const properties = propertiesOf(text);
  const none = () => {};
  return <Scope locale={locale}>
    <PageTop icon={properties.icon} editable={false} look={coverLook(properties.cover, coverImage)} onIcon={none} cover={properties.cover} onCover={none}
      onUpload={none} uploading={false}>{children}</PageTop>
    <PropertiesRow members={members} properties={properties} />
  </Scope>;
}

/**
 * The same top while the document is edited, as the console's: an icon and a cover to add, change or remove, the
 * properties a row of chips; each change is the front matter the next save carries. Front matter that is not a list
 * of properties is left as written.
 */
export function EditTop({ locale, frontMatter, coverImage, members, uploading, onChange, onUpload, children }: {
  locale: Locale; frontMatter: string; coverImage(name: string): string | null; members: readonly Member[]; uploading: boolean;
  onChange(frontMatter: string): void; onUpload(file: File): void; children: ReactNode;
}) {
  const properties = readProperties(frontMatter);
  const now = properties ?? NO_PROPERTIES;
  const set = (patch: Partial<typeof now>) => { if (properties) onChange(writeProperties(frontMatter, { ...now, ...patch })); };
  return <Scope locale={locale}>
    <PageTop icon={now.icon} editable={!!properties} look={coverLook(now.cover, coverImage)} onIcon={icon => set({ icon })} cover={now.cover}
      onCover={cover => set({ cover })} onUpload={onUpload} uploading={uploading}>{children}</PageTop>
    <PropertiesForm members={members} properties={properties} onChange={next => onChange(writeProperties(frontMatter, next))} />
  </Scope>;
}

/** Front matter with `cover` an image the document now holds, or null when it is not a list of properties. */
export function withCover(frontMatter: string, name: string): string | null {
  const properties = readProperties(frontMatter);
  return properties ? writeProperties(frontMatter, { ...properties, cover: name }) : null;
}

/** A page's icon in a list: Teamwork's drawn, an emoji as written, else `fallback`. */
export function Glyph({ icon, fallback }: { icon: string; fallback: ReactNode }) {
  return <span className="kui teamwork-kui-glyph"><PageIcon icon={icon} small fallback={fallback} /></span>;
}

/** Whether a body has headings enough for an outline: two or more. */
export const hasOutline = (body: string) => headingsOf(body).length > 1;

/** The body's headings, the one being read marked as the panel scrolls (`scroller`); nothing for fewer than two. */
export function Outline({ locale, body, scroller }: { locale: Locale; body: string; scroller: HTMLElement | null }) {
  const headings = useMemo(() => headingsOf(body), [body]);
  if (headings.length < 2) return null;
  return <Scope locale={locale}><KnowledgeOutline headings={headings} scroller={scroller} offset={72} hash={false} /></Scope>;
}

/** A folder as a table, its titles opening their documents in the panel. */
export function Table({ locale, heading, rows, members, error, onOpen }: {
  locale: Locale; heading: string; rows: readonly TableRow[] | undefined; members: readonly Member[]; error?: ReactNode; onOpen(id: string): void;
}) {
  return <Scope locale={locale}>
    <KnowledgeTable heading={heading} rows={rows} members={members} error={error}
      link={(id, children, className) => <button type="button" className={`${className} teamwork-kui-link`} onClick={() => onOpen(id)}>{children}</button>} />
  </Scope>;
}

export type { TableRow };

/** An empty space's start, for its editors: a shape for the first document, with a guide to the space beside it. */
export function Starter({ locale, space, busy, onStart }: { locale: Locale; space: string; busy: boolean; onStart(documents: StarterDocument[]): void }) {
  return <Scope locale={locale}><SpaceStarter space={space} busy={busy} onStart={onStart} /></Scope>;
}
