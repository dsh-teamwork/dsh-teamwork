/**
 * The team MCP servers installed on this computer (platform docs/tech/team-catalogue.md, "DSH plugin", and ADR 0098):
 * each server the synced configuration holds, registered with DSH's MCP manager while every credential it names is
 * set. A template's `${credential:REF}` becomes `${credential:TEAMWORK_<TEAM>_MCP_<REF>}`, so two teams' references never
 * meet, and DSH resolves it from its own credential store at each connection; no value passes through the plugin.
 *
 * A server's credentials are bound to where they go: the origin and the header names of the version they were
 * entered for, kept in `teamwork-mcp.json` beside the cache. A later version that changes either is held, and not
 * registered, until the member confirms it on this computer, so an author's new version cannot send every
 * follower's key to a new address.
 */
import { readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { Snapshot, TeamConfig } from './client.js';
import type { McpState } from './panel.js';

export type McpServer = Extract<TeamConfig, { kind: 'mcp' }>;
/** What the plugin uses of DSH's MCP manager (`@deepseek-ai/dsh-mcp-manager`). */
export interface McpManager {
  register(name: string, entry: { transport: 'streamable-http'; url: string; headers: Record<string, string> }): () => void;
  list(): Array<{ name: string; status?: unknown }>;
}
/** What the plugin uses of DSH's credential store (`@deepseek-ai/dsh-credentials`). */
export interface Credentials {
  describe(ref: string): Promise<{ configured: boolean }>;
  set(ref: string, value: string): Promise<void>;
  unset(ref: string): Promise<void>;
}
/** Where a server's credentials were entered for: its origin and the names of the headers that carry them. */
interface Binding { origin: string; headers: string[] }
export const mcpBindingsFile = (cachePath: string) => join(dirname(cachePath), 'teamwork-mcp.json');
const REFERENCE = /\$\{credential:([^}]*)\}/g;

/**
 * The name a team's reference has in DSH's credential store and in OpenCode's environment: `TEAMWORK_<TEAM>_MCP_<REF>`,
 * the team id as the CLI writes it. `MCP_` keeps every reference apart from the team's gateway key, `TEAMWORK_<TEAM>_KEY`,
 * which a server's template could otherwise name and receive.
 */
export function credentialName(teamId: string, ref: string) {
  return `TEAMWORK_${teamId.toUpperCase().replace(/[^A-Z0-9]/g, '_')}_MCP_${ref}`;
}

/** A template's headers with each reference in the team's namespace. */
export function namespacedHeaders(teamId: string, headers: Record<string, string>) {
  return Object.fromEntries(Object.entries(headers).map(([name, value]) => [name, value.replace(REFERENCE, (_, ref: string) => `\${credential:${credentialName(teamId, ref)}}`)]));
}

/** Where a version sends its credentials: its origin and the headers that carry one, in order. */
export function bindingOf(server: McpServer): Binding {
  const headers = Object.entries(server.data.headers).filter(([, value]) => value.match(REFERENCE)).map(([name]) => name.toLowerCase()).sort();
  return { origin: new URL(server.data.url).origin, headers };
}
const same = (a: Binding, b: Binding) => a.origin === b.origin && a.headers.join('\n') === b.headers.join('\n');
const describeBinding = (b: Binding) => `${b.origin}${b.headers.length ? ` (${b.headers.join(', ')})` : ''}`;

export class TeamMcp {
  private manager?: McpManager;
  private credentials?: Credentials;
  private servers = new Map<string, { teamId: string; server: McpServer }>();
  /** Registrations by key (`<team>/<config>`), with the version each registered. */
  private registered = new Map<string, { version: number; dispose: () => void }>();
  private bindings?: Record<string, Binding>;
  /** Whether a configuration has been applied: until then nothing is known to be uninstalled. */
  private synced = false;
  private operations: Promise<void> = Promise.resolve();
  constructor(private file: string, private warn: (message: string) => void) {}

  /** DSH's MCP manager and credential store arrived (or left, with `undefined`): what is installed registers again. */
  attach(manager: McpManager | undefined, credentials: Credentials | undefined) {
    for (const entry of this.registered.values()) entry.dispose();
    this.registered.clear();
    this.manager = manager;
    this.credentials = credentials;
    return this.queue(() => this.reconcile());
  }

  /** Brings this computer to the servers `snapshot` holds. */
  apply(snapshot: Snapshot | undefined) {
    this.servers.clear();
    if (snapshot) this.synced = true;
    for (const team of snapshot?.teams ?? []) for (const config of team.configs)
      if (config.kind === 'mcp') this.servers.set(`${team.teamId}/${config.id}`, { teamId: team.teamId, server: config });
    return this.queue(() => this.reconcile());
  }

