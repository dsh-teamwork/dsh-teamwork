import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CommandError, parse, runTeamCommand, stateHelp, type TeamCalls } from '../src/team-commands.js';

/** A caller that records each request and answers from `answers`, by method and path. */
function calls(cwd: string, over: Partial<TeamCalls> = {}, answers: Record<string, unknown> = {}) {
  const sent: { method: string; path: string; body: unknown }[] = [];
  const api: TeamCalls = {
    server: 'https://teamwork.example', cwd,
    teamIds: async () => ['t1', 't2'],
    defaultTeam: async () => undefined,
    call: async (method, path, body) => { sent.push({ method, path, body }); return answers[`${method} ${path}`] ?? {}; },
    ...over,
  };
  return { api, sent };
}
const run = async (api: TeamCalls, line: string | string[]) => {
  const { words, flags } = parse(typeof line === 'string' ? line.trim().split(/\s+/) : line);
  return runTeamCommand(api, words, flags);
};

describe('the team commands', () => {
  it('renames only the title and returns a link without echoing the document body', async () => {
    const path = 'teams/t1/knowledge/documents/d1';
    const { api, sent } = calls('.', {}, { [`PATCH ${path}`]: { id: 'd1', title: 'Daily notes', text: 'body' } });
    await expect(run(api, 'knowledge rename d1 --team t1')).rejects.toThrow(/--title/);
    const { result } = await run(api, ['knowledge', 'rename', 'd1', '--team', 't1', '--title', 'Daily notes']);
    expect(sent).toEqual([{ method: 'PATCH', path, body: { title: 'Daily notes' } }]);
    expect(result).toEqual({ id: 'd1', title: 'Daily notes', teamId: 't1', url: 'https://teamwork.example/teams/t1/knowledge/d1' });
  });

  it('executes the shared page examples shown in CLI help', async () => {
    const name = 'teamwork';
    const cwd = await mkdtemp(join(tmpdir(), 'page-help-'));
    const help = stateHelp();
    const query = JSON.parse(help.match(/query\.json: (\{.*\})/)![1]!);
    const data = JSON.parse(help.match(/e\.g\. (\{[^}]*\})/)![1]!);
    await writeFile(join(cwd, 'query.json'), JSON.stringify(query));
    await writeFile(join(cwd, 'record.json'), JSON.stringify(data));
    const { api, sent } = calls(cwd, { defaultTeam: async () => 'TEAM' });
    for (const line of help.split('\n').map(s => s.trim()).filter(s => s.startsWith(`${name} `))) {
      const got = await run(api, line.slice(name.length).replace('VERSION', '2').replace('REV', '1'));
      const url = 'https://teamwork.example/teams/TEAM/artifacts/PAGE';
      expect(got.result).toMatchObject({ url });
      expect(got.lines.join('')).toContain(url);
    }
    expect(sent.map(r => r.method)).toEqual(['GET', 'GET', 'POST', 'PUT']);
    expect(sent[2]?.body).toEqual(query);
    expect(sent[3]).toMatchObject({ path: 'teams/TEAM/artifacts/PAGE/state/orders/1?version=2', body: { rev: 1, data } });
  });

  it('reads and updates page records without publishing a version', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'page-data-'));
    const query = { collection: 'metrics', where: [], orderBy: [{ field: 'amount', dir: 'asc' }], limit: 10 };
    await writeFile(join(cwd, 'query.json'), JSON.stringify(query));
    await writeFile(join(cwd, 'record.json'), '{"amount":42}');
    const { api, sent } = calls(cwd);
    const base = 'teams/t/artifacts/a/state';
    await expect(run(api, 'artifact state get a --team t')).rejects.toThrow('--path');
    await expect(run(api, 'artifact state dictionary a --team t --path metrics/today')).rejects.toThrow('--path');
    await run(api, 'artifact state dictionary a --team t');
    await run(api, 'artifact state get a --team t --path metrics/today');
    await run(api, 'artifact state query a --team t --file query.json');
    const put = 'artifact state put a --team t --file record.json --base-version 3 --path metrics/today --rev';
    for (const rev of [0, 4]) await run(api, `${put} ${rev}`);
    await expect(run(api, `${put} -1`)).rejects.toThrow('--rev');
    await expect(run(api, `${put} 2 --path ../bad`)).rejects.toThrow('path');
    await writeFile(join(cwd, 'record.json'), 'null');
    await expect(run(api, `${put} 2`)).rejects.toThrow('JSON object');
    expect(sent).toEqual([
      { method: 'GET', path: `${base}:dictionary` },
      { method: 'GET', path: `${base}/metrics/today` },
      { method: 'POST', path: `${base}:query`, body: query },
      ...[0, 4].map(rev => ({ method: 'PUT', path: `${base}/metrics/today?version=3`, body: { rev, data: { amount: 42 } } })),
    ]);
  });

  it('keeps page and record versions separate while continuing a filtered collection', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'page-cursor-'));
    const query = { collection: 'orders', before: 'cursor', limit: 1 };
    await writeFile(join(cwd, 'query.json'), JSON.stringify(query));
    const page = { version: 7, total: 2, next: null, docs: [{ path: 'orders/1', data: { amount: 4 }, rev: 3 }] };
    const { api, sent } = calls(cwd, {}, { 'POST teams/t/artifacts/p/state:query': page });
    const line = 'artifact state query p --team t --file query.json';
    await expect(run(api, `${line} --before cursor`)).rejects.toThrow('query file');
    const got = await run(api, line);
    expect(sent).toHaveLength(1);
    expect(sent[0]?.body).toEqual(query);
    expect(got.result).toMatchObject({ ...page, artifactId: 'p', teamId: 't' });
  });

  it('keeps large integers exact in filters and writes or refuses before sending them', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'page-numbers-'));
    const { api, sent } = calls(cwd, { defaultTeam: async () => 't' });
    await writeFile(join(cwd, 'record.json'), '{"order":9007199254740993}');
    await writeFile(join(cwd, 'query.json'), '{"collection":"orders","where":[{"field":"order","op":"==","value":9007199254740993}]}');
    for (const line of ['query p --file query.json', 'put p --path orders/1 --base-version 2 --rev 1 --file record.json']) {
      const result = run(api, `artifact state ${line}`);
      if ('rawJSON' in JSON) {
        await result;
        expect(JSON.stringify(sent.at(-1)?.body)).toContain('9007199254740993');
      } else {
        await expect(result).rejects.toThrow(/large JSON number/);
        expect(sent).toHaveLength(0);
      }
    }
    await writeFile(join(cwd, 'record.json'), '{}');
    await expect(run(api, 'artifact state put p --path orders/1 --base-version 9007199254740993 --rev 1 --file record.json')).rejects.toThrow('--base-version');
  });

  it('lists both page collections, follows a cursor and reads metadata and version notes', async () => {
    const item = { id: 'p', title: 'Orders', currentVersion: 2, kind: 'html', sharing: 'team' };
    const { api, sent } = calls('/tmp', { defaultTeam: async () => 't' }, {
      'GET teams/t/artifacts?list=mine': { artifacts: [], counts: { mine: 0, shared: 51 }, next: null },
      'GET teams/t/artifacts?list=shared': { artifacts: [item], counts: { mine: 0, shared: 51 }, next: 'a+b' },
      'GET teams/t/artifacts?list=shared&before=a%2Bb': { artifacts: [item], counts: { mine: 0, shared: 51 }, next: null },
      'GET teams/t/artifacts/p': { ...item, access: 'reader', versions: [{ number: 2, note: 'Today' }] },
    });
    const url = 'https://teamwork.example/teams/t/artifacts/p';
    expect((await run(api, 'artifact list')).result).toMatchObject({ list: 'mine', counts: { shared: 51 } });
    const shared = await run(api, 'artifact list --list shared');
    expect(shared.result).toMatchObject({ teamId: 't', list: 'shared', next: 'a+b', artifacts: [{ ...item, url }] });
    expect(shared.lines.join(' ')).toContain('--before a+b');
    expect((await run(api, 'artifact list --list shared --before a+b')).result).toMatchObject({ next: null });
    const detail = await run(api, 'artifact read p');
    expect(detail.result).toMatchObject({ teamId: 't', url, access: 'reader', versions: [{ number: 2 }] });
    expect(detail.lines.join(' ')).toContain('Today');
    await expect(run(api, 'artifact list --list team')).rejects.toThrow('--list');
    await expect(run(api, 'artifact list --before --team t')).rejects.toThrow('--before');
    await expect(run(api, 'artifact read')).rejects.toThrow('artifact');
    expect(sent).toHaveLength(4);
  });

  it('rejects collaboration commands before contacting the server', async () => {
    const { api, sent } = calls('/tmp');
    await expect(run(api, 'artifact state delete p --team t1')).rejects.toThrow('artifact state dictionary | get | query | put');
    for (const action of ['comments', 'reply', 'resolve', 'listen', 'claim']) {
      await expect(run(api, `artifact ${action} p --team t1`)).rejects.toThrow('artifact list | read | create | update');
    }
    expect(sent).toEqual([]);
  });

  it('lists members with their mentions, and proposes a new document under its folder names', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'team-commands-'));
    await writeFile(join(dir, 'new.md'), 'Body');
    const { api, sent } = calls(dir, {}, {
      'GET teams/t1': { members: [{ userId: 'u1', name: 'Ada', handle: 'ada', role: 'admin' }, { userId: 'u2', name: null, handle: 'bo', role: 'member' }] },
      'GET teams/t1/knowledge': { spaces: [{ id: 's1', folders: [{ id: 'f1', parentId: '', name: 'Ops' }, { id: 'f2', parentId: 'f1', name: 'On call' }] }] },
      'POST teams/t1/knowledge/proposals': { id: 'p1', state: 'pending', documentId: '', documentTitle: 'Runbook' },
    });
    expect((await run(api, 'team members --team t1')).lines).toEqual(['https://teamwork.example/teams/t1/home', '@ada  Ada  admin  @[Ada](u1)', '@bo  bo  member  @[bo](u2)']);
    const added = await run(api, 'knowledge create --team t1 --space s1 --folder f2 --title Runbook --file new.md --note Why');
    expect(sent.at(-1)!.body).toEqual({ spaceId: 's1', folders: ['Ops', 'On call'], title: 'Runbook', text: 'Body', note: 'Why' });
    expect(added.lines).toEqual(['Proposed Runbook (pending); an editor of the space decides. Proposal p1: https://teamwork.example/teams/t1/knowledge/proposals/p1']);
  });

  it('takes the team the caller means when --team is left out, and asks for it when none is plain', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'team-commands-'));
    const one = calls(dir, { defaultTeam: async () => 'bound' }, { 'GET teams/bound/knowledge': { spaces: [{ id: 's1', name: 'Handbook', canEdit: true, edits: 'review', folders: [], documents: [{ id: 'd', title: 'Guide', folderId: '', currentVersion: 2, text: 'not for the directory' }] }] }, 'GET teams/other/knowledge': { spaces: [] } });
    const directory = await run(one.api, 'knowledge tree');
    const url = 'https://teamwork.example/teams/bound/knowledge';
    expect(directory.result).toMatchObject({ url, spaces: [{ url: `${url}/spaces/s1`, documents: [{ url: `${url}/d` }] }] });
    expect(directory.lines).toEqual([`s1  Handbook  (your change lands directly)  ${url}/spaces/s1`, `  d  "Guide"  v2  ${url}/d`]);
    expect(JSON.stringify(directory)).not.toContain('not for the directory');
    expect((await run(one.api, 'knowledge tree --team other')).lines).toEqual(['You read no knowledge space in this team.', 'https://teamwork.example/teams/other/knowledge']);
    expect(one.sent.map((r) => r.path)).toEqual(['teams/bound/knowledge', 'teams/other/knowledge']);
    await expect(run(calls(dir).api, 'knowledge read d1')).rejects.toThrow(/--team is required/);
  });

  it('searches every team with the whole query, and says which team it could not search', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'team-commands-'));
    const { api, sent } = calls(dir, {
      call: async (method, path) => {
        sent.push({ method, path, body: undefined });
        if (path.startsWith('teams/t2/')) throw new CommandError('The server refused (404 not_found)');
        return { total: 1, next: null, results: [{ id: 'd1', title: 'Refunds', version: 3, heading: 'Window', snippet: '30 days' }] };
      },
    });
    const { result, lines } = await run(api, 'knowledge search refund window');
    const url = 'https://teamwork.example/teams/t1/knowledge/d1';
    expect(result).toMatchObject({ results: [{ url }], teams: [{ teamId: 't1', total: 1, next: null }], failed: [{ teamId: 't2' }] });
    expect(sent.map((r) => r.path)).toEqual(['teams/t1/knowledge/search?q=refund+window', 'teams/t2/knowledge/search?q=refund+window']);
    expect(lines).toEqual([`Refunds  (document d1, team t1, version 3)  ${url}`, '  Window: 30 days', 'Could not search team t2: The server refused (404 not_found)']);
  });

  it('continues each search in the same team and never says nothing was found on partial failure', async () => {
    const { api } = calls('/tmp', { call: async (_, path) => {
      if (path.startsWith('teams/t2/')) throw new CommandError('Access denied');
      if (path.endsWith('q=none')) return { total: 0, next: null, results: [] };
      return { total: 31, next: path.endsWith('q=order&before=30%2B') ? null : '30+', results: [{ id: 'd', title: 'Notes', version: 2 }] };
    } });
    const first = await run(api, 'knowledge search order');
    expect(first.lines.join(' ')).toContain('--team t1 --before 30+');
    await expect(run(api, 'knowledge search order --before 30+')).rejects.toThrow('--team');
    const last = await run(api, 'knowledge search order --team t1 --before 30+');
    expect(last.result).toMatchObject({ teamId: 't1', total: 31, next: null, url: 'https://teamwork.example/teams/t1/knowledge' });
    const failed = await run(api, 'knowledge search none');
    expect(failed.lines.join(' ')).not.toContain('Nothing found');
    expect(failed.lines.join(' ')).toContain('Access denied');
  });

  it('links a requested historical version and keeps record data separate from the page link', async () => {
    const data = { url: 'https://source.example/' };
    const { api } = calls('/tmp', { defaultTeam: async () => 'team/a' }, {
      'GET teams/team%2Fa/knowledge/documents/a%3Fb?version=2': { id: 'a?b', version: 2, currentVersion: 5, archived: true, title: 'History', text: 'Body', attachments: [{ id: 'A' }] },
      'GET teams/team%2Fa/artifacts/a/state/orders/1': { data, rev: 2 },
    });
    const doc = await run(api, 'knowledge read a?b --at 2');
    const url = 'https://teamwork.example/teams/team%2Fa/knowledge/a%3Fb?version=2';
    expect(doc.result).toMatchObject({ teamId: 'team/a', url, text: 'Body', version: 2, currentVersion: 5, archived: true, attachments: [{ id: 'A' }] });
    expect(doc.lines.join('')).toContain(url);
    expect((await run(api, 'artifact state get a --path orders/1')).result).toEqual({ teamId: 'team/a', artifactId: 'a', data, rev: 2, url: 'https://teamwork.example/teams/team%2Fa/artifacts/a' });
  });

  it('links each loop and draft in both output formats', async () => {
    const { api } = calls('/tmp', { defaultTeam: async () => 't' }, {
      'GET teams/t/loops?box=waiting': { loops: [{ id: 'l', owner: { handle: 'a' }, progress: { replied: 0, total: 1 } }] },
      'GET teams/t/loop-drafts': { drafts: [{ id: 'd', everyone: true, title: 'Draft' }] },
    });
    const loops = await run(api, 'loop list --team t');
    const drafts = await run(api, 'loop draft list');
    const url = 'https://teamwork.example/teams/t/loops';
    expect(loops.result).toMatchObject({ teams: [{ url, loops: [{ url: `${url}/l` }] }] });
    expect(drafts.result).toMatchObject({ url, drafts: [{ url: `${url}/drafts/d` }] });
    expect(loops.lines.join('')).toContain(`${url}/l`);
    expect(drafts.lines.join('')).toContain(`${url}/drafts/d`);
  });

  it('reads --file and --directory from the caller\'s folder, and sends an artifact as multipart', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'team-commands-'));
    await writeFile(join(dir, 'change.md'), '# Refunds\n\n45 days.\n');
    await mkdir(join(dir, 'deck'));
    await writeFile(join(dir, 'deck', 'index.html'), '<!doctype html><title>Deck</title>');
    const { api, sent } = calls(dir, { defaultTeam: async () => 't1' }, {
      'POST teams/t1/knowledge/documents/d1/proposals': { id: 'p1', state: 'pending' },
      'POST teams/t1/artifacts': { id: 'a1', version: 1, title: 'Deck' },
    });
    expect((await run(api, ['knowledge', 'update', 'd1', '--base-version', '3', '--file', 'change.md', '--note', 'Longer window'])).lines)
      .toEqual(['Proposed (pending); an editor of the space decides. Proposal p1: https://teamwork.example/teams/t1/knowledge/proposals/p1']);
    expect(sent[0]!.body).toEqual({ baseVersion: 3, text: '# Refunds\n\n45 days.\n', note: 'Longer window' });
    // Each answer carries where the member opens what was made, for the agent to hand on.
    const made = await run(api, 'artifact create --title Deck --directory deck');
    expect(made.lines[0]).toBe('Published Deck as artifact a1, version 1: https://teamwork.example/teams/t1/artifacts/a1');
    expect(made.result).toMatchObject({ id: 'a1', url: 'https://teamwork.example/teams/t1/artifacts/a1' });
    const form = sent[1]!.body as FormData;
    expect(form).toBeInstanceOf(FormData);
    expect(JSON.parse(String(form.get('meta')))).toEqual({ title: 'Deck', kind: 'html', note: '' });
    expect(await (form.get('index.html') as Blob).text()).toBe('<!doctype html><title>Deck</title>');
    await expect(run(api, 'knowledge create --space s1 --title T --file missing.md --note n')).rejects.toThrow(/Cannot read --file missing\.md: no such file/);
  });

  it('only keeps a loop\'s draft, and names the command it was run as in its usage', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'team-commands-'));
    await writeFile(join(dir, 'ask.md'), 'Is it 30 days?');
    const draft = { id: 'd9', loop: null, title: 'Refunds', to: [], everyone: true, unreadable: [] };
    const { api, sent } = calls(dir, { defaultTeam: async () => 't1' }, { 'POST teams/t1/loop-drafts': draft });
    const { lines } = await run(api, 'loop draft request --kind ask --title Refunds --file ask.md --everyone');
    expect(sent.map((r) => `${r.method} ${r.path}`)).toEqual(['POST teams/t1/loop-drafts']);
    expect(lines[0]).toContain('Nothing was sent');
    expect(lines[1]).toContain('https://teamwork.example/teams/t1/loops/drafts/d9');
    await expect(run(api, 'loop close L1')).rejects.toThrow('teamwork loop list | read | draft list | draft request | draft reply');
  });
});
