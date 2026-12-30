import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
export interface Questions {
    ask(request: {
        agent: Agent;
        questions: object[];
        signal: AbortSignal;
    }): Promise<unknown>;
}
/** Whether `teamwork_task` asks before running these arguments. */
export declare const needsApproval: (input: unknown) => boolean;
declare function preview(teamId: string, input: unknown): Promise<{
    data: unknown;
    en: string;
    zh: string;
    detail: string;
    detailZh?: string;
} | undefined>;
export declare function askSkillApproval(ctx: Context, agent: Agent, teamId: string, input: unknown, signal: AbortSignal): Promise<boolean>;
/** A tool policy can auto-allow a call. Only the foreground member's exact answer approves publication. */
export declare function askChangeApproval(ctx: Context, agent: Agent, teamId: string, show: () => ReturnType<typeof preview>, signal: AbortSignal): Promise<boolean>;
export declare function askNoteMove(ctx: Context, agent: Agent, teamId: string, detail: string, signal: AbortSignal): Promise<boolean>;
export {};
//# sourceMappingURL=skill-approval.d.ts.map