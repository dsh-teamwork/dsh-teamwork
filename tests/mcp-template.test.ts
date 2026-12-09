import { describe, expect, it } from 'vitest';
import { credentialsFor, parsePasted, withoutSecrets } from '../src/web/mcp-template.js';

describe('the panel\'s MCP template', () => {
  it('takes a literal secret out of a pasted server before anything is sent', () => {
    const read = parsePasted(JSON.stringify({ mcpServers: { 'My Tracker': { url: 'https://mcp.example.com/mcp', headers: { Authorization: 'Bearer sk-live-123', Accept: 'application/json', 'X-Api-Key': 'abc' } } } }));
    expect(read).toEqual({
      serverName: 'my-tracker', url: 'https://mcp.example.com/mcp', removed: 2,
      headers: { Authorization: 'Bearer ${credential:AUTHORIZATION}', Accept: 'application/json', 'X-Api-Key': '${credential:X_API_KEY}' },
      // The sharer's own values, without the scheme the template keeps, for their own DSH's store alone.
      values: { AUTHORIZATION: 'sk-live-123', X_API_KEY: 'abc' },
    });
    // What the template is made of never holds them.
    expect(JSON.stringify({ headers: read!.headers, credentials: credentialsFor(read!.headers) })).not.toMatch(/sk-live-123|"abc"/);
    expect(credentialsFor(read!.headers)).toEqual([{ ref: 'AUTHORIZATION', label: 'Authorization' }, { ref: 'X_API_KEY', label: 'X-Api-Key' }]);
  });

  it('keeps a header that already names a credential, and refuses a local server', () => {
    expect(withoutSecrets({ Authorization: 'Bearer ${credential:TOKEN}' })).toEqual({ headers: { Authorization: 'Bearer ${credential:TOKEN}' }, removed: 0, values: {} });
    expect(parsePasted(JSON.stringify({ mcpServers: { local: { command: 'npx', args: ['server'] } } }))).toBeNull();
    expect(parsePasted('not json')).toBeNull();
  });
});
