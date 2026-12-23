import { expect, test, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { apply } from '../src/index.js';

async function fixture() {
  const dir = await mkdtemp(join(tmpdir(), 'teamwork-startup-'));
  const cachePath = join(dir, 'cache.json');
  const tokenPath = join(dir, 'cache.token.json');
  const cleanup: Array<() => unknown> = [];
  const services: Record<string, any> = {};
  const ctx: any = {
    llm: { registerAdapter: () => Object.assign(() => {}, { replace() {} }) },
    sessionProjections: { register: async () => ({ dispose() {} }) },
    agentPresets: { register: async () => async () => {} },
    agents: { list: () => [], get: () => undefined },
    logger: { warn: vi.fn(), debug() {} },
    get: (name: string) => services[name],
    provide: (name: string, service: unknown) => { services[name] = service; },
    on: () => () => {},
    effect: (fn: () => (() => unknown)) => { cleanup.push(fn()); },
    connection: { fetch: { register: () => async () => {} } },
    inject: (names: string[], fn: (ctx: unknown) => void) => {
      if (names.length === 1 && names[0] === 'connection') fn(ctx);
    },
  };
  return { dir, cachePath, tokenPath, cleanup, services, ctx };
}

test('startup restores a saved non-default server without signing out its kept token', async () => {
  const { dir, cachePath, tokenPath, cleanup, services, ctx } = await fixture();
  try {
    await writeFile(cachePath, JSON.stringify({ teams: [],identity:{server:'http://localhost:3800',account:'member:me',credential:createHash('sha256').update('kept-token').digest('hex')} }));
    await writeFile(tokenPath, JSON.stringify({ server: 'http://localhost:3800', token: 'kept-token' }), { mode: 0o600 });
    await writeFile(join(dir, 'cache.server.json'), JSON.stringify({ server: 'http://localhost:3800' }));

    await apply(ctx, { apiEndpoint: 'https://www.dshteamwork.com', cachePath, autoSync: false });

    expect(services.dshTeamwork.status()).toMatchObject({ authenticated: true });
    expect(services.dshTeamwork.list()).toEqual({ teams: [] });
    expect(JSON.parse(await readFile(tokenPath, 'utf8'))).toEqual({ server: 'http://localhost:3800', token: 'kept-token' });
  } finally {
    for (const dispose of cleanup.reverse()) await dispose();
    await rm(dir, { recursive: true, force: true });
  }
});

test('a vanished folder stops scheduler replay and manual recovery before any message enters the inbox', async () => {
  const { dir, cachePath, cleanup, services, ctx } = await fixture();
  const header = { cwd: join(dir, 'workspaces', 'missing') };
  const agent = { id: 'session-id', session: { header, seq: 1 }, model: { current: () => undefined },
    status: 'idle', inbox: { nextStep: [], nextTurn: [] }, followup: vi.fn() };
  const activate = vi.fn(async () => agent);
  services.sessionPersistence = { stat: async () => ({ header }) };
  ctx.on = (name: string, listener: unknown) => { services[name] = listener; return () => {}; };
  ctx.commands = { register(command: { name: string; handler: unknown }) { services[command.name] = command.handler; return () => {}; } };
  ctx.sessionProjections.register = async () => ({ stateOf: () => ({ outcome: 'error' }), dispose() {} });
  ctx.inject = (names: string[], fn: (ctx: unknown) => void) => { if (names[0] === 'commands') fn(ctx); };
  try {
    await apply(ctx, { apiEndpoint: 'https://www.dshteamwork.com', cachePath, autoSync: false });
    await expect(services['schedule/resolve-agent'](agent.id, activate)).rejects.toThrow('workspace is unavailable');
    expect(activate).not.toHaveBeenCalled();
    ctx.agents.get = () => agent;
    const run = (rawInput: string) => services['teamwork-cli']({ agent, rawInput });
    const refused = { kind: 'error', text: expect.stringContaining('workspace is unavailable') };
    expect(await run('continue proceed')).toMatchObject(refused);
    expect(await run('retry')).toMatchObject({ kind: 'success' });
    expect(await run('retry confirm')).toMatchObject(refused);
    expect(agent.followup).not.toHaveBeenCalled();
  } finally {
    for (const dispose of cleanup.reverse()) await dispose();
    await rm(dir, { recursive: true, force: true });
  }
});
