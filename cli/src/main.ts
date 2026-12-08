/**
 * `teamwork`, the Teamwork CLI: how a coding agent other than DSH reaches its team (platform
 * docs/tech/harness-access.md, "The CLI and its skill"). Every command takes `--json`.
 *
 *   teamwork login [--server <url>] [--paste]  sign in through the browser; the code comes back on loopback,
 *                                            or, with --paste (a browser on another machine), is pasted here
 *   teamwork logout                          sign out, and revoke the sign-in
 *   teamwork status                          the server, the teams and their models, what is connected
 *   teamwork knowledge spaces --team <id>    the spaces the member reads, and how each takes an agent's change
 *   teamwork knowledge search <query> [--team <id>]
 *   teamwork knowledge read <document> --team <id> [--at <version>]
 *   teamwork knowledge propose <document> --team <id> --base-version <n> --file <path> --note <why>
 *   teamwork knowledge add --team <id> --space <id> --title <title> --file <path> --note <why> [--folder <id>]
 *   teamwork artifact create --team <id> --title <title> --directory <dir> [--kind html|svg] [--note <text>]
 *   teamwork artifact update <artifact> --team <id> --base-version <n> --directory <dir> [--note <text>]
 *   teamwork skill list [--team <id>]       a team's skills, or with no team those installed into OpenCode
 *   teamwork skill install <skill> --team <id> --target opencode
 *   teamwork skill uninstall <skill> --target opencode
 *   teamwork skill publish <folder> --team <id> [--name <name>] [--update <skill>]
 *   teamwork mcp list [--team <id>]         a team's MCP servers, or with no team those installed into OpenCode
 *   teamwork mcp install <server> --team <id> --target opencode
 *   teamwork mcp uninstall <server> --target opencode
 *   teamwork mcp publish <name> --team <id> [--description <text>] [--update <server>]
 *                                            publish a remote server from OpenCode's configuration as a template
 *   teamwork connect --target opencode [--team <id>] [--yes]
 *   teamwork disconnect --target opencode [--team <id>] [--yes]
 *
 * Its sign-in opens only what these commands use (platform ADR 0095); a harness's model calls take a gateway key.
 */
import { lstat, readdir, readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { join, relative, resolve, sep } from 'node:path';
import { listenForCode } from '../../src/login-callback.js';
import {
  call, CliError, cliHome, DEFAULT_SERVER, download, forgetAccount, pkce, readAccount, redeem, revoke, saveAccount, serverAddress, signInLink,
  type Account,
} from './account.js';
import * as opencode from './opencode.js';
import { packSkill } from '../../src/skill-archive.js';

declare const CLI_VERSION: string | undefined;
const VERSION = typeof CLI_VERSION === 'string' ? CLI_VERSION : 'dev';

const USAGE = `Usage: teamwork <command> [options]

  login [--server <url>] [--paste]  Sign in through the browser; --paste when it runs on another machine
  logout                          Sign out and revoke this sign-in
  status                          The server, your teams and their models, what is connected
  knowledge spaces --team <id>    The knowledge spaces you read
  knowledge search <query> [--team <id>]
  knowledge read <document> --team <id> [--at <version>]
  knowledge propose <document> --team <id> --base-version <n> --file <path> --note <why>
  knowledge add --team <id> --space <id> --title <title> --file <path> --note <why> [--folder <id>]
  artifact create --team <id> --title <title> --directory <dir> [--kind html|svg] [--note <text>]
  artifact update <artifact> --team <id> --base-version <n> --directory <dir> [--note <text>]
  skill list [--team <id>]        A team's skills, or with no team those installed into OpenCode
  skill install <skill> --team <id> --target opencode
  skill uninstall <skill> --target opencode
  skill publish <folder> --team <id> [--name <name>] [--update <skill>]
  mcp list [--team <id>]          A team's MCP servers, or with no team those installed into OpenCode
  mcp install <server> --team <id> --target opencode
  mcp uninstall <server> --target opencode
  mcp publish <name> --team <id> [--description <text>] [--update <server>]
  connect --target opencode [--team <id>] [--yes]
  disconnect --target opencode [--team <id>] [--yes]

Every command takes --json.`;

/** Arguments: the words, and every --flag with its value (a flag with no value is "true"). */
export function parse(argv: string[]) {
  const words: string[] = [], flags: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { words.push(a); continue; }
    const [name, inline] = a.slice(2).split(/=(.*)/s, 2);
    if (inline !== undefined) flags[name] = inline;
    else if (['json', 'yes', 'help', 'version', 'paste'].includes(name)) flags[name] = 'true';
    else if (i + 1 < argv.length) flags[name] = argv[++i];
    else throw new CliError(`--${name} needs a value.`);
  }
  return { words, flags };
}

