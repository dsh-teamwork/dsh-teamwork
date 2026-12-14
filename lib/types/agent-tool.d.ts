import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
type RegisteredTool = Parameters<Context['tools']['register']>[0];
/**
 * Register `tool` for the Agents `available` accepts.
 * @param ctx - context whose `ctx.tools` owns the registration.
 * @param tool - the model-facing definition.
 * @param available - whether this Agent's session is bound to a Teamwork preset.
 */
export declare function registerAgentTool(ctx: Context, tool: RegisteredTool, available: (agent: Agent) => boolean): void | Promise<void>;
export {};
//# sourceMappingURL=agent-tool.d.ts.map