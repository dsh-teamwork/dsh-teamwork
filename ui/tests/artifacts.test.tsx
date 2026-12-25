// @vitest-environment jsdom
import { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { PanelArtifactList, PanelState } from '../../src/panel.js';
import { TeamArtifacts, type ArtifactView } from '../../src/web/Artifacts.js';
import { api } from '../../src/web/api.js';
import { Agent, type AgentEntry } from '../../src/web/common.js';
import { Words, words } from '../../src/web/messages.js';

vi.mock('../../src/web/api.js', async original => ({
  HostUnreachable: (await original<typeof import('../../src/web/api.js')>()).HostUnreachable,
  TeamApiError: (await original<typeof import('../../src/web/api.js')>()).TeamApiError,
  setRequestLocale: vi.fn(),
  api: { artifacts: vi.fn(), artifactView: vi.fn(), team: vi.fn() },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const author = { id: 'me', name: 'Ada', handle: 'ada', image: null };
const owner = { ...author };
const updatedBy = { id: 'u2', name: 'Kim', handle: 'kim', image: null };
const mine: PanelArtifactList = {
  artifacts: [{ id: 'art_1', title: 'Q4 report', kind: 'html', sharing: 'team', owner, currentVersion: 4, updatedAt: new Date(Date.now() - 10 * 60000).toISOString(), updatedBy, via: null }],
  next: null,
  counts: { mine: 1, shared: 1 },
};
const shared: PanelArtifactList = {
  artifacts: [{ id: 'art_9', title: 'Roadmap', kind: 'html', sharing: 'team', owner: { id: 'u3', name: null, handle: 'lee', image: null }, currentVersion: 2, updatedAt: new Date(Date.now() - 30 * 60000).toISOString(), updatedBy, via: 'team' }],
  next: null,
  counts: { mine: 1, shared: 1 },
};
const detail = {
  id: 'art_1', title: 'Q4 report', kind: 'html', sharing: 'team' as const, owner, currentVersion: 2,
  updatedAt: new Date().toISOString(), access: 'owner' as const, members: [],
  versions: [2, 1].map(number => ({ number, author, createdAt: new Date(Date.now() - number * 3600000).toISOString(), note: `Version ${number} note`, actor: 'agent' as const, client: 'dsh', computer: 'this-box', sessionId: `session-${number}`, size: 100 })),
};
const state: PanelState = {
  locale: 'zh-CN', authRevision: 0, authenticated: true, server: 'https://example.com', defaultServer: 'https://example.com',
  sync: { auto: true, running: false }, relay: 'connected', phones: [], session: null,
  teams: [{ id: 'a', name: 'Alpha', role: 'admin', consoleUrl: 'https://example.com/teams/a', workspace: '/home/ada/work' }],
  models: [], plugins: [], skills: [],
};

let root: ReturnType<typeof createRoot>;
let openSource: ReturnType<typeof vi.fn>;
let agent: AgentEntry;
const notify = vi.fn();
const clipboard = { writeText: vi.fn().mockResolvedValue(undefined) };
Object.defineProperty(navigator, 'clipboard', { configurable: true, value: clipboard });

beforeEach(() => {
  vi.clearAllMocks();
  clipboard.writeText.mockResolvedValue(undefined);
  vi.stubGlobal('open', vi.fn());
  vi.mocked(api.artifacts).mockResolvedValue(mine);
  vi.mocked(api.artifactView).mockImplementation(async (_team, id, version) => ({ path: `/teamwork-a/${id}/${version}/`, origin: null, expiresAt: new Date(Date.now() + 3600000).toISOString() }));
  vi.mocked(api.team).mockImplementation(async (_method, path) => path.endsWith('/activity') ? { entries: [] } : detail);
  openSource = vi.fn();
  agent = { start: vi.fn(), session: id => id.startsWith('session-') ? { title: 'Source session', open: openSource } : undefined };
});
afterEach(() => {
  act(() => root?.unmount());
  document.body.innerHTML = '';
  localStorage.clear();
  vi.unstubAllGlobals();
});

async function flush() { await act(async () => { await Promise.resolve(); await Promise.resolve(); }); }
function ControlledArtifacts({ query }: { query?: string }) {
  const [view, setView] = useState<ArtifactView>({ kind: 'list', list: 'mine' });
  return <TeamArtifacts query={query} state={state} team="a" notify={notify} view={view} onView={setView} />;
}
async function renderArtifacts(query?: string) {
  const container = document.createElement('div'); document.body.append(container); root = createRoot(container);
  await act(async () => root.render(<Words.Provider value={words('zh-CN')}><Agent.Provider value={agent}>
    <ControlledArtifacts query={query} />
  </Agent.Provider></Words.Provider>));
  await flush();
}
async function press(label: string) {
  const button = [...document.querySelectorAll<HTMLButtonElement>('button')].find(item => item.getAttribute('aria-label') === label || item.textContent?.trim() === label);
  expect(button, label).toBeTruthy();
  await act(async () => { button!.click(); await Promise.resolve(); });
  await flush();
}

test('search includes titles beyond the first page without a manual load', async () => {
  vi.useFakeTimers();
  try {
    vi.mocked(api.artifacts).mockResolvedValueOnce({ ...mine, next: 'cursor' })
      .mockResolvedValueOnce({ ...mine, artifacts: [{ ...mine.artifacts[0], id: 'older', title: 'Annual review' }] });
    await renderArtifacts(' ANNUAL ');
    await act(async () => { await vi.advanceTimersByTimeAsync(350); });
    expect(api.artifacts).toHaveBeenCalledWith('a', 'mine', 'cursor');
    expect(document.body.textContent).toContain('Annual review');
    expect(document.body.textContent).not.toContain('Q4 report');
  } finally { vi.useRealTimers(); }
});

test('list rows name the last editor and grid cards lazily draw the current version', async () => {
  await renderArtifacts();
  expect(document.body.textContent).not.toContain('在控制台打开');
  const row = document.querySelector('.twui-home-table > li > .twui-artifact-row')!;
  expect(row.textContent).toContain('Q4 report');
  const meta = row.querySelector('.twui-artifact-row-meta')!.textContent!;
  expect(meta.indexOf('Kim')).toBeLessThan(meta.indexOf('版本 4'));
  expect(row.querySelector('.twui-artifact-updated .twui-person-avatar')).not.toBeNull();
  expect(row.lastElementChild?.classList.contains('twui-artifact-time')).toBe(true);
  expect(row.lastElementChild?.textContent).toBe('10 分钟前');
  expect(row.querySelectorAll('.twui-artifact-row-meta .twui-badge')).toHaveLength(1);
  expect(api.artifactView).not.toHaveBeenCalled();

  await press('网格');
  expect(localStorage.getItem('artifacts.layout')).toBe('grid');
  expect(document.querySelector('.twui-artifact-grid')).not.toBeNull();
  expect(document.querySelector('.twui-artifact-row')).toBeNull();
  expect(api.artifactView).toHaveBeenCalledWith('a', 'art_1', 4);
  expect(document.querySelector('.twui-artifact-preview iframe')).not.toBeNull();
  expect(document.querySelector('.twui-artifact-preview iframe')?.getAttribute('tabindex')).toBe('-1');
});

test('switching lists keeps the old rows visible and busy until the new answer arrives', async () => {
  let answer!: (page: PanelArtifactList) => void;
  vi.mocked(api.artifacts).mockImplementation(async (_team, list) => list === 'mine' ? mine : new Promise<PanelArtifactList>(resolve => { answer = resolve; }));
  await renderArtifacts();
  const tab = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find(item => item.textContent === '共享给我的1')!;
  await act(async () => { tab.click(); await Promise.resolve(); });
  const list = document.querySelector('.twui-artifact-list')!;
  expect(list.getAttribute('aria-busy')).toBe('true');
  expect(list.textContent).toContain('Q4 report');

  await act(async () => { answer(shared); await Promise.resolve(); });
  await flush();
  expect(document.querySelector('.twui-artifact-list')?.getAttribute('aria-busy')).toBe('false');
  expect(document.querySelector('.twui-artifact-list')?.textContent).toContain('Roadmap');
  expect(document.querySelector('.twui-artifact-list')?.textContent).not.toContain('Q4 report');
  const row = document.querySelector('.twui-artifact-row')!;
  const meta = row.querySelector('.twui-artifact-row-meta')!.textContent!;
  expect(meta).toContain('@lee · 全队');
  expect(meta.indexOf('Kim')).toBeLessThan(meta.indexOf('版本 2'));
  expect(row.lastElementChild?.classList.contains('twui-artifact-time')).toBe(true);
  expect(row.lastElementChild?.textContent).toBe('30 分钟前');
  expect(document.querySelectorAll('.twui-artifact-row-meta .twui-badge')).toHaveLength(0);
});

test('the detail stage reuses its view, opens the source session and folds the information rail', async () => {
  await renderArtifacts();
  await act(async () => { document.querySelector<HTMLButtonElement>('.twui-artifact-row')!.click(); await Promise.resolve(); });
  await flush();
  expect(document.querySelector('.twui-artifact-page')).not.toBeNull();
  expect(document.querySelector('.twui-artifact-rail')).toBeNull();
  await press('显示来历');
  expect(document.querySelector('.twui-artifact-workspace[data-rail]')).not.toBeNull();
  expect(document.querySelector('.twui-artifact-rail')).not.toBeNull();
  expect(api.artifactView).toHaveBeenCalledTimes(1);
  expect(api.artifactView).toHaveBeenCalledWith('a', 'art_1', 2);
  expect(document.querySelector('.twui-artifact-rail')?.textContent).toContain('Version 2 note');

  expect(document.body.textContent).not.toContain('在会话里修改');
  expect(document.body.textContent).not.toContain('在控制台打开');
  await press('打开做出它的会话');
  expect(openSource).toHaveBeenCalledTimes(1);

  const fab = document.querySelector<HTMLButtonElement>('.twui-artifact-page > .twui-kb-doc-ask button')!;
  expect(fab.textContent).toBe('问 DSH');
  expect(fab.closest('.twui-artifact-actions')).toBeNull();
  await press('问 DSH');
  expect(agent.start).toHaveBeenCalledTimes(1);
  const prompt = vi.mocked(agent.start!).mock.calls[0]?.[0] ?? '';
  expect(prompt).toContain('Q4 report');
  expect(prompt).toContain('art_1');
  expect(prompt).toContain('artifact:art_1@2');
  expect(prompt.endsWith('\n\n')).toBe(true);
  expect(document.querySelector('.twui-agent-menu')).toBeNull();
  expect(document.body.textContent).not.toContain('用团队助手开一个会话');

  expect(document.querySelector('.twui-artifact-actions [aria-label=复制链接]')).toBeNull();
  await press('更多');
  await press('复制链接');
  expect(clipboard.writeText).toHaveBeenCalledWith('https://example.com/teams/a/artifacts/art_1');
  expect(notify).toHaveBeenCalledWith('链接已复制');
  await press('在新标签页打开');
  expect(window.open).toHaveBeenCalledWith(expect.stringContaining('/teamwork-a/art_1/2/'), '_blank', 'noopener');

  await press('收起来历');
  expect(document.querySelector('.twui-artifact-rail')).toBeNull();
  expect(document.querySelector('.twui-artifact-workspace[data-rail]')).toBeNull();
  await press('显示来历');
  expect(document.querySelector('.twui-artifact-rail')).not.toBeNull();

  await press('并排对比');
  expect(document.querySelectorAll('.twui-artifact-compare-pane')).toHaveLength(2);
  expect(api.artifactView).toHaveBeenCalledWith('a', 'art_1', 1);
  expect(api.artifactView).toHaveBeenCalledTimes(2);
  await press('恢复版本 1');
  expect(api.team).toHaveBeenCalledWith('POST', 'teams/a/artifacts/art_1/versions/1/restore');
});

test('the first-run guide copies prompts, starts a local session and opens its unsaved sample', async () => {
  vi.mocked(api.artifacts).mockResolvedValue({ artifacts: [], next: null, counts: { mine: 0, shared: 0 } });
  await renderArtifacts();
  expect(document.querySelectorAll('.twui-artifact-first-steps > li')).toHaveLength(3);
  expect(document.querySelectorAll('.twui-artifact-prompts > li')).toHaveLength(3);
  expect(document.querySelector('.twui-artifact-sample-preview iframe')).not.toBeNull();

  await press('复制提示词');
  expect(clipboard.writeText).toHaveBeenCalledWith('把这周的 git 提交整理成一页周报，发布成共享页面');
  await press('新建会话');
  expect(agent.start).toHaveBeenCalledWith();
  await press('打开示例');
  expect(document.querySelector('.twui-artifact-page')?.textContent).toContain('增长周报');
  expect(document.querySelector('.twui-artifact-rail')).toBeNull();
  await press('显示来历');
  expect(document.querySelector('.twui-artifact-rail')?.textContent).toContain('不会被保存');
  await press('共享页面');
  expect(document.querySelector('.twui-artifact-first')).not.toBeNull();
});

test('archiving a page offers undo and never calls permanent deletion', async () => {
  await renderArtifacts();
  await act(async () => document.querySelector<HTMLButtonElement>('.twui-artifact-row')!.click());
  expect(document.querySelector('.twui-artifact-header [aria-label="更多"]')).not.toBeNull();
  expect(document.querySelector('.twui-artifact-page')?.textContent).not.toContain('永久删除');
  await press('更多');
  expect(document.querySelectorAll('[role="menuitem"] svg')).toHaveLength(3);
  await press('归档');
  expect(api.team).toHaveBeenCalledWith('POST', 'teams/a/artifacts/art_1/archive');
  const undo = notify.mock.calls.find(([message]) => message === '已归档')?.[2];
  expect(undo).toBeTypeOf('function');
  await act(async () => { await undo(); });
  expect(api.team).toHaveBeenCalledWith('POST', 'teams/a/artifacts/deleted/art_1/restore');
  expect(vi.mocked(api.team).mock.calls.some(([method]) => method === 'DELETE')).toBe(false);
});

test('permanent deletion sends a destructive request only after confirmation', async () => {
  await renderArtifacts();
  await act(async () => document.querySelector<HTMLButtonElement>('.twui-artifact-row')!.click());
  await press('更多');
  await press('永久删除');
  expect(vi.mocked(api.team).mock.calls.some(([method]) => method === 'DELETE')).toBe(false);
  const confirm = [...document.querySelectorAll<HTMLButtonElement>('button')].reverse().find(button => button.textContent === '永久删除');
  await act(async () => confirm!.click());
  expect(api.team).toHaveBeenCalledWith('DELETE', 'teams/a/artifacts/permanent/art_1', { query: { revision: '' } });
});


test('a loop reference replaces the ordinary artifact back action in the page header', async () => {
  const back = vi.fn();
  root = createRoot(document.body.appendChild(document.createElement('div')));
  await act(async () => root.render(<Words.Provider value={words('zh-CN')}><Agent.Provider value={agent}>
    <TeamArtifacts state={state} team="a" notify={notify} view={{ kind: 'artifact', id: 'art_1', from: 'shared' }} onView={vi.fn()}
      loopBack={<button onClick={back}>返回协作事项</button>} />
  </Agent.Provider></Words.Provider>));
  const buttons = [...document.querySelectorAll('button')].map(button => button.textContent?.trim());
  expect(buttons.filter(text => text === '返回协作事项' || text === '共享页面')).toEqual(['返回协作事项']);
  await press('返回协作事项');
  expect(back).toHaveBeenCalledOnce();
});

test('a data-backed page brokers shared state on its private port as the displayed version', async () => {
  const data = { docs: [{ path: 'daily/2026-12-24', data: { day: '2026-12-24', orders: 42 }, rev: 1 }], total: 1, next: null };
  vi.mocked(api.team).mockImplementation(async (method, path, options) => {
    if (path.endsWith('/state:dictionary')) return { version: 2, level: 'owner', legacy: false, rules: [] };
    if (path.endsWith('/state:query')) return data;
    if (path.endsWith('/activity')) return { entries: [] };
    return detail;
  });
  await renderArtifacts();
  await act(async () => { document.querySelector<HTMLButtonElement>('.twui-artifact-row')!.click(); await Promise.resolve(); });
  await flush();
  const frame = document.querySelector<HTMLIFrameElement>('.twui-artifact-frame')!;
  expect(frame).not.toBeNull();
  const port = { postMessage: vi.fn(), close: vi.fn(), onmessage: null as ((event: MessageEvent) => void) | null };
  const message = new MessageEvent('message', {
    source: frame.contentWindow,
    data: { jsonrpc: '2.0', id: 1, method: 'ui/initialize', params: { protocolVersion: 'dsh/1' } },
  });
  Object.defineProperty(message, 'ports', { value: [port] });
  await act(async () => {
    window.dispatchEvent(message);
    await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
  });
  expect(api.team).toHaveBeenCalledWith('GET', 'teams/a/artifacts/art_1/state:dictionary', { query: { version: '2' } });
  expect(port.postMessage).toHaveBeenCalledWith({
    jsonrpc: '2.0', id: 1,
    result: { protocolVersion: 'dsh/1', version: 2, capabilities: ['state'], words: {}, me: null, level: 'owner' },
  });

  await act(async () => {
    port.onmessage!(new MessageEvent('message', {
      data: {
        jsonrpc: '2.0', id: 2, method: 'dsh/state',
        params: { op: 'query', collection: 'daily', orderBy: [{ field: 'day', dir: 'desc' }], limit: 30, version: 99 },
      },
    }));
    await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
  });
  expect(api.team).toHaveBeenCalledWith('POST', 'teams/a/artifacts/art_1/state:query', {
    query: { version: '2' },
    body: { collection: 'daily', where: [], orderBy: [{ field: 'day', dir: 'desc' }], limit: 30 },
  });
  expect(port.postMessage).toHaveBeenLastCalledWith({ jsonrpc: '2.0', id: 2, result: data });
});

test('a dictionary for another page version grants no state and cannot reach the host route', async () => {
  vi.mocked(api.team).mockImplementation(async (method, path) => {
    if (path.endsWith('/state:dictionary')) return { version: 3, level: 'owner', legacy: false, rules: [] };
    if (path.endsWith('/activity')) return { entries: [] };
    return detail;
  });
  await renderArtifacts();
  await act(async () => { document.querySelector<HTMLButtonElement>('.twui-artifact-row')!.click(); await Promise.resolve(); });
  await flush();
  const frame = document.querySelector<HTMLIFrameElement>('.twui-artifact-frame')!;
  const port = { postMessage: vi.fn(), close: vi.fn(), onmessage: null as ((event: MessageEvent) => void) | null };
  const message = new MessageEvent('message', {
    source: frame.contentWindow,
    data: { jsonrpc: '2.0', id: 1, method: 'ui/initialize', params: { protocolVersion: 'dsh/1' } },
  });
  Object.defineProperty(message, 'ports', { value: [port] });
  await act(async () => {
    window.dispatchEvent(message);
    await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
  });
  expect(port.postMessage).toHaveBeenLastCalledWith({
    jsonrpc: '2.0', id: 1,
    result: { protocolVersion: 'dsh/1', version: 2, capabilities: [], words: {}, me: null, level: 'owner' },
  });
  await act(async () => {
    port.onmessage!(new MessageEvent('message', {
      data: { jsonrpc: '2.0', id: 2, method: 'dsh/state', params: { op: 'get', path: 'daily/2026-12-24' } },
    }));
    await Promise.resolve();
  });
  expect(port.postMessage).toHaveBeenLastCalledWith({
    jsonrpc: '2.0', id: 2, error: { code: -32000, message: 'unavailable' },
  });
  expect(vi.mocked(api.team).mock.calls.some(([, path]) => path.includes('/state/'))).toBe(false);
});
