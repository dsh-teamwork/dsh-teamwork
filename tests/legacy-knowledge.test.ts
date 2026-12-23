import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { chmod, link, lstat, mkdir, mkdtemp, readFile, realpath, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { removeLegacyKnowledge } from '../src/legacy-knowledge.js';

const temps: string[] = [];
afterEach(async () => { for (const path of temps.splice(0)) await rm(path, { recursive: true, force: true }); });

async function fixture() {
  const base = await mkdtemp(join(await realpath(tmpdir()), 'legacy-teamwork-'));
  temps.push(base);
  const root = join(base, 'knowledge'), state = join(base, 'knowledge.json');
  const path = 'Demo/Space/文档.md', attachment = 'Demo/Space/文档.files/picture.png';
  const doc = join(root, path), file = join(root, attachment);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(doc, '---\nknowledge: d_1@1\n---\nBody', { mode: 0o444 });
  await writeFile(file, 'picture', { mode: 0o444 });
  const digest = createHash('sha256').update('picture').digest().subarray(0, 24).toString('base64url');
  const entry = { teamId: 'team', version: 1, path, attachments: { 'picture.png': { path: attachment, digest } } };
  const ownership: Record<string, string> = {};
  for (const key of [path, attachment]) {
    const s = await lstat(join(root, key), { bigint: true });
    ownership[key] = [s.dev, s.ino, s.birthtimeNs, s.mtimeNs, s.size].join('/');
  }
  const data = { documents: { d_1: entry }, ownership, spaces: [], owner: 'user', excluded: [], committedWrites: [] };
  const save = () => writeFile(state, JSON.stringify(data));
  await save();
  return { base, root, state, path, doc, file, entry, save, ownership, run: () => removeLegacyKnowledge(root, state) };
}

test('removes stamped, verified copies, prunes their empty folders and never repeats the migration', async () => {
  const f = await fixture();
  expect(await f.run()).toEqual({ removed: 2, remaining: [] });
  expect(existsSync(f.root)).toBe(false);
  expect(existsSync(f.state)).toBe(false);
  expect(await f.run()).toEqual({ removed: 0, remaining: [] });
});

test('a matching header never authorizes deleting a changed document or an unrelated file', async () => {
  const f = await fixture();
  await chmod(f.doc, 0o600);
  await writeFile(f.doc, '---\nknowledge: d_1@1\n---\nPersonal update');
  const personal = join(f.root, 'personal');
  await writeFile(personal, 'private');
  const result = await f.run();
  expect(result.removed).toBe(1);
  expect(result.remaining).toContain(f.doc);
  expect(await readFile(f.doc, 'utf8')).toContain('Personal update');
  expect(await readFile(personal, 'utf8')).toBe('private');
  expect(existsSync(f.state)).toBe(false);
});

test('only a matching digest and document header justify removal, even for stamped files', async () => {
  const f = await fixture();
  f.entry.version = 7;
  f.entry.attachments['picture.png'].digest = 'mismatch';
  await f.save();
  expect((await f.run()).removed).toBe(0);
  expect(existsSync(f.file)).toBe(true);
  expect(existsSync(f.doc)).toBe(true);
});

test('missing and damaged indexes leave original files untouched', async () => {
  const f = await fixture();
  await writeFile(f.state, '{');
  expect((await f.run()).remaining).toContain(f.state);
  expect(await readFile(f.state, 'utf8')).toBe('{');
  await rm(f.state);
  expect((await f.run()).remaining).toContain(f.root);
  expect(existsSync(f.doc)).toBe(true);
});

test('a copy without its installation stamp cannot be proved unmodified', async () => {
  const f = await fixture();
  delete f.ownership[f.path];
  await f.save();
  expect((await f.run()).remaining).toContain(f.doc);
  expect(existsSync(f.doc)).toBe(true);
});

test.each(['../Demo/Space/文档.md', 'Demo/../../Space/文档.md', 'Demo/Space/..\\文档.md', '/Demo/Space/文档.md', 'C:/Demo/Space/文档.md'])('refuses unsafe legacy path %s', async path => {
  const f = await fixture();
  f.entry.path = path;
  f.ownership[path] = f.ownership[f.path]!;
  await f.save();
  expect((await f.run()).remaining).toContain(f.state);
  expect(existsSync(f.doc)).toBe(true);
});

test.each(['root', 'folder', 'doc', 'state'] as const)('never traverses a symlink at the %s', async key => {
  const f = await fixture();
  const at = key === 'folder' ? dirname(f.doc) : f[key];
  const moved = join(f.base, 'original');
  await rename(at, moved);
  await symlink(moved, at, key === 'folder' || key === 'root' ? 'dir' : 'file');
  expect((await f.run()).remaining.length).toBeGreaterThan(0);
  expect((await lstat(at)).isSymbolicLink()).toBe(true);
  expect(existsSync(f.doc)).toBe(true);
});

test('does not chmod or delete a hardlinked file, recovery batch or unknown staging file', async () => {
  const f = await fixture();
  await link(f.doc, join(f.base, 'saved'));
  for (const folder of [f.root + '-recovery', f.state + '.writes']) {
    await mkdir(folder);
    await writeFile(join(folder, 'notes'), 'preserve');
  }
  const result = await f.run();
  expect(result.remaining).toEqual(expect.arrayContaining([f.doc, f.root + '-recovery', f.state + '.writes']));
  expect((await lstat(f.doc)).nlink).toBe(2);
});

test('removes only the verified generation in quarantine', async () => {
  const f = await fixture();
  const held = f.state + '.unverified';
  await mkdir(held);
  const key = createHash('sha256').update(f.path).digest('hex');
  await rename(f.doc, join(held, key));
  await writeFile(join(held, key + '.other'), 'unverified');
  expect(await f.run()).toMatchObject({ removed: 2, remaining: expect.arrayContaining([held]) });
  expect(await readFile(join(held, key + '.other'), 'utf8')).toBe('unverified');
});
