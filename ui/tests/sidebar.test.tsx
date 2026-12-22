// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, test, vi } from 'vitest';
import { SidebarSettings } from '../../src/web/SidebarSettings.js';
import { api } from '../../src/web/api.js';
import { Words, words } from '../../src/web/messages.js';
import type { PanelState } from '../../src/panel.js';
import { apply } from '../../src/web/index.js';
vi.mock('../../src/web/api.js', async original => ({ ...await original<typeof import('../../src/web/api.js')>(), api: { saveSidebar: vi.fn(), state: vi.fn() } }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: ReturnType<typeof createRoot>;
afterEach(() => { if (root) act(() => root.unmount()); document.body.innerHTML = ''; vi.resetAllMocks(); });
test('sidebar settings save custom name, team mode and surface save failures', async () => {
  root = createRoot(document.body.appendChild(document.createElement('div')));
  await act(async () => root.render(<Words.Provider value={words('zh-CN')}><SidebarSettings state={{} as PanelState} /></Words.Provider>));
  const button = (text: string) => [...document.querySelectorAll('button')].find(b => b.textContent === text)!;
  const editor = document.querySelector('.twui-navigation-editor')!;
  expect(editor.firstElementChild?.classList.contains('twui-navigation-preview')).toBe(true);
  expect(editor.lastElementChild?.classList.contains('twui-navigation-fields')).toBe(true);
  expect(document.querySelector('.twui-navigation-details-header')).toBeNull();
  expect(document.querySelector('.twui-navigation-mode[aria-pressed="true"]')?.textContent).toBe('统一显示一个导航入口');
  expect(document.querySelector('input[type="radio"], select')).toBeNull();
  expect(document.querySelector<HTMLInputElement>('input[type="file"]')?.hidden).toBe(true);
  await act(async () => document.querySelector<HTMLButtonElement>('#teamwork-navigation-name')!.click());
  await act(async () => [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(e => e.textContent === '自定义名称')!.click());
  expect(button('保存').disabled).toBe(true);
  const input = document.querySelector<HTMLInputElement>('input[aria-label="自定义名称"]')!;
  await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '团队工作台'); input.dispatchEvent(new Event('input', { bubbles: true })); });
  vi.mocked(api.saveSidebar).mockResolvedValue(undefined);
  await act(async () => button('保存').click());
  expect(api.saveSidebar).toHaveBeenCalledWith(expect.objectContaining({ name: 'custom', customName: '团队工作台' }));
  expect(document.querySelector('[role="status"]')?.textContent).toContain('刷新');
  expect(document.querySelector('.twui-navigation-preview-row')?.textContent).toContain('团队工作台');
  expect(button('保存').disabled).toBe(true);
  await act(async () => document.querySelectorAll<HTMLButtonElement>('.twui-navigation-mode')[1].click());
  expect(document.querySelector('[role="status"]')).toBeNull();
  expect(document.querySelector('.twui-navigation-details-header')).toBeNull();
  expect(document.querySelector('.twui-navigation-mode[aria-pressed="true"]')?.textContent).toBe('每个团队显示一个入口');
  expect(document.querySelector('.twui-navigation-mode[aria-pressed="true"]')?.getAttribute('aria-controls')).toBe('teamwork-navigation-details');
  vi.mocked(api.saveSidebar).mockRejectedValue(new Error('disk full'));
  await act(async () => button('保存').click());
  expect(api.saveSidebar).toHaveBeenLastCalledWith(expect.objectContaining({ mode: 'teams' }));
  expect(document.querySelector('[role="alert"]')?.textContent).toContain('无法保存');
});

test('custom upload rejects invalid files, previews a valid logo and restores the default', async () => {
  root = createRoot(document.body.appendChild(document.createElement('div')));
  await act(async () => root.render(<Words.Provider value={words('zh-CN')}><SidebarSettings state={{} as PanelState} /></Words.Provider>));
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
  const choose = async (file: File) => {
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });
    await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })));
  };
  const click = vi.spyOn(input, 'click');
  await act(async () => document.querySelector<HTMLButtonElement>('[aria-label="上传 Logo"]:not(input)')!.click());
  expect(click).toHaveBeenCalledTimes(1);
  await choose(new File(['bad'], 'bad.svg', { type: 'image/svg+xml' }));
  expect(document.querySelector('[role="alert"]')?.textContent).toContain('500 KB');
  const read = vi.spyOn(FileReader.prototype, 'readAsDataURL').mockImplementation(function(this: FileReader) {
    Object.defineProperty(this, 'result', { value: 'data:image/png;base64,aGVsbG8=' });
    this.dispatchEvent(new Event('load'));
  });
  await choose(new File(['hello'], 'logo.png', { type: 'image/png' }));
  expect(document.querySelector('[role="alert"]')).toBeNull();
  expect(document.querySelector('.twui-navigation-preview-row img')?.getAttribute('src')).toBe('data:image/png;base64,aGVsbG8=');
  await act(async () => [...document.querySelectorAll('button')].find(b => b.textContent === '恢复 Teamwork Logo')!.click());
  expect(document.querySelector('.twui-navigation-preview-row img')).toBeNull();
  read.mockRestore();
});