const need = (flags: Record<string, string>, name: string) => {
  const v = flags[name];
  if (!v) throw new CliError(`--${name} is required.`);
  return v;
};
const count = (flags: Record<string, string>, name: string) => {
  const n = Number(need(flags, name));
  if (!Number.isInteger(n) || n < 1) throw new CliError(`--${name} must be a whole number from 1.`);
  return n;
};
const path = (...parts: string[]) => parts.map(encodeURIComponent).join('/');

async function signedIn(home: string): Promise<Account> {
  const account = await readAccount(home);
  if (!account) throw new CliError('Not signed in. Run: teamwork login');
  return account;
}

interface SnapshotTeam { teamId: string; teamName: string; role: string; configs: { kind: string; name: string; modelId?: string; data?: Record<string, unknown> }[] }

/** A team skill as `GET /api/teams/{teamId}/configs` lists it. */
interface SkillConfig { id: string; kind: string; name: string; version: number; data: { archiveId: string; sha256: string; name: string; description: string } }

/** A team MCP server as `GET /api/teams/{teamId}/configs` lists it. */
interface McpConfig { id: string; kind: string; name: string; version: number; data: opencode.McpTemplate }

async function teams(account: Account): Promise<opencode.Team[]> {
  const snapshot = await call(account, 'GET', 'configs') as { teams: SnapshotTeam[] };
  return snapshot.teams.map((t) => ({
    id: t.teamId, name: t.teamName,
    models: t.configs.filter((c) => c.kind === 'model' && c.modelId).map((c) => ({
      id: c.modelId!, name: c.name,
      contextWindow: typeof c.data?.contextWindow === 'number' ? c.data.contextWindow : undefined,
      maxTokens: typeof c.data?.maxTokens === 'number' ? c.data.maxTokens : undefined,
    })),
  }));
}

