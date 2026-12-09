import { describe, expect, it } from 'vitest';
import { credentialsFor, serverName, withoutSecrets } from '../src/web/mcp-template.js';

describe('the panel\'s MCP template', () => {
  it('takes a literal secret out of a local server\'s headers before anything is sent', () => {
    const read = withoutSecrets({ Authorization: 'Bearer sk-live-123', Accept: 'application/json', 'X-Api-Key': 'abc' });
    expect(read).toEqual({
      removed: 2,
      headers: { Authorization: 'Bearer ${credential:AUTHORIZATION}', Accept: 'application/json', 'X-Api-Key': '${credential:X_API_KEY}' },
      // The sharer's own values, without the scheme the template keeps, for their own DSH's store alone.
      values: { AUTHORIZATION: 'sk-live-123', X_API_KEY: 'abc' },
    });
    // What the template is made of never holds them.
    expect(JSON.stringify({ headers: read.headers, credentials: credentialsFor(read.headers) })).not.toMatch(/sk-live-123|"abc"/);
    expect(credentialsFor(read.headers)).toEqual([{ ref: 'AUTHORIZATION', label: 'Authorization' }, { ref: 'X_API_KEY', label: 'X-Api-Key' }]);
    expect(serverName('My Tracker')).toBe('my-tracker');
  });

  it('keeps a header that already names a credential', () => {
    expect(withoutSecrets({ Authorization: 'Bearer ${credential:TOKEN}' })).toEqual({ headers: { Authorization: 'Bearer ${credential:TOKEN}' }, removed: 0, values: {} });
  });
});
