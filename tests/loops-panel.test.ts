import { expect, test, vi } from 'vitest';
import { dueLabel, later, prepareLoopHandoff } from '../src/web/Loops.js';
import { api } from '../src/web/api.js';
import { words } from '../src/web/messages.js';

const t = words('en');

test('a due time reads in hours within a day, in days after, and as overdue once past', () => {
  const now = Date.parse('2026-12-08T12:00:00Z');
  expect(dueLabel(t, '2026-12-08T17:10:00Z', now)).toBe('Due in 5 h');
  expect(dueLabel(t, '2026-12-08T12:10:00Z', now)).toBe('Due in 1 h');
  expect(dueLabel(t, '2026-12-11T12:00:00Z', now)).toBe('Due in 3 d');
  expect(dueLabel(t, '2026-12-08T11:00:00Z', now)).toBe('Overdue');
});

test('a loop is put off for an hour, or until nine tomorrow in local time', () => {
  const now = new Date(2026, 11, 8, 22, 30);
  const { hour, tomorrow } = later(now);
  expect(hour.getTime() - now.getTime()).toBe(3600e3);
  expect([tomorrow.getDate(), tomorrow.getHours(), tomorrow.getMinutes()]).toEqual([9, 9, 0]);
});


test('a DSH handoff keeps the loop context and only includes current cited advice', async () => {
  const owner = { id: 'owner', name: 'A', handle: 'a', image: null };
  const detail = {
    id: 'l1', audience: 'members', kind: 'ask', state: 'pending', title: 'Refunds', owner, role: 'responder', myState: 'pending',
    progress: { replied: 0, total: 1 }, updatedAt: '', snoozedUntil: null, dueAt: null, assist: true,
    events: [{ id: 'opening', type: 'opened', by: owner, body: 'Is it 30 days?', refs: ['document:k1'] }],
  } as const;
  const loop = { ...detail, events: [...detail.events].map(e => ({ ...e, refs: [...e.refs] })) };
  const guidance = vi.spyOn(api, 'team').mockResolvedValueOnce({ basedOn: 'opening', action: { text: 'Confirm the window.', evidence: [{ eventId: 'opening', quote: 'Is it 30 days?' }] } }).mockRejectedValueOnce(new Error('offline'));
  try {
    const path = 'teams/t1/loops/l1';
    const draft = await prepareLoopHandoff(t, loop, path, 'https://example.test');
    expect(draft).toContain('loopId l1');
    expect(draft).toContain('document:k1');
    expect(draft).toContain('Confirm the window.');
    expect(draft).toContain(`${path}#loop-event-opening`);
    const fallback = await prepareLoopHandoff(t, loop, path, 'https://example.test');
    expect(fallback).toContain('Is it 30 days?');
    expect(fallback).not.toContain('Confirm the window.');
  } finally { guidance.mockRestore(); }
});
