import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/web/api.js', () => ({ api: { team: vi.fn() } }));
const { navSignals, waitsOn } = await import('../src/web/attention.js');

const none = { count: 0, through: null, seen: null };
const calm = { teamId: 't', loops: 0, proposals: 0, usage: 0, joinRequests: 0, overview: 0, artifacts: none, knowledge: none };

describe('the panel’s amber dots', () => {
  it('lights each entry where something waits or is new', () => {
    expect(navSignals({ ...calm, loops: 1 }).loops).toBe(true);
    expect(navSignals({ ...calm, artifacts: { count: 1, through: 'x', seen: null } }).artifacts).toBe(true);
    expect(navSignals({ ...calm, proposals: 1 }).knowledge).toBe(true);
    expect(navSignals({ ...calm, knowledge: { count: 2, through: 'x', seen: 'y' } }).knowledge).toBe(true);
    expect(navSignals({ ...calm, usage: 1 }).usage).toBe(true);
  });
  it('leaves management to the web console, and is dark before the first read', () => {
    expect(waitsOn({ ...calm, joinRequests: 3, overview: 2 })).toBe(false);
    expect(waitsOn(undefined)).toBe(false);
    expect(navSignals(undefined)).toEqual({ loops: false, artifacts: false, knowledge: false, usage: false });
    expect(waitsOn({ ...calm, loops: 1 })).toBe(true);
  });
});
