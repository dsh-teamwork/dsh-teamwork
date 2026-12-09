import { describe, expect, it } from 'vitest';
import { credentialsFor, parsePasted, withoutSecrets } from '../src/web/mcp-template.js';

describe('the panel\'s MCP template', () => {
  it('takes a literal secret out of a pasted server before anything is sent', () => {
    const read = parsePasted(JSON.stringify({ mcpServers: { 'My Tracker': { url: 'https://mcp.example.com/mcp', headers: { Authorization: 'Bearer sk-live-123', Accept: 'application/json', 'X-Api-Key': 'abc' } } } }));
    expect(read).toEqual({
      serverName: 'my-tracker', url: 'https://mcp.example.com/mcp', removed: 2,
      headers: { Authorization: 'Bearer ${credential:AUTHORIZATION}', Accept: 'application/json', 'X-Api-Key': '${credential:X_API_KEY}' },
    });
    expect(JSON.stringify(read)).not.toMatch(/sk-live-123|"abc"/);
    expect(credentialsFor(read!.headers).map(c => c.ref)).toEqual(['AUTHORIZATION', 'X_API_KEY']);
  });

  it('keeps a header that already names a credential, and refuses a local server', () => {
    expect(withoutSecrets({ Authorization: 'Bearer ${credential:TOKEN}' })).toEqual({ headers: { Authorization: 'Bearer ${credential:TOKEN}' }, removed: 0 });
    expect(parsePasted(JSON.stringify({ mcpServers: { local: { command: 'npx', args: ['server'] } } }))).toBeNull();
    expect(parsePasted('not json')).toBeNull();
  });
});
