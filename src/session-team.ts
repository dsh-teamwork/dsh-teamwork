/**
 * The team a session works for (platform docs/adr/0108-a-sessions-team-is-its-workspace.md and
 * 0109-a-session-is-bound-to-a-team-once.md): the team whose workspace holds the folder it started in, else the one
 * its member binds it to, once. Stored beside the configuration cache and read back, never recomputed, so a later
 * `cd`, a renamed folder or a changed default leaves it as it was, and a resumed session has it again.
 */
import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, isAbsolute, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Context, Fiber } from '@deepseek-ai/cordis';
import type * as McpClient from '@deepseek-ai/dsh-mcp-client';
import type * as HostScope from '@deepseek-ai/dsh-scope';
import { z } from 'zod';
import type { TeamConnectors } from './team-connectors.js';
import type { SkillRegistry } from './team-skills.js';
import { workspaceLocation } from './team-workspaces.js';

/**
 * DSH 0.3 moved status out of the MCP package root. Read its compiled status module through the package manifest, so
 * Node never has to strip TypeScript from a file under node_modules.
 */
const MCP_STATUS_MODULE = pathToFileURL(join(
  dirname(createRequire(import.meta.url).resolve('@deepseek-ai/dsh-mcp-client/package.json')),
  'lib/types/status.js',
)).href;
type McpStatusHandle = { current(): unknown };
let mcpConnectionStatus: ((fiber: unknown) => McpStatusHandle | undefined) | undefined;
void import(MCP_STATUS_MODULE).then((module: { connectionStatusIn?: (fiber: unknown) => McpStatusHandle | undefined }) => {
  mcpConnectionStatus = module.connectionStatusIn;
}, () => {});

/** The team whose workspace contains `directory`, through real paths; the innermost when two nest; none without one. */
export function workspaceTeam(directory: string, workspaces: Readonly<Record<string, string>>): string | undefined {
  let found: { team: string; depth: number } | undefined;
  let start: string;
  try { start = workspaceLocation(directory); } catch { return undefined; }
  for (const [team, path] of Object.entries(workspaces)) {
    let root: string;
    try { root = workspaceLocation(path); } catch { continue; }
    const inside = relative(root, start);
    if (inside.startsWith('..') || isAbsolute(inside)) continue;
    const depth = root.length;
    if (!found || depth > found.depth) found = { team, depth };
  }
  return found?.team;
}

/** A session already bound to another team: a binding is never replaced (ADR 0109). */
export class SessionTeamBound extends Error {
  constructor(readonly teamId: string) { super('This session already works for another team.'); }
}

const fileSchema = z.record(z.string(), z.string().min(1));

/** Each session's team, by session id. A fork is a new session id, so it starts unbound and resolves its own. */
export class SessionTeams {
  private teams = new Map<string, string>();
  private writes: Promise<void> = Promise.resolve();
  constructor(readonly path: string) {}

  /** A missing file starts empty; an unreadable one too, since a lost binding is resolved again from the folder. */
  async load() {
    try { this.teams = new Map(Object.entries(fileSchema.parse(JSON.parse(await readFile(this.path, 'utf8'))))); }
    catch { this.teams = new Map(); }
  }

  get(sessionId: string): string | undefined { return this.teams.get(sessionId); }

  /**
   * Binds the session to `teamId`; returns whether it was unbound. Recording the same team again changes nothing;
   * another team is refused. The change is in memory at once and on disk when `written` settles.
   */
  bind(sessionId: string, teamId: string): { bound: boolean; written: Promise<void> } {
    const current = this.teams.get(sessionId);
    if (current === teamId) return { bound: false, written: this.writes };
    if (current !== undefined) throw new SessionTeamBound(current);
    this.teams.set(sessionId, teamId);
    return { bound: true, written: this.save() };
  }

  /** Writes are serialized and atomic, with the same 0600 file mode as the configuration cache. */
  private save() {
    const content = JSON.stringify(Object.fromEntries(this.teams));
    this.writes = this.writes.catch(() => {}).then(async () => {
      await mkdir(dirname(this.path), { recursive: true, mode: 0o700 });
      const temporary = `${this.path}.${randomBytes(8).toString('hex')}.tmp`;
      try { await writeFile(temporary, content, { mode: 0o600 }); await rename(temporary, this.path); }
      finally { await rm(temporary, { force: true }); }
    });
    return this.writes;
  }
}

/** `teamwork-cache.json` → `teamwork-cache.session-teams.json`. */
export const sessionTeamsPath = (cachePath: string) => cachePath.replace(/(\.json)?$/, '.session-teams.json');

/** What a session's team brings, as the plugin (src/index.ts) provides it. */
export interface McpHost { client: typeof McpClient; scopeOf(ctx: Context): unknown; createScope: typeof HostScope.createScope }
export interface SessionTeamService {
  mcpHost: McpHost;
  attachMcp: TeamConnectors['attachPreset'];
  attachSkills(teamId: string, registry: SkillRegistry): () => void;
  knowledgeGuide(teamId: string): string;
}

/**
 * Gives one agent its team's skills, MCP servers and knowledge section, through a context scoped to that agent
 * (`createScope(ctx, agent)`), so no other session sees them and disposing the scope takes them all away. The
 * section shadows the plugin's root `teamwork:knowledge` by name.
 */
export function attachSessionTeam(ctx: Context, teamId: string, service: SessionTeamService) {
  if (!service.mcpHost.scopeOf(ctx)) throw new Error('A session team attaches only in an agent scope.');
  ctx.effect(() => ctx.systemPrompt.section({
    name: 'teamwork:knowledge', order: 95, text: () => service.knowledgeGuide(teamId), interpolate: false,
  }));
  ctx.inject(['skills' as never], child => child.effect(() => {
    const registry = child.get('skills' as never) as SkillRegistry | undefined;
    return registry ? service.attachSkills(teamId, registry) : () => {};
  }));
  ctx.inject(['tools'], child => child.effect(() => {
    const fibers = new Map<string, Fiber>();
    return service.attachMcp(teamId, (name, entry) => {
      const fiber = child.plugin(service.mcpHost.client, { ...entry, serverName: name, expandTemplates: true });
      fibers.set(name, fiber);
      return () => { fibers.delete(name); fiber.dispose(); };
    }, name => { const fiber = fibers.get(name); return fiber && mcpConnectionStatus?.(fiber)?.current(); });
  }));
}
