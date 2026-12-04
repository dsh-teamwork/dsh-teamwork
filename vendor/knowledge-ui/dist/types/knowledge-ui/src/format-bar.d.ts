/**
 * The bar over selected words while editing a knowledge document, as Notion's and Feishu's: what the selected block is
 * (and what to turn it into), bold, italic, strikethrough, code, a link, and a comment on the words. It writes only what
 * Markdown holds, so every format survives the save and reaches agents. `formatPlugin` reports the selection and the
 * formats on it; Ctrl+K opens the link field.
 */
import type { Ctx } from '@milkdown/kit/ctx';
import type { EditorView } from '@milkdown/kit/prose/view';
import { type Turn } from './slash';
/** The inline formats the bar toggles: the schema's mark names. */
type Mark = 'strong' | 'emphasis' | 'strike_through' | 'inlineCode' | 'link';
export interface FormatOpen {
    /** Where the selection starts and its line's top and bottom, in the window's coordinates. */
    left: number;
    top: number;
    bottom: number;
    marks: Mark[];
    /** The selected block's kind, or null for one the bar does not turn (a table cell, a callout's title). */
    block: Turn | null;
    /** The link the selection is in, if it is in one. */
    href: string;
}
/** The bar for the selection, or null: nothing selected, a whole node selected, or words inside code. */
export declare function findFormat(view: EditorView): FormatOpen | null;
/** Reports the bar for every selection, and asks for the link field on Ctrl+K over selected words. */
export declare function formatPlugin(report: (open: FormatOpen | null) => void, askLink: () => void): import("@milkdown/kit/utils").$Prose;
export declare function FormatBar({ open, run, linking, onLinking, onComment }: {
    open: FormatOpen;
    /** Runs an edit on the editor. */
    run: (edit: (ctx: Ctx) => void) => void;
    /** Whether the link field is showing, rather than the buttons. */
    linking: boolean;
    onLinking: (linking: boolean) => void;
    /** Comments on the selected words; unset where the page takes no comments. */
    onComment?: () => void;
}): import("react").JSX.Element;
export {};
