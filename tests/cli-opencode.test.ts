import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { backupPath, connect, connected, disconnect, installedMcp, installMcp, keyVariable, readMcp, uninstallMcp, type McpTemplate, type Paths, type Team } from '../cli/src/opencode.js';
import { exportSkill, SKILL } from '../cli/src/skill.js';

const SERVER = 'https://teamwork.example';
const alpha: Team = { id: 'Alpha-1', name: 'Alpha', models: [{ id: 'deepseek-chat', name: 'DeepSeek', contextWindow: 128000, maxTokens: 8192 }, { id: 'bare', name: 'Bare' }] };
const beta: Team = { id: 'beta2', name: 'Beta', models: [{ id: 'm', name: 'M', contextWindow: 16000 }] };

let root: string, p: Paths;
const config = async () => JSON.parse(await readFile(join(p.dir, 'opencode.json'), 'utf8'));
const skillFile = () => join(p.dir, 'skills', 'teamwork', 'SKILL.md');

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'teamwork-cli-'));
  p = { home: join(root, 'dsh-teamwork'), dir: join(root, 'opencode') };
});
afterEach(() => rm(root, { recursive: true, force: true }));

describe('the OpenCode target', () => {
  it('merges a provider per team into the member\'s settings and undoes only its own keys', async () => {
    const mine = { $schema: 'https://opencode.ai/config.json', theme: 'dark', model: 'anthropic/x', provider: { ollama: { npm: '@ai-sdk/openai-compatible', options: { baseURL: 'http://localhost:11434/v1' } } } };
    await mkdir(p.dir, { recursive: true });
    await writeFile(join(p.dir, 'opencode.json'), JSON.stringify(mine));

    // A dry run says what it would change and writes nothing.
    const planned = await connect(p, SERVER, [alpha], false);
    expect(planned.map((c) => c.action)).toEqual(['change', 'create']);
    expect(await config()).toEqual(mine);
    expect(await readdir(p.dir)).toEqual(['opencode.json']);

    await connect(p, SERVER, [alpha], true);
    const merged = await config();
    expect(merged.theme).toBe('dark');
    expect(merged.model).toBe('anthropic/x');
    expect(merged.provider.ollama).toEqual(mine.provider.ollama);
    expect(merged.provider['teamwork-Alpha-1']).toEqual({
      npm: '@ai-sdk/openai-compatible',
      name: 'Teamwork · Alpha',
      options: { baseURL: `${SERVER}/api/llm/teams/Alpha-1`, apiKey: '{env:DSH_TEAMWORK_ALPHA_1_KEY}' },
      models: { 'deepseek-chat': { name: 'DeepSeek', limit: { context: 128000, output: 8192 } }, bare: { name: 'Bare' } },
    });
    expect(await readFile(skillFile(), 'utf8')).toBe(SKILL);
    expect(JSON.parse(await readFile(backupPath(p), 'utf8'))).toEqual(mine);
    expect(await connected(p)).toEqual(['Alpha-1']);

    // Connecting again changes nothing; a second team adds its provider, its output from the context window.
    expect(await connect(p, SERVER, [alpha], true)).toEqual([]);
    await connect(p, SERVER, [beta], true);
    expect((await config()).provider['teamwork-beta2'].models.m.limit).toEqual({ context: 16000, output: 16000 });
    expect(await connected(p)).toEqual(['Alpha-1', 'beta2']);

    // A change the member made meanwhile survives disconnecting.
    await writeFile(join(p.dir, 'opencode.json'), JSON.stringify({ ...(await config()), theme: 'light' }));
    await disconnect(p, 'Alpha-1', true);
    expect(Object.keys((await config()).provider)).toEqual(['ollama', 'teamwork-beta2']);
    expect(await readFile(skillFile(), 'utf8')).toBe(SKILL);

    await disconnect(p, undefined, true);
    expect(await config()).toEqual({ ...mine, theme: 'light' });
    await expect(readFile(skillFile(), 'utf8')).rejects.toThrow();
    expect(await connected(p)).toEqual([]);
  });

  it('owns a settings file it recreated after the member deleted it', async () => {
    await mkdir(p.dir, { recursive: true });
    await writeFile(join(p.dir, 'opencode.json'), JSON.stringify({ theme: 'dark' }));
    await connect(p, SERVER, [alpha], true);
    await rm(join(p.dir, 'opencode.json'));
    await connect(p, SERVER, [beta], true);
    await disconnect(p, undefined, true);
    expect(await readdir(p.dir)).toEqual(['skills']);
  });

  it('deletes the settings file it created once nothing else is in it', async () => {
    await connect(p, SERVER, [alpha], true);
    expect(Object.keys(await config())).toEqual(['$schema', 'provider']);
    await disconnect(p, undefined, true);
    expect(await readdir(p.dir)).toEqual(['skills']);
    expect(await readdir(join(p.dir, 'skills'))).toEqual([]);
  });

  it('keeps a settings file it created when the member added to it', async () => {
    await connect(p, SERVER, [alpha], true);
    await writeFile(join(p.dir, 'opencode.json'), JSON.stringify({ ...(await config()), theme: 'dark' }));
    await disconnect(p, undefined, true);
    expect(await config()).toEqual({ $schema: 'https://opencode.ai/config.json', theme: 'dark' });
  });

  it('refuses what it did not write', async () => {
    await mkdir(join(p.dir, 'skills', 'teamwork'), { recursive: true });
    await writeFile(skillFile(), 'mine');
    await expect(connect(p, SERVER, [alpha], true)).rejects.toThrow(/did not write/);
    await rm(join(p.dir, 'skills'), { recursive: true });

    await writeFile(join(p.dir, 'opencode.json'), JSON.stringify({ provider: { 'teamwork-Alpha-1': { name: 'by hand' } } }));
    await expect(connect(p, SERVER, [alpha], true)).rejects.toThrow(/did not write/);

    await writeFile(join(p.dir, 'opencode.json'), '{ // comment\n}');
    await expect(connect(p, SERVER, [alpha], true)).rejects.toThrow(/not plain JSON/);

    await rm(join(p.dir, 'opencode.json'));
    await writeFile(join(p.dir, 'opencode.jsonc'), '{}');
    await expect(connect(p, SERVER, [alpha], true)).rejects.toThrow(/opencode\.jsonc/);
    await expect(disconnect(p, 'Alpha-1', true)).rejects.toThrow(/not connected/);
  });

  it('names a team\'s key as the console does', () => {
    expect(keyVariable('aB3_x-Y')).toBe('DSH_TEAMWORK_AB3_X_Y_KEY');
  });
});

