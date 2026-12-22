import { type EditorView } from '@milkdown/kit/prose/view';
export interface Passage {
    quote: string;
    anchor: string;
}
export interface Quote extends Passage {
    top: number;
    left: number;
}
export declare function passagePlugin(body: string, focus: {
    current: {
        passage?: Passage;
        sourceOffset: number;
    };
}, placed: {
    current?: (found: boolean) => void;
}): import("@milkdown/kit/utils").$Prose;
export declare function refreshPassage(view: EditorView): void;
export declare function selectedQuote(view: EditorView, body: string, offset: number): Quote | null;
