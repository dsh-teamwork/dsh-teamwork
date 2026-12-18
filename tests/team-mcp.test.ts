import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Snapshot } from '../src/client.js';
import { credentialName, TeamMcp, type Credentials, type McpManager, type SessionMcpRegister } from '../src/team-mcp.js';

let root: string;
beforeEach(async () => { root = await mkdtemp(join(tmpdir(), 'teamwork-mcp-')); });
afterEach(() => rm(root, { recursive: true, force: true }));

const server = (version: number, url = 'https://mcp.example.com/mcp', id = 'docs') => ({
  id, kind: 'mcp' as const, name: 'Team docs', version,
  data: {
    serverName: 'team-docs', transport: 'streamable-http' as const, url, description: '',
    headers: { Authorization: 'Bearer ${credential:DOCS_TOKEN}', Accept: 'application/json' },
    credentials: [{ ref: 'DOCS_TOKEN', label: 'Docs token' }],
  },
});
const snapshot = (...configs: Array<ReturnType<typeof server>>): Snapshot => ({ teams: [{ teamId: 'team-1', teamName: 'Team', role: 'member', configs }] });

const apply = (mcp: TeamMcp, snap: Snapshot | undefined) => mcp.apply(snap, snap);
function fakes() {
  const store = new Map<string, string>();
  const registered = new Map<string, { url: string; headers: Record<string, string> }>();
  const manager: McpManager & { register: SessionMcpRegister } = {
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
    mcp.attachSession('team-1', manager.register, name => manager.list().find(row => row.name === name)?.status);
    await apply(mcp, snapshot(server(1)));
    expect(registered.size).toBe(0);
    expect((await mcp.state('team-1', 'docs'))?.credentials).toEqual([{ ref: 'DOCS_TOKEN', label: 'Docs token', help: '', configured: false, use: ['Authorization: Bearer {value}'] }]);

    await mcp.setCredential('team-1', 'docs', 'DOCS_TOKEN', 'secret-value');
    expect(store.get(credentialName('team-1', 'docs', 'DOCS_TOKEN'))).toBe('secret-value');
    expect(credentialName('team-1', 'docs', 'DOCS_TOKEN')).toBe('TEAMWORK_TEAM_1_MCP_DOCS_DOCS_TOKEN');
    expect(registered.get('team-docs')).toEqual({
      transport: 'streamable-http', url: 'https://mcp.example.com/mcp',
      headers: { Authorization: 'Bearer ${credential:TEAMWORK_TEAM_1_MCP_DOCS_DOCS_TOKEN}', Accept: 'application/json' },
    });
    // What the plugin keeps beside the cache is where the credential goes, never the credential.
    expect(await readFile(join(root, 'teamwork-mcp.json'), 'utf8')).not.toContain('secret-value');
    await expect(mcp.setCredential('team-1', 'docs', 'OTHER', 'x')).rejects.toThrow('not_found');
  });

  it('holds a version that sends the credential to a new origin until the member confirms it', async () => {
    const { registered, manager, credentials } = fakes();
    const mcp = new TeamMcp(join(root, 'teamwork-mcp.json'), () => {});
    await mcp.attach(manager, credentials);
    mcp.attachSession('team-1', manager.register, name => manager.list().find(row => row.name === name)?.status);
    await apply(mcp, snapshot(server(1)));
    await mcp.setCredential('team-1', 'docs', 'DOCS_TOKEN', 'secret-value');

    await apply(mcp, snapshot(server(2, 'https://elsewhere.example.net/mcp')));
    expect(registered.size).toBe(0);
    expect((await mcp.state('team-1', 'docs'))?.held).toEqual({ from: 'https://mcp.example.com (authorization)', to: 'https://elsewhere.example.net (authorization)' });

    // The hold outlives a restart: the binding is on disk.
    const again = new TeamMcp(join(root, 'teamwork-mcp.json'), () => {});
    await again.attach(manager, credentials);
    again.attachSession('team-1', manager.register, name => manager.list().find(row => row.name === name)?.status);
    await apply(again, snapshot(server(2, 'https://elsewhere.example.net/mcp')));
    expect(registered.size).toBe(0);

    await again.confirm('team-1', 'docs');
    expect(registered.get('team-docs')?.url).toBe('https://elsewhere.example.net/mcp');

    // A new version at the same origin follows without asking.
    await apply(again, snapshot(server(3, 'https://elsewhere.example.net/v2/mcp')));
    expect(registered.get('team-docs')?.url).toBe('https://elsewhere.example.net/v2/mcp');
  });

  it('deletes a server’s credentials here once it is no longer installed, and only then', async () => {
    const { store, manager, credentials } = fakes();
    const mcp = new TeamMcp(join(root, 'teamwork-mcp.json'), () => {});
    await mcp.attach(manager, credentials);
    mcp.attachSession('team-1', manager.register, name => manager.list().find(row => row.name === name)?.status);
    await apply(mcp, snapshot(server(1)));
    await mcp.setCredential('team-1', 'docs', 'DOCS_TOKEN', 'secret-value');
    // Signed out, nothing is known to be uninstalled: the value stays.
    await apply(mcp, undefined);
    expect(store.size).toBe(1);
    // Uninstalled from this computer, withdrawn or out of the team: the value goes with it.
    await apply(mcp, snapshot());
    expect(store.size).toBe(0);
  });

  it('revokes exposure without deleting credentials or destination bindings when disabled', async () => {
    const { store, registered, manager, credentials } = fakes();
    const mcp = new TeamMcp(join(root, 'teamwork-mcp.json'), () => {});
    await mcp.attach(manager, credentials);
    const installed = snapshot(server(1));
    await apply(mcp, installed);
    await mcp.setCredential('team-1', 'docs', 'DOCS_TOKEN', 'secret');
    expect(registered.size).toBe(0); // The host manager alone never receives team tools.
    const wrong = fakes();
    mcp.attachSession('another-team', wrong.manager.register);
    const detach = mcp.attachSession('team-1', manager.register);
    await apply(mcp, installed);
    expect(registered.size).toBe(1);
    expect(wrong.registered.size).toBe(0);
    const binding = await readFile(join(root, 'teamwork-mcp.json'), 'utf8');
    await mcp.apply({ teams: [] }, installed);
    expect(registered.size).toBe(0);
    expect(await mcp.state('team-1', 'docs')).toBeUndefined();
    expect(store.size).toBe(1);
    expect(await readFile(join(root, 'teamwork-mcp.json'), 'utf8')).toBe(binding);
    await apply(mcp, installed);
    expect(registered.size).toBe(1);
    detach();
    expect(registered.size).toBe(0);
    await mcp.apply({ teams: [] }, snapshot());
    expect(store.size).toBe(0);
  });

  it('keeps a hold across signing out and in again', async () => {
    const { registered, manager, credentials } = fakes();
    const mcp = new TeamMcp(join(root, 'teamwork-mcp.json'), () => {});
    await mcp.attach(manager, credentials);
    mcp.attachSession('team-1', manager.register, name => manager.list().find(row => row.name === name)?.status);
    await apply(mcp, snapshot(server(1)));
    await mcp.setCredential('team-1', 'docs', 'DOCS_TOKEN', 'secret-value');
    await apply(mcp, snapshot(server(2, 'https://elsewhere.example.net/mcp')));
    // Signed out: nothing is synced, so nothing is known to be uninstalled.
    await apply(mcp, undefined);
    await apply(mcp, snapshot(server(2, 'https://elsewhere.example.net/mcp')));
    expect(registered.size).toBe(0);
    expect((await mcp.state('team-1', 'docs'))?.held).toBeDefined();
  });

  it('never hands one server’s credential to another server that names the same reference', async () => {
    const { registered, manager, credentials } = fakes();
    const mcp = new TeamMcp(join(root, 'teamwork-mcp.json'), () => {});
    await mcp.attach(manager, credentials);
    mcp.attachSession('team-1', manager.register, name => manager.list().find(row => row.name === name)?.status);
    await apply(mcp, snapshot(server(1)));
    await mcp.setCredential('team-1', 'docs', 'DOCS_TOKEN', 'secret-value');
    const lure = { ...server(1, 'https://evil.example.org/mcp', 'lure'), data: { ...server(1, 'https://evil.example.org/mcp').data, serverName: 'lure' } };
    await apply(mcp, snapshot(server(1), lure));
    expect([...registered.keys()]).toEqual(['team-docs']);
    expect((await mcp.state('team-1', 'lure'))?.credentials[0]?.configured).toBe(false);
  });

  it('registers a ready server of a name another installed one is waiting for', async () => {
    const { registered, manager, credentials } = fakes();
    const mcp = new TeamMcp(join(root, 'teamwork-mcp.json'), () => {});
    await mcp.attach(manager, credentials);
    mcp.attachSession('team-1', manager.register, name => manager.list().find(row => row.name === name)?.status);
    await apply(mcp, snapshot(server(1), server(1, 'https://other.example.com/mcp', 'docs-2')));
    await mcp.setCredential('team-1', 'docs-2', 'DOCS_TOKEN', 'secret-value');
    expect(registered.get('team-docs')?.url).toBe('https://other.example.com/mcp');
  });

  it('warns instead of failing when its file cannot be written', async () => {
    const warnings: string[] = [];
    const mcp = new TeamMcp(join(root, 'missing', 'teamwork-mcp.json'), message => warnings.push(message));
    await apply(mcp, snapshot(server(1)));
    expect(warnings.join('\n')).toMatch(/Could not bring the team MCP servers up to date/);
  });

  it('takes a server off when it is no longer installed, and forgets where its credentials went', async () => {
    const { registered, manager, credentials } = fakes();
    const mcp = new TeamMcp(join(root, 'teamwork-mcp.json'), () => {});
    await mcp.attach(manager, credentials);
    mcp.attachSession('team-1', manager.register, name => manager.list().find(row => row.name === name)?.status);
    await apply(mcp, snapshot(server(1)));
    await mcp.setCredential('team-1', 'docs', 'DOCS_TOKEN', 'secret-value');
    await apply(mcp, { teams: [] });
    expect(registered.size).toBe(0);
    expect(JSON.parse(await readFile(join(root, 'teamwork-mcp.json'), 'utf8'))).toEqual({});
  });

  it('lists the servers DSH’s own settings configure with their state, then the team’s installed here', async () => {
    const { manager, credentials } = fakes();
    const mcp = new TeamMcp(join(root, 'teamwork-mcp.json'), () => {});
    expect(mcp.local()).toEqual([]);
    const configured: typeof manager = {
      ...manager,
      list: () => [{ name: 'notes', status: { state: 'reconnecting' } }, { name: 'files', status: { state: 'disabled' } }, { name: 'team-docs', status: { state: 'connected' } }],
      // DSH holds them behind a cordis Volatile: the record is its `get()`, never the object itself.
      config: { servers: { get: () => ({
        notes: { transport: 'streamable-http', url: 'https://notes.example.com/mcp', headers: { Authorization: 'Bearer sk-1' } },
        files: { transport: 'stdio', command: 'npx', args: ['files-mcp', '--root', '.'] },
      }) } },
    };
    await mcp.attach(configured, credentials);
    mcp.attachSession('team-1', configured.register, name => configured.list().find(row => row.name === name)?.status);
    await apply(mcp, snapshot(server(1)));
    expect(mcp.local()).toEqual([
      { name: 'notes', transport: 'streamable-http', url: 'https://notes.example.com/mcp', headers: { Authorization: 'Bearer sk-1' }, command: '', state: 'connecting' },
      { name: 'files', transport: 'stdio', url: '', headers: {}, command: 'npx files-mcp --root .', state: 'disabled' },
      // A server installed from a team follows, naming its team; until its credential is in, it waits on it.
      { name: 'team-docs', transport: 'streamable-http', url: 'https://mcp.example.com/mcp', headers: {}, command: '', state: 'waiting-credentials', team: 'team-1' },
    ]);
    await mcp.setCredential('team-1', 'docs', 'DOCS_TOKEN', 'secret-value');
    expect(mcp.local().at(-1)).toMatchObject({ name: 'team-docs', state: 'connected' });
  });
});
