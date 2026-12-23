import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it, vi } from 'vitest';
import type { TeamworkClient } from '../src/client.js';
import { installSkillTurns } from '../src/skill-turn.js';
import { registerAgentTool } from '../src/agent-tool.js';

// Optional real-Host contract test. In a disposable directory install @deepseek-ai/
// dsh-{agent-loop,session-data-persisted,tool-registry-native}@0.3.0-rc.1,
// then set DSH_TEST_RUNTIME to that directory. No profile, disk store or network adapter.
const runtime = process.env.DSH_TEST_RUNTIME;
async function offlineHost(toolCalls: Record<number, { name: string; arguments: string }>) {
  const load = createRequire(resolve(runtime!, 'package.json'));
  const ctx = new (load('@deepseek-ai/cordis').Context)();
  for (const key of ['session-data-persisted', 'session-store', 'session-projection', 'tools', 'agent-loop',
    'agent', 'llm', 'system-prompt', 'tool-registry-native']) {
    const plugin = load(`@deepseek-ai/dsh-${key}`);
    ctx.plugin(plugin.default ?? plugin);
  }
  await new Promise<void>(resolve => setImmediate(resolve));
  const { LlmAdapter, createUserMessage } = load('@deepseek-ai/dsh-llm');
  const requests: string[][] = [];
  const errors: unknown[] = [];
  ctx.on('agent/error', ({ error }: { error: unknown }) => errors.push(error));
  class LocalAdapter extends LlmAdapter {
    async *stream(input: { tools?: { name: string }[] }) {
      requests.push((input.tools ?? []).map(t => t.name));
      const useTool = toolCalls[requests.length];
      const block = useTool ? { type: 'tool-call', ...useTool, id: `call-${requests.length}` } : { type: 'text', text: 'done' };
      yield { type: 'block-start', index: 0, blockType: block.type };
      yield { type: 'block-end', index: 0, block };
      yield { type: 'finish', reason: { kind: useTool ? 'tool-calls' : 'stop' } };
    }
  }
  ctx.llm.registerAdapter(['offline'], new LocalAdapter());
  const handle = await ctx.agents.create({ sessionId: 'isolated-skill-test', agentOptions: { provider: 'offline', model: 'local' } });
  const { agent } = handle;
  const plain = () => agent.followup(createUserMessage({ content: [{ type: 'text', text: 'ordinary' }], source: { kind: 'user' } }));
  return { ctx, load, handle, agent, requests, errors, plain };
}

it.skipIf(!runtime)('a resumed Agent sees its team tools in the next model request after login and loses them on logout', async () => {
  const { ctx, handle, agent, requests, errors, plain } = await offlineHost({});
  let enabled = false;
  try {
    const names = ['teamwork_knowledge', 'teamwork_loop', 'teamwork_artifact'];
    for (const name of names) await registerAgentTool(ctx, {
      name, description: 'session tool', parameters: { type: 'object', properties: {} },
      output: { schema: { type: 'string' }, render: () => [{ type: 'text', text: 'ok' }] },
      execute: async () => 'ok',
    }, viewer => viewer === agent && enabled);
    for (const state of [false, true, false, true]) {
      enabled = state;
      plain(); await agent.whenIdle();
    }
    expect(errors).toEqual([]);
    expect(requests.map(list => list.slice().sort())).toEqual([[], [...names].sort(), [], [...names].sort()]);
  } finally { await handle.dispose(); }
});

