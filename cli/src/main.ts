/**
 * `teamwork`, the Teamwork CLI: how a coding agent other than DSH reaches its team (platform
 * docs/tech/harness-access.md, "The CLI and its skill"). Every command takes `--json`.
 *
 *   teamwork login [--server <url>] [--paste] [--read-only] [--team <id>[,<id>…]]
 *                                            sign in through the browser; the code comes back on loopback,
 *                                            or, with --paste (a browser on another machine), is pasted here;
 *                                            --read-only and --team preselect what the sign-in reaches
 *   teamwork logout                          sign out, and revoke the sign-in
 *   teamwork status                          the server, the teams and their models, what is connected
 *   teamwork members | knowledge | artifact | loop …  the team's content, as src/team-commands.ts runs it for this CLI
 *                                            and for DSH's /teamwork alike
 *   teamwork skill list [--team <id>]       a team's skills, or with no team those installed into OpenCode
 *   teamwork skill install <skill> --team <id> --target opencode
 *   teamwork skill uninstall <skill> --target opencode
 *   teamwork skill publish <folder> --team <id> [--name <name>] [--update <skill>]
 *   teamwork skill export <skills folder>   the Teamwork skill as <folder>/teamwork/SKILL.md, for Claude Code, Codex…
 *   teamwork mcp list [--team <id>]         a team's MCP servers, or with no team those installed into OpenCode
 *   teamwork mcp install <server> --team <id> --target opencode
 *   teamwork mcp uninstall <server> --target opencode
 *   teamwork mcp publish <name> --team <id> [--description <text>] [--update <server>]
 *                                            publish a remote server from OpenCode's configuration as a template
 *   teamwork connect --target opencode [--team <id>] [--yes]
 *   teamwork disconnect --target opencode [--team <id>] [--yes]
 *   teamwork dsh …                           the DSH running on this machine, as its Teamwork panel would
 *                                            (src/dsh-commands.ts at the root)
 *
 * Its sign-in opens only what these commands use (platform ADR 0097); a harness's model calls take a gateway key.
 * `teamwork dsh` is the one exception: it uses no account of the CLI's, and signs in the DSH here, which keeps its
 * own plugin sign-in.
 */
import { createInterface } from 'node:readline';
import { resolve } from 'node:path';
import { listenForCode } from '../../src/login-callback.js';
import {
  call, CliError, cliHome, DEFAULT_SERVER, download, forgetAccount, pkce, readAccount, redeem, revoke, saveAccount, serverAddress, signInLink,
  type Account,
} from './account.js';
import * as opencode from './opencode.js';
import { exportSkill } from './skill.js';
import { packSkill } from '../../src/skill-archive.js';
import { dshHome, run as runDsh, socketIn } from '../../src/dsh-commands.js';
import { need, parse, path, runTeamCommand, TEAM_COMMANDS, TEAM_USAGE, type TeamCalls } from '../../src/team-commands.js';

declare const CLI_VERSION: string | undefined;
export { parse };

const VERSION = typeof CLI_VERSION === 'string' ? CLI_VERSION : 'dev';

const USAGE = `Usage: teamwork <command> [options]

  login [--server <url>] [--paste] [--read-only] [--team <id>[,<id>…]]
                                  Sign in through the browser; --paste when it runs on another machine;
                                  --read-only and --team preselect what the sign-in may reach
  logout                          Sign out and revoke this sign-in
  status                          The server, your teams and their models, what is connected
  skill list [--team <id>]        A team's skills, or with no team those installed into OpenCode
  skill install <skill> --team <id> --target opencode
  skill uninstall <skill> --target opencode
  skill publish <folder> --team <id> [--name <name>] [--update <skill>]
  skill export <skills folder>    Write the Teamwork skill into another agent's skills folder, e.g. ~/.claude/skills
  mcp list [--team <id>]          A team's MCP servers, or with no team those installed into OpenCode
  mcp install <server> --team <id> --target opencode
  mcp uninstall <server> --target opencode
  mcp publish <name> --team <id> [--description <text>] [--update <server>]
  connect --target opencode [--team <id>] [--yes]
  disconnect --target opencode [--team <id>] [--yes]
${TEAM_USAGE}

Every command above takes --json, and uses this CLI's own sign-in, for an agent other than DSH.

  dsh <command>                   The DSH running on this machine, as its Teamwork panel would: its own
                                  sign-in, sync, device PIN, native Web and paired devices. teamwork dsh help`;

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

/**
 * Signs in: the code comes back to a loopback listener, which needs the browser on this machine; with `--paste`, the
 * page shows the code and the member pastes it here. `notice` shows the link, on stderr under --json.
 */
