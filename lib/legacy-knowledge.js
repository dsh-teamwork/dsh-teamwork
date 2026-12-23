import { createHash } from 'node:crypto';
import { constants, lstatSync, readdirSync, rmdirSync, unlinkSync } from 'node:fs';
import { open } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { z } from 'zod';
// Frozen shape of the old sync index. Unknown layouts may contain user data.
const relative = z.string().refine(value => value.split('/').every(part => part.length > 0 && !/[\\:\0]|[. ]$/.test(part)));
const index = z.object({
    documents: z.record(z.string().regex(/^[\w-]+$/), z.object({
        teamId: z.string().min(1), version: z.number().int().positive(), reviewBy: z.string().optional(),
        path: relative.refine(path => path.endsWith('.md') && path.split('/').length >= 3),
        attachments: z.record(z.string(), z.object({ path: relative, digest: z.string().min(1) }).strict()).optional(),
    }).strict()),
    ownership: z.record(relative, z.string()),
    spaces: z.array(z.object({ teamId: z.string(), id: z.string(), name: z.string(), documents: z.number(), path: z.string().optional() }).strict()).optional(),
    excluded: z.array(z.string()).optional(), owner: z.string().optional(), quarantined: z.boolean().optional(),
    lastSuccess: z.string().optional(), committedWrites: z.array(z.string()).optional(),
}).strict();
// Refuse linked ancestors as well as a linked leaf. Never recursively remove a directory.
function inspect(path) {
    const parent = dirname(path);
    if (parent !== path) {
        const dir = inspect(parent);
        if (!dir)
            return;
        if (!dir.isDirectory())
            throw new Error('Unsafe legacy knowledge directory');
    }
    return lstatSync(path, { bigint: true, throwIfNoEntry: false });
}
function stamp(s) {
    return [s.dev, s.ino, s.birthtimeNs, s.mtimeNs, s.size].join('/');
}
function unchanged(s, original) {
    return s?.isFile() && s.nlink === 1n && s.ctimeNs === original.ctimeNs && stamp(s) === stamp(original);
}
async function read(path, original) {
    const file = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
    try {
        if (!unchanged(await file.stat({ bigint: true }), original))
            throw new Error('Legacy file changed');
        return await file.readFile();
    }
    finally {
        await file.close();
    }
}
/** Retire the previous plugin's copies only. No index or no file identity means no deletion. */
export async function removeLegacyKnowledge(root, statePath) {
    root = resolve(root);
    statePath = resolve(statePath);
    const held = statePath + '.unverified';
    const remaining = new Set();
    let removed = 0;
    const folders = new Set();
    async function clean() {
        const original = inspect(statePath);
        if (!original)
            return;
        if (!original.isFile() || original.nlink !== 1n) {
            remaining.add(statePath);
            return;
        }
        const data = index.parse(JSON.parse((await read(statePath, original)).toString()));
        const checks = new Map();
        for (const [id, doc] of Object.entries(data.documents)) {
            checks.set(doc.path, bytes => {
                const header = /^---\r?\nknowledge: ([\w-]+)@(\d+)\r?\n/.exec(bytes.toString('utf8', 0, id.length + 64));
                return header?.[1] === id && header[2] === String(doc.version);
            });
            for (const file of Object.values(doc.attachments ?? {})) {
                if (dirname(file.path) !== doc.path.slice(0, -3) + '.files')
                    throw new Error('Invalid attachment location');
                checks.set(file.path, bytes => createHash('sha256').update(bytes).digest().subarray(0, 24).toString('base64url') === file.digest);
            }
        }
        const discard = async (base, at, path) => {
            try {
                const s = inspect(at);
                if (!s)
                    return;
                if (!s.isFile() || s.nlink !== 1n || stamp(s) !== data.ownership[path] || !checks.get(path)?.(await read(at, s)) ||
                    !unchanged(inspect(at), s) || !unchanged(inspect(statePath), original)) {
                    remaining.add(at);
                    return;
                }
                unlinkSync(at);
                removed++;
                for (let dir = dirname(at);; dir = dirname(dir)) {
                    folders.add(dir);
                    if (dir === base || dir === dirname(dir))
                        break;
                }
            }
            catch {
                remaining.add(at);
            }
        };
        for (const path of checks.keys())
            await discard(root, join(root, path), path);
        if (inspect(held)?.isDirectory()) {
            const byHash = new Map([...checks.keys()].map(path => [createHash('sha256').update(path).digest('hex'), path]));
            for (const name of readdirSync(held)) {
                if (!/^[a-f0-9]{64}(?:\.[a-f0-9-]{36})?$/.test(name))
                    continue;
                const path = byHash.get(name.split('.')[0]);
                if (path)
                    await discard(held, join(held, name), path);
            }
        }
        if (unchanged(inspect(statePath), original))
            unlinkSync(statePath);
        else
            remaining.add(statePath);
    }
    try {
        await clean();
    }
    catch {
        remaining.add(statePath);
    }
    for (const dir of [...folders].sort((a, b) => b.length - a.length)) {
        try {
            if (inspect(dir)?.isDirectory())
                rmdirSync(dir);
        }
        catch { /* Nonempty directories stay intact. */ }
    }
    // Uncommitted staging files and user recovery batches are not proven by the old index.
    const recovery = basename(root) === 'knowledge' ? root + '-recovery' : root + '.recovery';
    for (const dir of [root, held, statePath + '.writes', recovery]) {
        try {
            const s = inspect(dir);
            if (s && (!s.isDirectory() || readdirSync(dir).length))
                remaining.add(dir);
        }
        catch {
            remaining.add(dir);
        }
    }
    return { removed, remaining: [...remaining] };
}
//# sourceMappingURL=legacy-knowledge.js.map