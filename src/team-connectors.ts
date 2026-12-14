/**
 * Team connectors (premium docs/tech/connectors.md, "The plugin"): the remote MCP servers a member connected in a
 * team on the Teamwork service, which runs them, so nothing about them is configured on this computer. Each is
 * attached in that team's preset scope only, as a streamable-http server at the service's proxy, whose bearer is
 * `${credential:TEAMWORK_TOKEN}`: DSH expands it from its own credential store, where the plugin keeps its Teamwork
 * token under that one name, so the token never sits in a preset's rows. The upstream's credential stays on the
 * service.
 *
 * DSH gives up on a server refused from its first request, so a connector is attached anew when the member connects
 * it again (its `connectedAt` moves). A server that could not be asked keeps what was attached.
 */
import type { TeamConnector } from './client.js';
import type { PanelLocalMcp } from './panel.js';
import type { Credentials, PresetMcpRegister } from './team-mcp.js';

/** The one name the plugin's token has in DSH's credential store. */
export const TOKEN_CREDENTIAL = 'TEAMWORK_TOKEN';

interface Scope {
  teamId: string;
  register: PresetMcpRegister;
  status?: (name: string) => unknown;
  registrations: Map<string, { at: string; name: string; dispose: () => void }>;
}

export class TeamConnectors {
  private credentials?: Credentials;
  private teams: Record<string, TeamConnector[]> = {};
  private readonly scopes = new Set<Scope>();
  /** The token last written to DSH's store: null when it is known to hold none, undefined when unknown. */
  private written?: string | null;
  private operations: Promise<void> = Promise.resolve();
  constructor(private warn: (message: string) => void) {}

  /** Mount in an authenticated team preset scope, never through DSH's profile-wide MCP manager. */
  attachPreset(teamId: string, register: PresetMcpRegister, status?: (name: string) => unknown) {
    const scope: Scope = { teamId, register, status, registrations: new Map() };
    this.scopes.add(scope);
    this.reconcile();
    return () => { this.scopes.delete(scope); for (const entry of scope.registrations.values()) entry.dispose(); scope.registrations.clear(); };
  }

  /** DSH's credential store arrived, or left with undefined: the token is written again before anything attaches. */
  attach(credentials: Credentials | undefined) {
    this.credentials = credentials;
    this.written = undefined;
    if (!credentials) this.detachAll();
  }

  /**
   * After each sync: the token the plugin holds now (undefined when signed out), where the server is, and the
   * connectors it lists (undefined when it could not be asked). Signed out, the token leaves DSH's store and every
   * connector detaches.
   */
  refresh(token: string | undefined, endpoint: string, list: () => Promise<Record<string, TeamConnector[]> | undefined>) {
    const work = this.operations.then(async () => {
      const store = this.credentials;
      if (!token) {
        this.teams = {};
        this.detachAll();
        if (store && this.written !== null) { await store.unset(TOKEN_CREDENTIAL); this.written = null; }
        return;
      }
      if (store && this.written !== token) { await store.set(TOKEN_CREDENTIAL, token); this.written = token; }
      const found = await list();
      if (found) {
        // The bearer goes only to the server that issued it.
        const origin = new URL(endpoint).origin;
        this.teams = Object.fromEntries(Object.entries(found).map(([team, connectors]) =>
          [team, connectors.filter(connector => new URL(connector.url).origin === origin)]));
      }
      this.reconcile();
    });
    this.operations = work.catch(() => {});
    return work.catch((error: unknown) => this.warn(`Could not bring the team connectors up to date: ${(error as Error).message}`));
  }

  /** The connectors attached here, for the panel's MCP list, each with its state and its team. */
  local(): PanelLocalMcp[] {
    return [...this.scopes].flatMap(scope => [...scope.registrations.values()].map((entry): PanelLocalMcp => ({
      name: entry.name, transport: 'streamable-http', url: '', headers: {}, command: '', team: scope.teamId,
      state: stateOf(scope.status?.(entry.name)),
    })));
  }

  private detachAll() {
    for (const scope of this.scopes) { for (const entry of scope.registrations.values()) entry.dispose(); scope.registrations.clear(); }
  }

  private reconcile() {
    if (!this.credentials || typeof this.written !== 'string') return;
    for (const scope of this.scopes) {
      const wanted = new Map((this.teams[scope.teamId] ?? []).map(connector => [connector.id, connector]));
      for (const [id, entry] of scope.registrations) {
        const now = wanted.get(id);
        if (now && now.connectedAt === entry.at && now.name === entry.name) continue;
        entry.dispose();
        scope.registrations.delete(id);
      }
      for (const connector of wanted.values()) {
        if (scope.registrations.has(connector.id)) continue;
        try {
          const dispose = scope.register(connector.name, { transport: 'streamable-http', url: connector.url, headers: { Authorization: `Bearer \${credential:${TOKEN_CREDENTIAL}}` } });
          scope.registrations.set(connector.id, { at: connector.connectedAt, name: connector.name, dispose });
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