async function registered(state: Partial<PanelState>, disposeEarly = false, sessions: { byId: Record<string, unknown>; scope?(id: string): unknown } = { byId: {} }) {
  vi.mocked(api.state).mockResolvedValue(state as PanelState);
  const rows: { options: Record<string, unknown>; render: (owner: any) => any }[] = [];
  const cleanup: (() => void)[] = [];
  const listeners = new Map<string, (...args: any[]) => void>();
  const ctx = {
    on: (event: string, listener: (...args: any[]) => void) => { listeners.set(event, listener); return () => listeners.delete(event); },
    sessions: { scope: sessions.scope, list: { getSnapshot: () => ({ byId: sessions.byId }), subscribe: () => () => {} } },
    uiWorkspace: {}, workspaces: {}, locale: { getSnapshot: () => ({ active: 'zh-CN' }) },
    slots: { inject: (_name: string, factory: () => unknown) => factory(), register: (options: Record<string, unknown>, render: (owner: any) => any) => { rows.push({ options, render }); } },
    effect: (callback: () => () => void) => { cleanup.push(callback()); },
  };
  apply(ctx as never);
  if (disposeEarly) cleanup.forEach(fn => fn());
  await Promise.resolve(); await Promise.resolve();
  return Object.assign(rows, { emit: (event: string, ...args: unknown[]) => listeners.get(event)?.(...args) });
}
test('shows /teamwork\'s result as the input\'s notice where the session has no turn to show it in', async () => {
  const notices: [string, string, string][] = [];
  const scope = (id: string) => ({ get: (name: string) => name === 'conversation' ? { input: { for: () => ({ notify: (level: string, text: string) => notices.push([id, level, text]) }) } } : undefined });
  const host = await registered({}, false, { byId: { fresh: { id: 'fresh', blank: true }, started: { id: 'started', blank: false } }, scope });
  host.emit('command/executed', 'fresh', 'teamwork', { kind: 'success', text: 'Team: /teamwork @abc123 <task>' });
  host.emit('command/executed', 'fresh', 'teamwork-cli', { kind: 'success', text: 's1  Handbook' });
  host.emit('command/executed', 'fresh', 'teamwork', { kind: 'error', text: 'Not signed in' });
  // A started session shows it in the conversation already; another command's result is that command's own.
  host.emit('command/executed', 'started', 'teamwork', { kind: 'success', text: 'twice' });
  host.emit('command/executed', 'started', 'teamwork-cli', { kind: 'success', text: 'twice' });
  host.emit('command/executed', 'fresh', 'compact', { kind: 'success', text: 'not ours' });
  expect(notices).toEqual([['fresh', 'info', 'Team: /teamwork @abc123 <task>'], ['fresh', 'info', 's1  Handbook'], ['fresh', 'error', 'Not signed in']]);
});
test('registers custom global entry, team identities and corresponding team-targeted panels', async () => {
  const custom = await registered({ sidebar: { mode: 'single', name: 'custom', customName: '工作台', logo: '' } });
  expect(custom.find(r => r.options.name === 'sidebar.panellist')?.options.label).toBe('工作台');
  const teams = await registered({ authenticated: true, sidebar: { mode: 'teams', name: 'short', customName: '', logo: '' }, teams: [{ id: 'a', name: 'Alpha' }, { id: 'b', name: 'Beta' }] as PanelState['teams'] });
  expect(teams.filter(r => r.options.name === 'sidebar.panellist').map(r => r.options.label)).toEqual(['Alpha', 'Beta']);
  const panel = teams.find(r => r.options.key === 'dsh-teamwork:team:b')!;
  const boundary = panel.render({ renderFactorySlot: () => null });
  expect(boundary.props.area).toBe('workspace');
  expect(boundary.props.children.props.initialTeamId).toBe('b');
  const fallback = await registered({ authenticated: false, sidebar: { mode: 'teams', name: 'short', customName: '', logo: '' } });
  expect(fallback.filter(r => r.options.name === 'sidebar.panellist')).toHaveLength(1);
  expect((await registered({}, true)).filter(r => r.options.name === 'sidebar.panellist')).toHaveLength(0);
});
