/**
 * The knowledge editor (docs/tech/knowledge.md, "Format" and "Rendering"):
 * Milkdown with its commonmark and gfm presets, which keeps Markdown as its
 * model, read-only to show a document and editable to change it. It reads and
 * writes Markdown and nothing else: front matter is split off before it opens
 * a document (`@dsh-teamwork/shared/knowledge-format`), and `[[links]]` are an inline node of
 * their own, parsed by a remark plugin and written back exactly as typed.
 * `![[name.png]]` embeds an attachment's image and `[[name.pdf]]` links its
 * file (`@dsh-teamwork/shared/knowledge-format` tells them from a document link by the
 * extension); both are the same node with an `embed` flag, so each is written
 * back exactly as typed. A file pasted or dropped while editing goes to the
 * page, which uploads it and inserts its link at the cursor. Lists are
 * written with `-`, as most hand-written Markdown is. Callouts, diagrams and
 * mentions are ./blocks.ts; typing `/` on an empty line
 * opens the block menu and `@` the members (./slash.tsx).
 * `![[artifact:{id}]]` embeds an artifact's card. While reading, comments
 * mark the words they quote (./comments.ts), and words
 * selected are offered to comment on. Milkdown loads with the knowledge page
 * only, never in the console's main bundle.
 */
import { type MemberResolver } from './blocks';
import { type CommentMark, type Quote } from './comments';
import { type Linkable, type Mentionable } from './slash';
/** Where a `[[link]]` goes: a console path, or null for a title no document has (a broken link). */
export type WikiResolver = (raw: string) => string | null;
/** A file the document holds, as a link draws it, or null when none has that name (a broken embed or link). */
export type AttachmentResolver = (name: string) => {
    href: string;
    /** Shown by the browser (an image or a PDF), rather than downloaded. */
    inline: boolean;
    /** Its size, worded for the reader. */
    size: string;
} | null;
/** An artifact a document embeds, `![[artifact:{id}]]`, as its card shows it: where it opens, its title, and a line under it, all worded by the page. */
/** An artifact a document embeds, as the page knows it; `view` is a view address of its current version, once minted, for a preview. */
export type ArtifactResolver = (id: string) => {
    href: string;
    title: string;
    note: string;
    missing: boolean;
    view?: string;
};
export interface KnowledgeEditorHandle {
    /** The body as Markdown, as it would be saved now. */
    markdown(): string;
    /** Puts `[[target]]`, or `![[target]]` for an embed, at the cursor. */
    insert(target: string, embed: boolean): void;
    /** Draws every link again, as the resolvers now answer. */
    redraw(): void;
}
export declare const KnowledgeEditor: import("react").ForwardRefExoticComponent<{
    /** The document's body, front matter split off. */
    body: string;
    readOnly: boolean;
    resolve: WikiResolver;
    attachment: AttachmentResolver;
    /** Opens a console path a link points to, so the page changes without a reload. */
    onNavigate: (href: string) => void;
    /** Called once the editor has the body, with the body as it would save with no edit: its normalisation. */
    onReady?: (normalised: string) => void;
    /** Every `[[…]]` target the text holds, as it opens and whenever it changes. */
    onLinks?: (targets: string[]) => void;
    /** Files pasted or dropped while editing; the cursor is already where they go. */
    onFiles?: (files: File[], pasted: boolean) => void;
    /** Asks for files to attach where the cursor is, from the block menu; without it the menu offers none. */
    onAttach?: () => void;
    /** What an embedded artifact's card shows; without it, every one is a card that opens nothing. */
    artifact?: ArtifactResolver;
    /** Asks for an artifact to embed where the cursor is; without it the block menu offers none. */
    onArtifact?: () => void;
    /** The members `@` offers to mention, and who a mention is now. */
    members?: Mentionable[];
    member?: MemberResolver;
    /** The threads to mark while reading, and the one open beside the text. */
    comments?: CommentMark[];
    activeComment?: string;
    /** Which threads' words this text holds, as it opens and whenever that changes. */
    onCommentsPlaced?: (ids: string[]) => void;
    /** A marked thread was clicked. */
    onCommentClick?: (id: string) => void;
    /** Words selected while reading, to comment on, or null once none are. */
    onQuote?: (quote: Quote | null) => void;
    /** Editing, the documents a `[[` may link to, and a document's headings by its title (empty for this one). */
    documents?: Linkable[];
    headings?: (title: string) => Promise<string[]>;
    /** Editing, a pasted address of a document or artifact in the console, as the link to put in its place; null to paste as is. */
    linkFor?: (address: string) => {
        target: string;
        embed: boolean;
    } | null;
    /** Editing, the block handle's copy of a link to a heading, by its id. */
    onCopyHeading?: (id: string) => void;
    /** Editing, comment on the selected words from the format bar; unset, the bar offers no comment. */
    onComment?: (quote: Quote) => void;
    /** Editing, the text changed (each keystroke, paste or command). */
    onChange?: () => void;
    className?: string;
    label?: string;
} & import("react").RefAttributes<KnowledgeEditorHandle>>;
