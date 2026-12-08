import { createHash } from 'node:crypto';
import { expect, test, vi } from 'vitest';
import { TeamworkClient } from '../src/client.js';

const bytes = Buffer.from('plugin archive');
const sha256 = createHash('sha256').update(bytes).digest('hex');

test('a lost publication acknowledgement reconciles only the exact immutable package', async () => {
  const calls: string[] = [];
  const request = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    calls.push(`${init?.method ?? 'GET'} ${url.pathname}`);
    if (url.pathname === '/api/teams/team/packages') return Response.json({ id: 'package-id', package: '@example/plugin', version: '1.0.0', sha256 });
    if (url.pathname === '/api/teams/team/configs' && init?.method === 'POST') return Response.json({ error: 'internal_error' }, { status: 500 });
    if (url.pathname === '/api/teams/team/configs') return Response.json([
      { id: 'config-id', kind: 'plugin', name: 'Plugin', version: 2, data: { package: '@example/plugin', version: '1.0.0', packageId: 'package-id', sha256 } },
    ]);
    if (url.pathname === '/api/teams/team/catalogue') return Response.json({ users: {}, installs: [], archived: [] });
    if (url.pathname === '/api/teams/team') return Response.json({ members: [] });
    throw new Error(`Unexpected ${url.pathname}`);
  });
  const client = new TeamworkClient('https://team.example', '/unused/cache.json', request as typeof fetch);
  await client.useToken('token');
  const result = await client.publishPlugin('team', bytes, sha256, { name: 'Plugin', description: '', baseVersion: 0 }, new AbortController().signal);
  expect(result).toMatchObject({ id: 'config-id', version: 2 });
  expect(calls).toContain('POST /api/teams/team/packages');
  expect(calls).toContain('POST /api/teams/team/configs');
  expect(calls).toContain('GET /api/teams/team/configs');
});

test('a failed publication stays failed when no exact package is published', async () => {
  const request = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    if (url.pathname === '/api/teams/team/packages') return Response.json({ id: 'package-id', package: '@example/plugin', version: '1.0.0', sha256 });
    if (url.pathname === '/api/teams/team/configs' && init?.method === 'POST') return Response.json({ error: 'config_conflict' }, { status: 409 });
    if (url.pathname === '/api/teams/team/configs') return Response.json([]);
    if (url.pathname === '/api/teams/team/catalogue') return Response.json({ users: {}, installs: [], archived: [] });
    if (url.pathname === '/api/teams/team') return Response.json({ members: [] });
    throw new Error(`Unexpected ${url.pathname}`);
  });
  const client = new TeamworkClient('https://team.example', '/unused/cache.json', request as typeof fetch);
  await client.useToken('token');
  await expect(client.publishPlugin('team', bytes, sha256, { name: 'Plugin', description: '', baseVersion: 0 }, new AbortController().signal))
    .rejects.toThrow('config_conflict');
});
