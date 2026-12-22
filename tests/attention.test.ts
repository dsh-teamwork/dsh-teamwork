import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/web/api.js', () => ({ api: { team: vi.fn() } }));
const { documentDots, navSignal, waitsOn, normalizeAttention, knowledgeUpdates } = await import('../src/web/attention.js');
const { words } = await import('../src/web/messages.js');
const t = words('en');

const none = { count: 0, through: null, seen: null };
const fresh = { artifactShares: none, knowledgeMentions: none, knowledgeEdits: none };
const actions = { loops: 0, proposals: 0, joinRequests: 0 };
const calm = { teamId: 't', actions, fresh, extensions: {} };
const news = { count: 3, through: '2026-12-01T00:00:00Z', seen: null };

describe('the panel’s attention', () => {
  it('keeps the sidebar and workspace usable with incomplete team notifications', () => {
    const empty = normalizeAttention({ teamId: 't' });
    expect(waitsOn(empty)).toBe(false);
    expect(navSignal(empty, 'artifacts', t)).toBeUndefined();
    const partial = normalizeAttention({ teamId: 't', actions: { proposals: 1 }, fresh: { knowledgeMentions: news } });
    expect(waitsOn(partial)).toBe(true);
    expect(knowledgeUpdates(partial.fresh)).toEqual([]);
    expect(navSignal(partial, 'knowledge', t)?.label).toBe('Proposals to review: 1 · New knowledge updates: 3');
  });
  it('keeps updates local and gives an action precedence without losing the update count', () => {
    const updates = { ...calm, fresh: { artifactShares: news, knowledgeMentions: news, knowledgeEdits: news } };
    expect(navSignal(updates, 'artifacts', t)?.level).toBe('info');
    expect(navSignal(updates, 'knowledge', t)?.level).toBe('info');
    expect(waitsOn(updates)).toBe(false);
    const mixed = { ...updates, actions: { ...actions, proposals: 1 } };
    expect(navSignal(mixed, 'knowledge', t)).toEqual({ level: 'action', label: 'Proposals to review: 1 · New knowledge updates: 6' });
    expect(waitsOn(mixed)).toBe(true);
  });
  it('leaves management to the web console, and is dark before the first read', () => {
    expect(waitsOn({ ...calm, actions: { ...actions, joinRequests: 3 }, extensions: { assistant: 1 } })).toBe(false);
    expect(waitsOn(undefined)).toBe(false);
    expect(navSignal(undefined, 'loops', t)).toBeUndefined();
    expect(waitsOn({ ...calm, actions: { ...actions, loops: 1 } })).toBe(true);
  });
});

describe('Knowledge’s document dots', () => {
  const proposal = (documentId: string, author: string, canDecide = true, state = 'pending') => ({ documentId, author: { id: author }, canDecide, state });
  const update = (documentId: string) => ({ documentId, spaceId: 'space', through: '2026-12-31T00:00:00Z' });

  it('marks a proposal the member decides, never their own or one they cannot decide', () => {
    const dots = documentDots('me', [proposal('a', 'other'), proposal('b', 'me'), proposal('c', 'other', false), proposal('d', 'other', true, 'accepted')]);
    expect([...dots]).toEqual([['a', 'action']]);
  });

  it('follows the latest unread documents, keeping an agent edit after a mention was read elsewhere', () => {
    const knowledgeMentions = { ...news, documents: [update('a'), update('b')] };
    const knowledgeEdits = { ...news, documents: [update('b')] };
    expect([...documentDots('me', [])]).toEqual([]);
    expect([...documentDots('me', [], { ...fresh, knowledgeMentions, knowledgeEdits })]).toEqual([['a', 'info'], ['b', 'info']]);
    expect([...documentDots('me', [], { ...fresh, knowledgeEdits })]).toEqual([['b', 'info']]);
  });

  it('retains a proposal before and after a mention is read', () => {
    for (const documents of [[], [update('a')]]) {
      expect(documentDots('me', [proposal('a', 'other')], { ...fresh, knowledgeMentions: { ...news, documents } }).get('a')).toBe('action');
    }
  });
});
