/**
 * Comments in the knowledge editor (docs/tech/knowledge.md, "Comments"): a
 * thread quotes words of a version, and the editor marks the first place in
 * the text it shows that holds those words, within one paragraph, heading or
 * cell. A thread whose words are no longer there is still listed beside the
 * text, as about words this version no longer holds. Comments are never in
 * the text: the marks are decorations, and saving writes none of them.
 */
import type { Node as ProseNode } from '@milkdown/kit/prose/model';
import { type EditorView } from '@milkdown/kit/prose/view';
/** A thread the editor marks: its id and the words it quotes. */
export interface CommentMark {
    id: string;
    quote: string;
}
/** Where a quote first is in a document, within one textblock, as positions; text inside a link or a mention is not counted. */
export declare function findQuote(doc: ProseNode, quote: string): {
    from: number;
    to: number;
} | null;
/**
 * The plugin that marks each thread's quote, the active one apart, and
 * reports which threads it placed. `marks` is read whenever the document
 * changes or `refreshComments` is dispatched.
 */
export declare function commentsPlugin(marks: {
    current: {
        comments: CommentMark[];
        active: string;
    };
}, placed: {
    current?: (ids: string[]) => void;
}): import("@milkdown/kit/utils").$Prose;
/** A transaction that marks the threads again, as `marks` now holds them. */
export declare function refreshComments(view: EditorView): void;
/** Words selected in a read-only document, to open a thread on: within one block, with the heading above them. */
export interface Quote {
    quote: string;
    anchor: string;
    top: number;
    left: number;
}
/** The selection inside `root` as a quote, or null when there is none to comment on. */
export declare function selectedQuote(root: HTMLElement): Quote | null;
