import { expect, test, vi } from 'vitest';
import { registerAgentTool } from '../src/agent-tool.js';

const tool = {
  name: 'teamwork_test',
  description: 'Test tool',
  parameters: { type: 'object', properties: {}, additionalProperties: false },
  output: { schema: { type: 'object', additionalProperties: true }, render: () => [] },
  execute: async () => ({}),
};

test('DSH 0.3 resolves the live session at capture and dispatch, including restore, re-enable and sign-out', async () => {
  const first = { id: 'first' }, second = { id: 'second' }, later = { id: 'later' };
  let included: { get(name: string, agent?: unknown): unknown; getAll(agent?: unknown): unknown[] } | undefined;
  const agents = new Map([first, second].map(agent => [agent.id, agent]));
  const allowed = new Set<object>();
  const cleanups: (() => void)[] = [];
  const remove = vi.fn();
  const ctx = {
    fiber: { uid: 1 },
    logger: { warn: vi.fn() },
    agents: { list: () => [...agents.values()], get: (id: string) => agents.get(id) },
    effect: (effect: () => () => void) => { cleanups.push(effect()); },
    on: () => () => {},
    tools: {
      register: (_tool: unknown) => () => {},
      include: (registry: typeof included) => { included = registry; return remove; },
    },
  };
  await registerAgentTool(ctx as never, tool, agent => allowed.has(agent));
  expect(included?.getAll()).toEqual([tool]);
  expect(included?.getAll(first)).toEqual([]);
  allowed.add(first);
  expect(included?.getAll(first)).toEqual([tool]);
  expect(included?.get(tool.name, first)).toBe(tool);
  expect(included?.get('other', first)).toBeUndefined();
  expect(included?.get(tool.name, second)).toBeUndefined();
  agents.set(later.id, later);
  allowed.add(later);
  expect(included?.get(tool.name, later)).toBe(tool);
  allowed.clear();
  expect(included?.get(tool.name, first)).toBeUndefined();
  expect(included?.getAll(later)).toEqual([]);
  allowed.add(first);
  expect(included?.get(tool.name, first)).toBe(tool);
  agents.delete(first.id);
  expect(included?.get(tool.name, first)).toBeUndefined();
  for (const cleanup of cleanups) cleanup();
  expect(remove).toHaveBeenCalledOnce();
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
