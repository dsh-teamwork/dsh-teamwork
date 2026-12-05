/**
 * An empty space's start, for its editors (docs/tech/knowledge.md, "The console"): one of a few shapes for the first
 * document, written with a guide to the space beside it, or a blank one. The words are the package's, in the reader's
 * language, and once saved they are ordinary documents anyone may change or delete. The host makes the documents and
 * opens the first.
 */
export declare const STARTERS: readonly ["faq", "handbook", "decision", "checklist"];
export type Starter = (typeof STARTERS)[number] | 'blank';
/** A document a start writes: its title and its text. */
export interface StarterDocument {
    title: string;
    text: string;
}
/** The documents a start writes, in order: the guide to the space, then the first document, which the host opens. */
export declare function useStarterDocuments(): (starter: Starter, space: string) => [StarterDocument, StarterDocument];
export declare function SpaceStarter({ space, busy, onStart }: {
    /** The space's name, which the guide names. */
    space: string;
    busy: boolean;
    onStart: (documents: [StarterDocument, StarterDocument]) => void;
}): import("react").JSX.Element;
