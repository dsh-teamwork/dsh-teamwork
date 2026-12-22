import { dataPaths, identityCachePath, isStandardCache } from './paths.js';
import { createHash, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { existsSync, lstatSync, mkdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve, relative, isAbsolute, sep } from 'node:path';
import { z } from 'zod';
function canonical(path) {
    try {
        return realpathSync(path);
    }
    catch {
        return resolve(path);
    }
}
function inside(root, path) { const diff = relative(root, path); return diff !== '..' && !diff.startsWith('..' + sep) && !isAbsolute(diff); }
import { ownedWorkspacePath, sameWorkspace } from './team-workspaces.js';
import { remoteWorkspacePolicy } from './workspace-access.js';
const digest = (s) => createHash('sha256').update(s).digest('hex');
const keySchema = z.string().regex(/^[0-9a-f]{64}$/);
const remote = z.object({ mode: z.enum(['team', 'selected', 'all']), workspaceIds: z.array(z.string()) }).strict();
const legacy = z.record(keySchema, remote.extend({ enabled: z.boolean() }).strict());
const store = z.object({ version: z.literal(1), teams: z.record(keySchema, z.boolean()), owners: z.record(keySchema, remote.extend({ explicit: z.boolean() }).strict()), pending: legacy, workspaceConsent: z.record(keySchema, keySchema).optional(), directories: z.record(keySchema, z.object({ leaf: z.string(), absolute: z.string().optional(), identity: z.string().optional(), marker: z.string().uuid().optional(), title: z.string().nullable() }).strict()).optional() }).strict();
function directoryIdentity(path) {
    if (!path)
        return undefined;
    try {
        const st = lstatSync(path, { bigint: true });
        return st.isDirectory() && !st.isSymbolicLink() && st.ino ? `${st.dev}:${st.ino}` : undefined;
    }
    catch {
        return undefined;
    }
}
// A copied marker is a hint for the local owner's picker, never a remote access credential.
function marked(path, marker) {
    if (!marker)
        return false;
    try {
        const st = lstatSync(resolve(path, `.teamwork-workspace-${marker}`));
        return st.isFile() && st.size === 0;
    }
    catch {
        return false;
    }
}
const initial = { mode: 'team', workspaceIds: [] };
const empty = () => ({ version: 1, teams: {}, owners: {}, pending: {} });
/** Persistent grants are namespaced by the verified principal, not by a display name or a login token. */
export class LocalAccess {
    cachePath;
    confirmed = new WeakSet();
    managed = new WeakSet();
    signals = new Map();
    owners = new WeakMap();
    data = empty();
    damaged = false;
    views = new WeakMap();
    constructor(cachePath) {
        this.cachePath = cachePath;
    }
    get path() { return dataPaths(this.cachePath).localAccess; }
    async load() {
        try {
            const raw = JSON.parse(await readFile(this.path, 'utf8'));
            const current = typeof raw === 'object' && raw !== null && 'version' in raw;
            this.data = current ? store.parse(raw) : { ...empty(), pending: legacy.parse(raw) };
            // 0.32.4 could bind a stale DSH entry without ever seeing a folder. Only discard those incomplete bindings.
            const directories = this.data.directories;
            if (directories)
                for (const [key, binding] of Object.entries(directories)) {
                    if (binding.leaf !== key || binding.absolute !== undefined || binding.identity !== undefined || binding.marker !== undefined)
                        continue;
                    const path = ownedWorkspacePath(this.cachePath, key);
                    if (path && !existsSync(path))
                        delete directories[key];
                }
            this.damaged = false;
            if (!current && !Object.keys(this.data.pending).length)
                this.persist(this.data);
        }
        catch (e) {
            if (e.code !== 'ENOENT') {
                this.damaged = true;
                throw e;
            }
        }
    }
    persist(data) {
        if (this.damaged)
            throw Error('Cannot replace damaged local access settings');
        mkdirSync(dirname(this.path), { recursive: true, mode: 0o700 });
        const tmp = `${this.path}.${randomUUID()}.tmp`;
        try {
            writeFileSync(tmp, JSON.stringify(data), { mode: 0o600, flag: 'wx' });
            renameSync(tmp, this.path);
            this.data = data;
        }
        finally {
            rmSync(tmp, { force: true });
        }
    }
    bind(snapshot, server, account, onlineComputer = false) {
        if (!account.startsWith('member:') || account === 'member:') {
            this.managed.add(snapshot);
            if (onlineComputer && account.startsWith('computer:') && snapshot.teams.length === 1)
                this.confirmed.add(snapshot);
        }
        this.owners.set(snapshot, JSON.stringify([server, account]));
    }
    key(snapshot, id) {
        const owner = this.owners.get(snapshot);
        if (!owner)
            throw Error('Team access identity is unavailable');
        return digest(JSON.stringify([owner, id]));
    }
    signal(s, id) {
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
    invalidate(s) {
        this.confirmed.delete(s);
        for (const t of s.teams) {
            const k = this.key(s, t.teamId);
            this.signals.get(k)?.abort();
            this.signals.delete(k);
        }
    }
    enabled(s, id) {
        const key = this.key(s, id);
        return !this.damaged && (this.data.teams[key] ?? this.data.pending[key]?.enabled ?? true);
    }
    // Old keys cannot be reversed. Claim only rows proved by this member's actual server/account and team IDs.
    choice(s) {
        const owner = this.owners.get(s);
        if (!owner || this.managed.has(s) || this.damaged)
            throw Error('Remote workspace settings require a verified member identity');
        const id = digest(owner), previous = this.data.owners[id];
        const matches = s.teams.map(t => this.key(s, t.teamId)).filter(k => this.data.pending[k]);
        if (!matches.length)
            return previous ?? initial;
        const teams = { ...this.data.teams }, pending = { ...this.data.pending };
        const selected = new Set(previous?.workspaceIds);
        let all = previous?.mode === 'all';
        for (const k of matches) {
            const old = pending[k];
            teams[k] = old.enabled;
            if (old.enabled && !previous?.explicit) {
                all ||= old.mode === 'all';
                // The host registry may still be loading; read and policy intersect these IDs with eligible workspaces.
                if (old.mode === 'selected')
                    for (const w of old.workspaceIds)
                        selected.add(w);
            }
            delete pending[k];
        }
        const next = previous?.explicit ? previous : { explicit: false, mode: all ? 'all' : selected.size ? 'selected' : 'team', workspaceIds: all ? [] : [...selected] };
        this.persist({ ...this.data, teams, pending, owners: { ...this.data.owners, [id]: next } });
        return next;
    }
    filter(s) {
        let v = this.views.get(s);
        if (!v) {
            v = { teams: s.teams.filter(t => this.enabled(s, t.teamId)) };
            this.views.set(s, v);
        }
        return v;
    }
    workspacePath(s, id) {
        if (s && this.managed.has(s) && !this.confirmed.has(s))
            return undefined;
        if (!s?.teams.some(t => t.teamId === id))
            throw Error('Unknown team');
        const key = this.key(s, id), binding = this.data.directories?.[key];
        const path = binding?.absolute ?? ownedWorkspacePath(this.cachePath, binding?.leaf ?? key);
        if (!binding)
            return path;
        const identity = directoryIdentity(path);
        return identity && (!binding.identity || binding.identity === identity) && path && (!binding.marker || marked(path, binding.marker)) && canonical(path) === path ? path : undefined;
    }
    prepareWorkspace(s, id, registered) {
        const legacy = this.workspacePath(s, id);
        if (!s || this.damaged || !legacy)
            return undefined;
        const key = this.key(s, id), team = s.teams.find(t => t.teamId === id);
        const previous = this.data.directories?.[key];
        const save = (leaf, title, absolute) => {
            const saved = this.data.directories?.[key];
            // Leaf-only bindings always refer to the old workspaces/teams layout.
            absolute ??= saved?.absolute;
            const path = absolute ?? ownedWorkspacePath(this.cachePath, leaf);
            const identity = saved?.identity ?? directoryIdentity(path);
            let marker = saved?.marker;
            if (!saved && identity && path) {
                marker = randomUUID();
                writeFileSync(resolve(path, `.teamwork-workspace-${marker}`), '', { flag: 'wx', mode: 0o600 });
            }
            this.persist({ ...this.data, directories: { ...this.data.directories, [key]: { ...saved, absolute, identity, marker, leaf, title } } });
        };
        if (!previous) {
            const title = team.teamName.trim() || id, existing = registered.find(w => sameWorkspace(w.path, legacy));
            if (existsSync(legacy))
                save(key, existing && existing.title !== title ? null : title);
            else {
                const clean = (value) => {
                    const text = value.normalize('NFC').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').trim();
                    let result = '';
                    for (const ch of text) {
                        if (Buffer.byteLength(result + ch) > 72)
                            break;
                        result += ch;
                    }
                    return result.replace(/[. ]+$/g, '').replace(/^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³]|conin\$|conout\$)(?= *(?:\.|$))/i, '_$1');
                };
                const name = clean(title) || 'Team', suffix = clean(id) || key;
                const prefixes = [...new Set([8, 16, 24, 32, 40].map(n => suffix.slice(0, n))), `${suffix}-${key.slice(0, 8)}`, `${suffix}-${key}`];
                for (const leaf of [name, ...prefixes.map(prefix => `${name} - ${prefix}`)]) {
                    // Reserve the legacy container even when it does not exist yet.
                    if (leaf.toLowerCase() === 'teams')
                        continue;
                    if (Object.values(this.data.directories ?? {}).some(d => d.leaf.toLowerCase() === leaf.toLowerCase()))
                        continue;
                    const path = ownedWorkspacePath(this.cachePath, leaf, 'flat');
                    if (!path || registered.some(w => sameWorkspace(w.path, path)))
                        continue;
                    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
                    try {
                        mkdirSync(path, { mode: 0o700 });
                    }
                    catch (e) {
                        if (e.code === 'EEXIST')
                            continue;
                        throw e;
                    }
                    save(leaf, title, path);
                    break;
                }
                if (!this.data.directories?.[key])
                    throw Error('No unused team directory name');
            }
        }
        const binding = this.data.directories[key];
        return { path: this.workspacePath(s, id), title: binding.title, remember: (title) => save(binding.leaf, title) };
    }
    /** An unowned or legacy managed directory must never become an extra grant. */
    extras(registered) {
        const root = resolve(dirname(identityCachePath(this.cachePath)), 'workspaces');
        const bindings = Object.values(this.data.directories ?? {});
        const protectedPaths = [canonical(root), ...bindings.flatMap(d => d.absolute ? [d.absolute] : [])];
        const missing = bindings.filter(d => {
            const path = d.absolute ?? ownedWorkspacePath(this.cachePath, d.leaf);
            return !path || directoryIdentity(path) !== d.identity || d.marker && !marked(path, d.marker);
        });
        const paths = registered.map(w => ({ w, path: canonical(w.path) }));
        if (missing.length) {
            const checked = new Set();
            for (const { path } of paths)
                for (let dir = path; dir !== dirname(dir) && !checked.has(dir); dir = dirname(dir)) {
                    checked.add(dir);
                    if (missing.some(d => d.marker ? marked(dir, d.marker) : d.identity && d.identity === directoryIdentity(dir)))
                        protectedPaths.push(dir);
                }
        }
        return paths.filter(({ w, path }) => !inside(root, resolve(w.path)) && !protectedPaths.some(p => inside(p, path) || inside(path, p))).map(({ w }) => w);
    }
    rows(snapshot, workspaces) {
        if (!snapshot)
            return [];
        return snapshot.teams.map(team => {
            const path = this.workspacePath(snapshot, team.teamId);
            const owner = path && workspaces.find(w => sameWorkspace(w.path, path));
            return { enabled: this.enabled(snapshot, team.teamId), id: team.teamId, name: team.teamName, workspaceId: owner ? owner.id : undefined };
        });
    }
    isPersonalTeamOwner(s) {
        return !!s?.teams.length && !this.damaged && this.owners.has(s) && !this.managed.has(s);
    }
    // A grant fingerprints the exact registration and directory, not a second default path.
    // Legacy user choices can be direct children of workspaces/, never its teams/ subtree.
    fingerprint(w) {
        const path = canonical(w.path), identity = directoryIdentity(w.path);
        if (!identity || resolve(w.path) !== path || dirname(path) === path)
            return;
        const root = canonical(resolve(dirname(identityCachePath(this.cachePath)), 'workspaces'));
        if (inside(path, root) || (inside(root, path) && (dirname(path) !== root || path === resolve(root, 'teams'))))
            return;
        if (isStandardCache(this.cachePath) && inside(dirname(this.cachePath), path) && !inside(root, path))
            return;
        for (const d of Object.values(this.data.directories ?? {})) {
            const assigned = d.absolute ?? resolve(root, 'teams', d.leaf);
            if (identity === d.identity || marked(path, d.marker) || inside(assigned, path) || inside(path, assigned))
                return;
        }
        return digest(JSON.stringify([w.id, path, identity]));
    }
    workspaceConsent(s, id, w) {
        if (!this.isPersonalTeamOwner(s) || !s || !s.teams.some(t => t.teamId === id) || !this.enabled(s, id))
            return;
        const key = this.key(s, id), fingerprint = this.fingerprint(w);
        if (!fingerprint)
            return;
        const proof = digest(JSON.stringify([key, fingerprint]));
        return { proof, granted: this.data.workspaceConsent?.[key] === proof };
    }
    clearWorkspaceConsent(s, id) {
        const key = this.key(s, id);
        if (!this.data.workspaceConsent?.[key])
            return;
        const workspaceConsent = { ...this.data.workspaceConsent };
        delete workspaceConsent[key];
        this.persist({ ...this.data, workspaceConsent });
    }
    policy(snapshot, workspaces, owned = {}) {
        if (this.damaged || !snapshot || !this.owners.has(snapshot) || (this.managed.has(snapshot) && !this.confirmed.has(snapshot)))
            return { allowed: new Set(), workspaces };
        if (this.managed.has(snapshot)) {
            const path = this.workspacePath(snapshot, snapshot.teams[0].teamId);
            const own = path && workspaces.find(w => sameWorkspace(w.path, path));
            return { allowed: new Set(own ? [own.id] : []), workspaces };
        }
        const extras = new Set(this.extras(workspaces).map(w => w.id));
        const choice = this.choice(snapshot);
        if (!snapshot.teams.length && choice.mode === 'all' && 'explicit' in choice && choice.explicit && extras.size === workspaces.length)
            return undefined;
        const rows = this.rows(snapshot, workspaces);
        for (const [id, path] of Object.entries(owned)) {
            if (!this.data.workspaceConsent?.[this.key(snapshot, id)])
                continue;
            const w = workspaces.find(item => item.path === path);
            if (w && this.workspaceConsent(snapshot, id, w)?.granted)
                rows.push({ id, name: '', enabled: true, workspaceId: w.id });
        }
        const eligible = workspaces.filter(w => extras.has(w.id) || rows.some(t => t.workspaceId === w.id));
        return { allowed: remoteWorkspacePolicy(eligible, rows, choice).allowed, workspaces };
    }
    relocated(s, id, ws) {
        const binding = this.data.directories?.[this.key(s, id)];
        if (!binding || this.workspacePath(s, id))
            return undefined;
        const root = canonical(resolve(dirname(identityCachePath(this.cachePath)), 'workspaces')), teams = resolve(root, 'teams');
        const candidates = ws.filter(w => {
            const path = canonical(w.path);
            const identity = directoryIdentity(path);
            if (!identity || path !== resolve(w.path) || inside(path, root))
                return false;
            if (inside(root, path) && (dirname(path) !== teams || /^[a-f0-9]{64}$/i.test(relative(teams, path)) && relative(teams, path) !== binding.leaf))
                return false;
            if (binding.marker ? !marked(path, binding.marker) : binding.identity !== identity)
                return false;
            return !Object.entries(this.data.directories ?? {}).some(([key, other]) => {
                if (key === this.key(s, id))
                    return false;
                const assigned = other.absolute ?? resolve(teams, other.leaf);
                return other.identity === identity || marked(path, other.marker) || inside(assigned, path) || inside(path, assigned);
            });
        }).map(({ id, path }) => ({ id, path }));
        return { previous: binding.absolute ?? resolve(teams, binding.leaf), candidates };
    }
    read(s, ws, owned = {}) {
        if (!s || !this.owners.has(s) || this.damaged)
            return { teams: [], remote: null };
        const teams = s.teams.map(t => ({ id: t.teamId, name: t.teamName, enabled: this.enabled(s, t.teamId), ...(!this.managed.has(s) && { relocated: this.relocated(s, t.teamId, ws) }) }));
        if (this.managed.has(s))
            return { teams, remote: null };
        const teamFolders = teams.flatMap(({ id: teamId, name }) => {
            const w = ws.find(item => item.path === owned[teamId]);
            const consent = w && this.workspaceConsent(s, teamId, w);
            return w && consent ? [{ teamId, name, path: w.path, ...consent }] : [];
        });
        const workspaces = this.extras(ws).map(({ id, title, path }) => ({ id, title, path }));
        const ids = new Set(workspaces.map(w => w.id));
        const { mode, workspaceIds } = this.choice(s);
        return { teams, remote: { mode, workspaceIds: workspaceIds.filter(id => ids.has(id)), workspaces, ...(teamFolders.length && { teamFolders }) } };
    }
    async set(s, ws, change, owned = {}) {
        const access = this.read(s, ws, owned);
        if (!s || !access.remote)
            throw Error('Access settings require a verified member identity');
        if ('relocatedId' in change) {
            const moved = this.relocated(s, change.teamId, ws), target = moved?.candidates.find(w => w.id === change.relocatedId);
            if (!target)
                throw Error('Select the original team directory at its new location');
            const key = this.key(s, change.teamId), binding = this.data.directories[key];
            this.persist({ ...this.data, directories: { ...this.data.directories, [key]: { ...binding, absolute: canonical(target.path), identity: directoryIdentity(target.path), title: ws.find(w => w.id === target.id)?.title === binding.title ? binding.title : null } } });
            return { from: moved.previous, to: target.path };
        }
        if ('enabled' in change) {
            if (!access.teams.some(t => t.id === change.teamId))
                throw Error('Unknown team');
            const key = this.key(s, change.teamId);
            this.persist({ ...this.data, teams: { ...this.data.teams, [key]: change.enabled } });
            this.views = new WeakMap();
            if (!change.enabled) {
                this.signals.get(key)?.abort();
                this.signals.delete(key);
            }
        }
        else {
            const workspaceConsent = { ...this.data.workspaceConsent };
            for (const { teamId, proof, grant } of change.folderChanges ?? []) {
                if (!access.remote.teamFolders?.some(f => f.teamId === teamId && f.proof === proof))
                    throw Error('Workspace changed. Reopen remote access settings.');
                const key = this.key(s, teamId);
                if (grant)
                    workspaceConsent[key] = proof;
                else
                    delete workspaceConsent[key];
            }
            if (!('mode' in change))
                return this.persist({ ...this.data, workspaceConsent });
            if ('teamId' in change || change.workspaceIds.some(id => !access.remote.workspaces.some(w => w.id === id)))
                throw Error('Workspace not available for remote access');
            const id = digest(this.owners.get(s));
            this.persist({ ...this.data, workspaceConsent, owners: { ...this.data.owners, [id]: { explicit: true, mode: change.mode, workspaceIds: change.mode === 'selected' ? [...new Set(change.workspaceIds)] : [] } } });
        }
    }
}
//# sourceMappingURL=local-access.js.map