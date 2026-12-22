import { recoveryDirectory } from './paths.js';
import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, readFile, readdir, rename, link, rm, rmdir, writeFile, chmod } from 'node:fs/promises';
import { lstatSync, renameSync, unlinkSync } from 'node:fs';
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
/** A fingerprint of the actual installed file, not just its public name. Exclude ctime: unlinking the staging link changes it. */
function stamp(s) {
    return [s.dev, s.ino, s.birthtimeNs, s.mtimeNs, s.size].join('/');
}
export async function ownedKnowledgeFile(root, path, proof) {
    const at = readableKnowledgeFile(root, path);
    const s = at && await info(at);
    return !!s && s.isFile() && stamp(s) === proof;
}
export async function holdKnowledge(root, state, paths, isOwned) {
    const held = holding(state);
    for (const path of paths) {
        const from = readableKnowledgeFile(root, path);
        if (!from)
            continue;
        if (!await directory(held))
            await mkdir(held, { recursive: true, mode: 0o700 });
        const slot = join(held, key(path));
        const repeated = !!await info(slot);
        if (!await isOwned(path, repeated))
            continue;
        // Old quarantined bytes may still be needed after a partial resync. Preserve both generations.
        await rename(from, repeated ? `${slot}.${randomUUID()}` : slot);
        await prune(root, path);
    }
}
/** A verified manifest may reuse an archived file only if the saved index identifies these exact bytes/inode.
 * A quarantine path or a matching document header by itself is not proof of account or file ownership. */
