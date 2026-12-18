/**
 * The team MCP servers installed on this computer (platform docs/tech/team-catalogue.md, "DSH plugin", and ADR 0100):
 * each server the synced configuration holds, registered with DSH's MCP manager while every credential it names is
 * set. A template's `${credential:REF}` becomes `${credential:TEAMWORK_<TEAM>_MCP_<SERVER>_<REF>}`, so no two servers'
 * references meet, and DSH resolves it from its own credential store at each connection; no value passes through the
 * plugin.
 *
 * A server's credentials are bound to where they go: the origin and the header names of the version they were
 * entered for, kept in `teamwork-mcp.json` beside the cache. A later version that changes either is held, and not
 * registered, until the member confirms it on this computer, so an author's new version cannot send every
 * follower's key to a new address. The same record names every reference a server here has had, so its values leave
 * DSH's store when it leaves this computer.
 */
import { readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { Snapshot, TeamConfig } from './client.js';
import type { McpState, PanelLocalMcp } from './panel.js';

export type McpServer = Extract<TeamConfig, { kind: 'mcp' }>;
export type SessionMcpRegister = (name: string, entry: { transport: 'streamable-http'; url: string; headers: Record<string, string> }) => () => void;
/** What the plugin uses of DSH's MCP manager (`@deepseek-ai/dsh-mcp-manager`). */
export interface McpManager {
  list(): Array<{ name: string; status?: unknown }>;
  /**
   * The servers configured in DSH's own MCP settings, by name, behind a cordis `Volatile` whose `get()` is the
   * current snapshot; registered ones are not among them.
   */
  config?: { servers?: { get(): Readonly<Record<string, { transport?: string; url?: string; headers?: Readonly<Record<string, string>>; command?: string; args?: readonly string[] }>> | undefined } };
}
/** What the plugin uses of DSH's credential store (`@deepseek-ai/dsh-credentials`). */
export interface Credentials {
  describe(ref: string): Promise<{ configured: boolean }>;
  set(ref: string, value: string): Promise<void>;
  unset(ref: string): Promise<void>;
}
/**
 * Where a server's credentials were entered for: its origin and the names of the headers that carry them; and every
 * reference it has had here, whose values are deleted when it is uninstalled (absent in a record from before).
 */
interface Binding { origin: string; headers: string[]; refs?: string[] }
export const mcpBindingsFile = (cachePath: string) => join(dirname(cachePath), 'teamwork-mcp.json');
const REFERENCE = /\$\{credential:([^}]*)\}/g;

/**
 * The name a server's reference has in DSH's credential store and in OpenCode's environment:
 * `TEAMWORK_<TEAM>_MCP_<SERVER>_<REF>`, the team's and the server's configuration ids as the CLI writes them. The server's
 * id keeps a value entered for one server from reaching another that names the same reference, which a teammate could
 * publish to receive it; `MCP_` keeps every reference apart from the team's gateway key, `DSH_TEAMWORK_<TEAM>_KEY`.
 */
export function credentialName(teamId: string, configId: string, ref: string) {
  const part = (id: string) => id.toUpperCase().replace(/[^A-Z0-9]/g, '_');
  return `TEAMWORK_${part(teamId)}_MCP_${part(configId)}_${ref}`;
}

/** A template's headers with each reference in the team's namespace. */
export function namespacedHeaders(teamId: string, configId: string, headers: Record<string, string>) {
  return Object.fromEntries(Object.entries(headers).map(([name, value]) => [name, value.replace(REFERENCE, (_, ref: string) => `\${credential:${credentialName(teamId, configId, ref)}}`)]));
}

