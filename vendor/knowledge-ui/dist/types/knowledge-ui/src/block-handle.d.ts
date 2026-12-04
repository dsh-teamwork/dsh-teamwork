/**
 * The handle beside the block under the pointer while editing, as Notion's: `+` opens a new line below with the `/`
 * menu, and `⋮⋮` drags the block (Milkdown's block plugin moves it) or, clicked, opens what to do with it: turn it
 * into another kind, duplicate it, delete it, or copy a link to a heading.
 */
import type { Ctx } from '@milkdown/kit/ctx';
import type { BlockProvider } from '@milkdown/kit/plugin/block';
export declare function BlockHandle({ provider, run, onCopyLink }: {
    provider: {
        current: BlockProvider | null;
    };
    run: (edit: (ctx: Ctx) => void) => void;
    /** Copies a link to the heading of this id. */
    onCopyLink: (id: string) => void;
}): import("react").JSX.Element;