/** Every file in a folder, by its path inside it; the server holds the rules on names, types and sizes. */
export async function folderFiles(dir: string) {
  const root = resolve(dir);
  if (!(await lstat(root).catch(() => undefined))?.isDirectory()) throw new CliError(`${dir} is not a folder.`);
  const files: { path: string; bytes: Uint8Array }[] = [];
  const walk = async (at: string) => {
    for (const entry of await readdir(at, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const full = join(at, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.isFile()) files.push({ path: relative(root, full).split(sep).join('/'), bytes: await readFile(full) });
      // A link is left out: what it points to may be outside the folder.
    }
  };
  await walk(root);
  if (files.length === 0) throw new CliError(`${dir} holds no files.`);
  return files;
}

function artifactForm(meta: Record<string, unknown>, files: { path: string; bytes: Uint8Array }[]) {
  const form = new FormData();
  form.append('meta', JSON.stringify(meta));
  for (const file of files) form.append(file.path, new Blob([new Uint8Array(file.bytes)]), file.path.split('/').pop());
  return form;
}

/**
 * Signs in: the code comes back to a loopback listener, which needs the browser on this machine; with `--paste`, the
 * page shows the code and the member pastes it here. `notice` shows the link, on stderr under --json.
 */
async function login(home: string, flags: Record<string, string>, notice: (line: string) => void) {
  const previous = await readAccount(home);
  const server = serverAddress(flags.server ?? process.env.TEAMWORK_SERVER ?? previous?.server ?? DEFAULT_SERVER);
  const { verifier, challenge } = pkce();
  let finish!: (token: string) => void, fail!: (error: Error) => void;
  const done = new Promise<string>((resolve, reject) => { finish = resolve; fail = reject; });
  const paste = flags.paste === 'true';
  const listener = paste ? undefined : await listenForCode(async (code) => finish(await redeem(server, code, verifier)), undefined, 'the terminal');
  notice(`Open this link to sign in to ${server}:\n\n  ${signInLink(server, challenge, listener?.uri)}\n`);
  let prompt: ReturnType<typeof createInterface> | undefined;
  if (paste || process.stdin.isTTY) {
    prompt = createInterface({ input: process.stdin, output: process.stderr, terminal: process.stdin.isTTY });
    prompt.question(paste ? 'Paste the code the page shows: ' : 'Or paste the code the page shows: ', (pasted) => {
      if (pasted.trim()) redeem(server, pasted, verifier).then(finish, fail);
      else if (paste) fail(new CliError('No code pasted. Run teamwork login again.'));
    });
  }
  const timer = setTimeout(() => fail(new CliError('Sign-in timed out. Run teamwork login again.')), 10 * 60_000);
  try {
    const token = await done;
    if (previous) await revoke(previous);
    await saveAccount(home, { server, token });
  } finally {
    clearTimeout(timer); listener?.close(); prompt?.close();
  }
  return { server };
}

function target(flags: Record<string, string>) {
  if (need(flags, 'target') !== 'opencode') throw new CliError('The only target is opencode. DSH has the Teamwork plugin instead.');
  return { home: cliHome(), dir: opencode.openCodeDir() };
}

/** Runs one command; what it prints goes through `say`, and `--json` prints its result instead. */
export async function run(argv: string[], say: (line: string) => void = (l) => process.stdout.write(`${l}\n`)): Promise<unknown> {
  const { words, flags } = parse(argv);
  const json = flags.json === 'true';
  const out = (result: unknown, text: () => string[]) => { if (json) say(JSON.stringify(result, null, 2)); else for (const l of text()) say(l); return result; };
  const home = cliHome();
  const [command, sub, arg] = words;
  if (flags.version) return out({ version: VERSION }, () => [VERSION]);
  if (!command || flags.help) { say(USAGE); return undefined; }

  switch (command) {
    case 'login': {
      const r = await login(home, flags, json ? (l) => process.stderr.write(`${l}\n`) : say);
      return out({ signedIn: true, server: r.server }, () => [`Signed in to ${r.server}.`]);
    }
    case 'logout': {
      const account = await readAccount(home);
      if (account) await revoke(account);
      await forgetAccount(home);
      return out({ signedIn: false }, () => ['Signed out.']);
    }
    case 'status': {
      const account = await readAccount(home);
      if (!account) return out({ signedIn: false }, () => ['Not signed in. Run: teamwork login']);
      const list = await teams(account);
      const linked = await opencode.connected({ home, dir: opencode.openCodeDir() });
      return out({ signedIn: true, server: account.server, teams: list, opencode: linked }, () => [
        `Signed in to ${account.server}.`,
        ...list.flatMap((t) => [`${t.name} (${t.id})${linked.includes(t.id) ? ' — connected to OpenCode' : ''}`, ...t.models.map((m) => `  ${m.id}  ${m.name}`)]),
      ]);
    }
    case 'knowledge': {
      const account = await signedIn(home);
      if (sub === 'spaces') {
        const team = need(flags, 'team');
        const tree = await call(account, 'GET', `teams/${path(team)}/knowledge`) as { spaces: { id: string; name: string; canEdit: boolean; edits: string }[] };
        const spaces = tree.spaces.map(({ id, name, canEdit, edits }) => ({ id, name, canEdit, edits }));
        return out({ spaces }, () => spaces.map((s) => `${s.id}  ${s.name}${s.canEdit ? `  (you edit; an agent's change ${s.edits === 'review' ? 'is reviewed' : 'lands directly'})` : '  (read only)'}`));
      }
      if (sub === 'search') {
        if (!arg) throw new CliError('Say what to search for.');
        const ids = flags.team ? [flags.team] : (await teams(account)).map((t) => t.id);
        // One team that cannot be searched does not hide the others' results.
        const settled = await Promise.allSettled(ids.map(async (teamId) => {
          const found = await call(account, 'GET', `teams/${path(teamId)}/knowledge/search?${new URLSearchParams({ q: arg })}`) as { results: Record<string, unknown>[] };
          return found.results.map((r) => ({ teamId, ...r }));
        }));
        const failed = settled.flatMap((r, i) => r.status === 'rejected' ? [{ teamId: ids[i], error: (r.reason as Error).message }] : []);
        if (failed.length === ids.length) throw (settled[0] as PromiseRejectedResult).reason;
        const results = settled.flatMap((r) => r.status === 'fulfilled' ? r.value : []) as { teamId: string; id: string; title: string; version: number; heading: string; snippet: string }[];
        return out({ results, ...(failed.length ? { failed } : {}) }, () => [
          ...(results.length === 0 ? ['Nothing found.'] : results.flatMap((r) => [
            `${r.title}  (document ${r.id}, team ${r.teamId}, version ${r.version})`, ...(r.snippet ? [`  ${r.heading ? `${r.heading}: ` : ''}${r.snippet}`] : []),
          ])),
          ...failed.map((f) => `Could not search team ${f.teamId}: ${f.error}`),
        ]);
      }
      if (sub === 'read') {
        if (!arg) throw new CliError('Say which document to read.');
        const version = flags.at ? `?version=${count(flags, 'at')}` : '';
        const doc = await call(account, 'GET', `teams/${path(need(flags, 'team'))}/knowledge/documents/${path(arg)}${version}`) as { id: string; title: string; version: number; text: string; spaceId: string; canEdit: boolean };
        const { id, title, spaceId, canEdit, text } = doc;
        return out({ id, title, version: doc.version, spaceId, canEdit, text }, () => [`# ${title}`, `(document ${id}, version ${doc.version})`, '', text]);
      }
      if (sub === 'propose') {
        if (!arg) throw new CliError('Say which document to propose a change to.');
        const text = await readFile(need(flags, 'file'), 'utf8');
        const proposal = await call(account, 'POST', `teams/${path(need(flags, 'team'))}/knowledge/documents/${path(arg)}/proposals`,
          { baseVersion: count(flags, 'base-version'), text, note: need(flags, 'note') }) as { id: string; state: string };
        return out(proposal, () => [`Proposed (${proposal.state}); an editor of the space decides. Proposal ${proposal.id}.`]);
      }
      if (sub === 'add') {
        const text = await readFile(need(flags, 'file'), 'utf8');
        const doc = await call(account, 'POST', `teams/${path(need(flags, 'team'))}/knowledge/documents`,
          { spaceId: need(flags, 'space'), folderId: flags.folder ?? '', title: need(flags, 'title'), text, note: need(flags, 'note') }) as { id: string; title: string };
        return out(doc, () => [`Added ${doc.title} (document ${doc.id}).`]);
      }
      throw new CliError('teamwork knowledge spaces | search | read | propose | add');
    }
    case 'artifact': {
      const account = await signedIn(home);
      const team = need(flags, 'team');
      const files = await folderFiles(need(flags, 'directory'));
      const note = flags.note ?? '';
      if (sub === 'create') {
        const kind = flags.kind ?? 'html';
        if (kind !== 'html' && kind !== 'svg') throw new CliError('--kind is html or svg.');
        const made = await call(account, 'POST', `teams/${path(team)}/artifacts`, artifactForm({ title: need(flags, 'title'), kind, note }, files)) as { id: string; version: number; title: string };
        return out(made, () => [`Published ${made.title} as artifact ${made.id}, version ${made.version}; only you see it until you share it in the console.`]);
      }
      if (sub === 'update') {
        if (!arg) throw new CliError('Say which artifact to update.');
        const current = await call(account, 'GET', `teams/${path(team)}/artifacts/${path(arg)}`) as { kind: string };
        const made = await call(account, 'POST', `teams/${path(team)}/artifacts/${path(arg)}/versions`,
          artifactForm({ kind: current.kind, note, baseVersion: count(flags, 'base-version'), ...(flags.title ? { title: flags.title } : {}) }, files)) as { id: string; version: number };
        return out(made, () => [`Published version ${made.version} of artifact ${made.id}.`]);
      }
      throw new CliError('teamwork artifact create | update');
    }
    case 'skill': {
      // What is installed into OpenCode is read and removed here, signed in or not.
      if (sub === 'uninstall') {
        if (!arg) throw new CliError('Say which skill to uninstall.');
        const change = await opencode.uninstallSkill(target(flags), arg);
        return out({ change }, () => [`Removed ${change.path}.`]);
      }
      if (sub === 'list' && !flags.team) {
        const installed = await opencode.installedSkills({ home, dir: opencode.openCodeDir() });
        return out({ installed }, () => installed.length ? installed.map((s) => `${s.name}  v${s.version}  (team ${s.teamId}, ${s.configId})`) : ['No team skill is installed into OpenCode. Add --team <id> to list a team\'s.']);
      }
      const account = await signedIn(home);
      const team = need(flags, 'team');
      const skills = (await call(account, 'GET', `teams/${path(team)}/configs`) as SkillConfig[]).filter((c) => c.kind === 'skill');
      if (sub === 'list') {
        const installed = await opencode.installedSkills({ home, dir: opencode.openCodeDir() });
        const rows = skills.map((c) => ({ id: c.id, name: c.name, skill: c.data.name, version: c.version, description: c.data.description, installed: installed.find((s) => s.configId === c.id)?.version ?? null }));
        return out({ skills: rows }, () => rows.length ? rows.map((r) => `${r.id}  ${r.skill}  v${r.version}${r.installed ? ` (installed v${r.installed})` : ''}  ${r.description}`) : ['The team has no skills yet.']);
      }
      if (sub === 'install') {
        if (!arg) throw new CliError('Say which skill to install: its id or its name.');
        const p = target(flags);
        const matching = skills.filter((c) => c.id === arg || c.data.name === arg);
        if (matching.length > 1) throw new CliError(`Several of the team's skills are named ${arg}; install one by its id: ${matching.map((c) => c.id).join(', ')}.`);
        const skill = matching[0];
        if (!skill) throw new CliError(`Team ${team} has no skill ${arg}.`);
        const archive = await download(account, `teams/${path(team)}/skill-archives/${path(skill.data.archiveId)}/download`);
        const change = await opencode.installSkill(p, { configId: skill.id, teamId: team, name: skill.data.name, version: skill.version }, archive, skill.data.sha256);
        return out({ change }, () => [`Installed ${skill.data.name}, version ${skill.version}, at ${change.path}. OpenCode lists it in its next session.`]);
      }
      if (sub === 'publish') {
        if (!arg) throw new CliError('Say which folder to publish: it holds the skill\'s SKILL.md.');
        let archive: Buffer;
        try { archive = await packSkill(resolve(arg)); } catch (error) { throw new CliError((error as Error).message); }
        const uploaded = await call(account, 'POST', `teams/${path(team)}/skill-archives`, archive) as { id: string; name: string; description: string; sha256: string };
        const data = { archiveId: uploaded.id, sha256: uploaded.sha256, name: uploaded.name, description: uploaded.description };
        const update = flags.update ? skills.find((c) => c.id === flags.update) : undefined;
        if (flags.update && !update) throw new CliError(`Team ${team} has no skill ${flags.update} to update.`);
        const saved = update
          ? await call(account, 'PATCH', `teams/${path(team)}/configs/${path(update.id)}`, { kind: 'skill', name: flags.name ?? update.name, data, version: update.version }) as SkillConfig
          : await call(account, 'POST', `teams/${path(team)}/configs`, { kind: 'skill', name: flags.name ?? uploaded.name, data }) as SkillConfig;
        return out(saved, () => [`Published ${saved.name} (skill ${saved.id}, version ${saved.version}); your team installs it from the catalogue.`]);
      }
      throw new CliError('teamwork skill list | install | uninstall | publish');
    }
    case 'mcp': {
      if (sub === 'uninstall') {
        if (!arg) throw new CliError('Say which MCP server to uninstall.');
        const change = await opencode.uninstallMcp(target(flags), arg);
        return out({ change }, () => [`Removed ${change.what.replace(/^remove /, '')} from ${change.path}.`]);
      }
      if (sub === 'list' && !flags.team) {
        const installed = await opencode.installedMcp({ home, dir: opencode.openCodeDir() });
        return out({ installed }, () => installed.length ? installed.map((m) => `${m.key}  v${m.version}  (team ${m.teamId}, ${m.configId})`) : ['No team MCP server is installed into OpenCode. Add --team <id> to list a team\'s.']);
      }
      const account = await signedIn(home);
      const team = need(flags, 'team');
      const servers = (await call(account, 'GET', `teams/${path(team)}/configs`) as McpConfig[]).filter((c) => c.kind === 'mcp');
      if (sub === 'list') {
        const installed = await opencode.installedMcp({ home, dir: opencode.openCodeDir() });
        const rows = servers.map((c) => ({ id: c.id, name: c.name, server: c.data.serverName, url: c.data.url, version: c.version, installed: installed.find((m) => m.configId === c.id)?.version ?? null }));
        return out({ servers: rows }, () => rows.length ? rows.map((r) => `${r.id}  ${r.server}  v${r.version}${r.installed ? ` (installed v${r.installed})` : ''}  ${r.url}`) : ['The team has no MCP servers yet.']);
      }
      if (sub === 'install') {
        if (!arg) throw new CliError('Say which MCP server to install: its id or its name.');
        const matching = servers.filter((c) => c.id === arg || c.data.serverName === arg);
        if (matching.length > 1) throw new CliError(`Several of the team's MCP servers are named ${arg}; install one by its id: ${matching.map((c) => c.id).join(', ')}.`);
        const server = matching[0];
        if (!server) throw new CliError(`Team ${team} has no MCP server ${arg}.`);
        const { change, variables } = await opencode.installMcp(target(flags), { configId: server.id, teamId: team, version: server.version }, server.data);
        // Only the variables' names are printed: their values are the member's, set in their own environment.
        return out({ change, variables }, () => [
          `Installed ${change.what.replace(/^the team MCP server /, '')} in ${change.path}.`,
          ...(variables.length ? ['Set each credential in your environment before starting OpenCode:', ...server.data.credentials.map((c, i) => `  export ${variables[i]}=<${c.label}>${c.help ? `  # ${c.help}` : ''}`)] : []),
        ]);
      }
      if (sub === 'publish') {
        if (!arg) throw new CliError('Say which of OpenCode\'s MCP servers to publish, by its name in opencode.json.');
        const read = await opencode.readMcp(target({ ...flags, target: flags.target ?? 'opencode' }), arg);
        const update = flags.update ? servers.find((c) => c.id === flags.update) : undefined;
        if (flags.update && !update) throw new CliError(`Team ${team} has no MCP server ${flags.update} to update.`);
        const data = { ...read, description: flags.description ?? update?.data.description ?? '', credentials: read.credentials.map((c) => update?.data.credentials.find((u) => u.ref === c.ref) ?? c) };
        const saved = update
          ? await call(account, 'PATCH', `teams/${path(team)}/configs/${path(update.id)}`, { kind: 'mcp', name: update.name, data, version: update.version }) as McpConfig
          : await call(account, 'POST', `teams/${path(team)}/configs`, { kind: 'mcp', name: flags.name ?? read.serverName, data }) as McpConfig;
        return out(saved, () => [`Published ${saved.name} (MCP server ${saved.id}, version ${saved.version}); your team installs it from the catalogue and enters its own credentials.`]);
      }
      throw new CliError('teamwork mcp list | install | uninstall | publish');
    }
    case 'connect': {
      const p = target(flags);
      const account = await signedIn(home);
      const version = await opencode.checkOpenCode();
      const all = await teams(account);
      const chosen = flags.team ? all.filter((t) => t.id === flags.team) : all;
      if (chosen.length === 0) throw new CliError(flags.team ? `You are not in team ${flags.team}.` : 'You are in no team yet.');
      const apply = flags.yes === 'true';
      const changes = await opencode.connect(p, account.server, chosen, apply);
      return out({ applied: apply, opencode: version, changes, teams: chosen.map((t) => ({ id: t.id, keyVariable: opencode.keyVariable(t.id), provider: opencode.providerKey(t.id) })) }, () => [
        ...(changes.length === 0 ? ['OpenCode is already connected; nothing to change.'] : [apply ? 'Changed:' : 'This will change:', ...changes.map((c) => `  ${c.action} ${c.path} (${c.what})`)]),
        ...(apply || changes.length === 0 ? ['', ...chosen.flatMap((t) => opencode.nextSteps(account.server, t))] : ['', 'Run again with --yes to make these changes.']),
      ]);
    }
    case 'disconnect': {
      const p = target(flags);
      const apply = flags.yes === 'true';
      const changes = await opencode.disconnect(p, flags.team, apply);
      return out({ applied: apply, changes }, () => changes.length === 0 ? ['Nothing to undo.'] : [
        apply ? 'Changed:' : 'This will change:', ...changes.map((c) => `  ${c.action} ${c.path} (${c.what})`), ...(apply ? [] : ['', 'Run again with --yes to make these changes.']),
      ]);
    }
    default:
      throw new CliError(`Unknown command: ${command}\n\n${USAGE}`);
  }
}
