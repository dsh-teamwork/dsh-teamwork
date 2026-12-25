// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { PanelState } from '../../src/panel.js';
import { HomeCollaboration, LoopWorkspace, loopTiers, type LoopView } from '../../src/web/LoopWorkspace.js';
import { api } from '../../src/web/api.js';
import { Agent } from '../../src/web/common.js';
import { Words, words } from '../../src/web/messages.js';
import type { Summary } from '../../src/web/Loops.js';

vi.mock('../../src/web/api.js', () => ({ api: { team: vi.fn(), artifacts: vi.fn() } }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const me = { id: 'me', name: 'Ada', handle: 'ada', image: null };
const kim = { id: 'kim', name: 'Kim', handle: 'kim', image: null };
const summary: Summary = { id: 'l1', audience: 'members', kind: 'ask', title: 'Check the proposal', state: 'pending', owner: kim, role: 'responder', myState: 'pending', progress: { replied: 0, total: 1 }, updatedAt: '2026-12-08T10:00:00Z', snoozedUntil: null, dueAt: null };
const state = { server: 'https://example.com', authRevision: 1, teams: [{ id: 'a', role: 'admin' }] } as PanelState;
let detail: Record<string, unknown>;
let root: ReturnType<typeof createRoot>;
const notify = vi.fn(), start = vi.fn(), visit = vi.fn();
let role: 'admin' | 'member';
beforeEach(() => {
  vi.clearAllMocks(); role = 'admin';
  detail = { ...summary, assist: false, digest: null, unreadable: [], participants: [{ person: kim, role: 'owner', state: 'pending' }, { person: me, role: 'responder', state: 'pending' }], events: [{ id: 'e1', type: 'opened', by: kim, body: 'Please check the proposal.', to: null, actor: 'person', createdAt: summary.updatedAt, computer: '', sessionId: '' }] };
  vi.mocked(api.team).mockImplementation(async (method, path) => {
    if (path === 'teams/a/artifacts/report') return { title: 'Quarterly review' };
    if (path === 'teams/a') return { members: [me, kim].map(p => ({ ...p, userId: p.id })) };
    if (path === 'teams/a/loops' && method === 'GET') return { loops: [summary], assist: false, counts: { waiting: 101, mine: 0, done: 0 } };
    if (path === 'teams/a/loop-drafts') return { drafts: [] };
    if (path === 'teams/a/loops/l1') return detail;
    if (method === 'POST') return { ...detail, id: 'l1' };
    throw new Error(`Unexpected ${method} ${path}`);
  });
});
afterEach(() => { act(() => root?.unmount()); document.body.innerHTML = ''; vi.restoreAllMocks(); });
async function mount(initialView?: LoopView) {
  const header = document.createElement('header'); header.id = 'loop-actions'; document.body.append(header);
  const container = document.createElement('div'); document.body.append(container); root = createRoot(container);
  await act(async () => root.render(<Words.Provider value={words('en')}><Agent.Provider value={{ start, session: () => undefined }}><LoopWorkspace titles={new Map([['doc', 'Operations guide']])} visit={visit} initialView={initialView} actionsTarget={header} state={{ ...state, teams: [{ ...state.teams[0], role }] }} team="a" me="me" notify={notify} /></Agent.Provider></Words.Provider>));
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
test('header search filters waiting, mine and archived loops independently of the member rail', async () => {
  await mount();
  const field = document.querySelector<HTMLInputElement>('#loop-actions .twui-header-search input')!;
  await input('Search loops', 'missing');
  expect(document.body.textContent).not.toContain(summary.title);
  expect(document.body.textContent).toContain('Nothing matches');
  await input('Search loops', ' PROPOSAL ');
  expect(document.body.textContent).toContain(summary.title);
  await click('Opened by me0');
  await input('Search loops', 'kim');
  expect(document.body.textContent).toContain(summary.title);
  await click('Archived');
  await input('Search archived items', 'missing');
  expect(document.body.textContent).not.toContain(summary.title);
  await act(async () => { field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
  expect(field.value).toBe('');
  expect(document.body.textContent).toContain(summary.title);
});

test('search finds older items past the first 100 and filters drafts by body', async () => {
  const original = vi.mocked(api.team).getMockImplementation()!;
  vi.mocked(api.team).mockImplementation(async (method, path, options) => {
    if (path === 'teams/a/loops') return { counts: { waiting: 101 }, loops: options?.query?.offset === '100'
      ? [{ ...summary, title: 'Old invoice' }] : Array.from({ length: 100 }, (_, i) => ({ ...summary, id: `first-${i}` })) };
    if (path === 'teams/a/loop-drafts') return { drafts: [{ id: 'draft', title: 'Billing', body: 'Attach invoice', updatedAt: summary.updatedAt }] };
    return original(method, path, options);
  });
  await mount();
  await input('Search loops', 'Invoice');
  expect(document.body.textContent).toContain('Old invoice');
  expect(document.body.textContent).toContain('Billing');
  expect(document.body.textContent).not.toContain(summary.title);
});

test('uses full tab counts including zero and shows the searchable people rail', async () => {
  await mount();
  expect(document.querySelector('#loop-actions button')?.textContent).toBe('New loop');
  expect(document.querySelector('.twlp button')?.textContent).not.toBe('New loop');
  expect([...document.querySelectorAll('[role=tab]')].map(x => x.textContent)).toEqual(['Waiting for me101', 'Opened by me0', 'Closed0', 'Archived']);
  expect(document.querySelector('[role=tab][data-align-end]')?.textContent).toBe('Archived');
  await input('Find by name or @handle', '@kim');
  expect(document.querySelector('[aria-label="Start a loop with Kim"]')).toBeTruthy();
  await click('Opened by me0');
  expect(api.team).toHaveBeenCalledWith('GET', 'teams/a/loops', { query: { box: 'mine' } });
});
test('uses compact tables for drafts and all loop tabs, with one contextual menu per actionable row', async () => {
  const original = vi.mocked(api.team).getMockImplementation()!;
  vi.mocked(api.team).mockImplementation(async (...args) => args[1] === 'teams/a/loop-drafts'
    ? { drafts: [{ id: 'draft1', title: 'Outline', body: 'First pass', actor: 'agent', updatedAt: summary.updatedAt }] }
    : original(...args));
  await mount();
  const tables = () => [...document.querySelectorAll('.twlp-main table')];
  expect(tables()).toHaveLength(2);
  expect(tables()[0]?.textContent).toContain('Drafted by your agent');
  expect(tables()[0]?.querySelector('button')?.textContent).toContain('First pass');
  expect(tables()[1]?.querySelectorAll('[aria-haspopup="menu"]')).toHaveLength(1);
  await click('More');
  expect(document.querySelector('[role="menu"]')?.textContent).toContain('In an hour');
  expect(document.querySelector('[role="menu"]')?.textContent).toContain('Archive');
  for (const tab of ['Opened by me0', 'Closed0', 'Archived']) {
    await click(tab);
    expect(tables()).toHaveLength(1);
    expect(tables()[0]?.querySelector('tbody button')?.textContent).toContain(summary.title);
    expect(tables()[0]?.querySelector('time')?.dateTime).toBe(summary.updatedAt);
  }
  await click('More');
  expect(document.querySelector('[role="menu"]')?.textContent).toContain('Restore');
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
  role = 'member'; await mount(); expect([...document.querySelectorAll('[role=tab]')].map(tab => tab.textContent)).toEqual(['Waiting for me101', 'Opened by me0', 'Closed0', 'Archived']);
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
  await input('Reply', 'My reply draft'); await click('Decline'); await input('Decline', 'Cannot take this on'); await click('Reply');
  expect(document.querySelector<HTMLTextAreaElement>('textarea')?.value).toBe('My reply draft');
  const original = vi.mocked(api.team).getMockImplementation()!;
  vi.mocked(api.team).mockImplementation(async (...args) => { if (args[0] === 'POST') throw new Error('Unavailable'); return original(...args); });
  await click('Review reply'); await click('Confirm reply');
  expect(document.querySelector<HTMLTextAreaElement>('textarea')?.value).toBe('My reply draft'); expect(notify).toHaveBeenCalled();
});
test('recipient chip opens a searchable avatar picker, closes with Done and restores focus', async () => {
  await mount(); await click('New loop');
  expect(document.querySelector('[role=dialog]')).toBeNull();
  await click('To: Who is this for?');
  const popup = document.querySelector('[role=dialog]')!;
  expect(popup.closest('.twlp-recipient-layer')).toBeTruthy();
  expect(popup.closest('.twlp-editor')).toBeNull();
  expect(document.activeElement).toBe(popup.querySelector('input[type=search]'));
  await input('Find by name or @handle', '@kim');
  const selected = popup.querySelectorAll<HTMLInputElement>('input[type=checkbox]')[1];
  expect(selected.closest('label')?.querySelector('svg')).toBeTruthy();
  await act(async () => selected.click()); await click('Done');
  const chip = document.querySelector<HTMLButtonElement>('[aria-label="To: Kim"]')!;
  expect(chip).toBeTruthy(); expect(chip.querySelectorAll('svg')).toHaveLength(2);
  expect(document.querySelector('[role=dialog]')).toBeNull(); expect(document.activeElement).toBe(chip);
  expect(api.team).not.toHaveBeenCalledWith('POST', expect.anything(), expect.anything());
  await click('To: Kim');
  await act(async () => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  expect(document.querySelector('[role=dialog]')).toBeNull(); expect(document.activeElement).toBe(chip);
});

test('recipient picker supports everyone, no matches and outside dismissal without changing the body', async () => {
  await mount(); await click('New loop'); await input('Describe your request', 'Keep this request.');
  await click('To: Who is this for?'); await input('Find by name or @handle', 'nobody');
  expect(document.querySelector('[role=dialog]')?.textContent).toContain('No teammate matches that name.');
  await act(async () => document.querySelector<HTMLInputElement>('[role=dialog] input[type=checkbox]')!.click());
  await click('Done'); expect(document.querySelector('[aria-label="To: Ask the whole team"]')).toBeTruthy();
  await click('To: Ask the whole team');
  await act(async () => document.body.dispatchEvent(new Event('pointerdown', { bubbles: true })));
  expect(document.querySelector('[role=dialog]')).toBeNull();
  expect(document.querySelector<HTMLTextAreaElement>('textarea')?.value).toBe('Keep this request.');
});

test('new loop stays unsent until its preview is explicitly confirmed', async () => {
  await mount(); await click('New loop'); await input('Describe your request', 'Please review this.');
  await click('To: Who is this for?');
  const checkbox = [...document.querySelectorAll<HTMLInputElement>('[role=dialog] input[type=checkbox]')][1];
  await act(async () => checkbox.click()); await click('Done'); await click('Edit request details'); await click('Preview sending');
  expect(api.team).not.toHaveBeenCalledWith('POST', 'teams/a/loops', expect.anything());
  await click('Confirm and send');
  expect(api.team).toHaveBeenCalledWith('POST', 'teams/a/loops', { body: { kind: 'ask', title: 'Please review this.', body: 'Please review this.', to: ['kim'], everyone: false, dueAt: null, refs: [] } });
});

/** Opens a home row by its title, which follows its owner's avatar. */
async function openRow(title: string) {
  const button = [...document.querySelectorAll<HTMLButtonElement>('.twlp-home-title')].find(b => b.textContent?.includes(title));
  expect(button, title).toBeTruthy(); await act(async () => button!.click());
}
async function mountHome(onOpen = vi.fn(), start: (prompt?: string) => void = vi.fn()) {
  const container = document.createElement('div'); document.body.append(container); root = createRoot(container);
  await act(async () => root.render(<Words.Provider value={words('en')}><HomeCollaboration team="a" server="https://teamwork.example" onOpen={onOpen} start={start} /></Words.Provider>));
  return onOpen;
}
test('home reads only personal mine, waiting and draft routes, including for an ordinary member', async () => {
  role = 'member'; const onOpen = await mountHome();
  expect(api.team).toHaveBeenCalledWith('GET', 'teams/a/loops', { query: { box: 'mine' } });
  expect(api.team).toHaveBeenCalledWith('GET', 'teams/a/loops', { query: { box: 'waiting' } });
  expect(api.team).toHaveBeenCalledWith('GET', 'teams/a/loop-drafts');
  expect(api.team).not.toHaveBeenCalledWith('GET', 'teams/a/loops', { query: { box: 'all' } });
  expect(document.querySelectorAll('table')).toHaveLength(1);
  expect(document.querySelectorAll('tbody tr')).toHaveLength(1);
  expect(document.querySelector('tbody tr')?.textContent).toContain('My loops');
  expect(document.querySelector('tbody tr')?.textContent).toContain('Loops to finish');
  await openRow('Check the proposal'); expect(onOpen).toHaveBeenCalledWith({ kind: 'loop', id: 'l1' });
});
test('home merges reply drafts into their request row and opens the private draft directly', async () => {
  const original = vi.mocked(api.team).getMockImplementation()!;
  vi.mocked(api.team).mockImplementation(async (...args) => args[1] === 'teams/a/loop-drafts' ? { drafts: [{ id: 'reply1', loop: summary, title: '', actor: 'agent', updatedAt: summary.updatedAt }] } : original(...args));
  const onOpen = await mountHome();
  expect(document.querySelectorAll('tbody tr')).toHaveLength(1);
  expect(document.querySelector('tbody tr')?.textContent).toContain('Drafted by your agent');
  await openRow('Check the proposal'); expect(onOpen).toHaveBeenCalledWith({ kind: 'draft', id: 'reply1' });
});
test('home uses the web ordering and a combined ten-row limit without separate counters', async () => {
  vi.mocked(api.team).mockImplementation(async (_method, path, options) => {
    if (path.endsWith('/loop-drafts')) return { drafts: [{ id: 'd1', title: 'Unsent opening', loop: null, actor: 'person', updatedAt: summary.updatedAt }] };
    const box = options?.query?.box;
    return { loops: Array.from({ length: 8 }, (_, i) => ({ ...summary, id: `${box}-${i}`, title: `${box} ${i}`, updatedAt: new Date(Date.parse(summary.updatedAt) + i * 1000).toISOString() })) };
  });
  await mountHome(); const rows = [...document.querySelectorAll('tbody tr')];
  expect(rows).toHaveLength(10);
  expect(rows[0].textContent).toContain('Unsent opening');
  expect(rows[1].textContent).toContain('waiting 7');
  expect(rows[9].textContent).toContain('mine 7');
  expect(document.querySelector('nav')).toBeNull();
});
test('home keeps successful rows on a partial read failure and refreshes drafts on focus', async () => {
  const original = vi.mocked(api.team).getMockImplementation()!;
  let failWaiting = true;
  vi.mocked(api.team).mockImplementation(async (...args) => {
    if (args[2]?.query?.box === 'waiting' && failWaiting) throw new Error('Unavailable');
    return original(...args);
  });
  await mountHome();
  expect(document.querySelector('[role=alert]')).toBeTruthy();
  expect(document.querySelector('tbody')?.textContent).toContain('Check the proposal');
  expect(document.body.textContent).not.toContain('No open loops right now.');
  failWaiting = false;
  await act(async () => window.dispatchEvent(new Event('focus')));
  expect(document.querySelector('[role=alert]')).toBeNull();
  expect(vi.mocked(api.team).mock.calls.filter(c => c[1].endsWith('/loop-drafts'))).toHaveLength(2);
});
test('workspace opens a request selected from home directly instead of falling back to the list', async () => {
  await mount({ kind: 'loop', id: 'l1' });
  expect(api.team).toHaveBeenCalledWith('GET', 'teams/a/loops/l1');
  expect(document.body.textContent).toContain('Replies and progress');
  expect(document.querySelector('[role=tab]')).toBeNull();
});

function emptyHome() {
  vi.mocked(api.team).mockImplementation(async (_method, path) => path.endsWith('/loop-drafts') ? { drafts: [] } : { loops: [] });
}
test('empty home hides the table and offers three prompts in a new session without starting automatically', async () => {
  emptyHome(); const start = vi.fn(); await mountHome(vi.fn(), start);
  expect(document.querySelector('table')).toBeNull(); expect(start).not.toHaveBeenCalled();
  expect(document.querySelectorAll('.twlp-home-shortcut')).toHaveLength(3);
  const first = document.querySelector<HTMLButtonElement>('.twlp-home-shortcut')!;
  expect(first.textContent).toContain('Team updates');
  await act(async () => first.click());
  expect(start).toHaveBeenCalledWith(expect.stringContaining("Summarize progress, decisions and blockers from the past 7 days"));
  expect(document.body.textContent).not.toContain('Nothing is sent until you confirm');
  expect(document.body.textContent).not.toContain('New session');
});
test('home offers no session shortcuts when a request failed', async () => {
  const original = vi.mocked(api.team).getMockImplementation()!;
  vi.mocked(api.team).mockImplementation(async (...args) => { if (args[2]?.query?.box === 'waiting') throw new Error('Unavailable'); return original(...args); });
  const start = vi.fn(); await mountHome(vi.fn(), start);
  expect(document.querySelector('[role=alert]')).toBeTruthy(); expect(document.querySelector('table')).toBeTruthy();
  expect(document.querySelector('.twlp-home-shortcuts')).toBeNull();
  expect(start).not.toHaveBeenCalled();
});


test('opens quoted versions and reply references inside the team, never via the console', async () => {
  const subject = { type: 'document', id: 'doc', version: 2, quote: 'Decide by Friday' };
  detail.subject = subject;
  const events = detail.events as Record<string, unknown>[];
  events.push({ ...events[0], id: 'e2', type: 'replied', refs: ['artifact:report', 'document:restricted'] });
  await mount({ kind: 'loop', id: 'l1' });
  const cards = [...document.querySelectorAll<HTMLButtonElement>('.twlp-reference')];
  expect(cards).toHaveLength(3);
  expect(cards[0].textContent).toContain('Operations guide');
  expect(cards[0].textContent).toContain('Version 2');
  expect(cards[0].textContent).toContain(subject.quote);
  expect(cards[1].textContent).toContain('Quarterly review');
  expect(cards[2].disabled).toBe(true);
  expect(cards[2].textContent).not.toContain('restricted');
  cards.forEach(card => card.click());
  expect(visit.mock.calls).toEqual([[subject], [{ type: 'artifact', id: 'report' }]]);
});

const quoted = { type: 'document' as const, id: 'doc', version: 2, quote: 'Decide by Friday', anchor: '{"offset":4}' };

test('one picker adds links without replacing the selected passage through review and send', async () => {
  vi.mocked(api.artifacts).mockImplementation(async (_, list) => ({ artifacts: list === 'mine' ? [] : [{ id: 'report', title: 'Quarterly review', owner: me, kind: 'html', sharing: 'team', updatedAt: summary.updatedAt, currentVersion: 1, via: 'team' as const }], counts: { mine: 0, shared: 1 }, next: null }));
  await mount({ kind: 'new', subject: quoted, to: 'kim' });
  await click('Add reference');
  expect(document.querySelector('.twlp-picker')?.textContent).not.toContain('Operations guide');
  await click('Quarterly review');
  expect(document.querySelectorAll('.twlp-reference')).toHaveLength(2);
  await input('Describe your request', 'Check the plan');
  await click('Edit request details'); await click('Preview sending'); await click('Confirm and send');
  expect(api.team).toHaveBeenCalledWith('POST', 'teams/a/loops', { body: expect.objectContaining({ subject: quoted, refs: ['artifact:report'] }) });
});

test('removing a mirrored draft source removes both copies without dropping other links', async () => {
  const draft = { id: 'draft', title: 'Review', kind: 'ask', body: 'Check', to: [kim], subject: quoted, refs: ['document:doc', 'artifact:report'], unreadable: [], updatedAt: summary.updatedAt };
  const original = vi.mocked(api.team).getMockImplementation()!;
  vi.mocked(api.team).mockImplementation(async (...args) => {
    if (args[1] === 'teams/a/loop-drafts') return { drafts: [draft] };
    if (args[0] === 'PUT') return draft;
    return original(...args);
  });
  await mount({ kind: 'draft', id: 'draft' });
  expect(document.querySelectorAll('.twlp-reference')).toHaveLength(2);
  await click('Remove');
  expect(document.body.textContent).not.toContain(quoted.quote);
  await click('Preview sending'); await click('Confirm and send');
  const update = vi.mocked(api.team).mock.calls.find(([method]) => method === 'PUT')?.[2]?.body;
  expect(update).toMatchObject({ refs: ['artifact:report'] });
  expect(update).not.toHaveProperty('subject');
});