describe('team MCP servers in OpenCode', () => {
  const docs: McpTemplate = {
    serverName: 'team-docs', transport: 'streamable-http', url: 'https://mcp.example.com/mcp', description: '',
    headers: { Authorization: 'Bearer ${credential:KEY}', Accept: 'application/json' }, credentials: [{ ref: 'KEY', label: 'Docs key' }],
  };

  it('reads each credential from its own variable, never the team’s gateway key, and undoes only its own entry', async () => {
    await mkdir(p.dir, { recursive: true });
    await writeFile(join(p.dir, 'opencode.json'), JSON.stringify({ mcp: { mine: { type: 'local', command: ['x'] } } }));
    const { variables } = await installMcp(p, { configId: 'c1', teamId: 'Alpha-1', version: 2 }, docs);
    expect(variables).toEqual(['DSH_TEAMWORK_ALPHA_1_MCP_C1_KEY']);
    expect(variables).not.toContain(keyVariable('Alpha-1'));
    expect((await config()).mcp).toEqual({
      mine: { type: 'local', command: ['x'] },
      'teamwork-Alpha-1-team-docs': { type: 'remote', url: 'https://mcp.example.com/mcp', headers: { Authorization: 'Bearer {env:DSH_TEAMWORK_ALPHA_1_MCP_C1_KEY}', Accept: 'application/json' }, oauth: false, enabled: true },
    });
    expect(await installedMcp(p)).toEqual([{ configId: 'c1', teamId: 'Alpha-1', version: 2, key: 'teamwork-Alpha-1-team-docs' }]);

    await uninstallMcp(p, 'c1');
    expect((await config()).mcp).toEqual({ mine: { type: 'local', command: ['x'] } });
    expect(await installedMcp(p)).toEqual([]);
  });

  it('replaces its earlier entry when a new version renames the server', async () => {
    await installMcp(p, { configId: 'c1', teamId: 'Alpha-1', version: 1 }, docs);
    await installMcp(p, { configId: 'c1', teamId: 'Alpha-1', version: 2 }, { ...docs, serverName: 'docs' });
    expect(Object.keys((await config()).mcp as object)).toEqual(['teamwork-Alpha-1-docs']);
    expect(await installedMcp(p)).toEqual([{ configId: 'c1', teamId: 'Alpha-1', version: 2, key: 'teamwork-Alpha-1-docs' }]);
    await expect(installMcp(p, { configId: 'c2', teamId: 'Alpha-1', version: 1 }, { ...docs, serverName: 'docs' })).rejects.toThrow(/Another team MCP server/);
  });

  it('goes with its team on disconnect', async () => {
    await connect(p, SERVER, [alpha], true);
    await installMcp(p, { configId: 'c1', teamId: 'Alpha-1', version: 1 }, docs);
    await disconnect(p, 'Alpha-1', true);
    expect(await readdir(p.dir)).not.toContain('opencode.json');
  });

  it('uninstalls by the server’s own name, and asks for its key when two teams share it', async () => {
    await installMcp(p, { configId: 'c1', teamId: 'Alpha-1', version: 1 }, docs);
    await installMcp(p, { configId: 'c2', teamId: 'Beta-2', version: 1 }, docs);
    await expect(uninstallMcp(p, 'team-docs')).rejects.toThrow(/teamwork-Alpha-1-team-docs, teamwork-Beta-2-team-docs/);
    await uninstallMcp(p, 'teamwork-Beta-2-team-docs');
    await uninstallMcp(p, 'team-docs');
    expect(await installedMcp(p)).toEqual([]);
  });

  it('stays installed through a connect that follows it, and goes with its team on disconnect', async () => {
    await installMcp(p, { configId: 'c1', teamId: 'Alpha-1', version: 1 }, docs);
    await connect(p, SERVER, [alpha], true);
    expect(await installedMcp(p)).toEqual([{ configId: 'c1', teamId: 'Alpha-1', version: 1, key: 'teamwork-Alpha-1-team-docs' }]);
    await disconnect(p, 'Alpha-1', true);
    expect(await readdir(p.dir)).not.toContain('opencode.json');
  });

  it('publishes a remote server from OpenCode as a template, and refuses a literal secret', async () => {
    await mkdir(p.dir, { recursive: true });
    await writeFile(join(p.dir, 'opencode.json'), JSON.stringify({ mcp: {
      Docs: { type: 'remote', url: 'https://mcp.example.com/mcp', headers: { Authorization: 'Bearer {env:DOCS_TOKEN}', Accept: 'application/json' } },
      leaky: { type: 'remote', url: 'https://mcp.example.com/mcp', headers: { 'X-Api-Key': 'sk-live-123' } },
      local: { type: 'local', command: ['x'] },
    } }));
    expect(await readMcp(p, 'Docs')).toEqual({
      serverName: 'docs', transport: 'streamable-http', url: 'https://mcp.example.com/mcp',
      headers: { Authorization: 'Bearer ${credential:DOCS_TOKEN}', Accept: 'application/json' }, credentials: [{ ref: 'DOCS_TOKEN', label: 'DOCS_TOKEN' }],
    });
    await expect(readMcp(p, 'leaky')).rejects.toThrow('literally');
    await expect(readMcp(p, 'local')).rejects.toThrow('not a remote');
  });
});

