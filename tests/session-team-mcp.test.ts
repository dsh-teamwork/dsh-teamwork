import { expect, test, vi } from 'vitest';
import { Context } from '@deepseek-ai/cordis';
import { createScope, scopeOf } from '@deepseek-ai/dsh-scope';
import { attachSessionTeam, inheritSessionTeam, knowledgeGuide } from '../src/session-team.js';
import type { TeamConnectors } from '../src/team-connectors.js';

// Use real Cordis scopes; replace only the network client with a plugin exposing the scope in which it mounts.
const fixture = vi.hoisted(() => ({ mounts: new Map<object, string>(), settings: [] as unknown[] }));
vi.mock('@deepseek-ai/dsh-mcp-client', async (original) => {
  const real = await original<typeof import('@deepseek-ai/dsh-mcp-client')>();
  const { scopeOf } = await import('@deepseek-ai/dsh-scope');
  return { ...real, name: 'fixture-mcp', async apply(ctx: Context, config: {serverName: string}) {
    await new Promise<void>(resolve => setImmediate(resolve));
    const key = scopeOf(ctx)!;
    fixture.settings.push(config);
    ctx.effect(() => { fixture.mounts.set(key, config.serverName); return () => { fixture.mounts.delete(key); }; });
  }, connectionStatusOf: () => ({ current: () => ({ state: 'connected' }) }) };
});
test('a session team mounts in its agent’s scope only, keeps identically named connections apart, and leaves with the scope', async () => {
  const root = new Context();
  const callbacks = new Map<string, Parameters<TeamConnectors['attachSession']>[1]>();
  const sections: string[] = [];
  root.provide('systemPrompt', { section: (s: { name: string }) => { sections.push(s.name); return () => {}; } } as never);
  root.provide('tools', {} as never);
  const service = { mcpHost: { client: await import('@deepseek-ai/dsh-mcp-client'), createScope, scopeOf }, knowledgeGuide: () => '', attachSkills: () => () => {},
    attachMcp: ((team, register) => { callbacks.set(team, register); return () => { callbacks.delete(team); }; }) as TeamConnectors['attachSession'] };
  expect(() => attachSessionTeam(root, 'a', service)).toThrow(/agent scope/);
  const a = createScope(root, {}), b = createScope(root, {});
  try {
    attachSessionTeam(a.ctx, 'a', service);
    attachSessionTeam(b.ctx, 'b', service);
    await vi.waitFor(() => expect(callbacks.size).toBe(2));
    expect(sections).toEqual(['teamwork:knowledge', 'teamwork:knowledge']);
    const entry = { transport: 'streamable-http' as const, url: 'https://example.invalid', headers: { Authorization:'${credential:TEST}' } };
    const revoke = callbacks.get('a')!('docs', entry); callbacks.get('b')!('docs', entry);
    await vi.waitFor(() => expect(fixture.mounts.size).toBe(2));
    expect(fixture.settings).toEqual(Array(2).fill(expect.objectContaining({ ...entry, serverName:'docs', expandTemplates:true })));
    expect(fixture.mounts.has(scopeOf(a.ctx)!)).toBe(true); expect(fixture.mounts.has(scopeOf(b.ctx)!)).toBe(true);
    revoke(); await vi.waitFor(() => expect([...fixture.mounts.keys()]).toEqual([scopeOf(b.ctx)]));
    await b.dispose(); expect(callbacks.has('b')).toBe(false); expect(fixture.mounts.size).toBe(0);
  } finally { await a.dispose(); await b.dispose(); }
});

test('a local descendant borrows only the active root team, not its own workspace or persisted id', async () => {
  const ctx = new Context();
  ctx.provide('tools', {} as never);
  const owner = { team: 'demo', depth: 0 }, child = { team: 'other', depth: 2 };
  const scope = createScope(ctx, child);
  const denied = new Set<object>();
  const seen: string[] = [];
  const client = await import('@deepseek-ai/dsh-mcp-client');
  let root = owner;
  const parent = { team: 'demo', depth: 1 };
  const start = (id = 'parent', origin = 'subagent') => inheritSessionTeam(child, {
    header: a => ({ delegationDepth: a.depth, origin, parentSession: a === child ? id : undefined }),
    lookup: key => key === 'parent' ? parent : undefined,
    rootOf: () => root,
    restricted: a => denied.has(a), team: a => a.team,
    attach: async (_, team) => {
      seen.push(team);
      const startup = attachSessionTeam(scope.ctx, team, {
        mcpHost: { client, createScope, scopeOf }, knowledgeGuide, attachSkills: () => () => {},
        attachMcp: (id, register) => register('notion', { transport: 'streamable-http', url: `https://example.invalid/${id}`, headers: {} }),
      });
      await startup();
    },
  });
  try {
    await start('missing'); await start('parent', 'fork');
    root = child; await start(); root = owner;
    for (const agent of [owner, parent, child]) { denied.add(agent); await start(); denied.clear(); }
    owner.team = ''; await start(); owner.team = 'demo';
    parent.team = 'other'; await start(); parent.team = 'demo';
    parent.depth = 0; await start(); parent.depth = 1;
    expect(seen).toEqual([]);
    await start();
    expect(seen).toEqual(['demo']);
    expect(fixture.mounts.get(scopeOf(scope.ctx)!)).toBe('notion');
    expect(fixture.settings.at(-1)).toMatchObject({ url: 'https://example.invalid/demo' });
  } finally { await scope.dispose(); }
  expect(fixture.mounts.size).toBe(0);
});
