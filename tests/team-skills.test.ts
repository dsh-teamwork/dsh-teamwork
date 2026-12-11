import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, readdir, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { connect, disconnect, installSkill, installedSkills, uninstallSkill, type Paths } from '../cli/src/opencode.js';
import type { Snapshot } from '../src/client.js';
import { packSkill, readSkillArchive, unpackSkill } from '../src/skill-archive.js';
import { TeamSkills, type SkillRegistry } from '../src/team-skills.js';

const MANIFEST = '---\nname: release-notes\ndescription: Write release notes from merged pull requests.\n---\nRead the merges, then write.\n';
const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');

let root: string;
beforeEach(async () => { root = await mkdtemp(join(tmpdir(), 'teamwork-skills-')); });
afterEach(() => rm(root, { recursive: true, force: true }));

async function folder() {
  const dir = join(root, 'source');
  await mkdir(join(dir, 'scripts'), { recursive: true });
  await mkdir(join(dir, '.git'), { recursive: true });
  await writeFile(join(dir, 'SKILL.md'), MANIFEST);
  await writeFile(join(dir, 'scripts', 'collect.sh'), 'git log --merges\n');
  await writeFile(join(dir, '.git', 'HEAD'), 'ref: main\n');
  return dir;
}

/** One tar entry, as an archive from elsewhere could hold it. */
function entry(name: string, body = '', type = '0') {
  const header = Buffer.alloc(512);
  header.write(name, 0, 100); header.write('0000644\0', 100); header.write(body.length.toString(8).padStart(11, '0') + '\0', 124);
  header.write(type, 156); header.write('ustar\u000000', 257);
  return Buffer.concat([header, Buffer.from(body), Buffer.alloc((512 - body.length % 512) % 512)]);
}

describe('a skill archive', () => {
  it('packs a folder without its version control and unpacks it whole, read-only', async () => {
    const archive = await packSkill(await folder());
    expect(readSkillArchive(archive).map((e) => e.path).sort()).toEqual(['SKILL.md', 'scripts', 'scripts/collect.sh']);
    const dest = join(root, 'installed');
    await unpackSkill(archive, sha(archive), dest);
    expect(await readFile(join(dest, 'SKILL.md'), 'utf8')).toBe(MANIFEST);
    expect((await stat(join(dest, 'scripts', 'collect.sh'))).mode & 0o222).toBe(0);
    await expect(unpackSkill(archive, '0'.repeat(64), join(root, 'other'))).rejects.toThrow(/digest/);
  });

  it('reads what tar writes, its leading ./ and a long path included', async () => {
    const dir = await folder();
    const deep = join('docs', 'a'.repeat(60), 'b'.repeat(60));
    await mkdir(join(dir, deep), { recursive: true });
    await writeFile(join(dir, deep, 'notes.md'), 'deep\n');
    const out = join(root, 'skill.tgz');
    execFileSync('tar', ['--format=gnu', '-czf', out, '-C', dir, '--exclude=.git', '.']);
    const paths = readSkillArchive(await readFile(out)).filter((e) => e.bytes).map((e) => e.path).sort();
    expect(paths).toEqual(['SKILL.md', `${deep.split('\\').join('/')}/notes.md`, 'scripts/collect.sh']);
  });

  it('refuses a link, a path outside its folder and a missing SKILL.md', async () => {
    const dir = await folder();
    await symlink('/etc/passwd', join(dir, 'passwd'));
    await expect(packSkill(dir)).rejects.toThrow(/links/);
    for (const tar of [
      Buffer.concat([entry('SKILL.md', MANIFEST), entry('../outside', 'x'), Buffer.alloc(1024)]),
      Buffer.concat([entry('SKILL.md', MANIFEST), entry('link', '', '2'), Buffer.alloc(1024)]),
    ]) expect(() => readSkillArchive(gzipSync(tar))).toThrow();
    const none = gzipSync(Buffer.concat([entry('README.md', 'x'), Buffer.alloc(1024)]));
    await expect(unpackSkill(none, sha(none), join(root, 'none'))).rejects.toThrow(/SKILL.md/);
  });
});

