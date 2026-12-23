import { randomBytes } from 'node:crypto';
import { link, lstat, mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { z } from 'zod';
const identity = z.object({ clientId: z.string().min(8) });
async function savedId(path) {
    if (!(await lstat(path)).isFile())
        throw new Error('Teamwork computer identity must be a regular file');
    return identity.parse(JSON.parse(await readFile(path, 'utf8'))).clientId;
}
/** Independent of team and sign-in. Never replace a saved identity, even on concurrent first starts. */
export async function computerId(path) {
    try {
        return await savedId(path);
    }
    catch (error) {
        if (error.code !== 'ENOENT')
            throw error;
    }
    await mkdir(dirname(path), { recursive: true, mode: 0o700 });
    const clientId = randomBytes(16).toString('base64url');
    const temp = `${path}.${clientId}`;
    await writeFile(temp, JSON.stringify({ clientId }), { flag: 'wx', mode: 0o600 });
    try {
        await link(temp, path);
        return clientId;
    }
    catch (error) {
        if (error.code !== 'EEXIST')
            throw error;
        return await savedId(path);
    }
    finally {
        await unlink(temp);
    }
}
//# sourceMappingURL=computer-id.js.map