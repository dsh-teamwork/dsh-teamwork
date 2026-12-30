/** New dedicated team directories live below the cache at workspaces/<creation name - ID prefix>.
 * Directory ownership is bound separately to the authenticated principal; a displayed name is not a grant.
 * Legacy *.workspaces.seen.json discovery markers are not read, migrated, or used to grant access. */
import { dataPaths, identityCachePath } from './paths.js';
import { randomBytes } from 'node:crypto';
import { lstatSync, realpathSync } from 'node:fs';
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, resolve, relative, sep } from 'node:path';
import { z } from 'zod';
import { PhoneSessionError } from './phone-session.js';

/** Never enqueue work against a vanished folder or silently switch it to a different one. */
export async function checkSessionWorkspace(cwd?: string) {
  if (cwd && !await stat(cwd).then(s => s.isDirectory(), () => false)) {
    throw new PhoneSessionError('unavailable', 'The session’s workspace is unavailable. Restore the folder or start a new session in an existing folder.');
  }
}

/** The scheduler also serves unrelated sessions, which remain the host's responsibility. */
export async function checkScheduledWorkspace(cache: string, cwd?: string) {
  if (!cwd) return;
  const child = relative(resolve(dirname(cache), 'workspaces'), cwd);
  if (isAbsolute(child) || child === '..' || child.startsWith('..' + sep)) return;
  await checkSessionWorkspace(cwd);
}

/** Resolve existing components (including aliases above the cache); missing suffixes keep their names. */
export function workspaceLocation(path: string): string {
  const absolute = resolve(path);
  try { return realpathSync.native(absolute); } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT' || dirname(absolute) === absolute) throw error;
    // A dangling link is not a missing directory that may be provisioned.
    try { if (lstatSync(absolute).isSymbolicLink()) throw Error('Broken workspace link'); }
    catch (e) { if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e; }
    return resolve(workspaceLocation(dirname(absolute)), relative(dirname(absolute), absolute));
  }
}
export function sameWorkspace(a: string, b: string) {
  try { return relative(workspaceLocation(a), workspaceLocation(b)) === ''; } catch { return false; }
}

/** Filter the same bindings used to start local sessions. A grant alone is not a team binding. */
export function remoteTeamDirectories(paths: readonly string[], teams: readonly string[], owned: Readonly<Record<string, string>>, dedicated: (id: string) => string | undefined) {
  const directories = [...new Set(paths)];
  const registered = (path?: string) => path && directories.find(dir => sameWorkspace(dir, path));
  const teamDirectories: Record<string, string> = {};
  const dedicatedDirectories: Record<string, string> = {};
  for (const id of teams) {
    const current = registered(owned[id]);
    if (current) teamDirectories[id] = current;
    // Retain the old folder's isolation and history without presenting it as the selected workspace.
    const reserved = registered(dedicated(id));
    if (reserved && reserved !== current) dedicatedDirectories[id] = reserved;
  }
  return { directories, teamDirectories, dedicatedDirectories };
}
/** Aliases above the cache are valid. No component inside its owned workspace subtree may be a link. */
export function ownedWorkspacePath(cache: string, key: string, layout: 'legacy' | 'flat' = 'legacy'): string | undefined {
  if (!key || key === '.' || key === '..' || /[/\\:\0]/.test(key)) return undefined;
  try {
    let path = workspaceLocation(dirname(identityCachePath(cache)));
    for (const part of layout === 'flat' ? ['workspaces', key] : ['workspaces', 'teams', key]) {
      path = resolve(path, part);
      try { const stat = lstatSync(path); if (!stat.isDirectory() || stat.isSymbolicLink()) return undefined; }
      catch (e) { if ((e as NodeJS.ErrnoException).code !== 'ENOENT') return undefined; }
    }
    return path;
  } catch { return undefined; }
}

const fileSchema = z.record(z.string(), z.string());

/** The directories a session may start in: where DSH was started, then its workspaces, each once and in that order. */
export function startDirectories(started: string, workspaces: { path: string }[]) {
  const canonical = (path: string) => { try { return realpathSync(path); } catch { return path; } };
  return [...new Set([canonical(started), ...workspaces.map((workspace) => workspace.path)])];
}

