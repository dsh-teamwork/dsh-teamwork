import type { Snapshot, TeamConfig } from './client.js';
import type { McpState, PanelLocalMcp } from './panel.js';
export type McpServer = Extract<TeamConfig, {
    kind: 'mcp';
}>;
export type SessionMcpRegister = (name: string, entry: {
    transport: 'streamable-http';
    url: string;
    headers: Record<string, string>;
}) => () => void;
/** What the plugin uses of DSH's MCP manager (`@deepseek-ai/dsh-mcp-manager`). */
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
    describe(ref: string): Promise<{
        configured: boolean;
    }>;
    set(ref: string, value: string): Promise<void>;
    unset(ref: string): Promise<void>;
}
/**
 * Where a server's credentials were entered for: its origin and the names of the headers that carry them; and every
 * reference it has had here, whose values are deleted when it is uninstalled (absent in a record from before).
 */
interface Binding {
    origin: string;
    headers: string[];
    refs?: string[];
}
export declare const mcpBindingsFile: (cachePath: string) => string;
/**
 * The name a server's reference has in DSH's credential store and in OpenCode's environment:
 * `TEAMWORK_<TEAM>_MCP_<SERVER>_<REF>`, the team's and the server's configuration ids as the CLI writes them. The server's
 * id keeps a value entered for one server from reaching another that names the same reference, which a teammate could
 * publish to receive it; `MCP_` keeps every reference apart from the team's gateway key, `DSH_TEAMWORK_<TEAM>_KEY`.
 */
export declare function credentialName(teamId: string, configId: string, ref: string): string;
/** A template's headers with each reference in the team's namespace. */
export declare function namespacedHeaders(teamId: string, configId: string, headers: Record<string, string>): {
    [k: string]: string;
};
/** Where a version sends its credentials: its origin and the headers that carry one, in order. */
export declare function bindingOf(server: McpServer): Binding;
export declare class TeamMcp {
    private file;
    private warn;
    private manager?;
    private credentials?;
    private servers;
    private readonly scopes;
    private bindings?;
    /** Only the unfiltered account inventory is evidence that a bound connector was removed. */
    private installed?;
    private registered;
    /** Mount only in one session's team scope (src/session-team.ts); never delegate to the profile-wide MCP manager. */
    attachSession(teamId: string, register: SessionMcpRegister, status?: (name: string) => unknown): () => void;
    private operations;
    constructor(file: string, warn: (message: string) => void);
    /**
     * DSH's MCP manager and credential store arrived (or left, with `undefined`): what is installed registers again. A
     * failure is warned, never thrown: nothing awaits it.
     */
    attach(manager: McpManager | undefined, credentials: Credentials | undefined): Promise<void>;
    /**
     * The MCP servers on this computer, each with its state: those configured in DSH's own MCP settings, the member's
     * own, then those installed here from a team, which name their team. A server another plugin registers is not
     * among them. Nothing is read while DSH has no MCP manager.
     */
    local(): PanelLocalMcp[];
    /** Revoke from the effective snapshot immediately; only the separate account inventory may authorize credential deletion. */
    apply(snapshot: Snapshot | undefined, inventory: Snapshot | undefined): Promise<void>;
    private background;
    /** One server's state here, or undefined when it is not installed on this computer. */
    state(teamId: string, configId: string): Promise<McpState | undefined>;
    /**
     * Stores (or, with an empty value, deletes) one credential of an installed server in DSH's store, bound to where
     * this version sends it. The value goes nowhere else and is never returned.
     */
    setCredential(teamId: string, configId: string, ref: string, value: string): Promise<void>;
    /** The member accepts where a held version sends the credentials. */
    confirm(teamId: string, configId: string): Promise<void>;
    private queue;
    private reconcile;
    private load;
    private bind;
    private save;
}
export {};
//# sourceMappingURL=team-mcp.d.ts.map