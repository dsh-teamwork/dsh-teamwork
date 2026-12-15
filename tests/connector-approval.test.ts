import { expect, test } from 'vitest';
import { connectorCall, readOnlyTools, registerConnectorApproval, rpcMessage } from '../src/connector-approval.js';
import type { TeamConnector } from '../src/client.js';

const github: TeamConnector = { id: 'c1', name: 'github', title: 'GitHub', owner: 'team', url: 'https://t.example/api/mcp/teams/a/connectors/c1', state: 'connected', connectedAt: '2026-12-15T00:00:00Z' };
const gh2: TeamConnector = { ...github, id: 'c2', name: 'github_2', title: 'GitHub (work)' };

test('a tool name is matched to its connector, the longest name first', () => {
  expect(connectorCall('mcp__github__merge_pull_request', [github, gh2])).toMatchObject({ connector: { id: 'c1' }, tool: 'merge_pull_request' });
  expect(connectorCall('mcp__github_2__get_me', [github, gh2])).toMatchObject({ connector: { id: 'c2' }, tool: 'get_me' });
  expect(connectorCall('mcp__notion__search', [github])).toBeUndefined();
  expect(connectorCall('bash', [github])).toBeUndefined();
});

test('an answer is read from JSON or from an event stream by its id', () => {
  expect(rpcMessage('{"jsonrpc":"2.0","id":2,"result":{"tools":[]}}', 'application/json', 2)).toEqual({ jsonrpc: '2.0', id: 2, result: { tools: [] } });
  const sse = 'event: message\ndata: {"jsonrpc":"2.0","method":"notifications/message"}\n\nevent: message\ndata: {"jsonrpc":"2.0","id":3,"result":{"ok":true}}\n\n';
  expect(rpcMessage(sse, 'text/event-stream', 3)).toMatchObject({ result: { ok: true } });
  expect(() => rpcMessage(sse, 'text/event-stream', 4)).toThrow();
});

/** A streamable-http MCP server: two pages of tools, one read-only on each, and a recorded log of what it was sent. */
function server(log: string[] = []) {
  const fetcher = (async (_url: string, init: RequestInit) => {
    const headers = init.headers as Record<string, string>;
    if (init.method === 'DELETE') { log.push(`DELETE ${headers['Mcp-Session-Id']}`); return new Response(null, { status: 204 }); }
    const message = JSON.parse(String(init.body));
    log.push(`${message.method} ${headers.Authorization}`);
    if (!('id' in message)) return new Response(null, { status: 202 });
    const answer = (result: unknown) => new Response(`data: ${JSON.stringify({ jsonrpc: '2.0', id: message.id, result })}\n\n`, { headers: { 'content-type': 'text/event-stream', 'mcp-session-id': 's1' } });
    if (message.method === 'initialize') return answer({ protocolVersion: '2025-06-18', capabilities: { tools: {} } });
    if (message.params?.cursor !== 'p2') return answer({ tools: [{ name: 'get_me', annotations: { readOnlyHint: true } }, { name: 'merge_pull_request' }], nextCursor: 'p2' });
    return answer({ tools: [{ name: 'list_issues', annotations: { readOnlyHint: true } }, { name: 'delete_file', annotations: { readOnlyHint: false, destructiveHint: true } }] });
  }) as unknown as typeof fetch;
  return { fetcher, log };
}

test('the read-only tools are read through the proxy with the plugin token, and the session is ended', async () => {
  const { fetcher, log } = server();
  expect([...await readOnlyTools(github.url, 'tok', new AbortController().signal, fetcher)].sort()).toEqual(['get_me', 'list_issues']);
  expect(log).toEqual(['initialize Bearer tok', 'notifications/initialized Bearer tok', 'tools/list Bearer tok', 'tools/list Bearer tok', 'DELETE s1']);
});

function gate(options: { policy?: string; connectors?: TeamConnector[]; fetcher?: typeof fetch; token?: string }) {
  let hook!: (exec: unknown, next: () => Promise<unknown>) => Promise<unknown>;
  const ctx = {
    on: (_: string, f: typeof hook) => { hook = f; return () => {}; },
    get: () => ({ overrideOf: () => options.policy, config: { policy: 'ask' } }),
  };
  registerConnectorApproval(ctx as never, { connectors: () => options.connectors ?? [github], token: () => options.token ?? 'tok', fetcher: options.fetcher ?? server().fetcher });
  return (name: string, decision: unknown = { kind: 'allow' }) => hook({ name, agent: { session: {} }, signal: new AbortController().signal }, async () => decision);
}

test('a connector tool waits for the member unless its server marks it read-only', async () => {
  const run = gate({});
  expect(await run('mcp__github__get_me')).toEqual({ kind: 'allow' });
  expect(await run('mcp__github__merge_pull_request')).toMatchObject({ kind: 'ask', displayReason: { zh: expect.stringContaining('GitHub') } });
  expect(await run('mcp__github__delete_file')).toMatchObject({ kind: 'ask' });
  expect(await run('bash')).toEqual({ kind: 'allow' });
  expect(await run('mcp__github__merge_pull_request', { kind: 'deny', reason: 'no' })).toEqual({ kind: 'deny', reason: 'no' });
});

test('a server that cannot be read is asked about, and read again next time', async () => {
  let calls = 0;
  const { fetcher: good } = server();
  const flaky = (async (url: string, init: RequestInit) => (++calls === 1 ? new Response('', { status: 502 }) : good(url, init))) as unknown as typeof fetch;
  const run = gate({ fetcher: flaky });
  expect(await run('mcp__github__get_me')).toMatchObject({ kind: 'ask' });
  expect(await run('mcp__github__get_me')).toEqual({ kind: 'allow' });
});

test('a session that never asks keeps its policy, and a connector of no team the agent works in is not ours', async () => {
  expect(await gate({ policy: 'never' })('mcp__github__merge_pull_request')).toEqual({ kind: 'allow' });
  expect(await gate({ connectors: [] })('mcp__github__merge_pull_request')).toEqual({ kind: 'allow' });
});
