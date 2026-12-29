import { describe, expect, it } from 'vitest';
import { TeamworkClient, type TeamConnector } from '../src/client.js';
import { TeamConnectors, TOKEN_CREDENTIAL } from '../src/team-connectors.js';
import type { Credentials, SessionMcpRegister } from '../src/team-connectors.js';

const endpoint = 'https://teamwork.example.com';
const connector = (id: string, name: string, connectedAt = '2026-12-14T00:00:00Z', url = `${endpoint}/api/mcp/teams/team-1/connectors/${id}`): TeamConnector =>
  ({ id, name, title: name, owner: 'team', url, state: 'connected', connectedAt });

function fakes() {
  const store = new Map<string, string>();
  const writes: string[] = [];
  const credentials: Credentials = {
    set: async (ref, value) => { writes.push(`set ${ref}`); store.set(ref, value); },
    unset: async ref => { writes.push(`unset ${ref}`); store.delete(ref); },
  };
  const scope = () => {
    const attached = new Map<string, { url: string; headers: Record<string, string> }>();
    let registrations = 0;
    const register: SessionMcpRegister = (name, entry) => {
      if (attached.has(name)) throw new Error('taken');
      attached.set(name, entry);
      registrations++;
      return () => { attached.delete(name); };
    };
    return { attached, register, count: () => registrations };
  };
  return { store, writes, credentials, scope };
}

import { directoryCards } from '../src/web/connector-directory.js';

