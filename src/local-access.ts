import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { dirname, resolve, relative, isAbsolute, sep } from 'node:path';
import { z } from 'zod';
import type { Snapshot } from './client.js';
import type { PanelAccess, PanelAccessChange } from './panel.js';
function canonical(path: string) { try {
  return realpathSync(path);
}
catch {
  return resolve(path);
} }
function inside(root: string, path: string) { const diff = relative(root, path); return diff !== '..' && !diff.startsWith('..' + sep) && !isAbsolute(diff); }
import { ownedWorkspacePath, sameWorkspace } from './team-workspaces.js';
import { remoteWorkspacePolicy } from './workspace-access.js';
const setting = z.object({ enabled: z.boolean(), mode: z.enum(['team', 'selected', 'all']), workspaceIds: z.array(z.string()) });
const settings = z.record(z.string(), setting);
const initial = { enabled: true, mode: 'team' as const, workspaceIds: [] as string[] };
type Workspace = {
  id: string;
  path: string;
  title: string;
  sessionIds: readonly string[];
};
/** Persistent grants are namespaced by the verified principal, not by a display name or a login token. */
export class LocalAccess {
  private confirmed = new WeakSet<Snapshot>();
  private managed = new WeakSet<Snapshot>();
  private signals = new Map<string, AbortController>();
  private owners = new WeakMap<Snapshot, string>();
  private data: z.infer<typeof settings> = {};
  private queue: Promise<unknown> = Promise.resolve();
  private views = new WeakMap<Snapshot, Snapshot>();
  constructor(readonly cachePath: string) { }
  private get path() { return this.cachePath.replace(/(\.json)?$/, '.local-access.json'); }
  async load() { try {
    this.data = settings.parse(JSON.parse(await readFile(this.path, 'utf8')));
  }
  catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT')
      throw e;
  } }
  bind(snapshot: Snapshot, server: string, account: string, onlineComputer = false) {
    if (account.startsWith('computer:') || account.startsWith('unverified:')) {
      this.managed.add(snapshot);
      if (onlineComputer && snapshot.teams.length === 1) this.confirmed.add(snapshot);
    }
    this.owners.set(snapshot, JSON.stringify([server, account]));
  }
  private key(snapshot: Snapshot, id: string) { const owner = this.owners.get(snapshot); if (!owner)
    throw Error('Team access identity is unavailable'); return createHash('sha256').update(JSON.stringify([owner, id])).digest('hex'); }
  signal(s: Snapshot, id: string) {
    const k = this.key(s, id);
    if (!this.get(s, id).enabled)
      throw Error('Team is disabled');
    let controller = this.signals.get(k);
    if (!controller) {
      controller = new AbortController();
      this.signals.set(k, controller);
    }
    return controller.signal;
  }
  invalidate(s: Snapshot) {
    this.confirmed.delete(s);
    for (const t of s.teams) {
      const k = this.key(s,t.teamId);
      this.signals.get(k)?.abort(); this.signals.delete(k);
    }
  }
  private get(s: Snapshot, id: string) { return this.data[this.key(s, id)] ?? initial; }
  filter(s: Snapshot): Snapshot { let v = this.views.get(s); if (!v) {
    v = { teams: s.teams.filter(t => this.get(s, t.teamId).enabled) };
    this.views.set(s, v);
  } return v; }
  workspacePath(s: Snapshot | undefined, id: string) {
    if (s && this.managed.has(s) && !this.confirmed.has(s))
      return undefined;
    if (!s?.teams.some(t => t.teamId === id))
      throw Error('Unknown team');
    return ownedWorkspacePath(this.cachePath, this.key(s, id));
  }
  /** An unowned or legacy managed directory must never become an extra grant. */
  private extra(path: string) {
    const root = resolve(dirname(this.cachePath), 'workspaces'), p = canonical(path), r = canonical(root);
    return !inside(r, p) && !inside(p, r) && !inside(root, resolve(path));
  }
  private rows(snapshot: Snapshot | undefined, workspaces: readonly Workspace[]) {
    if (!snapshot) return [];
    return snapshot.teams.map(team => {
      const path = this.workspacePath(snapshot, team.teamId);
      const owner = path && workspaces.find(w => sameWorkspace(w.path, path));
      return { ...this.get(snapshot, team.teamId), id: team.teamId, name: team.teamName, workspaceId: owner ? owner.id : undefined };
    });
  }
  policy(snapshot: Snapshot | undefined, workspaces: readonly Workspace[]) {
    if (!snapshot || (this.managed.has(snapshot) && !this.confirmed.has(snapshot))) return { allowed: new Set<string>(), workspaces };
    if (this.managed.has(snapshot)) {
      const path = this.workspacePath(snapshot, snapshot.teams[0]!.teamId);
      const own = path && workspaces.find(w => sameWorkspace(w.path, path));
      return { allowed: new Set(own ? [own.id] : []), workspaces };
    }
    const extras = new Set(workspaces.filter(w => this.extra(w.path)).map(w => w.id));
    if (!snapshot.teams.length) return extras.size === workspaces.length ? undefined : { workspaces, allowed: extras };
    const rows = this.rows(snapshot, workspaces);
    const eligible = workspaces.filter(w => extras.has(w.id) || rows.some(t => t.workspaceId === w.id));
    const choices = rows.map(t => ({ ...t, choice: { mode: t.mode, workspaceIds: t.workspaceIds } }));
    return { allowed: remoteWorkspacePolicy(eligible, choices).allowed, workspaces };
  }
  read(snapshot: Snapshot | undefined, workspaces: readonly Workspace[]): PanelAccess {
    const extras = workspaces.filter(w => this.extra(w.path)).map(({ id, title, path }) => ({ id, title, path }));
    const teams = this.rows(snapshot, workspaces).map(({ workspaceId: _, workspaceIds, ...team }) => ({
      ...team, workspaceIds: workspaceIds.filter(id => extras.some(w => w.id === id)), workspaces: extras,
    }));
    return { teams };
  }
  set(s: Snapshot | undefined, ws: readonly Workspace[], change: PanelAccessChange) {
    const write = this.queue.then(async () => {
      const team = this.read(s, ws).teams.find(t => t.id === change.teamId);
      if (!team || !s)
        throw Error('Unknown team');
      if (this.managed.has(s))
        throw Error('Team access settings require a verified member identity');
      const k = this.key(s, team.id);
      const old = this.get(s, team.id);
      let next;
      if ('enabled' in change)
        next = { ...old, enabled: change.enabled };
      else {
        if (!team.enabled || change.workspaceIds.some(id => !team.workspaces.some(w => w.id === id)))
          throw Error('Workspace not available for this team');
        next = { ...old, mode: change.mode, workspaceIds: change.mode === 'selected' ? [...new Set(change.workspaceIds)] : [] };
      }
      const data = { ...this.data, [k]: next };
      await mkdir(dirname(this.path), { recursive: true, mode: 0o700 });
      const temp = `${this.path}.${randomUUID()}.tmp`;
      try {
        await writeFile(temp, JSON.stringify(data), { mode: 0o600 });
        await rename(temp, this.path);
        this.data = data;
        this.views = new WeakMap();
        if (!next.enabled) {
          this.signals.get(k)?.abort();
          this.signals.delete(k);
        }
      }
      finally {
        await rm(temp, { force: true });
      }
    });
    this.queue = write.catch(() => { });
    return write;
  }
}
