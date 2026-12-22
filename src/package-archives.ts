/**
 * Teamwork's private, content-addressed plugin archives: `<packages>/{sha256}.tgz`, written by
 * `TeamworkClient.downloadPackage` and installed by DSH's plugin manager from that `file:` path.
 *
 * An installed bundle keeps its archive: the profile names the file as the bundle's source, so the host's later
 * installs and repairs read it again. Everything else this profile downloaded (archives of bundles since removed,
 * downloads whose install failed or was cancelled, a temporary file a crash left) is only a copy of a team's private
 * package, and signing out removes it.
 */
import { dataPaths, identityCachePath, legacyPaths } from './paths.js';
import { createHash, randomBytes } from 'node:crypto';
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ARCHIVE = /^[a-f0-9]{64}\.tgz$/;
/** A download in flight: `{sha256}.tgz.{random}.tmp`, renamed into place once it is whole. */
const TEMPORARY = /^[a-f0-9]{64}\.tgz\.[a-f0-9]+\.tmp$/;
/** A file touched this recently may be a download or an install in progress, and is never removed. */
const SETTLE_MS = 10 * 60 * 1000;

export function archiveDirectory(cachePath: string) { return dataPaths(cachePath).packages; }

/**
 * Every DSH profile (Desktop, `web`, a custom one) shares this folder, since the cache sits in DSH's home, but each
 * installs its own copy of this plugin. That copy's location names the profile in `.profiles/{key}.json`, which
 * records the archives it downloaded and those its installed bundles name, so one profile's sign-out never removes
 * an archive another still installs from.
 */
export const PROFILE_KEY = createHash('sha256').update(import.meta.url).digest('hex').slice(0, 16);
interface ProfileRecord { downloaded: string[]; installed: string[] }
const recordsOf = (cachePath: string) => join(archiveDirectory(cachePath), '.profiles');
const names = (value: unknown) => Array.isArray(value) ? value.filter((name): name is string => typeof name === 'string' && ARCHIVE.test(name)) : [];

async function readRecords(cachePath: string) {
  const out = new Map<string, ProfileRecord>();
  let files: string[];
  try { files = await readdir(recordsOf(cachePath)); } catch { return out; }
  for (const file of files) {
    if (!/^[a-f0-9]{16}\.json$/.test(file)) continue;
    try {
      const raw = JSON.parse(await readFile(join(recordsOf(cachePath), file), 'utf8')) as Record<string, unknown>;
      out.set(file.slice(0, 16), { downloaded: names(raw.downloaded), installed: names(raw.installed) });
    } catch { /* A record being rewritten or damaged protects nothing; the profile writes it again. */ }
  }
  return out;
}

let writes: Promise<void> = Promise.resolve();
/** Changes this profile's record; writes are serialized and atomic. */
function updateRecord(cachePath: string, change: (record: ProfileRecord) => ProfileRecord, key = PROFILE_KEY) {
  writes = writes.catch(() => {}).then(async () => {
    const own = (await readRecords(cachePath)).get(key) ?? { downloaded: [], installed: [] };
    const next = change(own);
    const path = join(recordsOf(cachePath), `${key}.json`), temporary = `${path}.${randomBytes(8).toString('hex')}.tmp`;
    await mkdir(recordsOf(cachePath), { recursive: true, mode: 0o700 });
    try {
      await writeFile(temporary, JSON.stringify({ downloaded: [...new Set(next.downloaded)].sort(), installed: [...new Set(next.installed)].sort() }), { mode: 0o600 });
      await rename(temporary, path);
    } finally { await rm(temporary, { force: true }); }
  });
  return writes;
}

/** Records that this profile downloaded archive `name`. */
export function recordDownload(cachePath: string, name: string, key = PROFILE_KEY) {
  return updateRecord(cachePath, record => ({ ...record, downloaded: [...record.downloaded, name] }), key);
}
/** Records the archives this profile's installed bundles name now. */
export function recordInstalled(cachePath: string, installed: ReadonlySet<string>, key = PROFILE_KEY) {
  return updateRecord(cachePath, record => ({ ...record, installed: [...installed] }), key);
}

/** The archive's file name when a bundle's source is one of Teamwork's archives, otherwise undefined. */
export function archiveOf(source: string | undefined, cachePath: string): string | undefined {
  if (!source?.startsWith('file:')) return undefined;
  let file: string;
  try { file = fileURLToPath(source); }
  catch {
    try { file = decodeURIComponent(source.slice(5)); }
    catch { return undefined; }
  }
  // Installed bundles retain their original file: source after a directory migration.
  for (const directory of [archiveDirectory(cachePath), legacyPaths(cachePath).packages, legacyPaths(identityCachePath(cachePath)).packages]) {
    const name = relative(directory, resolve(file));
    if (dirname(name) === '.' && ARCHIVE.test(name)) return basename(name);
  }
  return undefined;
}

/**
 * Removes the archives this profile downloaded that no profile's installed bundle names (`installed` is this
 * profile's, read now), and temporary downloads a crash left, then records `installed`. An archive another profile
 * downloaded, or one from before profiles kept records, stays; so does anything touched in the last ten minutes, which
 * may be a download or an install still running. Files under any other name are not Teamwork's and are left alone.
 * Returns the names it removed.
 */
export async function pruneArchives(cachePath: string, installed: ReadonlySet<string>, key = PROFILE_KEY, now = Date.now()): Promise<string[]> {
  const directory = archiveDirectory(cachePath);
  const { removable } = await sortArchives(cachePath, installed, key, now);
  await Promise.all(removable.map(({ name }) => rm(join(directory, name), { force: true })));
  const gone = new Set(removable.map(({ name }) => name));
  await updateRecord(cachePath, record => ({ downloaded: record.downloaded.filter(name => !gone.has(name)), installed: [...installed] }), key);
  return removable.map(({ name }) => name);
}

/** What `pruneArchives` with the same arguments would remove and leave, with the bytes it would free, for a confirmation. */
export async function archiveUsage(cachePath: string, installed: ReadonlySet<string>, key = PROFILE_KEY, now = Date.now()) {
  const { removable, kept } = await sortArchives(cachePath, installed, key, now);
  return {
    removed: removable.filter(({ name }) => ARCHIVE.test(name)).length,
    removedBytes: removable.reduce((sum, { size }) => sum + size, 0),
    kept,
  };
}

async function sortArchives(cachePath: string, installed: ReadonlySet<string>, key: string, now: number) {
  const directory = archiveDirectory(cachePath);
  let files: string[];
  try { files = await readdir(directory); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { removable: [], kept: 0 };
    throw error;
  }
  const records = await readRecords(cachePath);
  const mine = new Set(records.get(key)?.downloaded ?? []);
  const used = new Set(installed);
  for (const [other, record] of records) if (other !== key) record.installed.forEach(name => used.add(name));
  const removable: { name: string; size: number }[] = [];
  let kept = 0;
  for (const name of files) {
    const archive = ARCHIVE.test(name);
    if (!archive && !TEMPORARY.test(name)) continue;
    const info = await stat(join(directory, name)).catch(() => undefined);
    if (!info) continue;
    const settled = now - info.mtimeMs >= SETTLE_MS;
    if (archive && (used.has(name) || !mine.has(name) || !settled)) { if (installed.has(name)) kept++; continue; }
    if (!archive && !settled) continue;
    removable.push({ name, size: info.size });
  }
  return { removable, kept };
}
