import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/web/api.js', () => ({ api: { team: vi.fn() } }));
const { changedSince, documentDots, navSignals, waitsOn } = await import('../src/web/attention.js');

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

describe('Knowledge’s document dots', () => {
  const proposal = (documentId: string, author: string, canDecide = true, state = 'pending') => ({ documentId, author: { id: author }, canDecide, state });
  const mention = (id: string, updatedAt: string) => ({ id, updatedAt });

  it('marks a proposal the member decides, never their own or one they cannot decide', () => {
    const dots = documentDots('me', [proposal('a', 'other'), proposal('b', 'me'), proposal('c', 'other', false), proposal('d', 'other', true, 'accepted')], [], null, new Set());
    expect([...dots]).toEqual(['a']);
  });

  it('marks only mentions newer than the mark the page opened with, and none before it is read', () => {
    const mentions = [mention('old', '2026-12-01T00:00:00Z'), mention('new', '2026-12-09T00:00:00Z')];
    expect([...documentDots('me', [], mentions, '2026-12-05T00:00:00Z', new Set())]).toEqual(['new']);
    expect([...documentDots('me', [], mentions, null, new Set())]).toEqual(['old', 'new']);
    expect([...documentDots('me', [], mentions, undefined, new Set())]).toEqual([]);
  });

  it('drops a mention once the member opens it', () => {
    expect([...documentDots('me', [], [mention('new', '2026-12-09T00:00:00Z')], null, new Set(['new']))]).toEqual([]);
  });

  it('reads a later change as new and an equal one as seen', () => {
    expect(changedSince('2026-12-09T00:00:01Z', '2026-12-09T00:00:00Z')).toBe(true);
    expect(changedSince('2026-12-09T00:00:00Z', '2026-12-09T00:00:00Z')).toBe(false);
  });
});
