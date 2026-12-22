/**
 * The difference between two texts of a document, line by line, for comparing
 * versions, deciding a proposal and reapplying a stale save. The web console
 * (`apps/web/src/components/knowledge-diff.tsx`) and the closed phone app draw
 * it. Long runs of unchanged lines fold
 * away, leaving a few lines of context around each change. `diffInline` reads
 * the same change as a reader would, in the text: a line both sides have
 * changed shows the words that went and came, and every other line is kept,
 * added or removed whole.
 */
export interface DiffLine {
    kind: 'same' | 'added' | 'removed';
    text: string;
    /** The line's number in the old text, for a line that is in it. */
    before?: number;
    /** The line's number in the new text, for a line that is in it. */
    after?: number;
}
/** A run of unchanged lines folded away. */
export interface DiffGap {
    kind: 'gap';
    lines: number;
}
export type DiffRow = DiffLine | DiffGap;
/**
 * Every line of both texts in order, each marked kept, added or removed. Lines are compared without their newline, so
 * a last line that has none is the same as that line followed by more.
 */
export declare function diffText(before: string, after: string): DiffLine[];
/**
 * The lines to show: every change with `context` unchanged lines on each side,
 * and each longer unchanged run folded into a gap. No change at all is an
 * empty list.
 */
export declare function foldDiff(all: DiffLine[], context?: number): DiffRow[];
/** How many lines a change adds and removes, for a one-line summary. */
export declare function diffStats(all: DiffLine[]): {
    added: number;
    removed: number;
};
/** A piece of a changed line: words both sides share, or words only one has. */
export interface InlinePart {
    kind: 'same' | 'added' | 'removed';
    text: string;
}
/** One line as the text reads: unchanged, added or removed whole, or changed in parts. */
export type InlineLine = {
    kind: 'same' | 'added' | 'removed';
    text: string;
} | {
    kind: 'changed';
    parts: InlinePart[];
};
export type InlineRow = InlineLine | DiffGap;
/** A line both sides changed, word by word; neighbouring pieces of one kind are joined. */
export declare function diffWords(before: string, after: string): InlinePart[];
/**
 * Both texts as one, line by line: within each run of changed lines, the
 * removed and added lines pair up in order and each pair is diffed word by
 * word; what is left over is removed or added whole. Unchanged runs longer
 * than `context` lines on each side of a change fold into a gap, and no change
 * at all is an empty list.
 */
export declare function diffInline(before: string, after: string, context?: number): InlineRow[];