export async function heldKnowledgeFiles(state, stamps) {
    const held = holding(state), files = new Map();
    if (!await directory(held))
        return files;
    const expected = new Map(Object.entries(stamps).map(([path, proof]) => [key(path), { path, proof }]));
    for (const name of await readdir(held)) {
        const entry = expected.get(name.split('.')[0]);
        if (!entry)
            continue;
        const at = join(held, name), s = await info(at);
        if (s?.isFile() && stamp(s) === entry.proof)
            files.set(entry.path, at);
    }
    return files;
}
export async function clearHeldKnowledge(state) {
    const held = holding(state);
    if (!await directory(held))
        return;
    for (const name of await readdir(held))
        if (/^[a-f0-9]{64}(?:\.[a-f0-9-]{36})?$/.test(name))
            await removeFile(join(held, name));
    await rmdir(held).catch(() => { });
}
/** Without a trustworthy index none of the leaves can be identified as ours. Move the whole tree without traversing it. */
export async function recoverKnowledgeTree(root, state, invalidIndex) {
    const rootInfo = await info(root);
    const hasTree = rootInfo && (!rootInfo.isDirectory() || (await readdir(root)).length > 0);
    const hasHeld = !!await info(holding(state));
    if (!hasTree && !invalidIndex && !hasHeld)
        return;
    const base = recoveryDirectory(root);
    if (!await directory(base))
        await mkdir(base, { recursive: true, mode: 0o700 });
    let last = 0;
    for (const entry of await readdir(base, { withFileTypes: true }))
        if (entry.isDirectory() && batch.test(entry.name))
            last = Math.max(last, await sequence(join(base, entry.name)));
    const id = randomUUID(), destination = join(base, id);
    await mkdir(destination, { mode: 0o700 });
    await writeFile(join(destination, SEQUENCE), String(last + 1), { flag: 'wx', mode: 0o600 });
    // Never delete or merge with an earlier recovery. Relative names and personal files are preserved as-is.
    if (hasTree)
        await rename(root, join(destination, 'files'));
    if (invalidIndex)
        await rename(state, join(destination, 'index'));
    if (hasHeld)
        await rename(holding(state), join(destination, 'unverified'));
    const note = `The knowledge index was missing or unreadable. The original files were preserved at ${destination}.`;
    process.emitWarning(note, { code: 'TEAMWORK_KNOWLEDGE_RECOVERED' });
    const notice = { id, directory: base };
    notices.set(root, notice);
    return notice;
}
const notices = new Map();
export const currentKnowledgeRecovery = (root) => notices.get(root);
const batch = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
// A batch's place in line. File systems stamp creation in coarse ticks, or not at all, so batches made back to back
// often share a birth time; batches from before this marker count as 0 and fall back to it.
const SEQUENCE = '.sequence';
async function sequence(path) {
    try {
        const n = Number(await readFile(join(path, SEQUENCE), 'utf8'));
        return Number.isSafeInteger(n) && n > 0 ? n : 0;
    }
    catch (e) {
        if (missing(e))
            return 0;
        throw e;
    }
}
export async function previousKnowledgeRecovery(root) {
    const directoryPath = recoveryDirectory(root);
    if (!await directory(directoryPath)) {
        notices.delete(root);
        return;
    }
    // Acknowledgement is per recovery batch, not a date or a global dismiss flag. Old batches remain untouched.
    const entries = await readdir(directoryPath, { withFileTypes: true });
    const pending = [];
    for (const entry of entries) {
        if (!entry.isDirectory() || !batch.test(entry.name))
            continue;
        const path = join(directoryPath, entry.name);
        if (await info(join(path, '.acknowledged')))
            continue;
        pending.push({ id: entry.name, order: await sequence(path), created: (await info(path)).birthtimeNs });
    }
    pending.sort((a, b) => a.order !== b.order ? b.order - a.order : a.created === b.created ? b.id.localeCompare(a.id) : b.created > a.created ? 1 : -1);
    const notice = pending.length ? { directory: directoryPath, id: pending[0].id } : undefined;
    if (notice)
        notices.set(root, notice);
    else
        notices.delete(root);
    return notice;
}
export async function acknowledgeKnowledgeRecovery(root, id) {
    const latest = await previousKnowledgeRecovery(root);
    if (!latest || latest.id !== id)
        throw Error('Recovery notice has changed. Refresh before acknowledging it.');
    // The notice covers all copies in the directory as of confirmation, never a subsequent batch.
    for (const entry of await readdir(latest.directory, { withFileTypes: true })) {
        if (entry.isDirectory() && batch.test(entry.name)) {
            const marker = join(latest.directory, entry.name, '.acknowledged');
            if (!await info(marker))
                await writeFile(marker, '', { flag: 'wx', mode: 0o600 });
        }
    }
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
    /** Prepare links off the public tree. Only the returned, synchronous commit can change a visible file. */
    async prepare(path, data, mayReplace) {
        const base = data ?? await this.stage(path), dest = await localKnowledgeFile(this.root, path, !!data);
        if (!dest)
            return { apply: () => { }, path, proof: undefined };
        const prior = await info(dest);
        if (prior) {
            if (!mayReplace)
                throw Error('A local file occupies a knowledge path');
            await link(dest, base + '.previous');
        }
        const value = data ? await info(data) : undefined, proof = value ? stamp(value) : undefined;
        if (data)
            await link(data, base + '.landing');
        return { path, proof, apply: () => {
                let actual;
                try {
                    actual = lstatSync(dest, { bigint: true });
                }
                catch (e) {
                    if (!missing(e))
                        throw e;
                }
                if (!!actual !== !!prior || (actual && prior && stamp(actual) !== stamp(prior)))
                    throw Error('A knowledge file was replaced before commit');
                if (data)
                    renameSync(base + '.landing', dest);
                else if (prior)
                    unlinkSync(dest);
            } };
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
                const staged = await info(data), previous = await info(data + '.previous');
                const dest = await localKnowledgeFile(this.root, path, !!previous);
                if (dest) {
                    const current = await info(dest), installed = current?.isFile() && staged && current.dev === staged.dev && current.ino === staged.ino;
                    // Do not replace personal files that arrived after a crash. No new destination became visible while staging.
                    if (previous?.isFile() && (!current || installed)) {
                        if (installed)
                            await rm(dest, { force: true });
                        await link(data + '.previous', dest);
                    }
                    else if (installed) {
                        await rm(dest, { force: true });
                        await prune(this.root, path);
                    }
                }
            }
            // Removing the holding hard link must not chmod the installed, read-only document.
            for (const owned of [data + '.landing', data + '.previous', data, rec])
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