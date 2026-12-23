import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CommandError, parse, runTeamCommand, splitWords, stateHelp, type TeamCalls } from '../src/team-commands.js';

/** A caller that records each request and answers from `answers`, by method and path. */
function calls(cwd: string, over: Partial<TeamCalls> = {}, answers: Record<string, unknown> = {}) {
  const sent: { method: string; path: string; body: unknown }[] = [];
  const api: TeamCalls = {
    name: '/teamwork-cli', server: 'https://teamwork.example', cwd,
    teamIds: async () => ['t1', 't2'],
    defaultTeam: async () => undefined,
    call: async (method, path, body) => { sent.push({ method, path, body }); return answers[`${method} ${path}`] ?? {}; },
    ...over,
  };
  return { api, sent };
}
const run = (api: TeamCalls, line: string) => { const { words, flags } = parse(splitWords(line)); return runTeamCommand(api, words, flags); };

describe('a /teamwork-cli line, split as a shell would', () => {
  it('keeps quoted phrases together and drops the spaces between words', () => {
    expect(splitWords(' knowledge  search "refund window" --team t1 ')).toEqual(['knowledge', 'search', 'refund window', '--team', 't1']);
    expect(splitWords(`loop open --title 'Say "when"' --to @a,@b`)).toEqual(['loop', 'open', '--title', 'Say "when"', '--to', '@a,@b']);
    expect(splitWords('--title "say \\"hi\\"" --note ""')).toEqual(['--title', 'say "hi"', '--note', '']);
    expect(() => splitWords('knowledge search "open')).toThrow(CommandError);
  });

  it('reads the same words and flags as the CLI', () => {
    expect(parse(splitWords('knowledge read d1 --team t --at 2'))).toEqual({ words: ['knowledge', 'read', 'd1'], flags: { team: 't', at: '2' } });
  });
});