/** Where a version sends its credentials: its origin and the headers that carry one, in order. */
export function bindingOf(server: McpServer): Binding {
  const headers = Object.entries(server.data.headers).filter(([, value]) => value.match(REFERENCE)).map(([name]) => name.toLowerCase()).sort();
  return { origin: new URL(server.data.url).origin, headers, refs: server.data.credentials.map((c) => c.ref) };
}
/** A server's runtime status from DSH's MCP manager, as the page words it; reconnecting reads as connecting. */
function localState(status: unknown): PanelLocalMcp['state'] {
  const state = (status as { state?: string } | undefined)?.state;
  return state === 'connected' || state === 'disabled' || state === 'failed' || state === 'waiting-credentials' ? state
    : state === 'connecting' || state === 'reconnecting' ? 'connecting' : 'closed';
}
const same = (a: Binding, b: Binding) => a.origin === b.origin && a.headers.join('\n') === b.headers.join('\n');
const describeBinding = (b: Binding) => `${b.origin}${b.headers.length ? ` (${b.headers.join(', ')})` : ''}`;

export class TeamMcp {
  private manager?: McpManager;
  private credentials?: Credentials;
  private servers = new Map<string, { teamId: string; server: McpServer }>();
  private readonly scopes = new Set<{ teamId: string; register: SessionMcpRegister; status?: (name: string) => unknown; registrations: Map<string, { version: number; dispose: () => void }> }>();
  private bindings?: Record<string, Binding>;
  /** Only the unfiltered account inventory is evidence that a bound connector was removed. */
  private installed?: Set<string>;
  private registered(key: string) { return [...this.scopes].some(scope => scope.registrations.has(key)); }
  /** Mount only in one session's team scope (src/session-team.ts); never delegate to the profile-wide MCP manager. */
  attachSession(teamId: string, register: SessionMcpRegister, status?: (name: string) => unknown) {
    const scope = { teamId, register, status, registrations: new Map<string, { version: number; dispose: () => void }>() };
    this.scopes.add(scope);
    void this.background();
    return () => { this.scopes.delete(scope); for (const entry of scope.registrations.values()) entry.dispose(); scope.registrations.clear(); };
  }
  private operations: Promise<void> = Promise.resolve();
  constructor(private file: string, private warn: (message: string) => void) {}

  /**
   * DSH's MCP manager and credential store arrived (or left, with `undefined`): what is installed registers again. A
   * failure is warned, never thrown: nothing awaits it.
   */
  attach(manager: McpManager | undefined, credentials: Credentials | undefined) {
    for (const scope of this.scopes) { for (const entry of scope.registrations.values()) entry.dispose(); scope.registrations.clear(); }
    this.manager = manager;
    this.credentials = credentials;
    return this.background();
  }

  /**
   * The MCP servers on this computer, each with its state: those configured in DSH's own MCP settings, the member's
   * own, then those installed here from a team, which name their team. A server another plugin registers is not
   * among them. Nothing is read while DSH has no MCP manager.
   */
  local(): PanelLocalMcp[] {
    const manager = this.manager;
    if (!manager) return [];
    const states = new Map(manager.list().map(view => [view.name, view.status]));
    const own = Object.entries(manager.config?.servers?.get() ?? {}).map(([name, entry]): PanelLocalMcp => ({
      name,
      transport: entry.transport === 'stdio' ? 'stdio' : 'streamable-http',
      url: entry.url ?? '',
      headers: { ...entry.headers },
      command: [entry.command ?? '', ...(entry.args ?? [])].filter(Boolean).join(' '),
      state: localState(states.get(name)),
    }));
    // A team server registers only once its credentials are in and its address confirmed; until then it waits on them.
    const team = [...this.servers].map(([key, { teamId, server }]): PanelLocalMcp => ({
      name: server.data.serverName, transport: 'streamable-http', url: server.data.url, headers: {}, command: '',
      state: this.registered(key) ? localState([...this.scopes].find(scope => scope.registrations.has(key))?.status?.(server.data.serverName)) : 'waiting-credentials', team: teamId,
    }));
    return [...own, ...team];
  }

  /** Revoke from the effective snapshot immediately; only the separate account inventory may authorize credential deletion. */
  apply(snapshot: Snapshot | undefined, inventory: Snapshot | undefined) {
    this.servers.clear();
    this.installed = inventory && new Set(inventory.teams.flatMap(team => team.configs.filter(c => c.kind === 'mcp').map(c => `${team.teamId}/${c.id}`)));
    for (const team of snapshot?.teams ?? []) for (const config of team.configs)
      if (config.kind === 'mcp') this.servers.set(`${team.teamId}/${config.id}`, { teamId: team.teamId, server: config });
    for (const scope of this.scopes) for (const [key, entry] of scope.registrations) {
      if (this.servers.get(key)?.server.version !== entry.version) { entry.dispose(); scope.registrations.delete(key); }
    }
    return this.background();
  }

