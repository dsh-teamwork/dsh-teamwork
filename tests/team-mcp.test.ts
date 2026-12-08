import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Snapshot } from '../src/client.js';
import { credentialName, TeamMcp, type Credentials, type McpManager } from '../src/team-mcp.js';

let root: string;
beforeEach(async () => { root = await mkdtemp(join(tmpdir(), 'teamwork-mcp-')); });
afterEach(() => rm(root, { recursive: true, force: true }));

const server = (version: number, url = 'https://mcp.example.com/mcp') => ({
  id: 'docs', kind: 'mcp' as const, name: 'Team docs', version,
  data: {
    serverName: 'team-docs', transport: 'streamable-http' as const, url, description: '',
    headers: { Authorization: 'Bearer ${credential:DOCS_TOKEN}', Accept: 'application/json' },
    credentials: [{ ref: 'DOCS_TOKEN', label: 'Docs token' }],
  },
});
const snapshot = (config: ReturnType<typeof server>): Snapshot => ({ teams: [{ teamId: 'team-1', teamName: 'Team', role: 'member', configs: [config] }] });

function fakes() {
  const store = new Map<string, string>();
  const registered = new Map<string, { url: string; headers: Record<string, string> }>();
  const manager: McpManager = {
    register(name, entry) {
      if (registered.has(name)) throw new Error('taken');
      registered.set(name, entry);
      return () => { registered.delete(name); };
    },
    list: () => [...registered.keys()].map(name => ({ name })),
  };
  const credentials: Credentials = {
    describe: async ref => ({ configured: store.has(ref) }),
    set: async (ref, value) => { store.set(ref, value); },
    unset: async ref => { store.delete(ref); },
  };
  return { store, registered, manager, credentials };
}

describe('team MCP servers on this computer', () => {
  it('registers a server once its credential is set, under the team’s own reference', async () => {
    const { store, registered, manager, credentials } = fakes();
    const mcp = new TeamMcp(join(root, 'teamwork-mcp.json'), () => {});
    await mcp.attach(manager, credentials);
    await mcp.apply(snapshot(server(1)));
    expect(registered.size).toBe(0);
    expect((await mcp.state('team-1', 'docs'))?.credentials).toEqual([{ ref: 'DOCS_TOKEN', label: 'Docs token', help: '', configured: false }]);

    await mcp.setCredential('team-1', 'docs', 'DOCS_TOKEN', 'secret-value');
    expect(store.get(credentialName('team-1', 'DOCS_TOKEN'))).toBe('secret-value');
    expect(credentialName('team-1', 'DOCS_TOKEN')).toBe('TEAMWORK_TEAM_1_MCP_DOCS_TOKEN');
    expect(registered.get('team-docs')).toEqual({
      transport: 'streamable-http', url: 'https://mcp.example.com/mcp',
      headers: { Authorization: 'Bearer ${credential:TEAMWORK_TEAM_1_MCP_DOCS_TOKEN}', Accept: 'application/json' },
    });
    // What the plugin keeps beside the cache is where the credential goes, never the credential.
    expect(await readFile(join(root, 'teamwork-mcp.json'), 'utf8')).not.toContain('secret-value');
    await expect(mcp.setCredential('team-1', 'docs', 'OTHER', 'x')).rejects.toThrow('not_found');
  });

  it('holds a version that sends the credential to a new origin until the member confirms it', async () => {
    const { registered, manager, credentials } = fakes();
    const mcp = new TeamMcp(join(root, 'teamwork-mcp.json'), () => {});
    await mcp.attach(manager, credentials);
    await mcp.apply(snapshot(server(1)));
    await mcp.setCredential('team-1', 'docs', 'DOCS_TOKEN', 'secret-value');

    await mcp.apply(snapshot(server(2, 'https://elsewhere.example.net/mcp')));
    expect(registered.size).toBe(0);
    expect((await mcp.state('team-1', 'docs'))?.held).toEqual({ from: 'https://mcp.example.com (authorization)', to: 'https://elsewhere.example.net (authorization)' });

    // The hold outlives a restart: the binding is on disk.
    const again = new TeamMcp(join(root, 'teamwork-mcp.json'), () => {});
    await again.attach(manager, credentials);
    await again.apply(snapshot(server(2, 'https://elsewhere.example.net/mcp')));
    expect(registered.size).toBe(0);

    await again.confirm('team-1', 'docs');
    expect(registered.get('team-docs')?.url).toBe('https://elsewhere.example.net/mcp');

    // A new version at the same origin follows without asking.
    await again.apply(snapshot(server(3, 'https://elsewhere.example.net/v2/mcp')));
    expect(registered.get('team-docs')?.url).toBe('https://elsewhere.example.net/v2/mcp');
  });

  it('takes a server off when it is no longer installed, and forgets where its credentials went', async () => {
    const { registered, manager, credentials } = fakes();
    const mcp = new TeamMcp(join(root, 'teamwork-mcp.json'), () => {});
    await mcp.attach(manager, credentials);
    await mcp.apply(snapshot(server(1)));
    await mcp.setCredential('team-1', 'docs', 'DOCS_TOKEN', 'secret-value');
    await mcp.apply({ teams: [] });
    expect(registered.size).toBe(0);
    expect(JSON.parse(await readFile(join(root, 'teamwork-mcp.json'), 'utf8'))).toEqual({});
  });
});