  /** One server's state here, or undefined when it is not installed on this computer. */
  async state(teamId: string, configId: string): Promise<McpState | undefined> {
    const entry = this.servers.get(`${teamId}/${configId}`);
    if (!entry) return undefined;
    const bindings = await this.load();
    const bound = bindings[`${teamId}/${configId}`];
    const now = bindingOf(entry.server);
    const credentials = await Promise.all(entry.server.data.credentials.map(async (c) => ({
      ref: c.ref, label: c.label, help: c.help ?? '',
      configured: (await this.credentials?.describe(credentialName(teamId, c.ref)).catch(() => undefined))?.configured ?? false,
    })));
    return {
      credentials,
      ...(bound && !same(bound, now) ? { held: { from: describeBinding(bound), to: describeBinding(now) } } : {}),
      registered: this.registered.has(`${teamId}/${configId}`),
    };
  }

  /**
   * Stores (or, with an empty value, deletes) one credential of an installed server in DSH's store, bound to where
   * this version sends it. The value goes nowhere else and is never returned.
   */
  async setCredential(teamId: string, configId: string, ref: string, value: string) {
    const entry = this.servers.get(`${teamId}/${configId}`);
    if (!entry || !entry.server.data.credentials.some((c) => c.ref === ref)) throw new Error('not_found');
    if (!this.credentials) throw new Error('unavailable');
    const bindings = await this.load();
    const bound = bindings[`${teamId}/${configId}`];
    // A value entered while a version is held is entered for that version: entering it confirms where it goes.
    if (!bound || !same(bound, bindingOf(entry.server))) await this.bind(`${teamId}/${configId}`, bindingOf(entry.server));
    if (value) await this.credentials.set(credentialName(teamId, ref), value);
    else await this.credentials.unset(credentialName(teamId, ref));
    await this.queue(() => this.reconcile());
  }

  /** The member accepts where a held version sends the credentials. */
  async confirm(teamId: string, configId: string) {
    const entry = this.servers.get(`${teamId}/${configId}`);
    if (!entry) throw new Error('not_found');
    await this.bind(`${teamId}/${configId}`, bindingOf(entry.server));
    await this.queue(() => this.reconcile());
  }

  private queue(work: () => Promise<void>) {
    const next = this.operations.then(work);
    this.operations = next.catch(() => {});
    return next;
  }

  private async reconcile() {
    const bindings = await this.load();
    const wanted = new Map<string, McpServer>();
    // DSH knows a server by its name, so a second installed server of the same name, another team's, is not registered.
    const names = new Map<string, string>();
    for (const [key, { teamId, server }] of this.servers) {
      const other = names.get(server.data.serverName);
      if (other && other !== key) { this.warn(`The team MCP server ${server.name} is not registered: another installed server is also named ${server.data.serverName}.`); continue; }
      names.set(server.data.serverName, key);
      const bound = bindings[key];
      // The first version installed here binds where its credentials go; a later one that moves them waits.
      if (!bound) await this.bind(key, bindingOf(server));
      else if (!same(bound, bindingOf(server))) continue;
      const missing = await Promise.all(server.data.credentials.map(async (c) => !(await this.credentials?.describe(credentialName(teamId, c.ref)).catch(() => undefined))?.configured));
      if (missing.some(Boolean)) continue;
      wanted.set(key, server);
    }
    for (const [key, entry] of this.registered) if (wanted.get(key)?.version !== entry.version) { entry.dispose(); this.registered.delete(key); }
    if (!this.manager) return;
    for (const [key, server] of wanted) {
      if (this.registered.has(key)) continue;
      const teamId = this.servers.get(key)!.teamId;
      try {
        const dispose = this.manager.register(server.data.serverName, { transport: 'streamable-http', url: server.data.url, headers: namespacedHeaders(teamId, server.data.headers) });
        this.registered.set(key, { version: server.version, dispose });
      } catch (error) {
        this.warn(`Could not register the team MCP server ${server.name}: ${(error as Error).message}`);
      }
    }
    // A server no longer installed here gives up its binding; its stored values stay until the member deletes them.
    if (!this.synced) return;
    let changed = false;
    for (const key of Object.keys(bindings)) if (!this.servers.has(key)) { delete bindings[key]; changed = true; }
    if (changed) await this.save();
  }

  private async load() {
    if (!this.bindings) {
      try { this.bindings = JSON.parse(await readFile(this.file, 'utf8')) as Record<string, Binding>; }
      catch { this.bindings = {}; }
    }
    return this.bindings;
  }
  private async bind(key: string, binding: Binding) {
    (await this.load())[key] = binding;
    await this.save();
  }
  private async save() {
    const temporary = `${this.file}.${process.pid}.tmp`;
    await writeFile(temporary, JSON.stringify(this.bindings), { mode: 0o600 });
    await rename(temporary, this.file);
  }
}
