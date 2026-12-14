/**
 * Register `tool` for the Agents `available` accepts.
 * @param ctx - context whose `ctx.tools` owns the registration.
 * @param tool - the model-facing definition.
 * @param available - whether this Agent's session is bound to a Teamwork preset.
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
    return import('@deepseek-ai/dsh-tools/pipeline').then(({ AgentToolRegistry }) => {
        if (ctx.fiber.uid === null)
            return;
        const registry = new AgentToolRegistry();
        ctx.effect(() => {
            const removeTool = registry.register(tool);
            const removeInclude = ctx.tools.include(registry);
            const sync = (agent) => {
                let names = [];
                try {
                    if (available(agent))
                        names = [tool.name];
                }
                catch (error) {
                    ctx.logger.warn('Could not decide whether agent %s sees %s: %s', agent.id, tool.name, error.message);
                }
                registry.set(agent, names);
            };
            for (const agent of ctx.agents.list())
                sync(agent);
            const stopCreated = ctx.on('agent/created', ({ agent }) => { sync(agent); return undefined; });
            const stopSelected = ctx.on('agent-preset/selected', sessionId => {
                const agent = ctx.agents.get(sessionId);
                if (agent)
                    sync(agent);
            });
            const stopDisposed = ctx.on('agent/disposed', ({ agent }) => { registry.set(agent, []); });
            return () => {
                stopCreated();
                stopSelected();
                stopDisposed();
                removeInclude();
                removeTool();
            };
        });
    }).catch(error => {
        ctx.logger?.warn('Could not register %s for DSH 0.3: %s', tool.name, error.message);
    });
}
//# sourceMappingURL=agent-tool.js.map