export const teamWorkspacesPath = (cachePath: string) => dataPaths(cachePath).workspaces;
/** Write the member's directory choices atomically. */
async function writePrivateJson(path: string, value: unknown) {
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  const temporary = `${path}.${randomBytes(8).toString('hex')}.tmp`;
  try { await writeFile(temporary, JSON.stringify(value), { mode: 0o600 }); await rename(temporary, path); }
  finally { await rm(temporary, { force: true }); }
}

/** A folder another team holds, or the shared default folder: a folder is at most one team's (platform ADR 0112). */
export class WorkspaceTaken extends Error {
  constructor() { super('That folder is already a workspace of another team, or the shared default folder.'); }
}

export class TeamWorkspaces {
  private state?: Promise<Record<string, string>>;
  private writes: Promise<unknown> = Promise.resolve();
  constructor(private readonly path: string) {}

  private load(): Promise<Record<string, string>> {
    return (this.state ??= readFile(this.path, 'utf8').then(
      (text) => fileSchema.parse(JSON.parse(text)),
      (error: NodeJS.ErrnoException): Record<string, string> => { if (error.code === 'ENOENT') return {}; throw error; },
    ));
  }

  /** Every listed team's default among `directories`: its saved choice, registered dedicated folder, then the shared fallback. */
  async defaults(teamIds: readonly string[], directories: readonly string[], fallback: string | undefined, dedicated?: (id: string) => string | undefined): Promise<Record<string, string>> {
    const saved = await this.load();
    const result: Record<string, string> = {};
    for (const id of teamIds) {
      const registered = (choice?: string) => choice === undefined ? undefined : directories.find(directory => sameWorkspace(directory, choice));
      const path = registered(saved[id]) ?? registered(dedicated?.(id)) ?? fallback;
      if (path !== undefined) result[id] = path;
    }
    return result;
  }

  /**
   * Each listed team's own workspace among `directories`, the folder whose sessions work for it: its saved choice, else
   * its registered dedicated folder. Never the shared default folder, and never a folder two teams claim (a choice
   * saved before folders became exclusive), so no folder resolves to two teams.
   */
  async owned(teamIds: readonly string[], directories: readonly string[], shared: string | undefined, dedicated?: (id: string) => string | undefined): Promise<Record<string, string>> {
    // A missing selection must not silently grant access to the retired dedicated folder.
    const saved = await this.load();
    const claimed = Object.entries(await this.defaults(teamIds, directories, undefined, id => saved[id] ? undefined : dedicated?.(id)))
      .filter(([, path]) => shared === undefined || !sameWorkspace(path, shared));
    return Object.fromEntries(claimed.filter(([team, path]) => !claimed.some(([other, theirs]) => other !== team && sameWorkspace(theirs, path))));
  }

  /**
   * Saves a team's workspace; the caller has checked the team and that `path` is one of the offered directories.
   * Refuses a folder another team saved and any of `refused` (the shared default folder, other teams' dedicated ones).
   */
  set(teamId: string, path: string, refused: readonly string[] = []): Promise<void> {
    const task = this.writes.catch(() => {}).then(async () => {
      const current = await this.load();
      if (refused.some(other => sameWorkspace(other, path))
        || Object.entries(current).some(([team, other]) => team !== teamId && sameWorkspace(other, path))) throw new WorkspaceTaken();
      const state = { ...current, [teamId]: path };
      await writePrivateJson(this.path, state);
      this.state = Promise.resolve(state);
    });
    this.writes = task;
    return task;
  }

  /** Saves an automatic default only while the member has not chosen one; returns whether it wrote the choice. */
  setIfUnset(teamId: string, path: string): Promise<boolean> {
    const task = this.writes.catch(() => {}).then(async () => {
      const current = await this.load();
      if (current[teamId] !== undefined) return false;
      const state = { ...current, [teamId]: path };
      await writePrivateJson(this.path, state);
      this.state = Promise.resolve(state);
      return true;
    });
    this.writes = task.then(() => {});
    return task;
  }
}

export interface TeamWorkspaceTeam { teamId: string; teamName: string }
export interface TeamWorkspaceCreator {
  list(): { id: string; path: string; title?: string; setTitle?(title: string): Promise<unknown> }[];
  create(path: string, title?: string): Promise<{ id: string; path: string }>;
  insertBefore(id: string, beforeId?: string): Promise<unknown>;
}

