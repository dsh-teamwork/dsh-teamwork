import { SessionLogOffset } from '@deepseek-ai/dsh-session';
type Event = {
    type: string;
    data?: unknown;
};
export interface SessionLog {
    readonly seq: number;
    readEvents?(from: SessionLogOffset, end: SessionLogOffset): Promise<readonly Event[]>;
    snapshotEvents?(from: SessionLogOffset, end: SessionLogOffset): readonly Event[];
}
/** A live session owns its index. Read only the appended range, sharing concurrent reads. */
export declare function indexSessions<T>(init: () => T, apply: (state: T, event: Event) => void): (session: SessionLog) => Promise<T>;
export declare function userRequestId(source: unknown): string | undefined;
export declare const sessionIndex: (session: SessionLog) => Promise<{
    requests: Set<string>;
    artifacts: Set<string>;
    unnamed: number;
    proposals: number;
}>;
export declare function sessionProduced(session: SessionLog): Promise<{
    artifacts: number;
    proposals: number;
}>;
export {};
//# sourceMappingURL=session-index.d.ts.map