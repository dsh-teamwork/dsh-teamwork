import { createHash, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { mkdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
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
const digest = (s: string) => createHash('sha256').update(s).digest('hex');
const keySchema = z.string().regex(/^[0-9a-f]{64}$/);
const remote = z.object({ mode: z.enum(['team', 'selected', 'all']), workspaceIds: z.array(z.string()) }).strict();
const legacy = z.record(keySchema, remote.extend({ enabled: z.boolean() }).strict());
const store = z.object({ version: z.literal(1), teams: z.record(keySchema, z.boolean()), owners: z.record(keySchema, remote.extend({ explicit: z.boolean() }).strict()), pending: legacy }).strict();
type Store = z.infer<typeof store>;
const initial = { mode: 'team' as const, workspaceIds: [] as string[] };
const empty = (): Store => ({ version: 1, teams: {}, owners: {}, pending: {} });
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
  private data = empty();
  private damaged = false;
  private views = new WeakMap<Snapshot, Snapshot>();
  constructor(readonly cachePath: string) { }
  private get path() { return this.cachePath.replace(/(\.json)?$/, '.local-access.json'); }
  async load() { try {
    const raw: unknown = JSON.parse(await readFile(this.path, 'utf8'));
    const current = typeof raw === 'object' && raw !== null && 'version' in raw;
    this.data = current ? store.parse(raw) : { ...empty(), pending: legacy.parse(raw) };
    this.damaged = false;
    if (!current && !Object.keys(this.data.pending).length) this.persist(this.data);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') { this.damaged = true; throw e; }
  } }
  private persist(data: Store) {
    if (this.damaged) throw Error('Cannot replace damaged local access settings');
    mkdirSync(dirname(this.path), { recursive: true, mode: 0o700 });
    const tmp = `${this.path}.${randomUUID()}.tmp`;
    try {
      writeFileSync(tmp, JSON.stringify(data), { mode: 0o600, flag: 'wx' });
      renameSync(tmp, this.path);
      this.data = data;
    } finally { rmSync(tmp, { force: true }); }
  }
  bind(snapshot: Snapshot, server: string, account: string, onlineComputer = false) {
    if (!account.startsWith('member:') || account === 'member:') {
      this.managed.add(snapshot);
      if (onlineComputer && account.startsWith('computer:') && snapshot.teams.length === 1) this.confirmed.add(snapshot);
    }
    this.owners.set(snapshot, JSON.stringify([server, account]));
  }
  private key(snapshot: Snapshot, id: string) { const owner = this.owners.get(snapshot); if (!owner)
    throw Error('Team access identity is unavailable'); return digest(JSON.stringify([owner, id])); }
  signal(s: Snapshot, id: string) {
    const k = this.key(s, id);
    if (!this.enabled(s, id))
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
  private enabled(s: Snapshot, id: string) {
    const key = this.key(s, id);
    return !this.damaged && (this.data.teams[key] ?? this.data.pending[key]?.enabled ?? true);
  }
  // Old keys cannot be reversed. Claim only rows proved by this member's actual server/account and team IDs.
  private choice(s: Snapshot) {
    const owner = this.owners.get(s);
    if (!owner || this.managed.has(s) || this.damaged) throw Error('Remote workspace settings require a verified member identity');
    const id = digest(owner), previous = this.data.owners[id];
    const matches = s.teams.map(t => this.key(s, t.teamId)).filter(k => this.data.pending[k]);
    if (!matches.length) return previous ?? initial;
    const teams = { ...this.data.teams }, pending = { ...this.data.pending };
    const selected = new Set(previous?.workspaceIds); let all = previous?.mode === 'all';
    for (const k of matches) {
      const old = pending[k]!;
      teams[k] = old.enabled;
      if (old.enabled && !previous?.explicit) {
        all ||= old.mode === 'all';
        // The host registry may still be loading; read and policy intersect these IDs with eligible workspaces.
        if (old.mode === 'selected') for (const w of old.workspaceIds) selected.add(w);
      }
      delete pending[k];
    }
    const next = previous?.explicit ? previous : { explicit: false, mode: all ? 'all' as const : selected.size ? 'selected' as const : 'team' as const, workspaceIds: all ? [] : [...selected] };
    this.persist({ version: 1, teams, pending, owners: { ...this.data.owners, [id]: next } });
    return next;
  }
  filter(s: Snapshot): Snapshot { let v = this.views.get(s); if (!v) {
    v = { teams: s.teams.filter(t => this.enabled(s, t.teamId)) };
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
      return { enabled: this.enabled(snapshot, team.teamId), id: team.teamId, name: team.teamName, workspaceId: owner ? owner.id : undefined };
    });
  }
  isPersonalTeamOwner(s: Snapshot | undefined): boolean {
    return !!s?.teams.length && !this.damaged && this.owners.has(s) && !this.managed.has(s);
  }
  policy(snapshot: Snapshot | undefined, workspaces: readonly Workspace[]) {
    if (this.damaged || !snapshot || !this.owners.has(snapshot) || (this.managed.has(snapshot) && !this.confirmed.has(snapshot))) return { allowed: new Set<string>(), workspaces };
    if (this.managed.has(snapshot)) {
      const path = this.workspacePath(snapshot, snapshot.teams[0]!.teamId);
      const own = path && workspaces.find(w => sameWorkspace(w.path, path));
      return { allowed: new Set(own ? [own.id] : []), workspaces };
    }
    const extras = new Set(workspaces.filter(w => this.extra(w.path)).map(w => w.id));
    const choice = this.choice(snapshot);
    if (!snapshot.teams.length && choice.mode === 'all' && 'explicit' in choice && choice.explicit && extras.size === workspaces.length) return undefined;
    const rows = this.rows(snapshot, workspaces);
    const eligible = workspaces.filter(w => extras.has(w.id) || rows.some(t => t.workspaceId === w.id));
    return { allowed: remoteWorkspacePolicy(eligible, rows, choice).allowed, workspaces };
  }
  read(s: Snapshot | undefined, ws: readonly Workspace[]): PanelAccess {
    if (!s || !this.owners.has(s) || this.damaged) return { teams: [], remote: null };
    const teams = s.teams.map(t => ({ id: t.teamId, name: t.teamName, enabled: this.enabled(s, t.teamId) }));
    if (this.managed.has(s)) return { teams, remote: null };
    const workspaces = ws.filter(w => this.extra(w.path)).map(({ id, title, path }) => ({ id, title, path }));
    const ids = new Set(workspaces.map(w => w.id));
    const { mode, workspaceIds } = this.choice(s);
    return { teams, remote: { mode, workspaceIds: workspaceIds.filter(id => ids.has(id)), workspaces } };
  }
  async set(s: Snapshot | undefined, ws: readonly Workspace[], change: PanelAccessChange) {
    const access = this.read(s, ws);
    if (!s || !access.remote) throw Error('Access settings require a verified member identity');
    if ('enabled' in change) {
      if (!access.teams.some(t => t.id === change.teamId)) throw Error('Unknown team');
      const key = this.key(s, change.teamId);
      this.persist({ ...this.data, teams: { ...this.data.teams, [key]: change.enabled } });
      this.views = new WeakMap();
      if (!change.enabled) { this.signals.get(key)?.abort(); this.signals.delete(key); }
    } else {
      if ('teamId' in change || change.workspaceIds.some(id => !access.remote!.workspaces.some(w => w.id === id))) throw Error('Workspace not available for remote access');
      const id = digest(this.owners.get(s)!);
      this.persist({ ...this.data, owners: { ...this.data.owners, [id]: { explicit: true, mode: change.mode, workspaceIds: change.mode === 'selected' ? [...new Set(change.workspaceIds)] : [] } } });
    }
  }
}
