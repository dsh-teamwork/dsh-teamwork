/**
 * The OpenCode target (platform docs/tech/harness-access.md, "What OpenCode receives"): the Teamwork skill in
 * OpenCode's skills directory, and each connected team's models as an OpenAI-compatible provider in `opencode.json`,
 * its key read from an environment variable set to one of the team's gateway keys, which a team admin issues.
 *
 * `opencode.json` is merged, never overwritten: the CLI keeps a manifest of what it wrote and a copy of the file as
 * it was before its first change, both in its own directory, and `disconnect` removes only its own keys.
 */
import { execFile } from 'node:child_process';
import { copyFile, mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { CliError, writePrivate } from './account.js';
import { unpackSkill } from '../../src/skill-archive.js';
import { SKILL } from './skill.js';

/** The OpenCode releases the end-to-end run covers: 1.19 and later in major version 1. */
export const SUPPORTED = { major: 1, minor: 19 };

/** OpenCode's global configuration directory: `opencode` in the XDG configuration directory. */
export function openCodeDir(env: NodeJS.ProcessEnv = process.env) {
  return join(env.XDG_CONFIG_HOME?.trim() || join(homedir(), '.config'), 'opencode');
}

/** OpenCode's version on PATH, refused outside the range the end-to-end run covers. */
export async function checkOpenCode(run = promisify(execFile)) {
  let out: string;
  // On Windows npm installs `opencode.cmd`, which only a shell finds.
  try { out = (await run('opencode', ['--version'], { timeout: 15_000, shell: process.platform === 'win32' })).stdout; }
  catch { throw new CliError('OpenCode is not on PATH. Install it first: https://opencode.ai'); }
  const match = /(\d+)\.(\d+)\.(\d+)/.exec(out);
  if (!match || Number(match[1]) !== SUPPORTED.major || Number(match[2]) < SUPPORTED.minor)
    throw new CliError(`OpenCode ${out.trim() || '(unknown version)'} is not supported; Teamwork works with ${SUPPORTED.major}.${SUPPORTED.minor} and later ${SUPPORTED.major}.x.`);
  return `${match[1]}.${match[2]}.${match[3]}`;
}

/** A team model as the configuration snapshot names it. */
export interface TeamModel { id: string; name: string; contextWindow?: number; maxTokens?: number }
export interface Team { id: string; name: string; models: TeamModel[] }

/** The environment variable a team's gateway key is read from; the console names the same one. */
export function keyVariable(teamId: string) {
  return `DSH_TEAMWORK_${teamId.toUpperCase().replace(/[^A-Z0-9]/g, '_')}_KEY`;
}

export const providerKey = (teamId: string) => `teamwork-${teamId}`;

/**
 * A team's provider: its gateway, its key from the environment, and each model with its limits, without which
 * OpenCode asks for 32000 output tokens and a model with a lower ceiling refuses the call (spike S1).
 */
export function provider(server: string, team: Team) {
  return {
    npm: '@ai-sdk/openai-compatible',
    name: `Teamwork · ${team.name}`,
    options: { baseURL: `${server}/api/llm/teams/${team.id}`, apiKey: `{env:${keyVariable(team.id)}}` },
    models: Object.fromEntries(team.models.map((m) => {
      const context = m.contextWindow ?? m.maxTokens;
      const output = m.maxTokens ?? (m.contextWindow ? Math.min(32000, m.contextWindow) : undefined);
      return [m.id, { name: m.name, ...(context && output ? { limit: { context, output } } : {}) }];
    })),
  };
}

/** What the CLI wrote into OpenCode, kept in its own directory. */
interface Manifest {
  /** The provider keys it added to `opencode.json`. */
  providers: string[];
  /** Whether it created `opencode.json`, which it then deletes once nothing else is in it. */
  created: boolean;
  /** Whether it wrote the Teamwork skill. */
  skill: boolean;
  /** The team skills it installed, each in `skills/<name>/` (`teamwork skill install`). */
  skills?: InstalledSkill[];
}

/** A team skill installed into OpenCode: its configuration, its team, its name there and the version it holds. */
export interface InstalledSkill { configId: string; teamId: string; name: string; version: number }

export interface Paths { home: string; dir: string }
const configPath = (p: Paths) => join(p.dir, 'opencode.json');
const skillDir = (p: Paths) => join(p.dir, 'skills', 'teamwork');
const manifestPath = (p: Paths) => join(p.home, 'opencode.json');
/** The copy of `opencode.json` before the CLI first changed it. */
export const backupPath = (p: Paths) => join(p.home, 'opencode.json.before');

const exists = (path: string) => stat(path).then(() => true, (error: NodeJS.ErrnoException) => {
  if (error.code === 'ENOENT') return false;
  throw error;
});

async function readManifest(p: Paths): Promise<Manifest> {
  try { return JSON.parse(await readFile(manifestPath(p), 'utf8')) as Manifest; }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { providers: [], created: false, skill: false };
    throw error;
  }
}

