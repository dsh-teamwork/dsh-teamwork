import { expect, test, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { apply } from '../src/index.js';

test('startup restores a saved non-default server without signing out its kept token', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'teamwork-startup-'));
  const cachePath = join(dir, 'cache.json');
  const tokenPath = join(dir, 'cache.token.json');
  const cleanup: Array<() => unknown> = [];
  const services: Record<string, any> = {};
  const ctx: any = {
    llm: { registerAdapter: () => Object.assign(() => {}, { replace() {} }) },
    sessionProjections: { register: async () => ({ dispose() {} }) },
    agentPresets: { register: async () => async () => {} },
    agents: { get: () => undefined },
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
