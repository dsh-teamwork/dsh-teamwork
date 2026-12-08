import type { Snapshot, TeamConfig } from './client.js';
import type { McpState } from './panel.js';
export type McpServer = Extract<TeamConfig, {
    kind: 'mcp';
}>;
/** What the plugin uses of DSH's MCP manager (`@deepseek-ai/dsh-mcp-manager`). */
export interface McpManager {
    register(name: string, entry: {
        transport: 'streamable-http';
        url: string;
        headers: Record<string, string>;
    }): () => void;
    list(): Array<{
        name: string;
        status?: unknown;
    }>;
}
/** What the plugin uses of DSH's credential store (`@deepseek-ai/dsh-credentials`). */
export interface Credentials {
    describe(ref: string): Promise<{
        configured: boolean;
    }>;
    set(ref: string, value: string): Promise<void>;
    unset(ref: string): Promise<void>;
}
/** Where a server's credentials were entered for: its origin and the names of the headers that carry them. */
interface Binding {
    origin: string;
    headers: string[];
}
export declare const mcpBindingsFile: (cachePath: string) => string;
/**
 * The name a team's reference has in DSH's credential store and in OpenCode's environment: `TEAMWORK_<TEAM>_MCP_<REF>`,
 * the team id as the CLI writes it. `MCP_` keeps every reference apart from the team's gateway key, `TEAMWORK_<TEAM>_KEY`,
 * which a server's template could otherwise name and receive.
 */
export declare function credentialName(teamId: string, ref: string): string;
/** A template's headers with each reference in the team's namespace. */
export declare function namespacedHeaders(teamId: string, headers: Record<string, string>): {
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
    /** Registrations by key (`<team>/<config>`), with the version each registered. */
    private registered;
    private bindings?;
    /** Whether a configuration has been applied: until then nothing is known to be uninstalled. */
    private synced;
    private operations;
    constructor(file: string, warn: (message: string) => void);
    /** DSH's MCP manager and credential store arrived (or left, with `undefined`): what is installed registers again. */
    attach(manager: McpManager | undefined, credentials: Credentials | undefined): Promise<void>;
    /** Brings this computer to the servers `snapshot` holds. */
    apply(snapshot: Snapshot | undefined): Promise<void>;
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