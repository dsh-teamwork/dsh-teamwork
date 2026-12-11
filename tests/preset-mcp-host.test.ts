import { expect, test, vi } from 'vitest';
import { Context } from '@deepseek-ai/cordis';
import { createScope, scopeOf } from '@deepseek-ai/dsh-scope';
import * as preset from '../src/preset-context.js';
import type { TeamMcp } from '../src/team-mcp.js';

// Use real Cordis scopes; replace only the network client with a plugin exposing the scope in which it mounts.
const fixture = vi.hoisted(() => ({ mounts: new Map<object, string>(), settings: [] as unknown[] }));
vi.mock('@deepseek-ai/dsh-mcp-client', async (original) => {
  const real = await original<typeof import('@deepseek-ai/dsh-mcp-client')>();
  const { scopeOf } = await import('@deepseek-ai/dsh-scope');
  return { ...real, name: 'fixture-mcp', apply(ctx: Context, config: {serverName: string}) {
    const key = scopeOf(ctx)!;
    fixture.settings.push(config);
    ctx.effect(() => { fixture.mounts.set(key, config.serverName); return () => { fixture.mounts.delete(key); }; });
  }, connectionStatusOf: () => ({ current: () => ({ state: 'connected' }) }) };
});
test('preset mounting keeps identically named connections separate and disposes only their owner', async () => {
  const root = new Context();
  const callbacks = new Map<string, Parameters<TeamMcp['attachPreset']>[1]>();
  root.provide('systemPrompt', { section: () => () => {} } as never);
  root.provide('tools', {} as never);
  root.provide('dshTeamwork', { knowledgeGuide: () => '', attachMcp(team, register) { callbacks.set(team, register); return () => { callbacks.delete(team); }; } });
  const a = createScope(root, {}), b = createScope(root, {});
  const config = { id:'p',name:'P',version:1,description:'',instructions:'',outputDescription:'',systemPrompt:'',requiredTools:[],optionalTools:[] };
  try {
    a.ctx.isolate('teamworkPreset').plugin(preset, { ...config, teamId: 'a' });
    b.ctx.isolate('teamworkPreset').plugin(preset, { ...config, teamId: 'b' });
    await vi.waitFor(() => expect(callbacks.size).toBe(2));
    const entry = { transport: 'streamable-http' as const, url: 'https://example.invalid', headers: { Authorization:'${credential:TEST}' } };
    const revoke = callbacks.get('a')!('docs', entry); callbacks.get('b')!('docs', entry);
    await vi.waitFor(() => expect(fixture.mounts.size).toBe(2));
    expect(fixture.settings).toEqual(Array(2).fill(expect.objectContaining({ ...entry, serverName:'docs', expandTemplates:true })));
    expect(fixture.mounts.has(scopeOf(a.ctx)!)).toBe(true); expect(fixture.mounts.has(scopeOf(b.ctx)!)).toBe(true);
    revoke(); await vi.waitFor(() => expect([...fixture.mounts.keys()]).toEqual([scopeOf(b.ctx)]));
    await b.dispose(); expect(callbacks.has('b')).toBe(false); expect(fixture.mounts.size).toBe(0);
  } finally { await a.dispose(); await b.dispose(); }
});
