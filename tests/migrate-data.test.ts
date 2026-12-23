import { lstat, mkdir, mkdtemp, readFile, rename, rm, symlink, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { computerId } from '../src/computer-id.js';
import { migrateData } from '../src/migrate-data.js';
import { dataPaths, identityCachePath, legacyPaths } from '../src/paths.js';

let home: string, root: string, cache: string;
let old: ReturnType<typeof legacyPaths>, dev: typeof old, next: typeof old;
beforeEach(async () => {
  home = await mkdtemp(join(tmpdir(), 'teamwork-migration-'));
  root = join(home, 'dsh-teamwork');
  await mkdir(root);
  cache = join(root, 'cache.json');
  old = legacyPaths(cache);
  dev = legacyPaths(join(home, 'teamwork-cache.json'));
  next = dataPaths(cache);
});
afterEach(() => rm(home, { recursive: true, force: true }));
const text = (file: string) => readFile(file, 'utf8');
const absent = (file: string) => expect(lstat(file)).rejects.toMatchObject({ code: 'ENOENT' });

it.each(['standard', 'dev'])('retains the %s computer identity across migration and restarts', async layout => {
  const source = layout === 'dev' ? dev : old;
  const original = await computerId(source.host);
  if (layout === 'standard') await computerId(dev.host);
  await migrateData(cache, true);
  expect(await computerId(next.host)).toBe(original);
  await absent(source.host);
  await migrateData(cache, true);
  expect(await computerId(next.host)).toBe(original);
});

it('never replaces a current identity with a legacy identity or a backup', async () => {
  const current = await computerId(next.host);
  const previous = await computerId(old.host);
  const backup = join(home, 'dsh-teamwork-back', 'cache.host.json');
  const unrelated = await computerId(backup);
  await migrateData(cache, true);
  expect(await computerId(next.host)).toBe(current);
  expect(await computerId(old.host)).toBe(previous);
  expect(await computerId(backup)).toBe(unrelated);
});

it('shares one complete computer identity on concurrent first starts', async () => {
  const ids = await Promise.all(Array.from({ length: 16 }, () => computerId(next.host)));
  expect(new Set(ids)).toEqual(new Set([await computerId(next.host)]));
});

it('does not regenerate a broken identity or follow a link to another installation', async () => {
  await writeFile(old.host, '{');
  await expect(computerId(old.host)).rejects.toThrow();
  expect(await text(old.host)).toBe('{');
  if (process.platform === 'win32') return;
  const linkedHost = join(home, 'linked.host.json');
  await symlink(dev.host, linkedHost);
  await expect(computerId(linkedHost)).rejects.toThrow(/regular file/);
  await absent(dev.host);
});

it('moves the standard set by rename without mixing in dev data or touching sockets', async () => {
  await writeFile(dev.token, 'other');
  await writeFile(old.socket, 'untouched');
  const dirs = ['knowledge', 'recovery', 'packages', 'skills', 'skillService', 'exports'] as const;
  for (const key of dirs) await mkdir(old[key]);
  for (const suffix of ['.writes', '.unverified']) await mkdir(old.knowledgeState + suffix);
  await writeFile(join(old.knowledge, 'doc'), 'read-only', { mode: 0o400 });
  const inode = (await lstat(join(old.knowledge, 'doc'))).ino;
  for (const [key, file] of Object.entries(old)) if (key !== 'socket' && !dirs.some(d => d === key)) await writeFile(file, key);
  await migrateData(cache, true);
  expect(identityCachePath(cache)).toBe(cache);
  expect(await text(dev.token)).toBe('other');
  expect(await text(old.socket)).toBe('untouched');
  for (const [key, file] of Object.entries(next)) {
    if (key === 'socket') continue;
    await absent(old[key as keyof typeof old]);
    if (dirs.some(d => d === key)) expect((await lstat(file)).isDirectory()).toBe(true);
    else expect(await text(file)).toBe(key);
    if (process.platform !== 'win32') expect((await lstat(file)).mode & 0o077).toBe(0);
  }
  for (const suffix of ['.writes', '.unverified']) expect((await lstat(next.knowledgeState + suffix)).isDirectory()).toBe(true);
  expect((await lstat(join(next.knowledge, 'doc'))).ino).toBe(inode);
});

it('imports dev only when opted in and persists the identity without reviving logged out credentials', async () => {
  await writeFile(dev.cache, 'snapshot');
  await writeFile(dev.token, 'first');
  await migrateData(cache, true);
  expect(await text(next.token)).toBe('first');
  expect(identityCachePath(cache)).toBe(dev.cache);
  await unlink(next.token);
  await writeFile(old.token, 'stale');
  await writeFile(dev.token, 'stale');
  await migrateData(cache, true);
  await absent(next.token);
  expect(identityCachePath(cache)).toBe(dev.cache);
});

it('leaves custom paths and adjacent accounts alone by default', async () => {
  await writeFile(dev.token, 'custom');
  await migrateData(dev.cache, true);
  await absent(dirname(next.token));
  await migrateData(cache);
  await migrateData(cache, true);
  await absent(next.token);
  expect(await text(dev.token)).toBe('custom');
});

it('allows concurrent imports by the CLI and host', async () => {
  await writeFile(old.token, 'same');
  await writeFile(old.cache, 'snapshot');
  await Promise.all(Array.from({ length: 8 }, () => migrateData(cache)));
  expect(await text(next.cache)).toBe('snapshot');
  expect(await text(next.token)).toBe('same');
  await absent(old.token);
});

it('does not import even non-overlapping credentials into an existing installation', async () => {
  await mkdir(dirname(next.cache));
  await writeFile(next.cache, 'new');
  await writeFile(old.cache, 'old');
  await writeFile(old.token, 'old token');
  await migrateData(cache);
  expect(await text(next.cache)).toBe('new');
  expect(await text(old.cache)).toBe('old');
  expect(await text(old.token)).toBe('old token');
  await absent(next.token);
});

it('resumes an interrupted migration and preserves both sides of a conflict', async () => {
  await writeFile(join(root, '.migration-v1'), 'standard');
  await mkdir(dirname(next.cache));
  await writeFile(next.cache, 'already moved');
  await writeFile(old.token, 'original');
  await mkdir(dirname(next.token));
  await writeFile(next.token, 'conflict');
  await expect(migrateData(cache)).rejects.toThrow(/conflict/);
  expect(await text(next.token)).toBe('conflict');
  expect(await text(old.token)).toBe('original');
  await rename(next.token, join(home, 'backup'));
  await migrateData(cache);
  expect(await text(next.token)).toBe('original');
  expect(await text(next.cache)).toBe('already moved');
});

it.skipIf(process.platform === 'win32')('refuses linked sources and destination parents, ignoring the old socket link', async () => {
  await writeFile(dev.token, 'private');
  await symlink(dev.socket, old.socket);
  await symlink(dev.token, old.token);
  await expect(migrateData(cache)).rejects.toThrow(/Unsafe/);
  await unlink(old.token);
  await rm(dirname(next.token), { recursive: true, force: true });
  await symlink(home, dirname(next.token));
  await expect(migrateData(cache)).rejects.toThrow(/Unsafe/);
  await unlink(dirname(next.token));
  await migrateData(cache);
  expect(await text(dev.token)).toBe('private');
  expect((await lstat(old.socket)).isSymbolicLink()).toBe(true);
});
