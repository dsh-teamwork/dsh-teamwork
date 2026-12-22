import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { migrateData } from '../src/migrate-data.js';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ServerChoice, serverAddress, TeamworkClient } from '../src/client.js';

describe('the server a member signs in to', () => {
  it('restores the chosen dev server and snapshot offline, then stays signed out after restart', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dev-upgrade-'));
    try {
      const old = join(dir, 'teamwork-cache.json'), slot = join(dir, 'dsh-teamwork', 'cache.json');
      const server = 'https://example.org';
      await ServerChoice.beside(old).write(server);
      const before = new TeamworkClient(server, old, async input => Response.json(String(input).endsWith('/auth/plugin/token')
        ? { token: 'synthetic' } : { teams: [{ teamId: 'a', teamName: 'A', role: 'member', configs: [] }] }));
      before.beginLogin(); await before.completeLogin('example'); await before.sync();
      await migrateData(slot, true);
      expect(await ServerChoice.beside(slot).read()).toBe(server);
      const after = new TeamworkClient(server, slot, async () => Response.json({}));
      expect((await after.restore())?.teams[0]?.teamId).toBe('a');
      expect(after.authenticated()).toBe(true);
      await after.setEndpoint('https://other.example.org');
      await migrateData(slot, true);
      const reopened = new TeamworkClient(server, slot);
      expect(await reopened.restore()).toBeUndefined();
      expect(reopened.authenticated()).toBe(false);
    } finally { await rm(dir, { recursive: true, force: true }); }
  });
  it('accepts https anywhere and plain http only on this machine', () => {
    expect(serverAddress('https://dshteamwork.com/')).toBe('https://dshteamwork.com');
    expect(serverAddress(' https://teamwork.example.com/base/ ')).toBe('https://teamwork.example.com/base');
    expect(serverAddress('http://localhost:3800')).toBe('http://localhost:3800');
    expect(() => serverAddress('http://teamwork.example.com')).toThrow('https');
    expect(() => serverAddress('https://dshteamwork.com/?x=1')).toThrow('query');
    expect(() => serverAddress('dshteamwork.com')).toThrow('not a server address');
  });

  it('signs out and drops the cache when it changes, since a token belongs to one server', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'server-'));
    const request = (async (input: string | URL) => Response.json(String(input).endsWith('/auth/plugin/token')
      ? { token: 't' } : { teams: [{ teamId: 'a', teamName: 'A', role: 'member', configs: [] }] })) as typeof fetch;
    const client = new TeamworkClient('https://dshteamwork.com', join(dir, 'cache.json'), request);
    client.beginLogin(); await client.completeLogin('code'); await client.sync();
    await client.setEndpoint('https://dshteamwork.com/');
    expect(client.authenticated()).toBe(true);
    await client.setEndpoint('http://localhost:3800');
    expect(client.endpoint).toBe('http://localhost:3800');
    expect(client.authenticated()).toBe(false);
    expect(client.current()).toBeUndefined();
    expect(client.beginLogin()).toMatch(/^http:\/\/localhost:3800\/plugin\?challenge=/);
  });

  it('accepts the whole line the sign-in page shows, not only the bare code', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'server-'));
    const sent: unknown[] = [];
    const request = (async (_input: string | URL, init?: RequestInit) => { sent.push(JSON.parse(String(init?.body)).code); return Response.json({ token: 't' }); }) as typeof fetch;
    const client = new TeamworkClient('http://localhost:3800', join(dir, 'cache.json'), request);
    client.beginLogin(); await client.completeLogin('  /teamwork authorize eyJ.a.b\n');
    client.beginLogin(); await client.completeLogin('teamwork dsh authorize eyJ.e.f');
    client.beginLogin(); await client.completeLogin('eyJ.c.d');
    expect(sent).toEqual(['eyJ.a.b', 'eyJ.e.f', 'eyJ.c.d']);
  });

  it('remembers the choice beside the cache, and forgets an unreadable one', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'server-'));
    const choice = ServerChoice.beside(join(dir, 'teamwork-cache.json'));
    expect(choice.path).toBe(join(dir, 'teamwork-cache.server.json'));
    expect(await choice.read()).toBeUndefined();
    await choice.write('http://localhost:3800');
    expect(await new ServerChoice(choice.path).read()).toBe('http://localhost:3800');
    await writeFile(choice.path, '{"server":"http://evil.example.com"}');
    expect(await choice.read()).toBeUndefined();
    await choice.write(undefined);
    expect(await choice.read()).toBeUndefined();
  });
});
