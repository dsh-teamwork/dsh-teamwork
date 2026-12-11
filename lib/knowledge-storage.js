import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, readFile, readdir, rename, link, rm, rmdir, writeFile, chmod } from 'node:fs/promises';
import { lstatSync } from 'node:fs';
import { dirname, join } from 'node:path';
export const safeKnowledgePath = (path) => path.length > 0 && path.split('/').every(s => !!s && s !== '.' && s !== '..' && !/[\\:\x00]/.test(s));
const missing = (e) => e.code === 'ENOENT';
async function info(path) { try {
    return await lstat(path, { bigint: true });
}
catch (e) {
    if (!missing(e))
        throw e;
} }
async function directory(path) { const s = await info(path); if (s && !s.isDirectory())
    throw Error('Knowledge storage is not a directory'); return !!s; }
/** Resolve only plain directory components; never follow a linked tree or leaf, including during cleanup. */
export async function localKnowledgeFile(root, path, create = false) {
    if (!safeKnowledgePath(path))
        throw Error('Invalid knowledge path');
    if (!await directory(root)) {
        if (!create)
            return;
        await mkdir(root, { recursive: true, mode: 0o700 });
    }
    const parts = path.split('/');
    let at = root;
    for (const part of parts.slice(0, -1)) {
        at = join(at, part);
        if (!await directory(at)) {
            if (!create)
                return;
            await mkdir(at, { recursive: true, mode: 0o700 });
        }
    }
    const target = join(at, parts.at(-1));
    const s = await info(target);
    if (s && !s.isFile())
        throw Error('Knowledge file is not a regular file');
    return target;
}
/** The synchronous attachment lookup feeds both native session tools and the panel. */
export function readableKnowledgeFile(root, path) {
    if (!safeKnowledgePath(path))
        return;
    const parts = path.split('/');
    let at = root;
    try {
        for (const part of parts) {
            if (!lstatSync(at).isDirectory())
                return;
            at = join(at, part);
        }
        return lstatSync(at).isFile() ? at : undefined;
    }
    catch {
        return undefined;
    }
}
async function removeFile(p) { const s = await info(p); if (s?.isFile()) {
    await chmod(p, 0o600);
    await rm(p, { force: true });
} }
async function prune(root, path) { let p = dirname(join(root, path)); while (p !== root) {
    try {
        await rmdir(p);
    }
    catch {
        break;
    }
    p = dirname(p);
} }
export async function pruneKnowledgeRoot(root) { if (await directory(root))
    await rmdir(root).catch(() => { }); }
const holding = (state) => state + '.unverified';
export function hasHeldKnowledge(state) { return directory(holding(state)); }
const key = (path) => createHash('sha256').update(path).digest('hex');
/** Sequester known files outside the served directory, keeping personal siblings and unknown directories intact. */
export async function holdKnowledge(root, state, paths) {
    const held = holding(state);
    if (!await directory(held))
        await mkdir(held, { recursive: true, mode: 0o700 });
    for (const path of paths) {
        const from = await localKnowledgeFile(root, path);
        if (!from || !(await info(from)))
            continue;
        const to = await localKnowledgeFile(held, key(path), true);
        if (await info(to))
            continue; // A new personal file may now occupy the old public name.
        await rename(from, to);
        await prune(root, path);
    }
}
export async function clearHeldKnowledge(state) {
    const held = holding(state);
    if (!await directory(held))
        return;
    for (const name of await readdir(held))
        if (/^[a-f0-9]{64}$/.test(name))
            await removeFile(join(held, name));
    await rmdir(held).catch(() => { });
}
/** A durable record precedes each temporary. A hard link retains the exact installed file identity until commit. */
export class KnowledgeWrites {
    root;
    dir;
    constructor(root, state) {
        this.root = root;
        this.dir = state + '.writes';
    }
    async stage(path) {
        if (!safeKnowledgePath(path))
            throw Error('Invalid knowledge destination');
        if (!await directory(this.dir))
            await mkdir(this.dir, { recursive: true, mode: 0o700 });
        const base = join(this.dir, randomUUID());
        await writeFile(base + '.record', JSON.stringify(path), { flag: 'wx', mode: 0o600 });
        return base + '.data';
    }
    async place(data, path) {
        const dest = await localKnowledgeFile(this.root, path, true);
        const transfer = data + '.landing';
        await link(data, transfer);
        if (await info(dest))
            await chmod(dest, 0o600);
        await rename(transfer, dest);
    }
    async records() {
        return await directory(this.dir) ? (await readdir(this.dir)).filter(name => /^[a-f0-9-]{36}\.record$/.test(name)) : [];
    }
    async finish(rollback, committed = []) {
        if (!await directory(this.dir))
            return;
        for (const name of await readdir(this.dir)) {
            if (!/^[a-f0-9-]{36}\.record$/.test(name))
                continue;
            const rec = join(this.dir, name);
            const data = rec.slice(0, -7) + '.data';
            let path;
            if (!(await info(rec))?.isFile())
                continue;
            try {
                path = JSON.parse(await readFile(rec, 'utf8'));
            }
            catch { /* interrupted before staging */ }
            if (rollback && !committed.includes(name) && typeof path === 'string' && safeKnowledgePath(path)) {
                const staged = await info(data);
                if (staged?.isFile()) {
                    const dest = await localKnowledgeFile(this.root, path);
                    const s = dest && await info(dest);
                    if (s && s.isFile() && s.dev === staged.dev && s.ino === staged.ino) {
                        await removeFile(dest);
                        await prune(this.root, path);
                    }
                }
            }
            // Removing the holding hard link must not chmod the installed, read-only document.
            for (const owned of [data + '.landing', data, rec])
                await rm(owned, { force: true });
        }
        await rmdir(this.dir).catch(() => { });
    }
}
const transfers = new Map();
export function beginKnowledgeTransfer(state, controller) {
    transfers.set(state, controller);
    return () => { if (transfers.get(state) === controller)
        transfers.delete(state); };
}
export function cancelKnowledgeTransfer(state) { transfers.get(state)?.abort(); }
// A sign-out races configuration sync separately from the knowledge fetch; serialize all mutations of this copy.
const mutations = new Map();
export function serializeKnowledge(state, run) {
    const next = (mutations.get(state) ?? Promise.resolve()).then(run, run);
    mutations.set(state, next);
    return next.finally(() => { if (mutations.get(state) === next)
        mutations.delete(state); });
}
//# sourceMappingURL=knowledge-storage.js.map