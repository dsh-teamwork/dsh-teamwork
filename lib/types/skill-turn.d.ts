import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
interface SkillTurnOptions<T> {
    instructions: string;
    valid(agent: Agent, payload: T): boolean;
    /** Publish the tool directory before ToolStep.capture, but do not authorize execution yet. */
    onClaim?(agent: Agent, payload: T, turn: number): void;
    onActivate?(agent: Agent, payload: T, turn: number): void;
    onEnd?(agent: Agent, payload: T, reason: string): void;
    timeoutMs?: number;
}
/** Only an authenticated, root-session user action may call submit. Neither slash text,
 * session history nor a model-supplied identifier can create a live grant. */
export declare function installSkillTurns<T>(ctx: Context, options: SkillTurnOptions<T>): {
    submit: (agent: Agent, prompt: string, payload: T, team?: {
        id: string;
        name: string;
        icon?: string | null;
    }) => string;
    current: (agent: Agent) => T | undefined;
    claimed: (agent: Agent) => T | undefined;
    revoke: (agent: Agent, reason?: string) => void;
};
export {};
//# sourceMappingURL=skill-turn.d.ts.map