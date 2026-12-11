import { randomBytes } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { z } from 'zod';
const fileSchema = z.record(z.string(), z.string());
/** The directories a session may start in: where DSH was started, then its workspaces, each once and in that order. */
export function startDirectories(started, workspaces) {
    const canonical = (path) => { try {
        return realpathSync(path);
    }
    catch {
        return path;
    } };
    return [...new Set([canonical(started), ...workspaces.map((workspace) => workspace.path)])];
}
export const teamWorkspacesPath = (cachePath) => cachePath.replace(/(\.json)?$/, '.workspaces.json');
/** Atomic private JSON, shared by the member's choices and the discovery marker. */
async function writePrivateJson(path, value) {
    await mkdir(dirname(path), { recursive: true, mode: 0o700 });
    const temporary = `${path}.${randomBytes(8).toString('hex')}.tmp`;
    try {
        await writeFile(temporary, JSON.stringify(value), { mode: 0o600 });
        await rename(temporary, path);
    }
    finally {
        await rm(temporary, { force: true });
    }
}
export class TeamWorkspaces {
    path;
    state;
    writes = Promise.resolve();
    constructor(path) {
        this.path = path;
    }
    load() {
        return (this.state ??= readFile(this.path, 'utf8').then((text) => fileSchema.parse(JSON.parse(text)), (error) => { if (error.code === 'ENOENT')
            return {}; throw error; }));
    }
    /** Every listed team's default among `directories`: its saved choice, else `fallback`. */
    async defaults(teamIds, directories, fallback) {
        const saved = await this.load();
        const result = {};
        for (const id of teamIds) {
            const choice = saved[id];
            const path = choice !== undefined && directories.includes(choice) ? choice : fallback;
            if (path !== undefined)
                result[id] = path;
        }
        return result;
    }
    /** Saves a team's default; the caller has checked the team and that `path` is one of the offered directories. */
    set(teamId, path) {
        const task = this.writes.catch(() => { }).then(async () => {
            const state = { ...(await this.load()), [teamId]: path };
            await writePrivateJson(this.path, state);
            this.state = Promise.resolve(state);
        });
        this.writes = task;
        return task;
    }
    /** Saves an automatic default only while the member has not chosen one; returns whether it wrote the choice. */
    setIfUnset(teamId, path) {
        const task = this.writes.catch(() => { }).then(async () => {
            const current = await this.load();
            if (current[teamId] !== undefined)
                return false;
            const state = { ...current, [teamId]: path };
            await writePrivateJson(this.path, state);
            this.state = Promise.resolve(state);
            return true;
        });
        this.writes = task.then(() => { });
        return task;
    }
}
/** The remote grant follows the authenticated team's stable workspace, never a user-selected default. */
export class TeamWorkspaceProvisioner {
    choices;
    pathFor;
    warn;
    operations = Promise.resolve();
    constructor(choices, pathFor, warn) {
        this.choices = choices;
        this.pathFor = pathFor;
        this.warn = warn;
    }
    provision(teams, registry) {
        const run = async () => {
            if (!registry)
                return;
            for (const team of teams) {
                try {
                    const path = this.pathFor(team.teamId);
                    if (!path)
                        continue;
                    const existing = registry.list().find(w => resolve(w.path) === path);
                    if (!existing) {
                        await mkdir(path, { recursive: true, mode: 0o700 });
                        const workspace = await registry.create(path, team.teamName || team.teamId);
                        await registry.insertBefore(workspace.id);
                    }
                    await this.choices.setIfUnset(team.teamId, path);
                }
                catch (error) {
                    this.warn(team, error);
                }
            }
        };
        const task = this.operations.then(run, run);
        this.operations = task.catch(() => { });
        return task;
    }
}
//# sourceMappingURL=team-workspaces.js.map