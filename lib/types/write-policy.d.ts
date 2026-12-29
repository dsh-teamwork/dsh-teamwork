import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
type Kind = 'data' | 'page' | 'document' | 'space' | 'private' | 'rename';
/** Only a complete instruction with an exact destination. Never search a whole message for a verb and an unrelated ID. */
export declare function targets(text: string, kind: Kind, id: string, team: string): boolean;
export type Origin = {
    kind: 'member' | 'task' | 'unknown';
    text: string;
    scheduled: boolean;
};
/** A reminder's saved delivery, not the model-visible envelope or a tool result, supplies authority. */
export declare function originOf(ctx: Context, agent?: Agent): Promise<Origin>;
/** Keep ordinary write requests distinct from drafts, read-only questions and unrelated tool results. */
export declare function memberWrite(origin: Origin, kind: Kind, id: string, name?: string): boolean;
export declare function fileNamed(text: string, path: string): boolean;
export declare function destructive(before: string, after: string): boolean;
export {};
//# sourceMappingURL=write-policy.d.ts.map