describe('the CLI package', () => {
  it('is released from the plugin\'s tag, at its version', async () => {
    const version = async (path: string) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8')).version;
    expect(await version('../cli/package.json')).toBe(await version('../package.json'));
  });

  it('carries the plugin\'s licence and notice, which npm packs only from its own folder', async () => {
    const text = (path: string) => readFile(new URL(path, import.meta.url), 'utf8');
    for (const name of ['LICENSE', 'NOTICE']) expect(await text(`../cli/${name}`)).toBe(await text(`../${name}`));
  });
});

describe('the CLI\'s arguments', () => {
  it('reads a document version with --at, and --version alone as the CLI\'s', async () => {
    const { parse } = await import('../cli/src/main.js');
    expect(parse(['knowledge', 'read', 'd1', '--team', 't', '--at', '2', '--json'])).toEqual({ words: ['knowledge', 'read', 'd1'], flags: { team: 't', at: '2', json: 'true' } });
    expect(parse(['--version']).flags).toEqual({ version: 'true' });
  });
});

describe('loops from the CLI', () => {
  const draft = { id: 'd1', loop: null, title: 'Refunds', to: [{ id: 'u-b', name: null, handle: 'bea' }], everyone: false, unreadable: [] };
  let sent: { method: string; url: string; body: unknown }[];
  beforeEach(async () => {
    sent = [];
    process.env.DSH_TEAMWORK_HOME = p.home;
    await mkdir(p.home, { recursive: true });
    await writeFile(join(p.home, 'account.json'), JSON.stringify({ server: SERVER, token: 'tok' }));
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      sent.push({ method: init.method ?? 'GET', url: url.slice(SERVER.length), body: init.body ? JSON.parse(String(init.body)) : undefined });
      const json = url.endsWith('/teams/t1') ? { members: [{ userId: 'u-b', handle: 'Bea' }] } : draft;
      return new Response(JSON.stringify(json), { status: init.method === 'POST' ? 201 : 200 });
    });
  });
  afterEach(() => { vi.unstubAllGlobals(); delete process.env.DSH_TEAMWORK_HOME; });

  it('keeps a draft its member sends, naming members by handle, and changes it with --draft', async () => {
    const { run } = await import('../cli/src/main.js');
    const file = join(root, 'body.md');
    await writeFile(file, 'Is the refund window 30 days?\n');
    const lines: string[] = [];
    const got = await run(['loop', 'open', '--team', 't1', '--kind', 'ask', '--title', 'Refunds', '--file', file, '--to', '@bea', '--refs', 'document:k1', '--due', '2026-12-20T18:00:00+08:00'], (l) => lines.push(l)) as { sent: boolean; url: string };
    expect(sent.map((r) => `${r.method} ${r.url}`)).toEqual(['GET /api/teams/t1', 'POST /api/teams/t1/loop-drafts']);
    expect(sent[1].body).toEqual({ kind: 'ask', title: 'Refunds', body: 'Is the refund window 30 days?', to: ['u-b'], everyone: false, refs: ['document:k1'], dueAt: '2026-12-20T10:00:00.000Z' });
    expect(got.sent).toBe(false);
    expect(got.url).toBe(`${SERVER}/teams/t1/loops/drafts/d1`);
    expect(lines.join('\n')).toContain('Nothing was sent');

    sent = [];
    await run(['loop', 'reply', 'L1', '--team', 't1', '--file', file, '--draft', 'd1', '--json'], () => {});
    expect(sent).toEqual([{ method: 'PUT', url: '/api/teams/t1/loop-drafts/d1', body: { loopId: 'L1', body: 'Is the refund window 30 days?', refs: [] } }]);
  });

  it('asks named members or everyone, never both, and only those in the team', async () => {
    const { run } = await import('../cli/src/main.js');
    const file = join(root, 'body.md');
    await writeFile(file, 'x');
    const open = (...more: string[]) => run(['loop', 'open', '--team', 't1', '--kind', 'ask', '--title', 'T', '--file', file, ...more], () => {});
    await expect(open('--to', '@bea', '--everyone')).rejects.toThrow(/not both/);
    await expect(open()).rejects.toThrow(/not both/);
    await expect(open('--to', '@nobody')).rejects.toThrow(/No member @nobody/);
    await expect(open('--everyone', '--kind', 'chat')).rejects.toThrow(/--kind/);
    sent = [];
    await open('--everyone');
    expect(sent.map((r) => r.method)).toEqual(['POST']);
    expect((sent[0].body as { everyone: boolean; to: string[] }).everyone).toBe(true);
  });

  it('refuses a due time without its offset, more than one subject, and a file it cannot read', async () => {
    const { run } = await import('../cli/src/main.js');
    const file = join(root, 'body.md');
    await writeFile(file, 'x');
    const open = (...more: string[]) => run(['loop', 'open', '--team', 't1', '--kind', 'ask', '--title', 'T', '--everyone', ...more], () => {});
    await expect(open('--file', file, '--due', '2026-12-20T18:00')).rejects.toThrow(/--due/);
    await expect(open('--file', file, '--due', 'Dec 20 2026')).rejects.toThrow(/--due/);
    await expect(open('--file', file, '--subject', 'document:a,artifact:b')).rejects.toThrow(/--subject is one/);
    await expect(open('--file', join(root, 'missing.md'))).rejects.toThrow(/Cannot read --file .*missing\.md: no such file/);
    sent = [];
    await open('--file', file, '--subject', 'artifact:b', '--due', '2026-12-20T10:00:00Z');
    expect(sent[0].body).toMatchObject({ subject: { type: 'artifact', id: 'b' }, dueAt: '2026-12-20T10:00:00.000Z' });
  });

  it('lists every team it can read, and names the ones it cannot', async () => {
    vi.stubGlobal('fetch', async (url: string) => {
      if (url.endsWith('/api/configs')) return new Response(JSON.stringify({ teams: [{ teamId: 't1', teamName: 'One', configs: [] }, { teamId: 't2', teamName: 'Two', configs: [] }] }));
      if (url.includes('/teams/t2/')) return new Response(JSON.stringify({ error: 'not_found' }), { status: 404 });
      return new Response(JSON.stringify({ loops: [] }));
    });
    const { run } = await import('../cli/src/main.js');
    const lines: string[] = [];
    const got = await run(['loop', 'list'], (l) => lines.push(l)) as { teams: { teamId: string }[]; failed: { teamId: string }[] };
    expect(got.teams.map((t) => t.teamId)).toEqual(['t1']);
    expect(got.failed.map((f) => f.teamId)).toEqual(['t2']);
    expect(lines.join('\n')).toMatch(/Could not read team t2/);
  });
});

describe('the Teamwork skill exported for another harness', () => {
  it('writes teamwork/SKILL.md, rewrites its own export, and refuses another skill of that name', async () => {
    const skills = join(root, 'skills');
    expect((await exportSkill(skills)).action).toBe('create');
    const file = join(skills, 'teamwork', 'SKILL.md');
    expect(await readFile(file, 'utf8')).toBe(SKILL);
    expect((await exportSkill(skills)).action).toBe('none');

    await writeFile(file, '---\nname: teamwork\ndescription: an older export\n---\n');
    expect((await exportSkill(skills)).action).toBe('change');
    expect(await readFile(file, 'utf8')).toBe(SKILL);

    await writeFile(file, '---\nname: someone-else\n---\n');
    await expect(exportSkill(skills)).rejects.toThrow(/another skill/);
    expect(await readFile(file, 'utf8')).toBe('---\nname: someone-else\n---\n');
  });
});
