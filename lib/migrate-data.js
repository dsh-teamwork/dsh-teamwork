import { randomUUID } from 'node:crypto';
import { chmod, link, lstat, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { dataPaths, isStandardCache, legacyPaths } from './paths.js';
const code = (error) => error.code;
async function stat(path) {
    try {
        return await lstat(path);
    }
    catch (error) {
        if (code(error) !== 'ENOENT')
            throw error;
    }
}
const folders = new Set(['knowledge', 'recovery', 'packages', 'skills', 'skillService', 'exports', 'unverified', 'writes']);
function entries({ socket: _socket, ...paths }) {
    return { ...paths, unverified: paths.knowledgeState + '.unverified', writes: paths.knowledgeState + '.writes' };
}
const unsafe = () => new Error('Unsafe Teamwork migration path; check for symbolic links or conflicting file types');
async function ensureDirectory(path) {
    try {
        await mkdir(path, { mode: 0o700 });
    }
    catch (error) {
        if (code(error) !== 'EEXIST')
            throw error;
    }
    const info = await stat(path);
    if (!info?.isDirectory())
        throw unsafe();
    if (process.platform !== 'win32' && (info.mode & 0o777) !== 0o700)
        await chmod(path, 0o700);
}
async function marker(path) {
    const info = await stat(path);
    if (!info)
        return;
    if (!info.isFile() || info.size > 128)
        throw unsafe();
    try {
        return await readFile(path, 'utf8');
    }
    catch (error) {
        // A concurrent successful migration removes the pending marker.
        if (code(error) !== 'ENOENT')
            throw error;
    }
}
// Publish a complete marker without replacing another process's choice.
async function publish(path, value) {
    const temp = `${path}.${randomUUID()}`;
    await writeFile(temp, value, { flag: 'wx', mode: 0o600 });
    try {
        await link(temp, path);
    }
    catch (error) {
        if (code(error) !== 'EEXIST')
            throw error;
    }
    finally {
        await unlink(temp);
    }
    if (await marker(path) !== value)
        throw new Error('Conflicting Teamwork migration; retry startup');
}
/** Select one source once, even for an empty installation. Never import an older login after logout. */
export async function migrateData(cachePath, devLegacy = false) {
    const cache = resolve(cachePath), root = dirname(cache), home = dirname(root);
    if (!isStandardCache(cache))
        return;
    if (!await stat(home))
        await mkdir(home, { recursive: true, mode: 0o700 });
    if (!(await stat(home))?.isDirectory())
        throw unsafe();
    await ensureDirectory(root);
    const done = join(root, '.migrated-v1'), pending = join(root, '.migration-v1'), dev = join(root, '.migrated-dev-v1');
    const target = entries(dataPaths(cache));
    const keys = Object.keys(target);
    // Check each parent before accessing a child. Never recurse into the old data trees.
    const parents = new Set();
    for (const path of Object.values(target)) {
        for (let at = dirname(path); at !== root; at = dirname(at)) {
            if (dirname(at) === at)
                throw unsafe();
            parents.add(at);
        }
    }
    for (const path of [...parents].sort())
        await ensureDirectory(path);
    const finished = await marker(done);
    if (finished !== undefined) {
        if (finished !== 'done\n')
            throw unsafe();
        return;
    }
    const standard = entries(legacyPaths(cache));
    const development = entries(legacyPaths(join(home, 'teamwork-cache.json')));
    async function present(paths) {
        let found = false;
        for (const key of keys) {
            const item = await stat(paths[key]);
            if (!item)
                continue;
            if (folders.has(key) ? !item.isDirectory() : !item.isFile() || item.nlink !== 1)
                throw unsafe();
            found = true;
        }
        return found;
    }
    let choice = await marker(pending);
    if (choice === undefined) {
        // An existing destination may belong to a different account: leave the whole old set intact.
        choice = await present(target) ? 'none' : await present(standard) ? 'standard'
            : devLegacy && await present(development) ? 'dev' : 'none';
        // Another host or CLI may have selected a source during discovery.
        if (await marker(done) === 'done\n')
            return;
        try {
            await publish(pending, choice);
        }
        catch (error) {
            if (await marker(done) === 'done\n')
                return;
            const selected = await marker(pending);
            if (!selected)
                throw error;
            choice = selected;
        }
    }
    if (!['standard', 'dev', 'none'].includes(choice) || (choice === 'dev' && !devLegacy))
        throw unsafe();
    if (choice !== 'none') {
        const source = choice === 'dev' ? development : standard;
        await present(source);
        await present(target);
        // A failed rename leaves its source intact. Resume only the original layout, with credentials last.
        for (const key of [...keys.filter(key => key !== 'token'), 'token']) {
            const from = source[key], to = target[key];
            if (!await stat(from))
                continue;
            if (await marker(done) === 'done\n')
                return;
            if (await stat(to)) {
                if (!await stat(from))
                    continue;
                throw new Error(`Teamwork migration conflict: ${key}; both copies retained`);
            }
            try {
                if (process.platform !== 'win32')
                    await chmod(from, folders.has(key) ? 0o700 : 0o600);
                await rename(from, to);
            }
            catch (error) {
                if (code(error) !== 'ENOENT' || !await stat(to))
                    throw error;
            }
        }
        if (choice === 'dev')
            await publish(dev, 'dev\n');
    }
    await publish(done, 'done\n');
    try {
        await unlink(pending);
    }
    catch (error) {
        if (code(error) !== 'ENOENT')
            throw error;
    }
}
//# sourceMappingURL=migrate-data.js.map