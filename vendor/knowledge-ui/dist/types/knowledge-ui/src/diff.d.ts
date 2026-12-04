/**
 * Two texts of a knowledge document (`@dsh-teamwork/shared/knowledge-diff`
 * decides what changed), drawn two ways. `KnowledgeDiff` goes line by line:
 * removed lines struck on a destructive tint, added ones on a success tint,
 * each numbered on its own side. `KnowledgeInlineDiff` reads as the text: the
 * words a line lost struck through and those it gained underlined, in place,
 * with a bar beside each changed line. Both fold the unchanged runs between
 * changes into one line saying how many are hidden.
 */
export declare function KnowledgeDiff({ before, after, beforeLabel, afterLabel }: {
    before: string;
    after: string;
    beforeLabel: string;
    afterLabel: string;
}): import("react").JSX.Element;
export declare function KnowledgeInlineDiff({ before, after }: {
    before: string;
    after: string;
}): import("react").JSX.Element;
