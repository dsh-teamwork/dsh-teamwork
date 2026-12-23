/*
 * One tool registration whose visibility follows the team the Agent's session works for.
 *
 * DSH 0.2 takes a `{ when }` condition at registration time. DSH 0.3 reads
 * an included registry at model-step capture and dispatch. Do not cache the
 * decision: the host can resume agents before login and team sync finish.
 */
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';

type RegisteredTool = Parameters<Context['tools']['register']>[0];
type LegacyRegister = (tool: RegisteredTool, options: { when(context: { agent: Agent }): boolean }) => unknown;

/**
 * Register `tool` for the Agents `available` accepts.
 * @param ctx - context whose `ctx.tools` owns the registration.
 * @param tool - the model-facing definition.
 * @param available - whether this Agent's session works for a team (src/session-team.ts).
 */
export function registerAgentTool(ctx: Context, tool: RegisteredTool, available: (agent: Agent) => boolean): void {
  const register = ctx.tools.register as unknown as LegacyRegister & { length: number };
  if (register.length > 1 || !ctx.agents || !ctx.tools.include) {
    ctx.effect(() => {
      const dispose = register.call(ctx.tools, tool, { when: ({ agent }) => available(agent) });
      return typeof dispose === 'function' ? dispose as () => void : () => {};
    });
    return;
  }
  const visible = (scope?: object) => {
    // The unscoped registry is the host's catalogue, not a session's tool list.
    if (scope === undefined) return true;
    const id = (scope as Partial<Agent>).id;
    const agent = id && ctx.agents.get(id);
    if (!agent || agent !== scope) return false;
    try { return available(agent); }
    catch (error) {
      ctx.logger.warn('Could not decide whether agent %s sees %s: %s', agent.id, tool.name, (error as Error).message);
      return false;
    }
  };
  ctx.effect(() => ctx.tools.include({
    get: (name, scope) => name === tool.name && visible(scope) ? tool : undefined,
    getAll: scope => visible(scope) ? [tool] : [],
  }));
}
