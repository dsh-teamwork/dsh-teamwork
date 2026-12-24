import { mkdtemp, readFile, realpath, stat, symlink, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { workspaceRegistry, checkScheduledWorkspace, checkSessionWorkspace, remoteTeamDirectories, startDirectories, TeamWorkspaceProvisioner, TeamWorkspaces, teamWorkspacesPath, WorkspaceTaken } from '../src/team-workspaces.js';

const store = async () => {
  const cachePath = join(await mkdtemp(join(tmpdir(), 'tw-workspaces-')), 'cache.json');
  const path = teamWorkspacesPath(cachePath);
  return { cachePath, path, workspaces: new TeamWorkspaces(path) };
};

describe('team workspaces', () => {
  it('never substitutes a reserved folder for a local-only team choice or discloses the local path', async () => {
    const { workspaces } = await store();
    await workspaces.set('a', '/private/chosen');
    const dedicated = (id: string) => `/teams/${id}`;
    const ids = ['a', 'b'];
    const owned = await workspaces.owned(ids, ['/private/chosen', '/teams/a', '/teams/b'], undefined, dedicated);
    const remote = remoteTeamDirectories(['/teams/a', '/teams/b'], ids, owned, dedicated);
    expect(remote).toEqual({ directories: ['/teams/a', '/teams/b'], teamDirectories: { b: '/teams/b' }, dedicatedDirectories: { a: '/teams/a' } });
    const granted = remoteTeamDirectories([...remote.directories, '/private/chosen'], ids, owned, dedicated);
    expect(granted.teamDirectories).toEqual(owned);
    expect(granted.dedicatedDirectories).toEqual({ a: '/teams/a' });
    expect(remoteTeamDirectories([], ids, owned, dedicated)).toEqual({ directories: [], teamDirectories: {}, dedicatedDirectories: {} });
  });

  it('uses the authorized registration for aliases and never reserves the same folder twice', async () => {
    const { cachePath } = await store();
    const actual = join(cachePath, '..', 'physical'), alias = join(cachePath, '..', 'link');
    await mkdir(actual); await symlink(actual, alias, 'junction');
    expect(remoteTeamDirectories([alias], ['a'], { a: actual }, () => alias)).toEqual({
      directories: [alias], teamDirectories: { a: alias }, dedicatedDirectories: {},
    });
  });
  it('checks custom session folders too when Teamwork submits work, without disclosing the path', async () => {
    const { cachePath } = await store();
    const folder = join(cachePath, '..', 'custom');
    await expect(checkSessionWorkspace(folder)).rejects.toMatchObject({ code: 'unavailable', message: expect.not.stringContaining(folder) });
    await mkdir(folder);
    await checkSessionWorkspace(folder);
    await checkSessionWorkspace();
    await expect(checkSessionWorkspace(import.meta.filename)).rejects.toThrow('workspace is unavailable');
  });

  it('blocks scheduled delivery to missing managed folders until restored, without touching unrelated sessions', async () => {
    const { cachePath } = await store();
    for (const leaf of ['old', 'teams/team', 'Demo']) {
      const cwd = join(cachePath, '..', 'workspaces', leaf);
      await expect(checkScheduledWorkspace(cachePath, cwd)).rejects.toThrow('workspace is unavailable');
      await mkdir(cwd, { recursive: true });
      await checkScheduledWorkspace(cachePath, cwd);
    }
    await checkScheduledWorkspace(cachePath, join(cachePath, '..', 'workspaces-other', 'missing'));
    await checkScheduledWorkspace(cachePath);
  });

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

  it('resolves a saved alias to the registered path instead of the fallback, without registering it twice', async () => {
    const { cachePath, workspaces } = await store(), registry = dshRegistry();
    const actual = join(cachePath,'..','physical'), alias = join(cachePath,'..','alias');
    await mkdir(actual); await symlink(actual, alias, 'junction'); await workspaces.set('a',alias);
    registry.items.push({id:'w',path:alias});
    await new TeamWorkspaceProvisioner(workspaces,()=>actual,vi.fn()).provision([{teamId:'a',teamName:'A'}],registry);
    expect(registry.create).not.toHaveBeenCalled();
    expect(await workspaces.defaults(['a'], [actual, '/start'], '/start')).toEqual({a:actual});
  });
  it('lets an automatic default fill only an unset team', async () => {
    const { workspaces } = await store();
    await workspaces.set('a', '/manual');
    expect(await workspaces.setIfUnset('a', '/automatic')).toBe(false);
    expect(await workspaces.setIfUnset('b', '/automatic')).toBe(true);
    expect(await workspaces.defaults(['a', 'b'], ['/manual', '/automatic'], '/start')).toEqual({ a: '/manual', b: '/automatic' });
  });

  it('recovers registered team folders after upgrade without overwriting manual choices', async () => {
    const { workspaces } = await store();
    await workspaces.set('a', '/old');
    await workspaces.set('b', '/manual');
    expect(await workspaces.defaults(['a','b','c','d'], ['/a','/b','/c','/manual'], '/shared', id => '/'+id))
      .toEqual({a:'/a', b:'/manual', c:'/c', d:'/shared'});
    expect(await workspaces.owned(['a','b','c'], ['/a','/b','/c','/manual'], '/shared', id => '/'+id))
      .toEqual({b:'/manual',c:'/c'});
  });

  it('gives a folder to one team at most, and the shared default folder to none', async () => {
    const { cachePath, workspaces } = await store();
    const work = join(cachePath, '..', 'work'), alias = join(cachePath, '..', 'alias');
    await mkdir(work); await symlink(work, alias, 'junction');
    await workspaces.set('a', work);
    await expect(workspaces.set('b', alias)).rejects.toBeInstanceOf(WorkspaceTaken);
    await expect(workspaces.set('b', '/shared', ['/shared'])).rejects.toBeInstanceOf(WorkspaceTaken);
    await expect(workspaces.set('b', '/dedicated-a', ['/dedicated-a'])).rejects.toBeInstanceOf(WorkspaceTaken);
    await workspaces.set('a', alias);
    await workspaces.set('b', '/b');
    expect(await workspaces.owned(['a', 'b', 'c'], [alias, '/b', '/shared'], '/shared', id => id === 'c' ? '/shared' : undefined))
      .toEqual({ a: alias, b: '/b' });
  });

  it('resolves to no team a folder two teams claimed before folders became exclusive', async () => {
    const { path } = await store();
    await mkdir(join(path, '..'), { recursive: true });
    const { writeFile } = await import('node:fs/promises');
    await writeFile(path, JSON.stringify({ a: '/same', b: '/same', c: '/own' }));
    expect(await new TeamWorkspaces(path).owned(['a', 'b', 'c'], ['/same', '/own'], undefined)).toEqual({ c: '/own' });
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

describe('team workspace provisioning', () => {
  it('provisions restored and new teams once, preserving an explicit start folder',async()=>{
    const {cachePath,workspaces}=await store(), registry=dshRegistry();
    const root=(id:string)=>join(cachePath,'..','workspaces',id);
    const teams=[{teamId:'old',teamName:'Old'},{teamId:'new',teamName:'New'}];
    await workspaces.set('old','/manual');
    const provisioner=new TeamWorkspaceProvisioner(workspaces,root,vi.fn());
    await provisioner.provision(teams,registry);
    await new TeamWorkspaceProvisioner(workspaces,root,vi.fn()).provision(teams,registry);
    expect(registry.create.mock.calls).toEqual(teams.map(t=>[root(t.teamId),t.teamName]));
    expect(await workspaces.defaults(['old','new'],['/manual',root('new')],undefined)).toEqual({old:'/manual',new:root('new')});
    expect((await stat(root('old'))).isDirectory()).toBe(true);
  });
  it('continues past a failed team and creates its directory on the next reconciliation',async()=>{
    const {cachePath,workspaces}=await store(),registry=dshRegistry(),warn=vi.fn();
    const provisioner=new TeamWorkspaceProvisioner(workspaces,id=>join(cachePath,'..','workspaces',id),warn);
    const teams=[{teamId:'one',teamName:'One'},{teamId:'two',teamName:'Two'}];
    registry.create.mockRejectedValueOnce(Error('disk full'));
    await provisioner.provision(teams,registry);expect(warn).toHaveBeenCalledOnce();expect(registry.list()).toHaveLength(1);
    await provisioner.provision(teams,registry);expect(registry.list()).toHaveLength(2);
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

it('resolves current DSH environments while retaining legacy paths and the workspace receiver', async () => {
  const legacy = { id: 'old', title: 'Old', path: '/old', sessionIds: [] };
  const current = { id: 'new', title: 'New', defaultEnvironmentId: 'env', sessionIds: [],
    async setTitle(title: string) { this.title = title; } };
  const mainDirectory = vi.fn(() => '/team');
  const host = { list: () => [legacy, current], create: async () => current, insertBefore: vi.fn(),
    pinnedSessionIds: [], archivedSessionIds: [], environments: { mainDirectory } };
  const registry = workspaceRegistry(host);
  expect(registry.list().map(w => w.path)).toEqual(['/old', '/team']);
  expect(mainDirectory).toHaveBeenCalledWith('env');
  await registry.list()[1]?.setTitle?.('Renamed');
  expect(current.title).toBe('Renamed');
  mainDirectory.mockReturnValue('/moved');
  expect(registry.list()[1]?.path).toBe('/moved');
  expect(await registry.create('/moved')).toEqual({ id: 'new', path: '/moved' });
  expect(() => workspaceRegistry({ ...host, environments: undefined }).list()).toThrow();
});