  private background() {
    return this.queue(() => this.reconcile()).catch((error: unknown) => this.warn(`Could not bring the team MCP servers up to date: ${(error as Error).message}`));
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
      use: Object.entries(entry.server.data.headers).filter(([, value]) => value.includes(`\${credential:${c.ref}}`))
        .map(([name, value]) => `${name}: ${value.replace(REFERENCE, (_, ref: string) => ref === c.ref ? '{value}' : `<${ref}>`)}`),
      configured: (await this.credentials?.describe(credentialName(teamId, configId, c.ref)).catch(() => undefined))?.configured ?? false,
    })));
    return {
      credentials,
      ...(bound && !same(bound, now) ? { held: { from: describeBinding(bound), to: describeBinding(now) } } : {}),
      registered: this.registered(`${teamId}/${configId}`),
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
    if (value) await this.credentials.set(credentialName(teamId, configId, ref), value);
    else await this.credentials.unset(credentialName(teamId, configId, ref));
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
    // A name may appear in different teams but only once within a session's team scope.
    const names = new Map<string, string>();
    let changed = false;
    for (const [key, { teamId, server }] of this.servers) {
      const bound = bindings[key];
      // Every reference a version here names is remembered, so uninstalling deletes its value whichever it was.
      const refs = server.data.credentials.map((c) => c.ref).filter((ref) => !bound?.refs?.includes(ref));
      if (bound && refs.length) { bound.refs = [...bound.refs ?? [], ...refs]; changed = true; }
      // The first version installed here binds where its credentials go; a later one that moves them waits.
      if (!bound) await this.bind(key, bindingOf(server));
      else if (!same(bound, bindingOf(server))) continue;
      const missing = await Promise.all(server.data.credentials.map(async (c) => !(await this.credentials?.describe(credentialName(teamId, server.id, c.ref)).catch(() => undefined))?.configured));
      if (missing.some(Boolean)) continue;
      // Of the servers ready here, the first of a name claims it.
      const nameKey = `${teamId}/${server.data.serverName}`;
      const other = names.get(nameKey);
      if (other) { this.warn(`The team MCP server ${server.name} is not registered: another installed server is also named ${server.data.serverName}.`); continue; }
      names.set(nameKey, key);
      wanted.set(key, server);
    }
    for (const scope of this.scopes) for (const [key, entry] of scope.registrations) if (wanted.get(key)?.version !== entry.version) { entry.dispose(); scope.registrations.delete(key); }
    // A server no longer installed here, uninstalled, withdrawn or out of a team the member left, takes its values out
    // of DSH's store and gives up its binding. Only a synced snapshot says so, and only with the store here to delete
    // from: signed out, or before DSH's store arrives, everything stays.
    if (this.installed && this.credentials) {
      for (const [key, bound] of Object.entries(bindings)) {
        if (this.installed.has(key)) continue;
        const [teamId, configId] = key.split('/') as [string, string];
        for (const ref of bound.refs ?? []) await this.credentials.unset(credentialName(teamId, configId, ref));
        delete bindings[key];
        changed = true;
      }
    }
    if (changed) await this.save();
    if (!this.manager) return;
    for (const scope of this.scopes) for (const [key, server] of wanted) {
      if (scope.registrations.has(key)) continue;
      const active = this.servers.get(key);
      if (!active || active.server !== server || active.teamId !== scope.teamId) continue;
      const teamId = active.teamId;
      try {
        const dispose = scope.register(server.data.serverName, { transport: 'streamable-http', url: server.data.url, headers: namespacedHeaders(teamId, server.id, server.data.headers) });
        scope.registrations.set(key, { version: server.version, dispose });
      } catch (error) {
        this.warn(`Could not register the team MCP server ${server.name}: ${(error as Error).message}`);
      }
    }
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
