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
export type SessionMcpRegister = (name: string, entry: {
    transport: 'streamable-http';
    url: string;
    headers: Record<string, string>;
}) => () => void;
/** What the plugin reads of DSH's MCP manager (`@deepseek-ai/dsh-mcp-manager`): the member's own servers. */
export interface McpManager {
    list(): Array<{
        name: string;
        status?: unknown;
    }>;
    /**
     * The servers configured in DSH's own MCP settings, by name, behind a cordis `Volatile` whose `get()` is the
     * current snapshot; registered ones are not among them.
     */
    config?: {
        servers?: {
            get(): Readonly<Record<string, {
                transport?: string;
                url?: string;
                headers?: Readonly<Record<string, string>>;
                command?: string;
                args?: readonly string[];
            }>> | undefined;
        };
    };
}
/** What the plugin uses of DSH's credential store (`@deepseek-ai/dsh-credentials`). */
export interface Credentials {
    set(ref: string, value: string): Promise<void>;
    unset(ref: string): Promise<void>;
}
/** The one name the plugin's token has in DSH's credential store. */
export declare const TOKEN_CREDENTIAL = "TEAMWORK_TOKEN";
export declare class TeamConnectors {
    private warn;
    private credentials?;
    private manager?;
    private endpoint?;
    private teams;
    /** Whether the signed-in server runs connectors at all: it answered `GET /api/connectors` rather than 404. */
    private served;
    private readonly scopes;
    /** The token last written to DSH's store: null when it is known to hold none, undefined when unknown. */
    private written?;
    private operations;
    constructor(warn: (message: string) => void);
    /** Mount in an authenticated team session scope, never through DSH's profile-wide MCP manager. */
    attachSession(teamId: string, register: SessionMcpRegister, status?: (name: string) => unknown): () => void;
    /** DSH's MCP manager arrived, or left with undefined: only the panel's list of the member's own servers reads it. */
    attachManager(manager: McpManager | undefined): void;
    /** DSH's credential store arrived, or left with undefined: the token is written again before anything attaches. */
    attach(credentials: Credentials | undefined): void;
    /**
     * After each sync: the token the plugin holds now (undefined when signed out), where the server is, and the
     * connectors it lists (null when it runs none, undefined when it could not be asked). Signed out, the token leaves
     * DSH's store and every connector detaches.
     */
    refresh(token: string | undefined, endpoint: string, list: () => Promise<Record<string, TeamConnector[]> | null | undefined>): Promise<void>;
    /**
     * The panel's Connectors page: the servers in DSH's own MCP settings, the member's own, then every connector the
     * service lists for a team with the member's state in it and, once connected, whether this DSH has it attached; and
     * whether the server runs connectors, so the page links to where they are connected only where there is such a page.
     */
    local(): {
        servers: PanelLocalMcp[];
        connectors: boolean;
    };
    /** The connectors a team's session scope attaches: those the member has connected in that team. */
    connected(teamId: string): {
        id: string;
        name: string;
        title: string;
        owner: "team" | "me";
        url: string;
        state: "connected" | "connect" | "reconnect" | "held_out";
        connectedAt?: string | undefined;
        icon?: string | undefined;
    }[];
    private detachAll;
    private reconcile;
}
//# sourceMappingURL=team-connectors.d.ts.map