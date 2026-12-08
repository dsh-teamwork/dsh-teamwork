// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { PanelState } from '../../src/panel.js';
import { LoopWorkspace, loopTiers } from '../../src/web/LoopWorkspace.js';
import { api } from '../../src/web/api.js';
import { Agent } from '../../src/web/common.js';
import { Words, words } from '../../src/web/messages.js';
import type { Summary } from '../../src/web/Loops.js';

vi.mock('../../src/web/api.js', () => ({ api: { team: vi.fn() } }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const me = { id: 'me', name: 'Ada', handle: 'ada', image: null };
const kim = { id: 'kim', name: 'Kim', handle: 'kim', image: null };
const summary: Summary = { id: 'l1', audience: 'members', kind: 'ask', title: 'Check the proposal', state: 'pending', owner: kim, role: 'responder', myState: 'pending', progress: { replied: 0, total: 1 }, updatedAt: '2026-12-08T10:00:00Z', snoozedUntil: null, dueAt: null, brief: null };
const state = { server: 'https://example.com', authRevision: 1, teams: [{ id: 'a', role: 'admin' }] } as PanelState;
let detail: Record<string, unknown>;
let root: ReturnType<typeof createRoot>;
const notify = vi.fn(), start = vi.fn();
let role: 'admin' | 'member';
beforeEach(() => {
  vi.clearAllMocks(); role = 'admin';
  detail = { ...summary, assist: false, digest: null, unreadable: [], participants: [{ person: kim, role: 'owner', state: 'pending' }, { person: me, role: 'responder', state: 'pending' }], events: [{ id: 'e1', type: 'opened', by: kim, body: 'Please check the proposal.', to: null, actor: 'person', createdAt: summary.updatedAt, computer: '', sessionId: '' }] };
  vi.mocked(api.team).mockImplementation(async (method, path) => {
    if (path === 'teams/a') return { members: [me, kim].map(p => ({ ...p, userId: p.id })) };
    if (path === 'teams/a/loops' && method === 'GET') return { loops: [summary], assist: false, counts: { waiting: 101, mine: 0, done: 0, ...(role === 'admin' ? { all: 104 } : {}) } };
    if (path === 'teams/a/loop-drafts') return { drafts: [] };
    if (path === 'teams/a/loops/l1') return detail;
    if (method === 'POST') return { ...detail, id: 'l1' };
    throw new Error(`Unexpected ${method} ${path}`);
  });
});
afterEach(() => { act(() => root?.unmount()); document.body.innerHTML = ''; vi.restoreAllMocks(); });
async function mount() {
  const header = document.createElement('header'); header.id = 'loop-actions'; document.body.append(header);
  const container = document.createElement('div'); document.body.append(container); root = createRoot(container);
  await act(async () => root.render(<Words.Provider value={words('en')}><Agent.Provider value={{ start, session: () => undefined }}><LoopWorkspace actionsTarget={header} state={{ ...state, teams: [{ ...state.teams[0], role }] }} team="a" me="me" notify={notify} /></Agent.Provider></Words.Provider>));
}
async function click(text: string) {
  const button = [...document.querySelectorAll<HTMLButtonElement>('button')].find(b => b.textContent?.trim() === text || b.getAttribute('aria-label') === text);
  expect(button, text).toBeTruthy(); await act(async () => button!.click());
}
async function input(label: string, value: string) {
  const field = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[aria-label="${label}"]`)!;
  expect(field, label).toBeTruthy();
  await act(async () => { Object.getOwnPropertyDescriptor(field.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value')!.set!.call(field, value); field.dispatchEvent(new Event('input', { bubbles: true })); });
}
test('uses full tab counts including zero and shows the searchable people rail', async () => {
  await mount();
  expect(document.querySelector('#loop-actions button')?.textContent).toBe('New loop');
  expect(document.querySelector('.twlp button')?.textContent).not.toBe('New loop');
  expect([...document.querySelectorAll('[role=tab]')].map(x => x.textContent)).toEqual(['Waiting for me101', 'Opened by me0', 'Closed0', 'All in the team104']);
  await input('Find by name or @handle', '@kim');
  expect(document.querySelector('[aria-label="Start a loop with Kim"]')).toBeTruthy();
  await click('Opened by me0');
  expect(api.team).toHaveBeenCalledWith('GET', 'teams/a/loops', { query: { box: 'mine' } });
});
test('invitation puts its label above a full-width link and adjacent copy action', async () => {
  const original = vi.mocked(api.team).getMockImplementation()!;
  vi.mocked(api.team).mockImplementation(async (...args) => {
    if (args[1] === 'teams/a/invites') return args[0] === 'GET' ? [] : { id: 'i1', token: 'one-use-token', expiresAt: '2026-12-09T10:00:00Z' };
    return original(...args);
  });
  await mount(); await click('Invite a colleague'); await click('Create invitation link');
  const section = document.querySelector('.twlp-invite-link')!;
  const label = section.querySelector('label')!;
  const field = section.querySelector<HTMLInputElement>('input')!;
  expect(label.htmlFor).toBe(field.id);
  expect(label.contains(field)).toBe(false);
  expect(field.value).toBe('https://example.com/teams?invite=one-use-token');
  expect(field.parentElement?.className).toBe('twlp-invite-copy');
  expect(field.parentElement?.querySelector('button')?.textContent).toBe('Copy link');
  expect(section.querySelector('p')?.textContent).toContain('24');
});

test('never offers the admin-only tab to a member', async () => {
  role = 'member'; await mount(); expect(document.querySelectorAll('[role=tab]')).toHaveLength(3);
});
test('groups overdue and due-soon loops ahead of ordinary loops, with snoozed loops folded', () => {
  const now = Date.parse('2026-12-08T10:00:00Z');
  const soon = { ...summary, dueAt: new Date(now - 1000).toISOString() }, rest = { ...summary }, deferred = { ...summary, snoozedUntil: new Date(now + 3600e3).toISOString() };
  expect(loopTiers([rest, deferred, soon], now)).toEqual({ soon: [soon], rest: [rest], deferred: [deferred] });
});
test('opens the thread in place and requires review and explicit confirmation before replying', async () => {
  await mount(); await click('Check the proposal');
  expect(document.body.textContent).toContain('Replies and progress');
  await input('Reply', 'The proposal looks good.');
  await click('Review reply');
  expect(api.team).not.toHaveBeenCalledWith('POST', 'teams/a/loops/l1/reply', expect.anything());
  await click('Confirm reply');
  expect(api.team).toHaveBeenCalledWith('POST', 'teams/a/loops/l1/reply', { body: { body: 'The proposal looks good.' } });
});
test('keeps separate reply and decline buffers and preserves text on failure', async () => {
  await mount(); await click('Check the proposal');
  await input('Reply', 'My reply draft'); await click('Hand over or decline'); await click('Decline'); await input('Decline', 'Cannot take this on'); await click('Reply');
  expect(document.querySelector<HTMLTextAreaElement>('textarea')?.value).toBe('My reply draft');
  const original = vi.mocked(api.team).getMockImplementation()!;
  vi.mocked(api.team).mockImplementation(async (...args) => { if (args[0] === 'POST') throw new Error('Unavailable'); return original(...args); });
  await click('Review reply'); await click('Confirm reply');
  expect(document.querySelector<HTMLTextAreaElement>('textarea')?.value).toBe('My reply draft'); expect(notify).toHaveBeenCalled();
});
test('new loop stays unsent until its preview is explicitly confirmed', async () => {
  await mount(); await click('New loop'); await input('Describe your request', 'Please review this.');
  const checkbox = [...document.querySelectorAll<HTMLInputElement>('input[type=checkbox]')][1];
  await act(async () => checkbox.click()); await click('Preview request');
  expect(api.team).not.toHaveBeenCalledWith('POST', 'teams/a/loops', expect.anything());
  await click('Confirm and send');
  expect(api.team).toHaveBeenCalledWith('POST', 'teams/a/loops', { body: { kind: 'ask', title: 'Please review this.', body: 'Please review this.', to: ['kim'], everyone: false, dueAt: null } });
});
