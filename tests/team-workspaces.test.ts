import { mkdtemp, readFile, realpath, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { startDirectories, TeamWorkspaceProvisioner, TeamWorkspaces, teamWorkspaceDiscoveryPath, teamWorkspacePath, teamWorkspacesPath } from '../src/team-workspaces.js';

const store = async () => {
  const cachePath = join(await mkdtemp(join(tmpdir(), 'tw-workspaces-')), 'cache.json');
  const path = teamWorkspacesPath(cachePath);
  return { cachePath, path, workspaces: new TeamWorkspaces(path) };
};

describe('team workspaces', () => {
  it('gives every team the fallback until one is chosen', async () => {
    const { workspaces } = await store();
    expect(await workspaces.defaults(['a', 'b'], ['/start', '/work'], '/work')).toEqual({ a: '/work', b: '/work' });
  });

  it('keeps a chosen default across instances, in a private file', async () => {
    const { path, workspaces } = await store();
    await workspaces.set('b', '/work');
    expect(await new TeamWorkspaces(path).defaults(['a', 'b'], ['/start', '/work'], '/start')).toEqual({ a: '/start', b: '/work' });
    expect(JSON.parse(await readFile(path, 'utf8'))).toEqual({ b: '/work' });
    if (process.platform !== 'win32') expect((await stat(path)).mode & 0o777).toBe(0o600);
  });

  it('lets an automatic default fill only an unset team', async () => {
    const { workspaces } = await store();
    await workspaces.set('a', '/manual');
    expect(await workspaces.setIfUnset('a', '/automatic')).toBe(false);
    expect(await workspaces.setIfUnset('b', '/automatic')).toBe(true);
    expect(await workspaces.defaults(['a', 'b'], ['/manual', '/automatic'], '/start')).toEqual({ a: '/manual', b: '/automatic' });
  });

  it('falls back when a chosen one is no longer offered', async () => {
    const { workspaces } = await store();
    await workspaces.set('a', '/gone');
    expect(await workspaces.defaults(['a'], ['/start', '/work'], '/work')).toEqual({ a: '/work' });
  });

  it('names no default where no directory is offered', async () => {
    const { workspaces } = await store();
    expect(await workspaces.defaults(['a'], [], undefined)).toEqual({});
  });
});

const dshRegistry = () => {
  const items: { id: string; path: string; title?: string }[] = [];
  return {
    items,
    list: () => items,
    create: vi.fn(async (path: string, title?: string) => {
      const existing = items.find(item => item.path === path);
      if (existing) return existing;
      const item = { id: `w${items.length + 1}`, path, title };
      items.unshift(item); // DSH's real registry prepends a newly created workspace.
      return item;
    }),
    insertBefore: vi.fn(async (id: string, beforeId?: string) => {
      const item = items.splice(items.findIndex(candidate => candidate.id === id), 1)[0]!;
      const at = beforeId === undefined ? items.length : items.findIndex(candidate => candidate.id === beforeId);
      items.splice(at, 0, item);
      return items.map(candidate => candidate.id);
    }),
  };
};

describe('new team workspaces', () => {
  it('keeps restored teams on the fallback and provisions only teams discovered later', async () => {
    const { cachePath, workspaces } = await store();
    const old = { teamId: 'old', teamName: 'Old team' }, added = { teamId: 'new', teamName: 'New team' };
    const warn = vi.fn();
    const provisioner = new TeamWorkspaceProvisioner(cachePath, workspaces, warn);
    await provisioner.restore([old]);
    const registry = dshRegistry();
    registry.items.push({ id: 'first', path: '/work/first' });
    await provisioner.provision([old], registry);
    expect(registry.create).not.toHaveBeenCalled();

    await provisioner.provision([old, added], registry);
    const automatic = teamWorkspacePath(cachePath, added.teamId, added.teamName);
    expect(registry.create.mock.calls).toEqual([[automatic, added.teamName]]);
    expect(registry.insertBefore).toHaveBeenCalledWith(registry.items[1]!.id);
    expect(registry.items.map(item => item.path)).toEqual(['/work/first', automatic]);
    expect((await stat(automatic)).isDirectory()).toBe(true);
    expect(await workspaces.defaults(['old', 'new'], registry.list().map(item => item.path), registry.list()[0]!.path)).toEqual({ old: '/work/first', new: automatic });
    expect(JSON.parse(await readFile(teamWorkspaceDiscoveryPath(cachePath), 'utf8'))).toEqual({ seen: ['old', 'new'] });
    expect(warn).not.toHaveBeenCalled();

    // The durable marker, not the now-bigger configuration cache, prevents another creation after a restart.
    const restarted = new TeamWorkspaceProvisioner(cachePath, workspaces, warn);
    await restarted.restore([]);
    await restarted.provision([old, added], registry);
    expect(registry.create).toHaveBeenCalledOnce();
  });

  it('provisions a fresh sign-in without replacing a choice the member already made', async () => {
    const { cachePath, workspaces } = await store();
    const team = { teamId: 'new', teamName: 'New team' };
    await workspaces.set(team.teamId, '/manual');
    const provisioner = new TeamWorkspaceProvisioner(cachePath, workspaces, vi.fn());
    await provisioner.restore([]);
    const registry = dshRegistry(), automatic = teamWorkspacePath(cachePath, team.teamId, team.teamName);
    registry.items.push({ id: 'first', path: '/work/first' }, { id: 'automatic', path: automatic });
    await provisioner.provision([team], registry);
    expect(registry.insertBefore).not.toHaveBeenCalled();
    expect(registry.items.map(item => item.path)).toEqual(['/work/first', automatic]);
    expect(await workspaces.defaults(['new'], ['/manual', automatic], '/start')).toEqual({ new: '/manual' });
  });

  it('reports a failed team, continues the others, and retries the failure later', async () => {
    const { cachePath, workspaces } = await store();
    const bad = { teamId: 'bad', teamName: 'Bad' }, good = { teamId: 'good', teamName: 'Good' };
    const warn = vi.fn();
    const provisioner = new TeamWorkspaceProvisioner(cachePath, workspaces, warn);
    await provisioner.restore([]);
    let available = false;
    const registry = dshRegistry();
    const create = vi.fn(async (path: string, title?: string) => {
      if (path === teamWorkspacePath(cachePath, bad.teamId, bad.teamName) && !available) throw new Error('disk full');
      return registry.create(path, title);
    });
    await provisioner.provision([bad, good], { ...registry, create });
    expect(warn).toHaveBeenCalledOnce();
    expect(await workspaces.defaults(['bad', 'good'], ['/start', teamWorkspacePath(cachePath, good.teamId, good.teamName)], '/start')).toEqual({ bad: '/start', good: teamWorkspacePath(cachePath, good.teamId, good.teamName) });
    available = true;
    await provisioner.provision([bad, good], { ...registry, create });
    expect(await workspaces.defaults(['bad'], [teamWorkspacePath(cachePath, bad.teamId, bad.teamName)], '/start')).toEqual({ bad: teamWorkspacePath(cachePath, bad.teamId, bad.teamName) });
  });

  it('uses a cleaned team name and the id suffix without allowing path escape', async () => {
    const { cachePath } = await store();
    expect(() => teamWorkspacePath(cachePath, '../outside', 'Unsafe')).toThrow('Team ID');
    expect(teamWorkspacePath(cachePath, 'id12345678', '  R&D   / Platform  '))
      .toBe(join(cachePath, '..', 'workspaces', 'R&D _ Platform-12345678'));
    expect(teamWorkspacePath(cachePath, 'id12345678', '团队   知识库'))
      .toBe(join(cachePath, '..', 'workspaces', '团队 知识库-12345678'));
    expect(teamWorkspacePath(cachePath, 'id12345678', 'CON'))
      .toBe(join(cachePath, '..', 'workspaces', '_CON-12345678'));
    expect(teamWorkspacePath(cachePath, 'id12345678', '   '))
      .toBe(join(cachePath, '..', 'workspaces', 'team-12345678'));
  });
});

describe('where a session may start', () => {
  it('lists where DSH was started first, then its workspaces, each once', async () => {
    const started = await mkdtemp(join(tmpdir(), 'started-'));
    const real = await realpath(started);
    expect(startDirectories(started, [{ path: '/srv/a' }, { path: real }, { path: '/srv/b' }])).toEqual([real, '/srv/a', '/srv/b']);
    expect(startDirectories('/no/such/dir', [])).toEqual(['/no/such/dir']);
  });
});