it.skipIf(!runtime)('captures the claimed tool before pre-step and withdraws it for the next turn', async () => {
  const { ctx, load, handle, agent, requests, errors, plain } = await offlineHost({ 2: { name: 'test_early', arguments: '{}' } });
  const { AgentToolRegistry } = load('@deepseek-ai/dsh-tools/pipeline');
  const registry = new AgentToolRegistry();
  let called = 0;
  const turns = installSkillTurns<string>(ctx, {
    valid: () => true, instructions: 'test instructions',
    onClaim(agent) { registry.set(agent, ['test_early']); },
    onActivate(agent) { registry.set(agent, ['test_early', 'test_late']); },
    onEnd(agent) { registry.set(agent, []); },
  });
  for (const name of ['test_early', 'test_late']) registry.register({
    name, description: 'test tool', parameters: { type: 'object', properties: {} },
    output: { schema: { type: 'string' }, render: () => [{ type: 'text', text: 'ok' }] },
    async execute(_: unknown, exec: any) {
      if (turns.current(exec.agent) === 'grant' && exec.toolStep) called++;
      return 'ok';
    },
  });
  ctx.tools.include(registry);
  try {
    plain(); await agent.whenIdle();
    turns.submit(agent, 'please draft', 'grant');
    plain(); // queue behind the explicit turn, never inherit its capability
    await agent.whenIdle();
    expect(errors).toEqual([]);
    expect(requests).toEqual([[], ['test_early'], ['test_early', 'test_late'], []]);
    expect(called).toBe(1);
    expect(turns.current(agent)).toBeUndefined();
    const injections = agent.session.snapshotEvents().filter((e: any) => e.type === 'user/message' && e.data.source.kind === 'skill-invocation');
    expect(injections).toHaveLength(1);
  } finally { await handle.dispose(); }
});

it.skipIf(!runtime)('runs members through the real service but denies the same model call in a later ordinary turn', async () => {
  const { installSkillService } = await import('../src/skill-service.js');
  const members = { name: 'teamwork_task', arguments: JSON.stringify({ action: 'members' }) };
  const { ctx, handle, agent, requests, errors, plain } = await offlineHost({ 1: members, 3: members });
  const directory = mkdtempSync(join(tmpdir(), 'teamwork-offline-'));
  try {
    const teamApi = vi.fn(async () => ({ status: 200, body: { members: [{ userId: 'u1', name: 'Demo', handle: 'demo' }] } }));
    const client = { authenticated: () => true, current: () => ({ teams: [{ teamId: 't1' }] }), teamApi } as unknown as TeamworkClient;
    const sessionId = String(agent.id), teamId = 't1';
    let team: string | undefined;
    const service = installSkillService(ctx, {
      directory, client, lookup: id => id === sessionId ? agent : undefined, ready: async () => {},
      bind: (id, selected) => { expect(id).toBe(sessionId); team = selected; },
      scope: () => ({ accountId: 'user', sessionId, epoch: 1, team, provider: 'offline', model: 'local', teams: [{ id: teamId, name: 'Local' }] }),
    });
    const request = (method: string, args = {}) => service.request(`teamwork/${method}`, { sessionId, ...args }, () => true);
    const info = await request('skillContext');
    if (!('revision' in info)) throw new Error('Expected context');
    const binding = await request('selectSkillTeam', { teamId, expectedRevision: info.revision });
    if (!('revision' in binding)) throw new Error('Expected binding');
    expect(binding).toMatchObject({ teamId, fixed: true });
    const invocation = { teamId, bindingRevision: binding.revision, requestId: 'r1', prompt: 'List team members' };
    await request('invokeSkill', invocation);
    await agent.whenIdle();
    expect(agent.session.snapshotEvents()).toContainEqual(expect.objectContaining({
      type: 'user/message', data: expect.objectContaining({
        source: expect.objectContaining({kind: 'user', rpcId: expect.stringMatching(/^teamwork-skill:/)}),
        teamwork: {id: teamId, name: 'Local', icon: null}, content: [{type: 'text', text: invocation.prompt}],
      }),
    }));
    expect(errors).toEqual([]);
    expect(teamApi).toHaveBeenCalledTimes(1);
    expect(teamApi).toHaveBeenCalledWith('GET', 'teams/t1', '', undefined, expect.objectContaining({ actor: 'agent', sessionId }), expect.any(AbortSignal));
    expect(JSON.stringify(agent.session.snapshotEvents().filter((e: any) => e.type === 'tool/result'))).toContain('Demo');
    expect(service.restricted(agent)).toBe(false);
    expect(await request('invokeSkill', invocation)).toMatchObject({ state: 'ended' });
    plain(); await agent.whenIdle();
    expect(requests).toEqual([['teamwork_task'], ['teamwork_task'], [], []]);
    expect(teamApi).toHaveBeenCalledTimes(1);
    expect(errors).toEqual([]);
  } finally {
    await handle.dispose();
    rmSync(directory, { recursive: true, force: true });
  }
});
