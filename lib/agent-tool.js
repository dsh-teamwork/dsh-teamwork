/**
 * Register `tool` for the Agents `available` accepts.
 * @param ctx - context whose `ctx.tools` owns the registration.
 * @param tool - the model-facing definition.
 * @param available - whether this Agent's session works for a team (src/session-team.ts).
 */
export function registerAgentTool(ctx, tool, available) {
    const register = ctx.tools.register;
    if (register.length > 1 || !ctx.agents || !ctx.tools.include) {
        ctx.effect(() => {
            const dispose = register.call(ctx.tools, tool, { when: ({ agent }) => available(agent) });
            return typeof dispose === 'function' ? dispose : () => { };
        });
        return;
    }
    const visible = (scope) => {
        // The unscoped registry is the host's catalogue, not a session's tool list.
        if (scope === undefined)
            return true;
        const id = scope.id;
        const agent = id && ctx.agents.get(id);
        if (!agent || agent !== scope)
            return false;
        try {
            return available(agent);
        }
        catch (error) {
            ctx.logger.warn('Could not decide whether agent %s sees %s: %s', agent.id, tool.name, error.message);
            return false;
        }
    };
    ctx.effect(() => ctx.tools.include({
        get: (name, scope) => name === tool.name && visible(scope) ? tool : undefined,
        getAll: scope => visible(scope) ? [tool] : [],
    }));
}
//# sourceMappingURL=agent-tool.js.map