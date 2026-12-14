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
export declare const TOKEN_CREDENTIAL = "TEAMWORK_TOKEN";
export declare class TeamConnectors {
    private warn;
    private credentials?;
    private teams;
    private readonly scopes;
    /** The token last written to DSH's store: null when it is known to hold none, undefined when unknown. */
    private written?;
    private operations;
    constructor(warn: (message: string) => void);
    /** Mount in an authenticated team preset scope, never through DSH's profile-wide MCP manager. */
    attachPreset(teamId: string, register: PresetMcpRegister, status?: (name: string) => unknown): () => void;
    /** DSH's credential store arrived, or left with undefined: the token is written again before anything attaches. */
    attach(credentials: Credentials | undefined): void;
    /**
     * After each sync: the token the plugin holds now (undefined when signed out), where the server is, and the
     * connectors it lists (undefined when it could not be asked). Signed out, the token leaves DSH's store and every
     * connector detaches.
     */
    refresh(token: string | undefined, endpoint: string, list: () => Promise<Record<string, TeamConnector[]> | undefined>): Promise<void>;
    /** The connectors attached here, for the panel's MCP list, each with its state and its team. */
    local(): PanelLocalMcp[];
    private detachAll;
    private reconcile;
}
//# sourceMappingURL=team-connectors.d.ts.map