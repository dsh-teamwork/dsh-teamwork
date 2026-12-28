/**
 * Team connectors (premium docs/tech/connectors.md, "The plugin"): the remote MCP servers a member connected in a
 * team on the Teamwork service, which runs them, so nothing about them is configured on this computer. Each is
 * attached in that team's session scope only, as a streamable-http server at the service's proxy, whose bearer is
 * `${credential:TEAMWORK_TOKEN}`: DSH expands it from its own credential store, where the plugin keeps its Teamwork
 * token under that one name, so the token never sits in a preset's rows. The upstream's credential stays on the
 * service.
 *
 * DSH gives up on a server refused from its first request, so a connector is attached anew when the member connects
 * it again (its `connectedAt` moves). A server that could not be asked keeps what was attached.
 */
import type { TeamConnector } from './client.js';
import type { PanelLocalMcp } from './panel.js';

/** How a team session scope mounts a remote MCP server (src/session-team.ts); the returned function removes it. */
export type SessionMcpRegister = (name: string, entry: { transport: 'streamable-http'; url: string; headers: Record<string, string> }) => () => void;
/** What the plugin reads of DSH's MCP manager (`@deepseek-ai/dsh-mcp-manager`): the member's own servers. */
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
  set(ref: string, value: string): Promise<void>;
  unset(ref: string): Promise<void>;
}

/** The one name the plugin's token has in DSH's credential store. */
export const TOKEN_CREDENTIAL = 'TEAMWORK_TOKEN';

interface Scope {
  teamId: string;
  register: SessionMcpRegister;
  status?: (name: string) => unknown;
  registrations: Map<string, { at: string; name: string; dispose: () => void }>;
}

export class TeamConnectors {
  private credentials?: Credentials;
  private manager?: McpManager;
  private endpoint?: string;
  private teams: Record<string, TeamConnector[]> = {};
  /** Whether the signed-in server runs connectors at all: it answered `GET /api/connectors` rather than 404. */
  private served = false;
  private readonly scopes = new Set<Scope>();
  /** The token last written to DSH's store: null when it is known to hold none, undefined when unknown. */
  private written?: string | null;
  private operations: Promise<void> = Promise.resolve();
  constructor(private warn: (message: string) => void) {}

  /** Mount in an authenticated team session scope, never through DSH's profile-wide MCP manager. */
  attachSession(teamId: string, register: SessionMcpRegister, status?: (name: string) => unknown) {
    const scope: Scope = { teamId, register, status, registrations: new Map() };
    this.scopes.add(scope);
    this.reconcile();
    return () => { this.scopes.delete(scope); for (const entry of scope.registrations.values()) entry.dispose(); scope.registrations.clear(); };
  }

  /** DSH's MCP manager arrived, or left with undefined: only the panel's list of the member's own servers reads it. */
  attachManager(manager: McpManager | undefined) { this.manager = manager; }

  /** DSH's credential store arrived, or left with undefined: the token is written again before anything attaches. */
  attach(credentials: Credentials | undefined) {
    this.credentials = credentials;
    this.written = undefined;
    if (!credentials) this.detachAll();
  }