async function readConfig(p: Paths): Promise<Record<string, unknown> | undefined> {
  let text: string;
  try { text = await readFile(configPath(p), 'utf8'); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
  let config: unknown;
  try { config = JSON.parse(text); }
  catch { throw new CliError(`${configPath(p)} is not plain JSON (comments or a trailing comma?), so Teamwork will not rewrite it. Fix it, or add the provider by hand.`); }
  if (!config || typeof config !== 'object' || Array.isArray(config)) throw new CliError(`${configPath(p)} does not hold a JSON object.`);
  return config as Record<string, unknown>;
}

/** Writes `opencode.json` whole or not at all, keeping its mode. */
async function writeConfig(p: Paths, config: Record<string, unknown>) {
  const path = configPath(p);
  const mode = await stat(path).then((s) => s.mode & 0o777, () => 0o644);
  await mkdir(p.dir, { recursive: true });
  const temporary = `${path}.${randomBytes(8).toString('hex')}.tmp`;
  try {
    await writeFile(temporary, `${JSON.stringify(config, null, 2)}\n`, { mode });
    await rename(temporary, path);
  } finally { await rm(temporary, { force: true }); }
}

/** A change `connect` or `disconnect` makes, to show before making it. */
export interface Change { path: string; action: 'create' | 'change' | 'delete'; what: string }

/**
 * Connects `teams` to OpenCode: the skill, and a provider per team. With `apply` false it only says what it would
 * change. Refuses to touch an `opencode.jsonc`, a `teamwork` skill or a provider key it did not write.
 */
export async function connect(p: Paths, server: string, teams: Team[], apply: boolean): Promise<Change[]> {
  if (await exists(join(p.dir, 'opencode.jsonc'))) throw new CliError(`OpenCode's settings are in ${join(p.dir, 'opencode.jsonc')}, which may hold comments; Teamwork will not rewrite it. Add the provider by hand from the console's Gateway keys page.`);
  const manifest = await readManifest(p);
  const before = await readConfig(p);
  const config: Record<string, unknown> = structuredClone(before ?? { $schema: 'https://opencode.ai/config.json' });
  const providers = { ...(config.provider as Record<string, unknown> | undefined ?? {}) };
  const changes: Change[] = [];
  for (const team of teams) {
    const key = providerKey(team.id);
    if (key in providers && !manifest.providers.includes(key)) throw new CliError(`${configPath(p)} already has a provider named ${key} that Teamwork did not write. Remove or rename it first.`);
    providers[key] = provider(server, team);
  }
  config.provider = providers;
  const configChanged = JSON.stringify(config) !== JSON.stringify(before);
  if (configChanged) changes.push({ path: configPath(p), action: before ? 'change' : 'create', what: `provider ${teams.map((t) => providerKey(t.id)).join(', ')}` });
  const skillFile = join(skillDir(p), 'SKILL.md');
  const skillNow = await readFile(skillFile, 'utf8').catch(() => undefined);
  if (skillNow !== undefined && !manifest.skill) throw new CliError(`${skillDir(p)} exists and Teamwork did not write it. Remove or rename it first.`);
  if (skillNow !== SKILL) changes.push({ path: skillFile, action: skillNow === undefined ? 'create' : 'change', what: 'the Teamwork skill' });
  if (!apply) return changes;

  if (before && !(await exists(backupPath(p)))) {
    await mkdir(p.home, { recursive: true, mode: 0o700 });
    await copyFile(configPath(p), backupPath(p));
  }
  // The manifest is written first, so a failure part-way leaves a record that lets disconnect undo it.
  // What `skill install` recorded before stays recorded, so uninstall and disconnect still find it.
  const next: Manifest = {
    ...manifest,
    providers: [...new Set([...manifest.providers, ...teams.map((t) => providerKey(t.id))])],
    // A file it makes is its own to delete again, whatever an earlier connect found.
    created: before ? manifest.providers.length > 0 && manifest.created : true,
    skill: true,
  };
  await writePrivate(manifestPath(p), JSON.stringify(next), p.home);
  if (configChanged) await writeConfig(p, config);
  if (skillNow !== SKILL) {
    await mkdir(skillDir(p), { recursive: true });
    await writeFile(skillFile, SKILL);
  }
  return changes;
}

/**
 * Undoes `connect`: one team's provider, or with no team every provider and the skill. Keys and files the CLI did
 * not write stay as they are; `opencode.json` goes only if the CLI created it and nothing else is left in it.
 */
export async function disconnect(p: Paths, teamId: string | undefined, apply: boolean): Promise<Change[]> {
  const manifest = await readManifest(p);
  const removing = teamId ? manifest.providers.filter((k) => k === providerKey(teamId)) : manifest.providers;
  if (teamId && removing.length === 0) throw new CliError(`Team ${teamId} is not connected to OpenCode.`);
  const left = manifest.providers.filter((k) => !removing.includes(k));
  const changes: Change[] = [];
  const config = await readConfig(p);
  let next: Record<string, unknown> | undefined;
  if (config) {
    const providers = { ...(config.provider as Record<string, unknown> | undefined ?? {}) };
    for (const key of removing) delete providers[key];
    next = { ...config, provider: providers };
    if (Object.keys(providers).length === 0) delete next.provider;
    const empty = Object.keys(next).every((k) => k === '$schema');
    if (left.length === 0 && manifest.created && empty) {
      changes.push({ path: configPath(p), action: 'delete', what: 'created by Teamwork, now empty' });
      next = undefined;
    } else if (JSON.stringify(next) !== JSON.stringify(config)) changes.push({ path: configPath(p), action: 'change', what: `remove ${removing.join(', ')}` });
    else next = config;
  }
  const dropSkill = left.length === 0 && manifest.skill;
  if (dropSkill && await exists(skillDir(p))) changes.push({ path: skillDir(p), action: 'delete', what: 'the Teamwork skill' });
  // The team skills installed from what is disconnected go with it.
  const skills = manifest.skills ?? [];
  const dropping = skills.filter((s) => !teamId || s.teamId === teamId), keeping = skills.filter((s) => !dropping.includes(s));
  for (const s of dropping) changes.push({ path: teamSkillDir(p, s.name), action: 'delete', what: `the team skill ${s.name}` });
  if (!apply) return changes;

  if (config && next === undefined) await rm(configPath(p), { force: true });
  else if (config && next !== config) await writeConfig(p, next!);
  if (dropSkill) await rm(skillDir(p), { recursive: true, force: true });
  for (const s of dropping) await rm(teamSkillDir(p, s.name), { recursive: true, force: true });
  if (left.length === 0 && keeping.length === 0) await rm(manifestPath(p), { force: true });
  else await writePrivate(manifestPath(p), JSON.stringify({ ...manifest, providers: left, skill: manifest.skill && !dropSkill, skills: keeping }), p.home);
  return changes;
}

const teamSkillDir = (p: Paths, name: string) => join(p.dir, 'skills', name);

/** The team skills installed into OpenCode. */
export async function installedSkills(p: Paths) {
  return (await readManifest(p)).skills ?? [];
}

/**
 * Installs a team skill into OpenCode's skills folder, `skills/<name>/`, from its archive, or replaces the version
 * installed before. Refuses a folder it did not write, the Teamwork skill's among them.
 */
export async function installSkill(p: Paths, skill: InstalledSkill, archive: Uint8Array, sha256: string): Promise<Change> {
  const manifest = await readManifest(p);
  const skills = manifest.skills ?? [];
  const dir = teamSkillDir(p, skill.name), before = skills.find((s) => s.name === skill.name);
  if (skill.name === 'teamwork' || (await exists(dir) && !before)) throw new CliError(`${dir} exists and Teamwork did not install it there. Remove or rename it first.`);
  if (before && before.configId !== skill.configId) throw new CliError(`Another team skill named ${skill.name} is installed; uninstall it first.`);
  await unpackSkill(archive, sha256, dir);
  await writePrivate(manifestPath(p), JSON.stringify({ ...manifest, skills: [...skills.filter((s) => s.name !== skill.name), skill] }), p.home);
  return { path: dir, action: before ? 'change' : 'create', what: `the team skill ${skill.name}, version ${skill.version}` };
}

/** Removes a team skill installed into OpenCode, by its name there or its configuration's id. */
export async function uninstallSkill(p: Paths, which: string): Promise<Change> {
  const manifest = await readManifest(p);
  const skill = (manifest.skills ?? []).find((s) => s.name === which || s.configId === which);
  if (!skill) throw new CliError(`No team skill ${which} is installed into OpenCode.`);
  await rm(teamSkillDir(p, skill.name), { recursive: true, force: true });
  const skills = (manifest.skills ?? []).filter((s) => s !== skill);
  if (!manifest.providers.length && !manifest.skill && !skills.length) await rm(manifestPath(p), { force: true });
  else await writePrivate(manifestPath(p), JSON.stringify({ ...manifest, skills }), p.home);
  return { path: teamSkillDir(p, skill.name), action: 'delete', what: `the team skill ${skill.name}` };
}

/** The teams connected now, by their provider keys. */
export async function connected(p: Paths) {
  return (await readManifest(p)).providers.map((k) => k.slice('teamwork-'.length));
}

/** Where a team's key goes and how a model is chosen, to print after connecting. */
export function nextSteps(server: string, team: Team) {
  const first = team.models[0];
  return [
    `Ask an admin of ${team.name} for a gateway key (${server}/teams/${team.id}/gateway-keys), then set it in your environment:`,
    `  export ${keyVariable(team.id)}=<the key>`,
    first ? `Choose a team model in OpenCode, for example: opencode -m ${providerKey(team.id)}/${first.id}` : `${team.name} has no models yet; an admin adds them in the console.`,
  ];
}
