import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
/** Whether `teamwork_task` asks before running these arguments. */
export declare const needsApproval: (input: unknown) => boolean;
export declare function askSkillApproval(ctx: Context, agent: Agent, teamId: string, input: unknown, signal: AbortSignal): Promise<boolean>;
//# sourceMappingURL=skill-approval.d.ts.map