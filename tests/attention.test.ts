import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/web/api.js', () => ({ api: { team: vi.fn() } }));
const { documentDots, navSignal, waitsOn } = await import('../src/web/attention.js');
const { words } = await import('../src/web/messages.js');
const t = words('en');

const none = { count: 0, through: null, seen: null };
const fresh = { artifactShares: none, knowledgeMentions: none, knowledgeEdits: none };
const actions = { loops: 0, proposals: 0, joinRequests: 0 };
const calm = { teamId: 't', actions, fresh, extensions: {} };
const news = { count: 3, through: '2026-12-01T00:00:00Z', seen: null };

describe('the panel’s attention', () => {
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
  const mention = (id: string, mentionedAt: string) => ({ id, mentionedAt, updatedAt: '2026-12-31T00:00:00Z' });

  it('marks a proposal the member decides, never their own or one they cannot decide', () => {
    const dots = documentDots('me', [proposal('a', 'other'), proposal('b', 'me'), proposal('c', 'other', false), proposal('d', 'other', true, 'accepted')], [], null, new Set());
    expect([...dots]).toEqual([['a', 'action']]);
  });

  it('marks only mentions newer than the mark the page opened with, and none before it is read', () => {
    const mentions = [mention('old', '2026-12-01T00:00:00Z'), mention('new', '2026-12-09T00:00:00Z')];
    expect([...documentDots('me', [], mentions, '2026-12-05T00:00:00Z', new Set())]).toEqual([['new', 'info']]);
    expect([...documentDots('me', [], mentions, null, new Set())]).toEqual([['old', 'info'], ['new', 'info']]);
    expect([...documentDots('me', [], mentions, undefined, new Set())]).toEqual([]);
  });

  it('drops a mention once the member opens it', () => {
    expect([...documentDots('me', [], [mention('new', '2026-12-09T00:00:00Z')], null, new Set(['new']))]).toEqual([]);
  });

  it('retains a proposal after its mention was opened', () => {
    const mentions = [mention('a', '2026-12-09T00:00:00Z')];
    for (const opened of [new Set<string>(), new Set(['a'])]) {
      expect(documentDots('me', [proposal('a', 'other')], mentions, null, opened).get('a')).toBe('action');
    }
  });
});
