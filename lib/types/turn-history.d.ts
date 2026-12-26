type ReadPage = (beforeSeq: number, maxMessages: number) => Promise<unknown>;
type Wire = {
    type: 'event';
    event: {
        seq: number;
        type: string;
    };
};
/** Use only native wire pages. If a clipped page misses the anchor, narrow its right side. */
declare function window(readPage: ReadPage, sessionId: string, anchorSeq: number, before: number, after: number, signal?: AbortSignal): Promise<{
    anchorSeq: number;
    firstSeq: number;
    lastSeq: number;
    hasEarlier: boolean;
    hasLater: boolean;
    records: Wire[];
}>;
export declare function createTurnHistory(): {
    index: (query: unknown, sessionId: string, startTurn: number, limit: number, signal?: AbortSignal) => Promise<{
        totalTurns: number;
        latestSeq: number;
        items: {
            prompt: string;
            response: string;
            turn: number;
            startSeq: number;
            promptSeq: number;
            endSeq?: number;
            timestamp?: number;
        }[];
    }>;
    window: typeof window;
};
export {};
//# sourceMappingURL=turn-history.d.ts.map