import { test, expect } from 'vitest';
import { mkdtemp, mkdir, readFile, writeFile, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { artifactFiles, artifactTeam, artifactUrl, listText, registerArtifactTool, writeArtifact, LIMITS } from '../src/artifact-tool.js';
import type { Snapshot } from '../src/client.js';

const team = (teamId: string) => ({ teamId, teamName: teamId.toUpperCase(), role: 'member' as const, configs: [] });

test('an artifact goes to the preset team, the only team, or the one named among the member\'s', () => {
  const two: Snapshot = { teams: [team('a'), team('b')] };
  expect(artifactTeam(two, 'b', undefined)).toBe('b');
  expect(artifactTeam({ teams: [team('a')] }, undefined, undefined)).toBe('a');
  expect(artifactTeam(two, undefined, 'a')).toBe('a');
  expect(() => artifactTeam(two, undefined, undefined)).toThrow(/Name the team with teamId: A \(a\), B \(b\)/);
  expect(() => artifactTeam(two, undefined, 'z')).toThrow(/one of your teams/);
  expect(() => artifactTeam(two, 'a', 'b')).toThrow(/preset belongs to team a/);
  expect(() => artifactTeam({ teams: [] }, undefined, undefined)).toThrow(/join a team/);
});

test('an artifact folder is read whole, inside the workspace, and refused before upload when it breaks a rule', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'artifact-tool-'));
  const outside = await mkdtemp(join(tmpdir(), 'artifact-outside-'));
  try {
    await mkdir(join(cwd, 'report', 'img'), { recursive: true });
    await writeFile(join(cwd, 'report', 'index.html'), '<h1>Q4</h1>');
    await writeFile(join(cwd, 'report', 'img', 'chart.svg'), '<svg/>');
    const files = await artifactFiles(cwd, 'html', undefined, 'report');
    expect(files.map((f) => f.path)).toEqual(['img/chart.svg', 'index.html']);

    expect((await artifactFiles(cwd, 'svg', '<svg/>', undefined))).toEqual([{ path: 'index.svg', bytes: new TextEncoder().encode('<svg/>') }]);
    await expect(artifactFiles(cwd, 'html', undefined, outside)).rejects.toThrow(/inside this session's workspace/);
    await expect(artifactFiles(cwd, 'html', undefined, '../')).rejects.toThrow(/inside this session's workspace/);
    await expect(artifactFiles(cwd, 'svg', undefined, 'report')).rejects.toThrow(/needs index.svg/);

    await writeFile(join(cwd, 'report', '.env'), 'SECRET=1');
    await expect(artifactFiles(cwd, 'html', undefined, 'report')).rejects.toThrow(/Hidden files are not published: .env/);
    await rm(join(cwd, 'report', '.env'));

    await writeFile(join(outside, 'secret.txt'), 'x');
    await symlink(join(outside, 'secret.txt'), join(cwd, 'report', 'leak.txt'));
    await expect(artifactFiles(cwd, 'html', undefined, 'report')).rejects.toThrow(/Links are not published: leak.txt/);
    await rm(join(cwd, 'report', 'leak.txt'));

    await writeFile(join(cwd, 'report', 'big.png'), Buffer.alloc(LIMITS.fileBytes + 1));
    await expect(artifactFiles(cwd, 'html', undefined, 'report')).rejects.toThrow(/at most 5 MiB: big.png/);
  } finally {
    await rm(cwd, { recursive: true, force: true });
    await rm(outside, { recursive: true, force: true });
  }
});

test('an opened artifact is written into a new or empty folder of the workspace, and nowhere else', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'artifact-open-'));
  const outside = await mkdtemp(join(tmpdir(), 'artifact-open-outside-'));
  const files = [{ path: 'index.html', bytes: new TextEncoder().encode('<h1>x</h1>') }, { path: 'img/a.svg', bytes: new TextEncoder().encode('<svg/>') }];
  try {
    expect(await writeArtifact(cwd, 'copy', files)).toEqual(['index.html', 'img/a.svg']);
    expect(await readFile(join(cwd, 'copy', 'img', 'a.svg'), 'utf8')).toBe('<svg/>');
    // What was opened publishes again as it was.
    expect((await artifactFiles(cwd, 'html', undefined, 'copy')).map((f) => f.path)).toEqual(['img/a.svg', 'index.html']);
    await expect(writeArtifact(cwd, 'copy', files)).rejects.toThrow(/not empty/);
    await expect(writeArtifact(cwd, join(outside, 'x'), files)).rejects.toThrow(/inside this session's workspace/);
    await expect(writeArtifact(cwd, 'fresh', [{ path: '../escape.html', bytes: new Uint8Array() }])).rejects.toThrow(/outside the artifact/);
  } finally {
    await rm(cwd, { recursive: true, force: true });
    await rm(outside, { recursive: true, force: true });
  }
});

test('a published artifact links to the console route that opens it', () => {
  expect(artifactUrl('https://www.dshteamwork.com', 'team_1', '8Ina8H_vD15J66EjAybnS')).toBe('https://www.dshteamwork.com/teams/team_1/artifacts/8Ina8H_vD15J66EjAybnS');
});

test('a listed page names what open and update take, and how to continue', () => {
  expect(listText([], null)).toBe('No artifacts in this list.');
  const text = listText([{ artifactId: 'art_1', title: 'Q4', kind: 'html', version: 3, owner: 'Lee', updatedAt: '2026-12-01T00:00:00Z', sharing: 'team', url: 'https://t.example/teams/a/artifacts/art_1' }], 'c1');
  expect(text).toContain('"Q4" (html) artifactId art_1, version 3, by Lee');
  expect(text).toContain('More: list again with before c1.');
});

test('list reads a page of the team\'s artifacts for the agent, and takes nothing that publishes', async () => {
  const asked: unknown[][] = [];
  const client = {
    endpoint: 'https://t.example', current: () => ({ teams: [{ teamId: 'a', teamName: 'A' }] }),
    listArtifacts: async (...args: unknown[]) => { asked.push(args.slice(0, 3)); return { artifacts: [{ id: 'art_1', title: 'Q4', kind: 'html', sharing: 'team', owner: { id: 'u', name: null }, currentVersion: 2, updatedAt: '2026-12-01T00:00:00Z', via: 'team' }], next: null, counts: { mine: 0, shared: 1, all: null } }; },
  };
  let tool: any;
  registerArtifactTool({ effect: (f: () => unknown) => f(), tools: { register: (t: unknown) => { tool = t; return () => {}; } } } as never, { client: client as never, preset: () => undefined });
  const exec = { agent: { session: { header: { id: 's', cwd: '/tmp' } } }, signal: new AbortController().signal };
  const page = await tool.execute({ action: 'list', list: 'shared' }, exec);
  expect(asked).toEqual([['a', 'shared', undefined]]);
  expect(page).toEqual({ teamId: 'a', artifacts: [{ artifactId: 'art_1', title: 'Q4', kind: 'html', version: 2, owner: 'u', updatedAt: '2026-12-01T00:00:00Z', sharing: 'team', url: 'https://t.example/teams/a/artifacts/art_1' }] });
  expect(tool.output.presentationMeta({}, page)).toBeNull();
  await tool.execute({ action: 'list' }, exec);
  expect(asked[1]).toEqual(['a', 'mine', undefined]);
  await expect(tool.execute({ action: 'list', content: '<p>' }, exec)).rejects.toThrow();
  await expect(tool.execute({ action: 'create', title: 'x', kind: 'html', content: '<p>', list: 'mine' }, exec)).rejects.toThrow();
});
