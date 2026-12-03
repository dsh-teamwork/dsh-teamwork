import { expect, test } from 'vitest';
import { mkdir, mkdtemp, readdir, readFile, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { archiveDirectory, archiveOf, archiveUsage, pruneArchives, recordDownload, recordInstalled } from '../src/package-archives.js';

const digest = (c: string) => `${c.repeat(64)}.tgz`;

test('archiveOf names only an archive directly in Teamwork\'s folder', () => {
  const cachePath = '/home/me/.dsh/dsh-teamwork/cache.json';
  const folder = archiveDirectory(cachePath);
  expect(archiveOf(pathToFileURL(join(folder, digest('a'))).href, cachePath)).toBe(digest('a'));
  expect(archiveOf(`file:${join(folder, digest('b'))}`, cachePath)).toBe(digest('b'));
  expect(archiveOf(`file:${join(folder, 'nested', digest('a'))}`, cachePath)).toBeUndefined();
  expect(archiveOf(`file:${join(folder, 'plugin.tgz')}`, cachePath)).toBeUndefined();
  expect(archiveOf(`file:/elsewhere/${digest('a')}`, cachePath)).toBeUndefined();
  expect(archiveOf('npm:fixture@1.0.0', cachePath)).toBeUndefined();
  expect(archiveOf(undefined, cachePath)).toBeUndefined();
});

test('pruneArchives removes only settled archives this profile downloaded that no profile installs', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'teamwork-archives-'));
  try {
    const cachePath = join(dir, 'cache.json');
    // No folder yet: nothing to do.
    expect(await pruneArchives(cachePath, new Set())).toEqual([]);
    const folder = archiveDirectory(cachePath);
    await mkdir(folder, { recursive: true });
    const old = new Date(Date.now() - 3600_000);
    const files = [digest('a'), digest('b'), digest('c'), digest('d'), digest('e'), `${digest('f')}.9a8b.tmp`, `${digest('9')}.1234.tmp`, 'README.md'];
    for (const name of files) { await writeFile(join(folder, name), 'x'); await utimes(join(folder, name), old, old); }
    // e was written just now: maybe a download still being installed.
    await writeFile(join(folder, digest('e')), 'x');
    await writeFile(join(folder, `${digest('9')}.1234.tmp`), 'x');
    const me = '1111111111111111', other = '2222222222222222';
    for (const c of ['a', 'b', 'c', 'e']) await recordDownload(cachePath, digest(c), me);
    // Another profile installs c; d was downloaded before records, by whoever.
    await recordInstalled(cachePath, new Set([digest('c')]), other);
    const installed = new Set([digest('a')]);
    expect(await archiveUsage(cachePath, installed, me)).toEqual({ removed: 1, removedBytes: 2, kept: 1 });
    expect((await pruneArchives(cachePath, installed, me)).sort()).toEqual([digest('b'), `${digest('f')}.9a8b.tmp`]);
    expect((await readdir(folder)).filter(name => name !== '.profiles').sort())
      .toEqual(['README.md', digest('a'), digest('c'), digest('d'), digest('e'), `${digest('9')}.1234.tmp`].sort());
    // The record forgets what it removed and keeps what this profile installs.
    expect(JSON.parse(await readFile(join(folder, '.profiles', `${me}.json`), 'utf8'))).toEqual({ downloaded: [digest('a'), digest('c'), digest('e')], installed: [digest('a')] });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
