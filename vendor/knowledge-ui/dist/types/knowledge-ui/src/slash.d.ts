/**
 * The knowledge editor's menus (docs/tech/knowledge.md, "Format"): typing
 * `/` at the start of an empty line lists the blocks a document can hold,
 * narrowed as more is typed, by the English word or the reader's; typing `@`
 * after a space lists the team's members to mention. Arrow keys move, Enter
 * or Tab inserts, Escape leaves what was typed. The choice replaces the `/`
 * or `@` and what follows it.
 */
import type { Ctx } from '@milkdown/kit/ctx';
import type { EditorView } from '@milkdown/kit/prose/view';
/** Where a menu is open: the `/`, `@` or `[[` and what follows it, and where to draw it. */
export interface SlashOpen {
    kind: 'block' | 'mention' | 'link';
    from: number;
    to: number;
    query: string;
    left: number;
    top: number;
}
declare const ITEMS: readonly [{
    readonly id: "heading1";
    readonly words: "heading h1 title";
}, {
    readonly id: "heading2";
    readonly words: "heading h2 subtitle";
}, {
    readonly id: "heading3";
    readonly words: "heading h3";
}, {
    readonly id: "bulletList";
    readonly words: "bullet list unordered ul";
}, {
    readonly id: "orderedList";
    readonly words: "numbered ordered list ol";
}, {
    readonly id: "taskList";
    readonly words: "task todo checkbox list";
}, {
    readonly id: "quote";
    readonly words: "quote blockquote";
}, {
    readonly id: "callout";
    readonly words: "callout note warning tip admonition";
}, {
    readonly id: "codeBlock";
    readonly words: "code block snippet";
}, {
    readonly id: "diagram";
    readonly words: "diagram mermaid chart flowchart";
}, {
    readonly id: "table";
    readonly words: "table grid";
}, {
    readonly id: "divider";
    readonly words: "divider rule hr line";
}, {
    readonly id: "attach";
    readonly words: "image file attachment upload picture";
}, {
    readonly id: "artifact";
    readonly words: "artifact embed report page dashboard";
}];
export type SlashItemId = (typeof ITEMS)[number]['id'];
/** The menu's state as the editor's plugin finds it on every change, or null when closed. */
export declare function findSlash(view: EditorView): SlashOpen | null;
/** A member as a mention names them. */
export interface Mentionable {
    id: string;
    name: string;
    detail?: string;
}
/** Puts a mention of a member where the `@` and its query were, and a space after it. */
export declare function insertMention(ctx: Ctx, open: SlashOpen, member: Mentionable): void;
/** The members a query keeps, by name, at most eight. */
export declare function mentionItems(query: string, members: Mentionable[]): Mentionable[];
/** A document a `[[` may link to: its id, title and where it is (its space and folder). */
export interface Linkable {
    id: string;
    title: string;
    detail: string;
}
/** The documents a `[[` query keeps, by title, those starting with it first, at most eight. */
export declare function linkItems(query: string, documents: Linkable[]): Linkable[];
/** A `[[Title#…` query's two parts: the title it names and what follows the `#`, or null before a `#` is typed. */
export declare function headingQuery(query: string): {
    title: string;
    heading: string;
} | null;
/** The plugin that reports the menu's state and gives its keys to `keys` first. */
export declare function slashPlugin(report: (open: SlashOpen | null) => void, keys: {
    current: (event: KeyboardEvent) => boolean;
}): import("@milkdown/kit/utils").$Prose;
/** What a block can be turned into, from the `/` menu, the format bar or a block's handle. */
export type Turn = 'paragraph' | 'heading1' | 'heading2' | 'heading3' | 'bulletList' | 'orderedList' | 'taskList' | 'quote' | 'codeBlock';
/** Turns the block holding the cursor into another kind, as Notion's "Turn into" does. */
export declare function turnInto(ctx: Ctx, kind: Turn): void;
/** Runs an item where the menu was open, the `/` and its query first removed. */
export declare function runSlash(ctx: Ctx, open: SlashOpen, id: SlashItemId, attach?: () => void, artifact?: () => void): void;
/** The items a query keeps, by either language, in their order; files and artifacts only where the page can choose one. */
export declare function slashItems(query: string, name: (id: SlashItemId) => string, can: {
    attach: boolean;
    artifact: boolean;
}): SlashItemId[];
/** A menu, drawn where the `/` or `@` is. */
export declare function SlashMenu({ label, empty, items, active, top, left, onPick, onHover }: {
    label: string;
    empty: string;
    items: {
        key: string;
        label: string;
        detail?: string;
    }[];
    active: number;
    top: number;
    left: number;
    onPick: (index: number) => void;
    onHover: (index: number) => void;
}): import("react").JSX.Element;
export {};
