/**
 * The richer format's blocks and mentions in the knowledge editor
 * (docs/tech/knowledge.md, "Format"), each still plain text in the file:
 *
 * - **Callouts**, Obsidian's `> [!kind] Title` quotes, `-` or `+` after the
 *   kind to fold one. A remark plugin reads such a quote into a `callout`
 *   node (its title, then its blocks), and a stringify handler writes it back
 *   as the same quote. Typing `[!kind] ` at the start of a quote makes one.
 *   Folding is the reader's: the file's `-` only says how it opens.
 * - **Diagrams**, a `mermaid` code block, drawn under its source while
 *   editing and in its place while reading. Mermaid loads the first time a
 *   diagram is drawn, never with the editor.
 * - **Mentions**, `@[Name](member-id)`, shown as the team names the member
 *   now; typing `@` lists the members (./slash.tsx).
 *
 * Each draws through a node view that reads its words and whether the editor
 * is editable as it draws, so a reader's view and an editor's share one
 * schema.
 */
import type { Ctx } from '@milkdown/kit/ctx';
import { codeBlockSchema } from '@milkdown/kit/preset/commonmark';
import type { Node as ProseNode } from '@milkdown/kit/prose/model';
import type { EditorView, NodeViewConstructor } from '@milkdown/kit/prose/view';
import { type $View } from '@milkdown/kit/utils';
/** What the blocks say to a person: names of kinds and folds, and a diagram that cannot be drawn. */
export interface BlockWords {
    kind: (kind: string) => string;
    kindLabel: string;
    fold: Record<'none' | 'open' | 'closed', string>;
    foldLabel: string;
    toggle: string;
    diagramError: string;
}
interface MdNode {
    type: string;
    value?: string;
    kind?: string;
    fold?: string;
    id?: string;
    name?: string;
    url?: string;
    title?: string | null;
    children?: MdNode[];
}
export declare const remarkCallout: import("@milkdown/kit/utils").$Remark<"remarkCallout", unknown>;
/** The parts of remark-stringify's state a callout is written with. */
interface StringifyState {
    enter: (construct: string) => () => void;
    createTracker: (info: unknown) => {
        move: (value: string) => void;
        shift: (n: number) => void;
        current: () => Record<string, unknown>;
    };
    containerPhrasing: (node: MdNode, info: Record<string, unknown>) => string;
    containerFlow: (node: MdNode, info: Record<string, unknown>) => string;
    indentLines: (value: string, map: (line: string, index: number, blank: boolean) => string) => string;
}
/**
 * Writes a callout back as its quote: `[!kind]` and the fold, the title, then
 * its blocks, a paragraph straight under the title line as Obsidian writes
 * one and any other block after a blank line, so each reads back the same.
 */
export declare function stringifyCallout(node: MdNode, _parent: unknown, state: StringifyState, info: unknown): string;
export declare const calloutTitleNode: import("@milkdown/kit/utils").$Node;
export declare const calloutNode: import("@milkdown/kit/utils").$Node;
/**
 * A callout drawn with its controls: while reading, a toggle on one that
 * folds; while editing, its kind and how it folds, each a choice. A folded
 * one shows its title alone; one with no title shows its kind's name.
 */
export declare function calloutView(words: {
    current: BlockWords;
}): $View<typeof calloutNode, NodeViewConstructor>;
/** Typing `[!kind] ` at the very start of a quote turns the quote into a callout, its title next. */
export declare const calloutInputRule: import("@milkdown/kit/utils").$InputRule;
/** An empty callout of a kind in place of the empty paragraph the cursor is in, its title ready to type; Enter in the title starts its body. */
export declare function insertCallout(view: EditorView, ctx: Ctx, kind?: string): void;
/** The part of Mermaid a diagram is drawn with. */
export interface Mermaid {
    initialize(config: {
        startOnLoad: boolean;
        securityLevel: 'strict';
        theme: 'dark' | 'neutral';
        fontFamily: string;
    }): void;
    render(id: string, text: string): Promise<{
        svg: string;
    }>;
}
/**
 * Sets how the package loads what it draws with only when a document needs it: Mermaid, and the artwork of
 * Teamwork's covers (`coverUrl`, by cover id; the console's `/knowledge-covers/{id}.svg` without one).
 */
export declare function configureKnowledgeUI(options: {
    loadMermaid?: () => Promise<Mermaid>;
    coverUrl?: (id: string) => string;
}): void;
/**
 * Every code block, drawn as commonmark draws one, and a `mermaid` one with
 * its diagram: under the source while editing, redrawn a moment after the
 * source changes, and in place of it while reading.
 */
export declare function codeBlockView(words: {
    current: BlockWords;
}): $View<typeof codeBlockSchema.node, NodeViewConstructor>;
export declare const remarkMention: import("@milkdown/kit/utils").$Remark<"remarkMention", unknown>;
/** Writes a mention back as `@[Name](id)`. */
export declare function stringifyMention(node: MdNode): string;
export declare const mentionNode: import("@milkdown/kit/utils").$Node;
/** Who a mention is to the reader: the team's name and handle for them now, or null for someone no longer in it; and whether it is the reader. */
export type MemberResolver = (id: string) => {
    name: string;
    handle: string;
    me: boolean;
} | null;
/** Mentions drawn as the team names each member now, the reader's own marked. */
export declare function mentionView(members: {
    current: MemberResolver;
}): $View<import("@milkdown/kit/utils").$Node, (node: ProseNode) => {
    dom: HTMLSpanElement;
    ignoreMutation: () => true;
}>;
export {};