/** Provisioning fills only unset choices. Access follows the current enabled team's folder. */
export class TeamWorkspaceProvisioner {
  private operations: Promise<unknown> = Promise.resolve();
  constructor(private readonly choices: TeamWorkspaces, private readonly pathFor: (id: string) => string | undefined,
    private readonly warn: (team: TeamWorkspaceTeam, error: unknown) => void,
    private readonly prepare?: (id:string, registry: TeamWorkspaceCreator) => {path?:string;title:string|null;remember:(title:string|null)=>void}|undefined) {}

  provision(teams: readonly TeamWorkspaceTeam[], registry: TeamWorkspaceCreator | undefined): Promise<void> {
    const run = async () => {
      if (!registry) return;
      for (const team of teams) {
        try {
          const binding = this.prepare?.(team.teamId, registry);
          const path = this.prepare ? binding?.path : this.pathFor(team.teamId);
          if (!path) continue;
          const existing = registry.list().find(w => sameWorkspace(w.path, path));
          const name = team.teamName.trim() || team.teamId;
          const taken = new Set(registry.list().filter(w=>w.id !== existing?.id).map(w=>w.title));
          let title = name;
          if (taken.has(title)) { title = `${name} - ${team.teamId.slice(0,8)}`; for (let i=2;taken.has(title);i++) title = `${name} - ${team.teamId} (${i})`; }
          if (!existing) {
            if (!this.prepare) await mkdir(path, { recursive: true, mode: 0o700 });
            if (this.pathFor(team.teamId) !== path) continue;
            const workspace = await registry.create(path, title);
            if (binding && binding.title !== title) binding.remember(title);
            await registry.insertBefore(workspace.id);
          } else if (binding && binding.title !== null) {
            if (existing.title !== binding.title) binding.remember(null);
            else if (existing.title !== title && existing.setTitle && !registry.list().some(w=>w.id !== existing.id && w.title === title)) {
              await existing.setTitle(title); binding.remember(title);
            }
          }
          await this.choices.setIfUnset(team.teamId, path);
        } catch (error) { this.warn(team, error); }
      }
    };
    const task = this.operations.then(run, run);
    this.operations = task.catch(() => {});
    return task;
  }
}

type HostWorkspace = { id: string; path?: string; defaultEnvironmentId?: string };
export interface HostRegistry {
  resolveBySession?(sessionId:string):HostWorkspace|undefined;
  list(): (HostWorkspace & { title: string; sessionIds: readonly string[]; setTitle?(title: string): Promise<unknown> })[];
  create(path: string, title?: string): Promise<HostWorkspace>;
  insertBefore(id: string, beforeId?: string): Promise<unknown>;
  readonly pinnedSessionIds: readonly string[];
  readonly archivedSessionIds: readonly string[];
  readonly environments?: { mainDirectory(id: string): string };
}

/** DSH 0.4 resolves the default environment on each read. Never substitute a session's cwd. */
export function workspaceRegistry(host: HostRegistry) {
  const directory = (item: HostWorkspace) => {
    const path = item.defaultEnvironmentId === undefined ? item.path : host.environments?.mainDirectory(item.defaultEnvironmentId);
    if (!path) throw new Error('Missing DSH workspace directory');
    return path;
  };
  return {
    matchesSession(sessionId:string,cwd:string) {
      if (!host.environments) return true;
      const owner=host.resolveBySession?.(sessionId);
      return !!owner && sameWorkspace(directory(owner),cwd);
    },
    list: () => host.list().map(item => ({
      id: item.id, title: item.title, sessionIds: item.sessionIds, path: directory(item), setTitle: item.setTitle?.bind(item),
    })),
    async create(path: string, title?: string) {
      const item = await host.create(path, title);
      return { id: item.id, path: directory(item) };
    },
    insertBefore: (id: string, beforeId?: string) => host.insertBefore(id, beforeId),
    get pinnedSessionIds() { return host.pinnedSessionIds; },
    get archivedSessionIds() { return host.archivedSessionIds; },
  };
}
