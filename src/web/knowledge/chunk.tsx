/**
 * The knowledge editor's chunk (`lib/web/client.knowledge.js`): the platform's own editor and comparison
 * (@dsh-teamwork/knowledge-ui, vendor/knowledge-ui), with Milkdown, loaded only when the panel first shows a document,
 * so the panel itself starts without them. Its stylesheet, every rule under `.kui` and mapped to DSH's tokens, goes in
 * the page once, with the chunk; Mermaid is a chunk of its own again (`client.mermaid.js`), loaded by the first
 * diagram through what `setup` is handed.
 */
/// <reference path="./css.d.ts" />
import {
  configureKnowledgeUI, KnowledgeDiff, KnowledgeEditor, KnowledgeUIProvider,
  type AttachmentResolver, type KnowledgeEditorHandle, type Linkable, type MemberResolver, type Mentionable, type Mermaid, type Quote, type WikiResolver,
} from '@dsh-teamwork/knowledge-ui';
import css from '@dsh-teamwork/knowledge-ui/style.css';
import { forwardRef, type ReactNode } from 'react';

export type { KnowledgeEditorHandle as EditorHandle, Quote };

const STYLE_ID = 'teamwork-knowledge-ui';
if (!document.getElementById(STYLE_ID)) {
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = css;
  document.head.append(style);
}

/** Hands the chunk how it loads Mermaid, which only the panel's own module can ask DSH for. */
export function setup(options: { loadMermaid(): Promise<Mermaid> }) {
  configureKnowledgeUI({ loadMermaid: options.loadMermaid });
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
}

/** A document's text, editable as in the console: `markdown()` on the handle is the body to save. */
export const Editor = forwardRef<KnowledgeEditorHandle, EditorProps>(function Editor({ locale, ...props }, ref) {
  return <Scope locale={locale}><KnowledgeEditor ref={ref} readOnly={false} {...props} /></Scope>;
});

/** Two texts of a document, line by line. */
export function Diff({ locale, ...props }: { locale: Locale; before: string; after: string; beforeLabel: string; afterLabel: string }) {
  return <Scope locale={locale}><KnowledgeDiff {...props} /></Scope>;
}