  /**
   * After each sync: the token the plugin holds now (undefined when signed out), where the server is, and the
   * connectors it lists (null when it runs none, undefined when it could not be asked). Signed out, the token leaves
   * DSH's store and every connector detaches.
   */
  refresh(token: string | undefined, endpoint: string, list: () => Promise<Record<string, TeamConnector[]> | null | undefined>) {
    const work = this.operations.then(async () => {
      const store = this.credentials;
      // Detach old proxies before replacing the shared credential, even if the new server is offline.
      if (!token || this.endpoint !== endpoint) {
        this.teams = {};
        this.served = false;
        this.detachAll();
        this.endpoint = endpoint;
      }
      if (!token) {
        if (store && this.written !== null) { await store.unset(TOKEN_CREDENTIAL); this.written = null; }
        return;
      }
      if (store && this.written !== token) { await store.set(TOKEN_CREDENTIAL, token); this.written = token; }
      const found = await list();
      if (found !== undefined) this.served = found !== null;
      if (found === null) this.teams = {};
      if (found) {
        // Never let an advertised URL choose the bearer destination or proxy path.
        this.teams = Object.fromEntries(Object.entries(found).map(([team, connectors]) =>
          [team, connectors.map(connector => ({
            ...connector,
            url: `${endpoint}/api/mcp/teams/${encodeURIComponent(team)}/connectors/${encodeURIComponent(connector.id)}`,
          }))]));
      }
      this.reconcile();
    });
    this.operations = work.catch(() => {});
    return work.catch((error: unknown) => this.warn(`Could not bring the team connectors up to date: ${(error as Error).message}`));
  }

  /**
   * The panel's Connectors page: the servers in DSH's own MCP settings, the member's own, then every connector the
   * service lists for a team with the member's state in it and, once connected, whether this DSH has it attached; and
   * whether the server runs connectors, so the page links to where they are connected only where there is such a page.
   */
  local(): { servers: PanelLocalMcp[]; connectors: boolean } {
    const states = new Map((this.manager?.list() ?? []).map(view => [view.name, view.status]));
    const own = Object.entries(this.manager?.config?.servers?.get() ?? {}).map(([name, entry]): PanelLocalMcp => ({
      name,
      transport: entry.transport === 'stdio' ? 'stdio' : 'streamable-http',
      url: entry.url ?? '',
      command: [entry.command ?? '', ...(entry.args ?? [])].filter(Boolean).join(' '),
      state: stateOf(states.get(name)),
    }));
    const team = Object.entries(this.teams).flatMap(([teamId, connectors]) => connectors.map((connector): PanelLocalMcp => {
      const scope = [...this.scopes].find(scope => scope.teamId === teamId && scope.registrations.has(connector.id));
      return { name: connector.name, transport: 'streamable-http', url: '', command: '', team: teamId, owner: connector.owner,
        id: connector.id, title: connector.title, access: connector.state, icon: connector.icon,
        state: scope ? stateOf(scope.status?.(connector.name)) : 'closed' };
    }));
    return { servers: [...own, ...team], connectors: this.served };
  }

  /** The connectors a team's session scope attaches: those the member has connected in that team. */
  connected(teamId: string) { return (this.teams[teamId] ?? []).filter(connector => connector.state === 'connected'); }

  private detachAll() {
    for (const scope of this.scopes) { for (const entry of scope.registrations.values()) entry.dispose(); scope.registrations.clear(); }
  }

  private reconcile() {
    if (!this.credentials || typeof this.written !== 'string') return;
    for (const scope of this.scopes) {
      const wanted = new Map(this.connected(scope.teamId).map(connector => [connector.id, connector]));
      for (const [id, entry] of scope.registrations) {
        const now = wanted.get(id);
        if (now && (now.connectedAt ?? '') === entry.at && now.name === entry.name) continue;
        entry.dispose();
        scope.registrations.delete(id);
      }
      for (const connector of wanted.values()) {
        if (scope.registrations.has(connector.id)) continue;
        try {
          const dispose = scope.register(connector.name, { transport: 'streamable-http', url: connector.url, headers: { Authorization: `Bearer \${credential:${TOKEN_CREDENTIAL}}` } });
          scope.registrations.set(connector.id, { at: connector.connectedAt ?? '', name: connector.name, dispose });
        } catch (error) {
          this.warn(`Could not attach the team connector ${connector.name}: ${(error as Error).message}`);
        }
      }
    }
  }
}

function stateOf(status: unknown): PanelLocalMcp['state'] {
  const state = (status as { state?: string } | undefined)?.state;
  return state === 'connected' || state === 'disabled' || state === 'failed' ? state
    : state === 'connecting' || state === 'reconnecting' ? 'connecting' : 'closed';
}
