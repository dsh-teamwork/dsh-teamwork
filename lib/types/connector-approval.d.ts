/**
 * The member approves what an agent does through a team connector (premium docs/tech/connectors.md, "In DSH"). DSH
 * runs every MCP tool without asking: it drops a tool's annotations, so a server's `readOnlyHint` never reaches its
 * approval. The plugin reads them itself, with its own `tools/list` through the service's proxy, and asks before any
 * connector tool not marked read-only, where the session asks at all: under an approval policy of `never` (full
 * access, Auto) an ask would only refuse the call, so the policy stands. What the plugin cannot read, it asks about.
 */
import type { Context } from '@deepseek-ai/cordis';
import type { TeamConnector } from './client.js';
/** Which connector a DSH tool name belongs to, and the tool's own name on that server. */
export declare function connectorCall(toolName: string, connectors: readonly TeamConnector[]): {
    connector: TeamConnector;
    tool: string;
} | undefined;
/** The approval's words; DSH reads its Chinese under `zh`. */
export declare function connectorApprovalText(title: string, tool: string): {
    en: string;
    zh: string;
};
/**
 * The read-only tools of one MCP server, by an MCP handshake of its own: initialize, tools/list (at most ten pages),
 * then the session is ended. Throws on anything it cannot read.
 */
export declare function readOnlyTools(url: string, token: string, signal: AbortSignal, fetcher?: typeof fetch): Promise<Set<string>>;
/** One JSON-RPC answer from a JSON body or an SSE stream, by its id. */
export declare function rpcMessage(body: string, type: string, id: number): {
    result?: unknown;
    error?: unknown;
};
export declare function registerConnectorApproval(ctx: Context, options: {
    /** The connected connectors of the agent's team, none outside a team preset. */
    connectors: (agent: unknown) => TeamConnector[];
    token: () => string | undefined;
    fetcher?: typeof fetch;
}): void;
//# sourceMappingURL=connector-approval.d.ts.map