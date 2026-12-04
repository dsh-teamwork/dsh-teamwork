/**
 * A document's headings beside its text, each jumping to its place, and the one being read marked as the reader
 * scrolls: the last heading above `offset` pixels from the top of the window (or of `scroller`, a host whose page
 * scrolls in a box of its own), under a pinned header.
 */
export interface OutlineHeading {
    level: number;
    text: string;
    id: string;
}
/**
 * A document's headings to the third level, outside fenced code, with the anchors the editor gives them: the slug of
 * the heading as it reads, so links, `[[wiki]]` links and emphasis marks give their words only.
 */
export declare function headingsOf(body: string): OutlineHeading[];
export declare function Outline({ headings, offset, scroller, hash, className }: {
    headings: readonly OutlineHeading[];
    /** How far below the top of the view a heading counts as read: the height of what is pinned there. */
    offset?: number;
    /** The box the page scrolls in, when it is not the window. */
    scroller?: HTMLElement | null;
    /** Whether a jump writes the heading into the window's address (`#id`), for a host whose address is its own. */
    hash?: boolean;
    /** Places the outline in the host's layout. */
    className?: string;
}): import("react").JSX.Element;
