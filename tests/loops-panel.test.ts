import { expect, test, vi } from 'vitest';
import { dueLabel, later, loopQuestion } from '../src/web/Loops.js';
import { openTeamDraft } from '../src/web/host.js';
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


test('a local request carries only its reference and localized editable task', () => {
  const loop = { title: 'Refunds', id: 'l1' };
  for (const locale of ['zh-CN', 'en'] as const) {
    const t = words(locale);
    expect(loopQuestion(t, loop, 'ask')).toBe('Refunds (loop:l1)\n\n' + t('questions.askPrompt'));
    expect(loopQuestion(t, loop)).toBe('Refunds (loop:l1)\n\n');
  }
});

test('a team draft only opens the matching local workspace and preserves existing text', () => {
  const startSession = vi.fn();
  const items = [{ workspaceId: 'other', path: '/other' }, { workspaceId: 'right', path: '/team' }];
  const dsh = { workspaces: { list: { getSnapshot: () => ({ items }) } }, uiWorkspace: { startSession } } as unknown as Parameters<typeof openTeamDraft>[0];
  expect(openTeamDraft(dsh, undefined, 'private')).toBe(false);
  expect(openTeamDraft(dsh, '/missing', 'private')).toBe(false);
  expect(startSession).not.toHaveBeenCalled();
  expect(openTeamDraft(dsh, '/team', 'private')).toBe(true);
  expect(startSession).toHaveBeenCalledWith('right', { prompt: 'private', whenDraftExists: 'append' });
});