describe('the team commands, for the CLI and /teamwork-cli alike', () => {
  it.each(['teamwork', '/teamwork-cli'] as const)('executes the shared page examples shown by %s', async (name) => {
    const cwd = await mkdtemp(join(tmpdir(), 'page-help-'));
    const help = stateHelp(name);
    if (name === '/teamwork-cli') expect(help).not.toMatch(/--json|--team/);
    const query = JSON.parse(help.match(/query\.json: (\{.*\})/)![1]!);
    const data = JSON.parse(help.match(/e\.g\. (\{[^}]*\})/)![1]!);
    await writeFile(join(cwd, 'query.json'), JSON.stringify(query));
    await writeFile(join(cwd, 'record.json'), JSON.stringify(data));
    const { api, sent } = calls(cwd, { name, defaultTeam: async () => 'TEAM' });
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
    await run(api, 'artifact state get a --team t');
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

  it('rejects collaboration commands before contacting the server', async () => {
    const { api, sent } = calls('/tmp');
    await expect(run(api, 'artifact state delete p --team t1')).rejects.toThrow('artifact state get | query | put');
    for (const action of ['comments', 'reply', 'resolve', 'listen', 'claim']) {
      await expect(run(api, `artifact ${action} p --team t1`)).rejects.toThrow('artifact create | update');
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
    expect((await run(api, 'members --team t1')).lines).toEqual(['https://teamwork.example/teams/t1/home', '@ada  Ada  admin  @[Ada](u1)', '@bo  bo  member  @[bo](u2)']);
    const added = await run(api, 'knowledge add --team t1 --space s1 --folder f2 --title Runbook --file new.md --note Why');
    expect(sent.at(-1)!.body).toEqual({ spaceId: 's1', folders: ['Ops', 'On call'], title: 'Runbook', text: 'Body', note: 'Why' });
    expect(added.lines).toEqual(['Proposed Runbook (pending); an editor of the space decides. Proposal p1: https://teamwork.example/teams/t1/knowledge/proposals/p1']);
  });

  it('takes the team the caller means when --team is left out, and asks for it when none is plain', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'team-commands-'));
    const one = calls(dir, { defaultTeam: async () => 'bound' }, { 'GET teams/bound/knowledge': { spaces: [{ id: 's1', name: 'Handbook', canEdit: true, edits: 'review', folders: [], documents: [{ id: 'd', title: 'Guide', folderId: '', currentVersion: 2, text: 'not for the directory' }] }] }, 'GET teams/other/knowledge': { spaces: [] } });
    const directory = await run(one.api, 'knowledge spaces');
    const url = 'https://teamwork.example/teams/bound/knowledge';
    expect(directory.result).toMatchObject({ url, spaces: [{ url: `${url}/spaces/s1`, documents: [{ url: `${url}/d` }] }] });
    expect(directory.lines).toEqual([`s1  Handbook  (your change lands directly)  ${url}/spaces/s1`, `  d  "Guide"  v2  ${url}/d`]);
    expect(JSON.stringify(directory)).not.toContain('not for the directory');
    expect((await run(one.api, 'knowledge spaces --team other')).lines).toEqual(['You read no knowledge space in this team.', 'https://teamwork.example/teams/other/knowledge']);
    expect(one.sent.map((r) => r.path)).toEqual(['teams/bound/knowledge', 'teams/other/knowledge']);
    await expect(run(calls(dir).api, 'knowledge read d1')).rejects.toThrow(/--team is required/);
  });

  it('searches every team with the whole query, and says which team it could not search', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'team-commands-'));
    const { api, sent } = calls(dir, {
      call: async (method, path) => {
        sent.push({ method, path, body: undefined });
        if (path.startsWith('teams/t2/')) throw new CommandError('The server refused (404 not_found)');
        return { results: [{ id: 'd1', title: 'Refunds', version: 3, heading: 'Window', snippet: '30 days' }] };
      },
    });
    const { result, lines } = await run(api, 'knowledge search refund window');
    const url = 'https://teamwork.example/teams/t1/knowledge/d1';
    expect(result).toMatchObject({ results: [{ url }] });
    expect(sent.map((r) => r.path)).toEqual(['teams/t1/knowledge/search?q=refund+window', 'teams/t2/knowledge/search?q=refund+window']);
    expect(lines).toEqual([`Refunds  (document d1, team t1, version 3)  ${url}`, '  Window: 30 days', 'Could not search team t2: The server refused (404 not_found)']);
  });

  it('links a requested historical version and keeps record data separate from the page link', async () => {
    const data = { url: 'https://source.example/' };
    const { api } = calls('/tmp', { defaultTeam: async () => 'team/a' }, {
      'GET teams/team%2Fa/knowledge/documents/a%3Fb?version=2': { id: 'a?b', version: 2, title: 'History', text: 'Body' },
      'GET teams/team%2Fa/artifacts/a/state/orders/1': { data, rev: 2 },
    });
    const doc = await run(api, 'knowledge read a?b --at 2');
    const url = 'https://teamwork.example/teams/team%2Fa/knowledge/a%3Fb?version=2';
    expect(doc.result).toMatchObject({ url, text: 'Body' });
    expect(doc.lines.join('')).toContain(url);
    expect((await run(api, 'artifact state get a --path orders/1')).result).toEqual({ data, rev: 2, url: 'https://teamwork.example/teams/team%2Fa/artifacts/a' });
  });

  it('links each loop and draft in both output formats', async () => {
    const { api } = calls('/tmp', { defaultTeam: async () => 't' }, {
      'GET teams/t/loops?box=waiting': { loops: [{ id: 'l', owner: { handle: 'a' }, progress: { replied: 0, total: 1 } }] },
      'GET teams/t/loop-drafts': { drafts: [{ id: 'd', everyone: true, title: 'Draft' }] },
    });
    const loops = await run(api, 'loop list --team t');
    const drafts = await run(api, 'loop drafts');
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
    expect((await run(api, 'knowledge propose d1 --base-version 3 --file change.md --note "Longer window"')).lines)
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
    await expect(run(api, 'knowledge add --space s1 --title T --file missing.md --note n')).rejects.toThrow(/Cannot read --file missing\.md: no such file/);
  });

  it('only keeps a loop\'s draft, and names the command it was run as in its usage', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'team-commands-'));
    await writeFile(join(dir, 'ask.md'), 'Is it 30 days?');
    const draft = { id: 'd9', loop: null, title: 'Refunds', to: [], everyone: true, unreadable: [] };
    const { api, sent } = calls(dir, { defaultTeam: async () => 't1' }, { 'POST teams/t1/loop-drafts': draft });
    const { lines } = await run(api, 'loop open --kind ask --title Refunds --file ask.md --everyone');
    expect(sent.map((r) => `${r.method} ${r.path}`)).toEqual(['POST teams/t1/loop-drafts']);
    expect(lines[0]).toContain('Nothing was sent');
    expect(lines[1]).toContain('https://teamwork.example/teams/t1/loops/drafts/d9');
    await expect(run(api, 'loop close L1')).rejects.toThrow('/teamwork-cli loop list | read | drafts | open | reply');
  });
});
