import { mkdir, mkdtemp, readFile, stat, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SessionTeamBound, SessionTeams, sessionTeamsPath, workspaceTeam } from '../src/session-team.js';

describe('a session’s team from its folder', () => {
  it('is the team whose workspace holds it, the innermost when two nest, through real paths', async () => {
    const root = await mkdtemp(join(tmpdir(), 'tw-session-team-'));
    const outer = join(root, 'outer'), inner = join(outer, 'inner'), deep = join(inner, 'src'), alias = join(root, 'alias');
    await mkdir(deep, { recursive: true });
    await symlink(outer, alias, 'junction');
    const workspaces = { a: alias, b: inner };
    expect(workspaceTeam(outer, workspaces)).toBe('a');
    expect(workspaceTeam(join(outer, 'missing', 'dir'), workspaces)).toBe('a');
    expect(workspaceTeam(deep, workspaces)).toBe('b');
    expect(workspaceTeam(join(alias, 'inner'), workspaces)).toBe('b');
    expect(workspaceTeam(root, workspaces)).toBeUndefined();
    expect(workspaceTeam(`${outer}-sibling`, workspaces)).toBeUndefined();
  });
});

describe('a session’s stored team', () => {
  it('is bound once, never to another team, and read back by a new instance', async () => {
    const path = sessionTeamsPath(join(await mkdtemp(join(tmpdir(), 'tw-session-teams-')), 'cache.json'));
    expect(path).toMatch(/cache\.session-teams\.json$/);
    const teams = new SessionTeams(path);
    await teams.load();
    expect(teams.get('s')).toBeUndefined();
    const first = teams.bind('s', 'a');
    expect(first.bound).toBe(true);
    await first.written;
    expect(teams.bind('s', 'a').bound).toBe(false);
    expect(() => teams.bind('s', 'b')).toThrow(SessionTeamBound);
    const again = new SessionTeams(path);
    await again.load();
    expect(again.get('s')).toBe('a');
    expect(JSON.parse(await readFile(path, 'utf8'))).toEqual({ s: 'a' });
    if (process.platform !== 'win32') expect((await stat(path)).mode & 0o777).toBe(0o600);
  });
});
