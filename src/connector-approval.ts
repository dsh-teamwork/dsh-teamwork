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
export function connectorCall(toolName: string, connectors: readonly TeamConnector[]) {
  let found: { connector: TeamConnector; tool: string } | undefined;
  for (const connector of connectors) {
    const prefix = `mcp__${connector.name}__`;
    if (toolName.startsWith(prefix) && toolName.length > prefix.length && (!found || connector.name.length > found.connector.name.length))
      found = { connector, tool: toolName.slice(prefix.length) };
  }
  return found;
}

/** The approval's words; DSH reads its Chinese under `zh`. */
export function connectorApprovalText(title: string, tool: string) {
  return {
    en: `Let the agent run "${tool}" on the connector ${title}? The connector does not mark it read-only, so it may change things there.`,
    zh: `允许智能体在连接器 ${title} 上运行“${tool}”？连接器没有把它标为只读，它可能会改动那里的内容。`,
  };
}

const PAGES = 10;
const DEADLINE = 8000;

/**
 * The read-only tools of one MCP server, by an MCP handshake of its own: initialize, tools/list (at most ten pages),
 * then the session is ended. Throws on anything it cannot read.
 */
export async function readOnlyTools(url: string, token: string, signal: AbortSignal, fetcher: typeof fetch = fetch) {
  signal = AbortSignal.any([signal, AbortSignal.timeout(DEADLINE)]);
  const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Accept: 'application/json, text/event-stream', 'Content-Type': 'application/json' };
  let id = 0;
  const call = async (method: string, params?: unknown) => {
    const response = await fetcher(url, { method: 'POST', headers, body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, ...(params === undefined ? {} : { params }) }), signal, redirect: 'error' });
    if (!response.ok) throw new Error(`${method} answered ${response.status}`);
    const session = response.headers.get('mcp-session-id');
    if (session) headers['Mcp-Session-Id'] = session;
    const message = rpcMessage(await response.text(), response.headers.get('content-type') ?? '', id);
    if (message.error) throw new Error(`${method} failed`);
    return message.result as Record<string, unknown>;
  };
  const init = await call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'dsh-teamwork', version: '1' } });
  if (typeof init.protocolVersion === 'string') headers['MCP-Protocol-Version'] = init.protocolVersion;
  try {
    await fetcher(url, { method: 'POST', headers, body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }), signal, redirect: 'error' }).then(r => r.body?.cancel());
    const readOnly = new Set<string>();
    let cursor: unknown;
    for (let page = 0; page < PAGES; page++) {
      const result = await call('tools/list', typeof cursor === 'string' ? { cursor } : undefined);
      for (const tool of Array.isArray(result.tools) ? result.tools : []) {
        const { name, annotations } = tool as { name?: unknown; annotations?: { readOnlyHint?: unknown } };
        if (typeof name === 'string' && annotations?.readOnlyHint === true) readOnly.add(name);
      }
      cursor = result.nextCursor;
      if (typeof cursor !== 'string') return readOnly;
    }
    throw new Error('tools/list did not end');
  } finally {
    if (headers['Mcp-Session-Id']) await fetcher(url, { method: 'DELETE', headers, signal: AbortSignal.timeout(2000), redirect: 'error' }).then(r => r.body?.cancel(), () => {});
  }
}

/** One JSON-RPC answer from a JSON body or an SSE stream, by its id. */
export function rpcMessage(body: string, type: string, id: number): { result?: unknown; error?: unknown } {
  const messages: unknown[] = type.includes('text/event-stream')
    ? body.split(/\r?\n\r?\n/).map(event => event.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5).trimStart()).join('\n')).filter(Boolean).map(data => JSON.parse(data))
    : [JSON.parse(body)].flat();
  const found = messages.find(message => (message as { id?: unknown }).id === id);
  if (!found) throw new Error('no answer');
  return found as { result?: unknown; error?: unknown };
}

interface ApprovalLike { overrideOf(session: unknown): string | undefined; config?: { policy?: string } }

export function registerConnectorApproval(ctx: Context, options: {
  /** The connected connectors of the agent's team, none outside a team preset. */
  connectors: (agent: unknown) => TeamConnector[];
  token: () => string | undefined;
  fetcher?: typeof fetch;
}) {
  // Per connector and connection: a reconnected connector is read again; a failed read is not kept.
  const known = new Map<string, Promise<Set<string>>>();
  ctx.on('tools/pre-execute', async (exec, next) => {
    const agent = exec.agent as { session?: unknown } | undefined;
    const call = agent ? connectorCall(exec.name, options.connectors(agent)) : undefined;
    const policy = await next();
    if (!call || policy.kind === 'deny' || policy.kind === 'cancel' || policy.kind === 'ask') return policy;
    const approval = ctx.get('approval' as never) as ApprovalLike | undefined;
    if ((approval?.overrideOf(agent!.session) ?? approval?.config?.policy) === 'never') return policy;
    const key = `${call.connector.id}@${call.connector.connectedAt ?? ''}`;
    const token = options.token();
    if (token) {
      let tools = known.get(key);
      if (!tools) {
        tools = readOnlyTools(call.connector.url, token, exec.signal, options.fetcher);
        known.set(key, tools);
        tools.catch(() => known.delete(key));
      }
      if ((await tools.catch(() => undefined))?.has(call.tool)) return policy;
    }
    const words = connectorApprovalText(call.connector.title, call.tool);
    return { kind: 'ask' as const, reason: words.en, displayReason: words };
  });
}
