/**
 * The knowledge editor's chunk (`lib/web/client.knowledge.js`): the platform's own editor and comparison
 * (@dsh-teamwork/knowledge-ui, vendor/knowledge-ui), with Milkdown, loaded only when the panel first shows a document,
 * so the panel itself starts without them. Its stylesheet, every rule under `.kui` and mapped to DSH's tokens, goes in
 * the page once, with the chunk; Mermaid is a chunk of its own again (`client.mermaid.js`), loaded by the first
 * diagram through what `setup` is handed.
 */
/// <reference path="./css.d.ts" />
import { configureKnowledgeUI, KnowledgeDiff, KnowledgeEditor, KnowledgeUIProvider, type AttachmentResolver, type MemberResolver, type Mermaid, type WikiResolver } from '@dsh-teamwork/knowledge-ui';
import css from '@dsh-teamwork/knowledge-ui/style.css';
import type { ReactNode } from 'react';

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

/** Two texts of a document, line by line. */
export function Diff({ locale, ...props }: { locale: Locale; before: string; after: string; beforeLabel: string; afterLabel: string }) {
  return <Scope locale={locale}><KnowledgeDiff {...props} /></Scope>;
}
