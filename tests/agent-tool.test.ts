import { expect, test, vi } from 'vitest';
import { registerAgentTool } from '../src/agent-tool.js';

const tool = {
  name: 'teamwork_test',
  description: 'Test tool',
  parameters: { type: 'object', properties: {}, additionalProperties: false },
  output: { schema: { type: 'object', additionalProperties: true }, render: () => [] },
  execute: async () => ({}),
};

test('DSH 0.3 adds the tool only to the Agents the team preset accepts', async () => {
  const first = { id: 'first' }, second = { id: 'second' }, later = { id: 'later' };
  let included: { get(name: string, agent: unknown): unknown } | undefined;
  let created: ((payload: { agent: unknown }) => undefined) | undefined;
  const cleanups: (() => void)[] = [];
  const ctx = {
    fiber: { uid: 1 },
    logger: { warn: vi.fn() },
    agents: { list: () => [first, second], get: (id: string) => [first, second].find(agent => agent.id === id) },
    effect: (effect: () => () => void) => { cleanups.push(effect()); },
    on: (event: string, listener: (payload: unknown) => undefined) => {
      if (event === 'agent/created') created = listener as typeof created;
      return () => {};
    },
    tools: {
      register: (_tool: unknown) => () => {},
      include: (registry: typeof included) => { included = registry; return () => {}; },
    },
  };
  // The modern signature is one parameter; include() marks the AgentToolRegistry path.
  Object.defineProperty(ctx.tools.register, 'length', { value: 1 });
  await registerAgentTool(ctx as never, tool, agent => agent !== second);
  expect(included?.get(tool.name, first)).toBe(tool);
  expect(included?.get(tool.name, second)).toBeUndefined();
  created!({ agent: later });
  expect(included?.get(tool.name, later)).toBe(tool);
  for (const cleanup of cleanups) cleanup();
});

test('DSH 0.2 keeps the registration-time condition', () => {
  const first = { id: 'first' };
  let condition: ((context: { agent: unknown }) => boolean) | undefined;
  const register = vi.fn((_tool: unknown, options: { when(context: { agent: unknown }): boolean }) => {
    condition = options.when;
    return () => {};
  });
  const ctx = {
    effect: (effect: () => () => void) => effect(),
    tools: { register },
  };
  registerAgentTool(ctx as never, tool, agent => agent === first);
  expect(register).toHaveBeenCalledOnce();
  expect(condition!({ agent: first })).toBe(true);
  expect(condition!({ agent: { id: 'second' } })).toBe(false);
});
