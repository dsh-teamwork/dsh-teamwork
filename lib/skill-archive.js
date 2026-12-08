/**
 * A team skill's archive (platform docs/tech/team-catalogue.md, "Validation"): the skill's folder as a gzipped tar
 * with `SKILL.md` at its root, packed to publish and unpacked to install. Node only, with no dependency, so the
 * Teamwork CLI bundles it too. The server inspects what it stores; unpacking checks again, since a computer writes
 * what it unpacks: regular files and folders only, every path inside the destination, the digest the team published.
 */
import { createHash, randomBytes } from 'node:crypto';
import { lstat, mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, posix, relative, sep } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
/** The server's limits: 5 MiB packed, 200 files, 20 MiB unpacked. */
export const SKILL_LIMITS = { packed: 5 << 20, files: 200, unpacked: 20 << 20 };
/** What packing leaves out of a folder: version control and an editor's or a system's leftovers. */
const SKIPPED = new Set(['.git', 'node_modules', '.DS_Store', 'Thumbs.db']);
function header(name, size, type) {
    const block = Buffer.alloc(512);
    let prefix = '', base = name;
    if (Buffer.byteLength(name) > 100) {
        const cut = name.lastIndexOf('/', 155);
        prefix = name.slice(0, cut);
        base = name.slice(cut + 1);
        if (cut < 0 || Buffer.byteLength(prefix) > 155 || Buffer.byteLength(base) > 100)
            throw new Error(`Path too long for a skill archive: ${name}`);
    }
    block.write(base, 0, 100, 'utf8');
    block.write(type === '5' ? '0000755\0' : '0000644\0', 100, 'ascii');
    block.write('0000000\0', 108, 'ascii');
    block.write('0000000\0', 116, 'ascii');
    block.write(size.toString(8).padStart(11, '0') + '\0', 124, 'ascii');
    block.write('00000000000\0', 136, 'ascii');
    block.write('        ', 148, 'ascii');
    block.write(type, 156, 'ascii');
    block.write('ustar\0' + '00', 257, 'ascii');
    block.write(prefix, 345, 155, 'utf8');
    let sum = 0;
    for (const byte of block)
        sum += byte;
    block.write(sum.toString(8).padStart(6, '0') + '\0 ', 148, 'ascii');
    return block;
}
/** Packs a skill's folder: every regular file under it, `SKILL.md` required at its root; a link is refused. */
export async function packSkill(dir) {
    const parts = [];
    let files = 0, unpacked = 0;
    const walk = async (at) => {
        for (const entry of (await readdir(at, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
            if (SKIPPED.has(entry.name))
                continue;
            const path = join(at, entry.name), name = relative(dir, path).split(sep).join('/');
            const info = await lstat(path);
            if (info.isSymbolicLink())
                throw new Error(`A skill archive holds no links: ${name}`);
            if (info.isDirectory()) {
                parts.push(header(name + '/', 0, '5'));
                await walk(path);
                continue;
            }
            if (!info.isFile())
                throw new Error(`Not a regular file: ${name}`);
            if (++files > SKILL_LIMITS.files)
                throw new Error(`A skill holds at most ${SKILL_LIMITS.files} files.`);
            const bytes = await readFile(path);
            unpacked += bytes.length;
            if (unpacked > SKILL_LIMITS.unpacked)
                throw new Error('A skill holds at most 20 MiB.');
            parts.push(header(name, bytes.length, '0'), bytes, Buffer.alloc((512 - bytes.length % 512) % 512));
        }
    };
    await readFile(join(dir, 'SKILL.md')).catch(() => { throw new Error(`${dir} has no SKILL.md`); });
    await walk(dir);
    const archive = gzipSync(Buffer.concat([...parts, Buffer.alloc(1024)]));
    if (archive.length > SKILL_LIMITS.packed)
        throw new Error('A skill archive is at most 5 MiB packed.');
    return archive;
}
/** The entries of an archive, read without writing anything: path, and the bytes of a file or none for a folder. */
export function readSkillArchive(archive) {
    const tar = gunzipSync(archive, { maxOutputLength: SKILL_LIMITS.unpacked + (SKILL_LIMITS.files * 2 + 4) * 1024 });
    const out = [];
    const text = (at, length) => { const raw = tar.subarray(at, at + length); const end = raw.indexOf(0); return raw.subarray(0, end < 0 ? length : end).toString('utf8'); };
    let at = 0, longPath;
    while (at + 512 <= tar.length) {
        if (tar.subarray(at, at + 512).every((b) => b === 0))
            break;
        const start = at;
        const size = parseInt(text(start + 124, 12).trim() || '0', 8), type = text(start + 156, 1) || '0';
        const name = text(start, 100), prefix = text(start + 257, 6) === 'ustar' ? text(start + 345, 155) : '';
        const body = tar.subarray(start + 512, start + 512 + size);
        if (!Number.isFinite(size) || size < 0 || body.length !== size)
            throw new Error('A damaged skill archive');
        at = start + 512 + Math.ceil(size / 512) * 512;
        // A PAX header's `path` names the next entry, as Go's writer and the server's reader take it.
        if (type === 'x') {
            longPath = /(?:^|\n)\d+ path=([^\n]*)\n/.exec(body.toString('utf8'))?.[1];
            continue;
        }
        // GNU tar's long name, which `tar -czf` writes for a path over 100 bytes, names the next entry the same way.
        if (type === 'L') {
            longPath = body.toString('utf8').replace(/\0+$/, '');
            continue;
        }
        if (type === 'g')
            continue;
        const raw = longPath ?? (prefix ? `${prefix}/${name}` : name);
        longPath = undefined;
        const path = posix.normalize(raw.replace(/^\.\//, '')).replace(/\/$/, '');
        if (!path || path === '.')
            continue;
        if (path.startsWith('/') || path === '..' || path.startsWith('../') || path.includes('\\') || path.includes(':'))
            throw new Error(`An unsafe path in a skill archive: ${raw}`);
        if (type === '5')
            out.push({ path });
        else if (type === '0')
            out.push({ path, bytes: Buffer.from(body) });
        else
            throw new Error(`A skill archive holds regular files and folders only: ${raw}`);
        if (out.filter((e) => e.bytes).length > SKILL_LIMITS.files)
            throw new Error('Too many files in a skill archive');
    }
    return out;
}
/**
 * Unpacks an archive into `dest` once its SHA-256 is `sha256`: whole or not at all, through a temporary folder
 * beside it, its files read-only. `dest` is replaced when it exists.
 */
export async function unpackSkill(archive, sha256, dest) {
    if (createHash('sha256').update(archive).digest('hex') !== sha256)
        throw new Error('The skill archive does not match its digest');
    const entries = readSkillArchive(archive);
    if (!entries.some((e) => e.path === 'SKILL.md' && e.bytes))
        throw new Error('The skill archive has no SKILL.md');
    const temporary = `${dest}.${randomBytes(6).toString('hex')}.tmp`;
    try {
        await mkdir(temporary, { recursive: true });
        for (const entry of entries) {
            const target = join(temporary, ...entry.path.split('/'));
            if (relative(temporary, target).startsWith('..'))
                throw new Error(`An unsafe path in a skill archive: ${entry.path}`);
            if (!entry.bytes) {
                await mkdir(target, { recursive: true });
                continue;
            }
            await mkdir(dirname(target), { recursive: true });
            await writeFile(target, entry.bytes, { mode: 0o444 });
        }
        await rm(dest, { recursive: true, force: true });
        await mkdir(dirname(dest), { recursive: true });
        await rename(temporary, dest);
    }
    finally {
        await rm(temporary, { recursive: true, force: true });
    }
}
//# sourceMappingURL=skill-archive.js.map