describe('team skills on this computer', () => {
  it('installs and registers what the configuration holds, and deletes what it no longer does', async () => {
    const archive = await packSkill(await folder());
    const skill = (version: number) => ({ id: 'skill1', kind: 'skill' as const, name: 'Release notes', version,
      data: { archiveId: 'arch1', sha256: sha(archive), name: 'release-notes', description: 'Write release notes.', files: [] } });
    const snapshot = (version: number): Snapshot => ({ teams: [{ teamId: 'team1', teamName: 'Team', role: 'member', configs: [skill(version)] }] });
    const registered = new Map<string, string>();
    const registry: SkillRegistry = { register: (s) => { registered.set(s.name, s.path); return () => registered.delete(s.name); } };
    let downloads = 0;
    const skills = new TeamSkills(join(root, 'teamwork-skills'), async () => { downloads++; return archive; }, (m) => { throw new Error(m); });
    const detach = skills.attachTeam('team1', registry);

    await skills.apply(snapshot(1));
    expect(registered.get('release-notes')).toBe(join(root, 'teamwork-skills', 'team1', 'skill1@1', 'SKILL.md'));
    await skills.apply(snapshot(1));
    expect(downloads).toBe(1);

    await skills.apply(snapshot(2));
    expect(registered.get('release-notes')).toContain('skill1@2');
    expect(await readdir(join(root, 'teamwork-skills', 'team1'))).toEqual(['skill1@2']);

    // A registry that comes back later gets what is installed.
    detach();
    expect(registered.size).toBe(0);
    skills.attachTeam('team1', registry);
    expect(registered.has('release-notes')).toBe(true);

    await skills.apply(undefined);
    expect(registered.size).toBe(0);
    expect(await readdir(join(root, 'teamwork-skills'))).toEqual([]);
  });

  it('lists a skill the configuration installs as soon as it arrives, while it is still downloading', async () => {
    const archive = await packSkill(await folder());
    let release!: () => void;
    const downloaded = new Promise<void>((resolve) => { release = resolve; });
    const skills = new TeamSkills(join(root, 'teamwork-skills'), async () => { await downloaded; return archive; }, (m) => { throw new Error(m); });
    const done = skills.apply({ teams: [{ teamId: 'team1', teamName: 'Team', role: 'member', configs: [{ id: 'skill1', kind: 'skill', name: 'Release notes', version: 1,
      data: { archiveId: 'arch1', sha256: sha(archive), name: 'release-notes', description: 'Write release notes.', files: [] } }] }] });
    // Named by team and entry: the panel is never handed the folder it is unpacked into.
    expect(skills.local()).toEqual([{ id: 'team:team1/skill1', name: 'release-notes', description: 'Write release notes.', team: 'team1' }]);
    release();
    await done;
    await skills.apply(undefined);
    expect(skills.local()).toEqual([]);
  });

  it('registers same-named skills only in their own team scopes', async () => {
    const archive = await packSkill(await folder());
    const skill = (id: string) => ({ id, kind: 'skill' as const, name: id, version: 1,
      data: { archiveId: 'arch1', sha256: sha(archive), name: 'release-notes', description: 'Write release notes.', files: [] } });
    const warnings: string[] = [];
    const registered: string[] = [];
    const skills = new TeamSkills(join(root, 'teamwork-skills'), async () => archive, (m) => warnings.push(m));
    const other: string[] = [];
    skills.attachTeam('team1', { register: s => { registered.push(s.path); return () => {}; } });
    skills.attachTeam('team2', { register: s => { other.push(s.path); return () => {}; } });
    await skills.apply({ teams: [
      { teamId: 'team1', teamName: 'One', role: 'member', configs: [skill('a')] },
      { teamId: 'team2', teamName: 'Two', role: 'member', configs: [skill('b')] },
    ] });
    expect(registered).toEqual([join(root, 'teamwork-skills', 'team1', 'a@1', 'SKILL.md')]);
    expect(other).toEqual([join(root, 'teamwork-skills', 'team2', 'b@1', 'SKILL.md')]);
    expect(warnings).toEqual([]);
  });
});

describe('team skills in OpenCode', () => {
  it('installs into its skills folder, never over one it did not write, and goes with its team', async () => {
    const p: Paths = { home: join(root, 'home'), dir: join(root, 'opencode') };
    const archive = await packSkill(await folder());
    const skill = { configId: 'skill1', teamId: 'team1', name: 'release-notes', version: 1 };
    await installSkill(p, skill, archive, sha(archive));
    expect(await readFile(join(p.dir, 'skills', 'release-notes', 'SKILL.md'), 'utf8')).toBe(MANIFEST);
    expect(await installedSkills(p)).toEqual([skill]);

    // Connecting keeps the record; disconnecting the team takes its skills.
    await connect(p, 'https://teamwork.example', [{ id: 'team1', name: 'Team', models: [] }], true);
    expect(await installedSkills(p)).toEqual([skill]);
    await disconnect(p, 'team1', true);
    expect(await installedSkills(p)).toEqual([]);
    await expect(stat(join(p.dir, 'skills', 'release-notes'))).rejects.toThrow();

    await mkdir(join(p.dir, 'skills', 'release-notes'), { recursive: true });
    await expect(installSkill(p, skill, archive, sha(archive))).rejects.toThrow(/did not install/);
    await rm(join(p.dir, 'skills', 'release-notes'), { recursive: true });
    await installSkill(p, skill, archive, sha(archive));
    await uninstallSkill(p, 'release-notes');
    expect(await installedSkills(p)).toEqual([]);
  });
});