async function login(home: string, flags: Record<string, string>, notice: (line: string) => void) {
  const previous = await readAccount(home);
  const server = serverAddress(flags.server ?? process.env.DSH_TEAMWORK_SERVER ?? previous?.server ?? DEFAULT_SERVER);
  const { verifier, challenge } = pkce();
  let finish!: (token: string) => void, fail!: (error: Error) => void;
  const done = new Promise<string>((resolve, reject) => { finish = resolve; fail = reject; });
  const paste = flags.paste === 'true';
  const listener = paste ? undefined : await listenForCode(async (code) => finish(await redeem(server, code, verifier)), undefined, 'the terminal');
  const teams = flags.team?.split(',').map((t) => t.trim()).filter(Boolean);
  notice(`Open this link to sign in to ${server}:\n\n  ${signInLink(server, challenge, listener?.uri, { readOnly: flags['read-only'] === 'true', teams })}\n`);
  // A page that returns the code to the listener shows none, so there is nothing to paste: a browser on another
  // machine, which cannot reach this one's loopback, needs --paste from the start.
  if (!paste) notice('The page hands the code back here. If your browser is on another machine, run teamwork login --paste instead.\n');
  let prompt: ReturnType<typeof createInterface> | undefined;
  if (paste) {
    prompt = createInterface({ input: process.stdin, output: process.stderr, terminal: process.stdin.isTTY });
    prompt.question('Paste the code the page shows: ', (pasted) => {
      if (pasted.trim()) redeem(server, pasted, verifier).then(finish, fail);
      else fail(new CliError('No code pasted. Run teamwork login --paste again.'));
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

/** The team commands (src/team-commands.ts) through this CLI's own sign-in, from the shell's folder. */
function teamCalls(account: Account): TeamCalls {
  const ids = async () => (await teams(account)).map((t) => t.id);
  return {
    name: 'teamwork', server: account.server, cwd: process.cwd(), teamIds: ids,
    call: (method, path, body) => call(account, method, path, body),
    defaultTeam: async () => { const all = await ids(); return all.length === 1 ? all[0] : undefined; },
  };
}

/** `teamwork dsh …`: the panel's actions on the DSH here, through its socket; its exit code becomes the process's. */
async function dsh(args: string[], say: (line: string) => void) {
  if (process.platform === 'win32') throw new CliError('teamwork dsh runs on Linux and macOS; on Windows use the Teamwork panel in DSH.');
  const code = await runDsh(args, socketIn(dshHome()), say, (line) => process.stderr.write(`${line}\n`))
    .catch((error: Error) => { throw new CliError(error.message); });
  if (code) process.exitCode = code;
  return undefined;
}

/** Runs one command; what it prints goes through `say`, and `--json` prints its result instead. */
export async function run(argv: string[], say: (line: string) => void = (l) => process.stdout.write(`${l}\n`)): Promise<unknown> {
  if (argv[0] === 'dsh') return dsh(argv.slice(1), say);
  const { words, flags } = parse(argv);
  const json = flags.json === 'true';
  const out = (result: unknown, text: () => string[]) => { if (json) say(JSON.stringify(result, null, 2)); else for (const l of text()) say(l); return result; };
  const home = cliHome();
  const [command, sub, arg] = words;
  if (flags.version) return out({ version: VERSION }, () => [VERSION]);
  if (!command || flags.help) { say(USAGE); return undefined; }

  if ((TEAM_COMMANDS as readonly string[]).includes(command)) {
    const ran = await runTeamCommand(teamCalls(await signedIn(home)), words, flags);
    return out(ran.result, () => ran.lines);
  }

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
    case 'skill': {
      // The Teamwork skill for a harness without a target, and what is installed into OpenCode, need no sign-in.
      if (sub === 'export') {
        if (!arg) throw new CliError('Say which skills folder to write into, e.g. ~/.claude/skills.');
        const change = await exportSkill(arg);
        return out(change, () => [change.action === 'none' ? `${change.path} is already up to date.` : `Wrote the Teamwork skill to ${change.path}.`]);
      }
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
      throw new CliError('teamwork skill list | install | uninstall | publish | export');
    }
    case 'mcp': {
      if (sub === 'uninstall') {
        if (!arg) throw new CliError('Say which MCP server to uninstall.');
        const change = await opencode.uninstallMcp(target(flags), arg);
        return out({ change }, () => [`Removed ${change.what.replace(/^remove /, '')} from ${change.path}.`]);
      }
      if (sub === 'list' && !flags.team) {
        const installed = await opencode.installedMcp({ home, dir: opencode.openCodeDir() });
        return out({ installed }, () => installed.length ? installed.map((m) => `${m.key.slice(`teamwork-${m.teamId}-`.length)}  v${m.version}  (${m.key}, team ${m.teamId})`) : ['No team MCP server is installed into OpenCode. Add --team <id> to list a team\'s.']);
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
