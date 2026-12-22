/** Profile-local navigation preferences. No account credentials or team data are stored here. */
import { dataPaths } from './paths.js';
import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { z } from 'zod';
export const sidebarSchema = z.object({
    mode: z.enum(['single', 'teams']),
    name: z.enum(['short', 'full', 'custom']),
    customName: z.string().trim().max(60),
    logo: z.string().max(700000).refine(s => !s || /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(s), 'Use a PNG, JPEG or WebP image'),
}).refine(s => s.mode !== 'single' || s.name !== 'custom' || !!s.customName, 'A custom name is required');
export const defaultSidebar = { mode: 'single', name: 'short', customName: '', logo: '' };
export const sidebarPath = (cachePath) => dataPaths(cachePath).sidebar;
export class SidebarPreferencesStore {
    path;
    writes = Promise.resolve();
    constructor(path) {
        this.path = path;
    }
    async get() {
        try {
            return sidebarSchema.parse(JSON.parse(await readFile(this.path, 'utf8')));
        }
        catch (error) {
            if (error.code === 'ENOENT')
                return { ...defaultSidebar };
            throw error;
        }
    }
    set(value) {
        const next = sidebarSchema.parse(value);
        const task = this.writes.catch(() => { }).then(async () => {
            await mkdir(dirname(this.path), { recursive: true, mode: 0o700 });
            const temporary = `${this.path}.${randomBytes(8).toString('hex')}.tmp`;
            try {
                await writeFile(temporary, JSON.stringify(next), { mode: 0o600 });
                await rename(temporary, this.path);
            }
            finally {
                await rm(temporary, { force: true });
            }
        });
        this.writes = task;
        return task;
    }
}
//# sourceMappingURL=sidebar.js.map