describe('team connectors', () => {
  it('switches display language without refetching, searches both languages and falls back per field', async () => {
    const entry = { id: 'docs', title: 'Docs', description: 'Documents' };
    const client = new TeamworkClient(endpoint, '/unused/cache.json', async () => Response.json({ entries: [
      { ...entry, i18n: { 'zh-CN': { title: '文档', description: '在线编辑', url: 'ignored' }, en: { title: 'Cloud Docs' } } },
    ] }));
    await client.useToken('token');
    const rows = await client.connectorDirectory();
    expect(rows[0]?.i18n?.['zh-CN']).toEqual({ title: '文档', description: '在线编辑' });
    expect(directoryCards(rows, 'zh-CN', 'CLOUD')[0]).toMatchObject({ title: '文档', description: '在线编辑' });
    expect(directoryCards(rows, 'en', '编辑')[0]).toMatchObject({ title: 'Cloud Docs', description: 'Documents' });
    expect(directoryCards([entry], 'zh-CN', '')).toEqual([entry]);
    expect(directoryCards(rows, 'en', 'missing')).toEqual([]);
  });
  it('reads only directory display fields from the signed-in server without following redirects', async () => {
    const entry = { id: 'notion', title: 'Notion', description: 'Documents' };
    const client = new TeamworkClient(endpoint, '/unused/cache.json', async (url, init) => {
      expect(url).toBe(`${endpoint}/api/connectors/directory`);
      expect(init?.redirect).toBe('error');
      expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer token');
      return Response.json({ entries: [{ ...entry, icon: 'https://external.example/logo', url: 'https://external.example/mcp' }] });
    });
    await client.useToken('token');
    expect(await client.connectorDirectory()).toEqual([entry]);
  });

  it('attach in their own team\'s preset scope only, with the token by reference', async () => {
    const f = fakes();
    const connectors = new TeamConnectors(() => {});
    const a = f.scope(), b = f.scope();
    connectors.attachSession('team-1', a.register);
    connectors.attachSession('team-2', b.register);
    connectors.attach(f.credentials);
    await connectors.refresh('tok-1', endpoint, async () => ({
      'team-1': [connector('c1', 'github')],
      'team-2': [connector('c2', 'github', undefined, `${endpoint}/api/mcp/teams/team-2/connectors/c2`)],
    }));
    expect(f.store.get(TOKEN_CREDENTIAL)).toBe('tok-1');
    expect(a.attached.get('github')).toEqual({ transport: 'streamable-http', url: `${endpoint}/api/mcp/teams/team-1/connectors/c1`, headers: { Authorization: 'Bearer ${credential:TEAMWORK_TOKEN}' } });
    expect(b.attached.get('github')?.url).toBe(`${endpoint}/api/mcp/teams/team-2/connectors/c2`);
    expect(JSON.stringify([...a.attached.values(), ...b.attached.values()])).not.toContain('tok-1');
  });

  it('uses the signed-in proxy for loopback aliases and ignores arbitrary advertised URLs', async () => {
    const f = fakes();
    const connectors = new TeamConnectors(() => {});
    const a = f.scope();
    connectors.attachSession('team-1', a.register);
    connectors.attach(f.credentials);
    const login = 'http://127.0.0.1:3800';
    const list = async () => ({ 'team-1': [
      connector('c1', 'notion', undefined, 'http://localhost:3800/api/mcp/teams/team-1/connectors/c1'),
      connector('c2', 'github', undefined, 'https://elsewhere.example.com/mcp?redirect=1'),
    ] });
    await connectors.refresh('tok-1', login, list);
    expect(connectors.local().servers.map(server => server.name)).toEqual(['notion', 'github']);
    expect(a.attached.get('notion')?.url).toBe(`${login}/api/mcp/teams/team-1/connectors/c1`);
    expect(a.attached.get('github')?.url).toBe(`${login}/api/mcp/teams/team-1/connectors/c2`);
    await connectors.refresh('tok-2', endpoint, async () => undefined);
    expect(a.attached.size).toBe(0);
    await connectors.refresh('tok-2', endpoint, list);
    expect(a.attached.get('notion')?.url).toBe(`${endpoint}/api/mcp/teams/team-1/connectors/c1`);
  });

  it('attach a connector anew when it is connected again, and keep it through an unreachable server', async () => {
    const f = fakes();
    const connectors = new TeamConnectors(() => {});
    const a = f.scope();
    connectors.attachSession('team-1', a.register);
    connectors.attach(f.credentials);
    await connectors.refresh('tok-1', endpoint, async () => ({ 'team-1': [connector('c1', 'github')] }));
    await connectors.refresh('tok-1', endpoint, async () => undefined);
    await connectors.refresh('tok-1', endpoint, async () => ({ 'team-1': [connector('c1', 'github')] }));
    expect(a.count()).toBe(1);
    await connectors.refresh('tok-1', endpoint, async () => ({ 'team-1': [connector('c1', 'github', '2026-12-15T00:00:00Z')] }));
    expect(a.count()).toBe(2);
    expect(a.attached.has('github')).toBe(true);
    await connectors.refresh('tok-1', endpoint, async () => ({}));
    expect(a.attached.size).toBe(0);
  });

  it('write a renewed token once, and take it out of the store on sign-out', async () => {
    const f = fakes();
    const connectors = new TeamConnectors(() => {});
    const a = f.scope();
    connectors.attachSession('team-1', a.register);
    connectors.attach(f.credentials);
    const list = async () => ({ 'team-1': [connector('c1', 'github')] });
    await connectors.refresh('tok-1', endpoint, list);
    await connectors.refresh('tok-1', endpoint, list);
    await connectors.refresh('tok-2', endpoint, list);
    expect(f.store.get(TOKEN_CREDENTIAL)).toBe('tok-2');
    // A renewed token reaches the live connection through the store; nothing is attached again.
    expect(a.count()).toBe(1);
    await connectors.refresh(undefined, endpoint, list);
    await connectors.refresh(undefined, endpoint, list);
    expect(f.store.has(TOKEN_CREDENTIAL)).toBe(false);
    expect(a.attached.size).toBe(0);
    expect(f.writes).toEqual([`set ${TOKEN_CREDENTIAL}`, `set ${TOKEN_CREDENTIAL}`, `unset ${TOKEN_CREDENTIAL}`]);
  });

  it('attach nothing before DSH\'s credential store is there', async () => {
    const f = fakes();
    const connectors = new TeamConnectors(() => {});
    const a = f.scope();
    connectors.attachSession('team-1', a.register);
    await connectors.refresh('tok-1', endpoint, async () => ({ 'team-1': [connector('c1', 'github')] }));
    expect(a.attached.size).toBe(0);
    connectors.attach(f.credentials);
    await connectors.refresh('tok-1', endpoint, async () => ({ 'team-1': [connector('c1', 'github')] }));
    expect(a.attached.size).toBe(1);
    connectors.attach(undefined);
    expect(a.attached.size).toBe(0);
  });

  it('attach only what the member connected, and detach one whose sign-in lapsed', async () => {
    const f = fakes();
    const connectors = new TeamConnectors(() => {});
    connectors.attach(f.credentials);
    const a = f.scope();
    connectors.attachSession('team-1', a.register);
    const waiting: TeamConnector = { ...connector('c2', 'linear'), state: 'connect', connectedAt: undefined };
    await connectors.refresh('tok-1', endpoint, async () => ({ 'team-1': [connector('c1', 'github'), waiting] }));
    expect([...a.attached.keys()]).toEqual(['github']);
    expect(connectors.local().servers.map(server => [server.name, server.access])).toEqual([['github', 'connected'], ['linear', 'connect']]);
    await connectors.refresh('tok-1', endpoint, async () => ({ 'team-1': [{ ...connector('c1', 'github'), state: 'reconnect' }, waiting] }));
    expect(a.attached.size).toBe(0);
  });

  it('lists only Teamwork connectors with their session status', async () => {
    const f = fakes();
    const connectors = new TeamConnectors(() => {});
    connectors.attach(f.credentials);
    const a = f.scope();
    connectors.attachSession('team-1', a.register, () => ({ state: 'reconnecting' }));
    expect(connectors.local()).toEqual({ servers: [], connectors: false });
    await connectors.refresh('tok-1', endpoint, async () => ({ 'team-1': [connector('c1', 'github')], 'team-2': [{ ...connector('c2', 'linear'), owner: 'me' }] }));
    expect(connectors.local()).toEqual({ connectors: true, servers: [
      { name: 'github', team: 'team-1', owner: 'team', id: 'c1', title: 'github', access: 'connected', state: 'connecting' },
      { name: 'linear', team: 'team-2', owner: 'me', id: 'c2', title: 'linear', access: 'connected', state: 'closed' },
    ] });
    // A server that could not be asked keeps what it said; one with no connectors (a 404) says so.
    await connectors.refresh('tok-1', endpoint, async () => undefined);
    expect(connectors.local().connectors).toBe(true);
    await connectors.refresh('tok-1', endpoint, async () => null);
    expect(connectors.local()).toEqual({ servers: [], connectors: false });
  });
});
