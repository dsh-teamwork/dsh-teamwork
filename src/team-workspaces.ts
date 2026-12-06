/**
 * Each team's default workspace on this computer: the folder a session started from a phone or the web console lands
 * in when its member does not pick one. A team already restored from the cache keeps the caller's fallback; one first
 * discovered by a later sync gets its own registered workspace without replacing a choice the member already made.
 * A default is only ever one of the directories a session may start in (`startDirectories`); a saved one that DSH no
 * longer offers falls back too.
 *
 * `<cache>.workspaces.json` (mode 0600) keeps explicit and automatic choices by team id;
 * `<cache>.workspaces.seen.json` separates the restored old-team baseline from teams discovered afterwards.
 */
import { randomBytes } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { z } from 'zod';

const fileSchema = z.record(z.string(), z.string());

/** The directories a session may start in: where DSH was started, then its workspaces, each once and in that order. */
export function startDirectories(started: string, workspaces: { path: string }[]) {
  const canonical = (path: string) => { try { return realpathSync(path); } catch { return path; } };
  return [...new Set([canonical(started), ...workspaces.map((workspace) => workspace.path)])];
}

export const teamWorkspacesPath = (cachePath: string) => cachePath.replace(/(\.json)?$/, '.workspaces.json');
export const teamWorkspaceDiscoveryPath = (cachePath: string) => cachePath.replace(/(\.json)?$/, '.workspaces.seen.json');

const RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i;
const TEAM_NAME_BYTES = 160;

/** A readable, cross-platform team-name segment, leaving room for the short id under the usual 255-byte limit. */
function teamNameSegment(name: string) {
  let s = name.normalize('NFC').replace(/\s+/g, ' ').replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/g, '_').trim();
  s = s.replace(/^\./, '_').replace(/[. ]+$/, '');
  if (RESERVED.test(s)) s = `_${s}`;
  let bytes = 0, out = '';
  for (const char of s) { bytes += Buffer.byteLength(char); if (bytes > TEAM_NAME_BYTES) break; out += char; }
  return out.trimEnd() || 'team';
}

/** One newly discovered team's readable workspace, with the id's last 8 characters telling names apart. */
export function teamWorkspacePath(cachePath: string, teamId: string, teamName: string) {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(teamId)) throw new Error(`Team ID cannot be used as a workspace directory name: ${JSON.stringify(teamId)}`);
  return resolve(dirname(cachePath), 'workspaces', `${teamNameSegment(teamName)}-${teamId.slice(-8)}`);
}

/** Atomic private JSON, shared by the member's choices and the discovery marker. */
async function writePrivateJson(path: string, value: unknown) {
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  const temporary = `${path}.${randomBytes(8).toString('hex')}.tmp`;
  try { await writeFile(temporary, JSON.stringify(value), { mode: 0o600 }); await rename(temporary, path); }
  finally { await rm(temporary, { force: true }); }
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

  /** Every listed team's default among `directories`: its saved choice, else `fallback`. */
  async defaults(teamIds: readonly string[], directories: readonly string[], fallback: string | undefined): Promise<Record<string, string>> {
    const saved = await this.load();
    const result: Record<string, string> = {};
    for (const id of teamIds) {
      const choice = saved[id];
      const path = choice !== undefined && directories.includes(choice) ? choice : fallback;
      if (path !== undefined) result[id] = path;
    }
    return result;
  }

  /** Saves a team's default; the caller has checked the team and that `path` is one of the offered directories. */
  set(teamId: string, path: string): Promise<void> {
    const task = this.writes.catch(() => {}).then(async () => {
      const state = { ...(await this.load()), [teamId]: path };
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
  list(): { id: string; path: string }[];
  create(path: string, title?: string): Promise<{ id: string; path: string }>;
  insertBefore(id: string, beforeId?: string): Promise<unknown>;
}
const discoverySchema = z.object({ seen: z.array(z.string()) });

/**
 * Gives only teams discovered after the restored baseline a workspace of their own. The discovery file makes an
 * upgrade non-destructive: with no marker, teams already in the configuration cache are the baseline, not new teams.
 * A fresh install has an empty baseline, so its first successful sync provisions every team it discovers.
 */
export class TeamWorkspaceProvisioner {
  private seen = new Set<string>();
  private operations: Promise<unknown> = Promise.resolve();
  private readonly discoveryPath: string;
  constructor(private readonly cachePath: string, private readonly choices: TeamWorkspaces,
    private readonly warn: (team: TeamWorkspaceTeam, error: unknown) => void) {
    this.discoveryPath = teamWorkspaceDiscoveryPath(cachePath);
  }

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const next = this.operations.then(operation, operation);
    this.operations = next.catch(() => {});
    return next;
  }

  /** Restores the discovery marker, or records the cached teams as the old-team baseline on first run. */
  restore(teams: readonly TeamWorkspaceTeam[]): Promise<void> {
    return this.enqueue(async () => {
      let stored: z.infer<typeof discoverySchema> | undefined;
      try { stored = discoverySchema.parse(JSON.parse(await readFile(this.discoveryPath, 'utf8'))); }
      catch { /* No marker, or an unreadable one: preserve cached teams rather than provisioning all of them. */ }
      this.seen = new Set(stored?.seen ?? teams.map(team => team.teamId));
      if (!stored) await writePrivateJson(this.discoveryPath, { seen: [...this.seen] });
    });
  }

  /**
   * Creates and registers `workspaces/{teamName}-{shortTeamId}` beside the cache for each newly discovered team. A
   * failure leaves the team's fallback untouched and is retried later; one failure does not block the others.
   */
  provision(teams: readonly TeamWorkspaceTeam[], registry: TeamWorkspaceCreator | undefined): Promise<void> {
    return this.enqueue(async () => {
      if (!registry) return;
      for (const team of teams) {
        if (this.seen.has(team.teamId)) continue;
        try {
          const path = teamWorkspacePath(this.cachePath, team.teamId, team.teamName);
          await mkdir(path, { recursive: true, mode: 0o700 });
          const existing = new Set(registry.list().map(workspace => workspace.id));
          const workspace = await registry.create(path, team.teamName || team.teamId);
          // DSH prepends new workspaces. Append ours so an old team's "first workspace" fallback cannot change.
          if (!existing.has(workspace.id)) await registry.insertBefore(workspace.id);
          await this.choices.setIfUnset(team.teamId, workspace.path);
          this.seen.add(team.teamId);
          await writePrivateJson(this.discoveryPath, { seen: [...this.seen] });
        } catch (error) { this.warn(team, error); }
      }
    });
  }
}
