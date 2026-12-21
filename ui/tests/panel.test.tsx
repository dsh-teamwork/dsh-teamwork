// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { TeamworkPanel, TeamworkSettings, settingsWindow } from '../../src/web/TeamworkPanel.js';
import { api, setRequestLocale } from '../../src/web/api.js';
import { refreshAttention } from '../../src/web/attention.js';
import { RemoteAccessSettings, accessSurface } from '../../src/web/AccessSettings.js';
import { presetAvatar } from '../../src/web/avatars.js';
import type { PanelState } from '../../src/panel.js';
import type { Host } from '../../src/web/host.js';

vi.mock('../../src/web/api.js', async (original) => ({ HostUnreachable: (await original<typeof import('../../src/web/api.js')>()).HostUnreachable, setRequestLocale: vi.fn(), api: { selfUpdate: vi.fn().mockResolvedValue({ current: '1.0.0', status: 'current' }), readAccess: vi.fn(), setAccess: vi.fn(), summary: vi.fn().mockRejectedValue(new Error("Unavailable")), state: vi.fn(), profile: vi.fn(), logout: vi.fn(), signOutPreview: vi.fn(), chooseKnowledgeSpace: vi.fn(), searchKnowledge: vi.fn(), artifacts: vi.fn(), artifactView: vi.fn(), sync: vi.fn(), syncKnowledge: vi.fn(), acknowledgeKnowledgeRecovery: vi.fn(), use: vi.fn(), login: vi.fn(), authorize: vi.fn(), pairPhone: vi.fn(), decidePhone: vi.fn(), revokePhone: vi.fn(), setWorkspace: vi.fn(), teamUsage: vi.fn(), catalog: vi.fn().mockResolvedValue([]), localPlugins: vi.fn(), localPresets: vi.fn(), preparePresetShare: vi.fn(), sharePreset: vi.fn(), discardPresetShare: vi.fn(), here: vi.fn(), replacePlugin: vi.fn(), withdraw: vi.fn(), localSkills: vi.fn(), localMcp: vi.fn(), team: vi.fn(), knowledgeFiles: vi.fn(), knowledgeCopy: vi.fn() } }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const profile = { id: 'user', name: 'Ada', handle: 'ada', email: 'ada@example.com', image: null, locale: 'zh-CN' as const };
const state: PanelState = {
  locale: 'zh-CN', authRevision: 0, authenticated: true, server: 'https://example.com', defaultServer: 'https://example.com',
  sync: { auto: true, running: false }, knowledge: { documents: 0, spaces: [] }, relay: 'connected', phones: [], session: null,
  teams: [{ id: 'a', name: 'Alpha', role: 'admin', consoleUrl: 'https://example.com/teams/a', workspace: '/home/ada/work' }, { id: 'b', name: 'Beta', role: 'member', consoleUrl: 'https://example.com/teams/b', workspace: '/home/ada' }],
  presets: ['a', 'b'].map(id => ({ id: `preset-${id}`, teamId: id, teamName: id, name: `Preset ${id}`, version: 1, description: 'Review', assistant: false, tools: [], plugins: [] })),
  models: [], plugins: [], skills: [],
};
/** DSH's workspaces: '/home/ada/work' is one, '/home/ada' (where DSH started) is not. */
const workspaces = { items: [{ workspaceId: 'ws-work', path: '/home/ada/work', title: 'Work' }] };
const listeners = new Set<() => void>();
/** The sessions of this DSH, by id. */
let sessionsById: Record<string, { id: string; title?: string; displayTitle?: string }> = {};
const host: Host = {
  layout: { selectPanel: vi.fn() },
  sessions: { list: { getSnapshot: () => ({ byId: sessionsById }), subscribe: () => () => {} } }, uiWorkspace: { listDirectory:vi.fn(), pickDirectory:vi.fn(), startSession: vi.fn(), connectWorkspace: vi.fn(), openSession: vi.fn() },
  // DSH's list is a class instance whose methods use `this`, so the panel must not call them detached.
  workspaces: { create:vi.fn(), list: new class { listeners = listeners; getSnapshot() { return workspaces; } subscribe(listener: () => void) { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; } }() },
};
// jsdom does not scroll; the knowledge pages scroll the panel back to the top as they change.
Element.prototype.scrollTo ??= () => {};
let root: ReturnType<typeof createRoot>;
let scenario = 0;
beforeEach(() => { vi.resetAllMocks(); vi.mocked(host.uiWorkspace.listDirectory).mockImplementation(async(path='/home/ada')=>({path,crumbs:[{name:path,path,hidden:false}],entries:['work','Demo'].map(name=>({name,path:'/home/ada/'+name,hidden:false})),truncated:false})); vi.mocked(host.workspaces.create).mockImplementation(async({path})=>({workspaceId:'ws-new',path,title:'Demo'})); vi.mocked(api.syncKnowledge).mockResolvedValue(undefined); profile.id = `user-${++scenario}`; vi.mocked(api.state).mockResolvedValue(state); vi.mocked(api.profile).mockResolvedValue(profile); vi.mocked(api.teamUsage).mockRejectedValue(new Error('Unavailable')); vi.mocked(api.catalog).mockResolvedValue([]); vi.mocked(api.localPlugins).mockResolvedValue([]); vi.mocked(api.localPresets).mockResolvedValue([]); vi.mocked(api.localMcp).mockResolvedValue({ servers: [], connectors: false }); vi.mocked(api.discardPresetShare).mockResolvedValue(undefined); vi.mocked(api.team).mockRejectedValue(new Error('Unavailable')); vi.mocked(api.artifacts).mockResolvedValue({ artifacts: [], next: null, counts: { mine: 0, shared: 0 } }); vi.mocked(api.signOutPreview).mockResolvedValue({ teams: ['Alpha', 'Beta'], knowledgeDocuments: 3, archives: { removed: 2, removedBytes: 4194304, kept: 1 } }); });
afterEach(() => { act(() => root?.unmount()); document.body.innerHTML = ''; localStorage.clear(); vi.clearAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });
test('remote and lookalike origins do not request access settings', async () => {
  for (const url of ['https://team.example/', 'file:///tmp/index.html','ftp://localhost/', 'dsh-app://shell/', 'dsh-app://app.example/', 'dsh-app://app:443/', 'dsh-app://other@app/']) expect(accessSurface(url)).toBe('hidden');
  expect(accessSurface('http://[::1]:6000/')).toBe('local');
  vi.stubGlobal('location', new URL('https://team.example/'));
  const elem = document.createElement('div'); root = createRoot(elem);
  await act(async () => root.render(<RemoteAccessSettings run={vi.fn()} />));
  expect(elem.textContent).toBe('');
  expect(api.readAccess).not.toHaveBeenCalled();
  expect(api.setAccess).not.toHaveBeenCalled();
});
test('desktop shows the actual host refusal, offers retry and never writes on read', async () => {
  vi.stubGlobal('location', new URL('dsh-app://app/'));
  vi.mocked(api.readAccess).mockRejectedValueOnce(new Error('Host rejected this session')).mockResolvedValueOnce({teams:[],remote:{mode:'team',workspaceIds:[],workspaces:[]}});
  const elem = document.createElement('div'); root = createRoot(elem);
  await act(async () => root.render(<RemoteAccessSettings run={vi.fn()} />));
  expect(elem.querySelector('[role=alert]')?.textContent).toContain('Host rejected this session');
  expect(elem.querySelector('.twui-remote-scope')).toBeNull();
  await act(async () => elem.querySelector('button')!.click());
  expect(elem.querySelector('[role=alert]')).toBeNull();
  expect(elem.querySelector('.twui-remote-scope')).not.toBeNull();
  expect(api.setAccess).not.toHaveBeenCalled();
});
test('the update badge defers installation until confirmed and shows progress and restart guidance', async () => {
  vi.stubGlobal('location', new URL('http://localhost:52565/'));
  const update = vi.mocked(api.selfUpdate);
  update.mockResolvedValue({ current: '1.0.0', target: '1.1.0', status: 'available' });
  await mount();
  await click('选择团队');
  expect(document.querySelector('[role="dialog"]')).toBeNull();
  update.mockClear();
  await click('升级至 v1.1.0');
  expect(document.querySelector('[role="dialog"]')?.textContent).toContain('v1.0.0');
  await click('稍后再说');
  expect(update).not.toHaveBeenCalled();
  await click('升级至 v1.1.0');
  let finish!: () => void;
  update.mockImplementationOnce(() => new Promise(resolve => { finish = () => resolve({ current: '1.0.0', target: '1.1.0', status: 'restart' }); }));
  await click('立即升级');
  expect(update).toHaveBeenLastCalledWith('1.1.0', true);
  expect(document.querySelector('[role="progressbar"]')).toBeTruthy();
  await act(async () => finish());
  expect(document.querySelector('[role="dialog"]')?.textContent).toContain('完全退出 DSH');
});

async function mount() {
  const container = document.createElement('div'); document.body.append(container); root = createRoot(container);
  await act(async () => { root.render(<TeamworkPanel host={host} />); });
}
async function click(text: string) {
  const button = [...document.querySelectorAll('button')].find(b => b.textContent?.trim() === text);
  expect(button, text).toBeTruthy(); await act(async () => button!.click());
}
/** Opens a page from the panel's navigation by its label: 首页, 共享页面, 知识文档, 我的用量, DSH 预设, DSH 插件 or Teamwork 设置. */
async function navTo(label: string) {
  const item = [...document.querySelectorAll<HTMLButtonElement>('nav button')].find(b => b.getAttribute('aria-label') === label);
  expect(item, label).toBeTruthy(); await act(async () => { item!.click(); await Promise.resolve(); });
}
/** Opens a team card's "…" menu and returns its choices, which stay open to click. */
async function cardMenu(card: Element) {
  await act(async () => card.querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]')!.click());
  return [...card.querySelectorAll<HTMLButtonElement>('[role="menu"] button')];
}
/** A team card's visible buttons, its "…" menu left out. */
const cardButtons = (card: Element) => [...card.querySelectorAll<HTMLButtonElement>('button:not([aria-haspopup])')].filter(b => !b.closest('[role="menu"]')).map(b => b.textContent);
/** Clicks the button with this accessible name. */
async function press(label: string) {
  const button = document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
  expect(button, label).toBeTruthy(); await act(async () => button!.click());
}
/** Opens a section of the panel's own settings (账号与服务器, 团队 or 设备与远程访问). */
async function settings(section: string) {
  const gear = [...document.querySelectorAll<HTMLButtonElement>('nav button')].find(b => /^Teamwork (设置|settings)$/.test(b.getAttribute('aria-label') ?? ''));
  expect(gear, 'settings').toBeTruthy(); await act(async () => gear!.click());
  const tab = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find(b => b.textContent?.startsWith(section));
  expect(tab, section).toBeTruthy(); await act(async () => { tab!.click(); await Promise.resolve(); });
}
async function input(selector: string, value: string) {
  await act(async () => {
    const field = document.querySelector<HTMLInputElement>(selector)!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, value);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

test('only the home footer shows sync information; the navigation foot keeps profile and settings', async () => {
  vi.mocked(api.summary).mockResolvedValue({ points: '0', budget: { remaining: null, state: 'unlimited', resetAt: null, tokenLimited: false, exhausted: false } });
  await mount(); await pick();
  const foot = document.querySelector('.twui-shell-nav-foot')!;
  const status = document.querySelector('.twui-shell-footer')!;
  expect(foot.textContent).not.toContain('尚未同步');
  expect(foot.textContent).not.toContain('example.com');
  expect(status.textContent).toContain('尚未同步');
  expect(status.textContent).toContain('example.com');
  expect(status.textContent).not.toContain('未设预算上限');
  expect(status.querySelector('[role="progressbar"]')).toBeNull();
  const profileButton = foot.querySelector<HTMLButtonElement>('.twui-nav-profile')!;
  expect(profileButton.textContent).toContain('Ada');
  expect(profileButton.textContent).toContain('管理员');
  expect(profileButton.querySelector('.twui-person-avatar')).not.toBeNull();
  expect(foot.querySelector('.twui-nav-account > .twui-nav-settings [aria-label="Teamwork 设置"]')).not.toBeNull();
  expect(foot.lastElementChild?.classList.contains('twui-nav-account')).toBe(true);
  await act(async () => { profileButton.click(); });
  expect(document.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toBe('账号与服务器');
  expect(document.querySelector('.twui-account-identity')?.textContent).toContain('ada@example.com');
  expect(document.querySelector('.twui-shell-footer')).toBeNull();
});

test('a limited home budget shows its remaining points and use meter', async () => {
  vi.mocked(api.summary).mockResolvedValue({ points: '30', budget: { remaining: '10', state: 'known', resetAt: null, tokenLimited: false, exhausted: false } });
  await mount(); await pick();
  const footer = document.querySelector('.twui-shell-footer')!;
  const meter = footer.querySelector<HTMLElement>('.twui-budget-body [role="progressbar"]');
  expect(footer.querySelector('.twui-budget-body')?.textContent).toContain('预算剩余 10 积分');
  expect(document.querySelector('.twui-shell-nav-foot [role="progressbar"]')).toBeNull();
  expect(meter?.getAttribute('aria-valuenow')).toBe('75');
  expect(meter?.firstElementChild?.getAttribute('style')).toContain('width: 75%');
  await navTo('DSH 预设');
  expect(document.querySelector('.twui-shell-footer')).toBeNull();
});

test('offers local preset sharing with the same inline preview as plugins', async () => {
  vi.mocked(api.localPresets).mockResolvedValue([
    { id: 'local-reviewer', name: 'Local reviewer', description: 'Review locally', shareable: true },
    { id: 'custom', name: 'Custom composition', description: '', shareable: false, problem: 'Custom plugins cannot be converted' },
  ]);
  vi.mocked(api.preparePresetShare).mockResolvedValue({
    previewId: 'preset-preview', teamId: 'a', localId: 'local-reviewer', targetId: '', targets: [],
    config: { kind: 'preset', name: 'Local reviewer', data: { description: 'Review locally', systemPrompt: 'Review the code' } },
  });
  await mount();
  await act(async () => document.querySelector('article button')!.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  await navTo('DSH 预设');
  await act(async () => { await Promise.resolve(); });
  expect(document.body.textContent).toContain('本地预设');
  expect(document.body.textContent).toContain('Custom plugins cannot be converted');
  const localSection = [...document.querySelectorAll('section')].find(section => section.querySelector('h3')?.textContent === '本地预设')!;
  const share = [...localSection.querySelectorAll<HTMLButtonElement>('button')].filter(button => button.textContent?.includes('上传到团队'));
  expect(share).toHaveLength(2);
  expect(localSection.textContent).toContain('未上传');
  const enabled = share.filter(button => !button.disabled);
  expect(enabled).toHaveLength(1);
  await act(async () => { enabled[0].click(); await Promise.resolve(); });
  expect(api.preparePresetShare).toHaveBeenCalledWith('a', 'local-reviewer');
  expect(document.body.textContent).toContain('Review the code');
  expect(document.body.textContent).toContain('把预设「Local reviewer」发布到「Alpha」？');
});

test('hides sharing for Teamwork-installed plugins but keeps it for manual installs', async () => {
  vi.mocked(api.localPlugins).mockResolvedValue([
    { name: 'team-plugin', title: 'Team plugin', version: '1.0.0', description: '', shareable: false, fromTeamwork: true, enabled: true },
    { name: 'manual-plugin', title: 'Manual plugin', version: '1.0.0', description: '', shareable: true, fromTeamwork: false, enabled: false },
  ]);
  await mount();
  await act(async () => document.querySelector('article button')!.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  await navTo('DSH 插件');
  await act(async () => { await Promise.resolve(); });
  expect(document.body.textContent).toContain('从 Teamwork 安装');
  const share = [...document.querySelectorAll<HTMLButtonElement>('button')].filter(button => button.textContent?.includes('上传到团队'));
  expect(share).toHaveLength(1);
  expect(share[0].closest('.twui-table-row')?.textContent).toContain('Manual plugin');
  // Every local row turns its plugin on or off.
  const switches = [...document.querySelectorAll<HTMLButtonElement>('[role="switch"]')];
  expect(switches.map(s => [s.getAttribute('aria-label'), s.getAttribute('aria-checked')])).toEqual([['启用 Team plugin', 'true'], ['启用 Manual plugin', 'false']]);
});

test('a slow profile never redirects someone who already opened the phone page', async () => {
  let resolve!: (value: typeof profile) => void;
  vi.mocked(api.profile).mockReturnValue(new Promise(r => { resolve = r; }));
  await mount(); await settings('设备与远程访问');
  await act(async () => resolve(profile));
  expect(document.body.textContent).toContain('用手机 App 或网页「我的 DSH」操作');
  expect(document.body.textContent).not.toContain('先从哪个团队开始');
});

test.each([
  ['退出登录', '确认退出'],
])('confirms %s before returning to sign-in', async (action, confirm) => {
  vi.mocked(api.logout).mockImplementation(async () => {
    vi.mocked(api.state).mockResolvedValue({ ...state, authenticated: false, teams: [], presets: [] });
  });
  await mount();
  await settings('账号与服务器'); await click(action);
  expect(api.logout).not.toHaveBeenCalled();
  // The confirmation says what leaves this computer and what stays, with the host's counts.
  const lists = document.querySelector('.twui-sign-out-lists')?.textContent ?? '';
  expect(lists).toContain('将从这台电脑删除');
  expect(lists).toContain('Alpha、Beta');
  expect(lists).toContain('3 篇');
  expect(lists).toContain('2 个 · 4.0 MB');
  expect(lists).toContain('1 个安装包');
  expect(lists).toContain('本机会话记录');
  await click('取消');
  expect(document.querySelector('.twui-confirm')).toBeNull();
  await click(action); await click(confirm);
  expect(api.logout).toHaveBeenCalledTimes(1);
  expect(document.body.textContent).toContain('在浏览器中继续');
});

test('says nothing is removed when the installed plugins cannot be read', async () => {
  vi.mocked(api.signOutPreview).mockResolvedValue({ teams: [], knowledgeDocuments: 0, archives: null });
  await mount();
  await settings('账号与服务器'); await click('退出登录');
  expect(document.querySelector('.twui-sign-out-lists')?.textContent).toContain('读不到已安装插件，本次不删除');
});

test('retains revoke confirmation after a failure so the member can retry', async () => {
  const phone = { id: 'phone', deviceName: 'Test phone', status: 'confirmed' as const, createdAt: new Date().toISOString(), lastUsedAt: null };
  vi.mocked(api.state).mockResolvedValue({ ...state, phones: [phone] });
  vi.mocked(api.revokePhone).mockRejectedValueOnce(new Error('Relay offline')).mockResolvedValueOnce(undefined);
  await mount(); await settings('设备与远程访问'); await click('解除配对');
  const confirm = () => document.querySelector<HTMLButtonElement>('.twui-confirm [data-variant="primary"]')!;
  await act(async () => confirm().click());
  expect(document.querySelector('.twui-confirm')).not.toBeNull();
  await act(async () => confirm().click());
  expect(api.revokePhone).toHaveBeenCalledTimes(2);
});

test('explains an expired pairing code and offers a new one', async () => {
  vi.useFakeTimers();
  vi.mocked(api.pairPhone).mockResolvedValue({ code: '12345678', link: 'dshteamwork://pair?code=12345678', expiresAt: new Date(Date.now() + 1000).toISOString() });
  await mount(); await settings('设备与远程访问'); await click('配对新设备');
  await act(async () => { await vi.advanceTimersByTimeAsync(1100); });
  expect(document.body.textContent).toContain('配对码已过期');
  expect([...document.querySelectorAll('button')].some(b => b.textContent === '重新生成')).toBe(true);
});

test('explains the team value before asking for a browser sign-in', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, authenticated: false, teams: [] });
  await mount();
  const onboarding = document.querySelector('.twui-onboarding')!;
  expect(onboarding.querySelector('h1')?.textContent).toBe('DSH Teamwork 团队协作空间');
  expect(onboarding.querySelector('.twui-onboarding-subtitle')).toBeNull();
  expect(onboarding.textContent).toContain('登录 / 注册 Teamwork');
  expect([...onboarding.querySelectorAll('.twui-onboarding-points strong')].map(point => point.textContent)).toEqual([
    '统一管理 AI 资源',
    '共享 Agent 最佳实践',
    '沉淀业务数字资产',
  ]);
  expect([...onboarding.children].map(block => block.className)).toEqual([
    'twui-onboarding-hero',
    'twui-onboarding-points',
    'twui-onboarding-access',
  ]);
  const access = onboarding.querySelector('.twui-onboarding-access')!;
  expect([...access.children].map(block => block.className)).toEqual(['twui-onboarding-card', 'twui-card']);
  expect(onboarding.textContent).not.toContain('团队资源与个人配置并存');
});

test('uses only the brand name in the English sign-in hero', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, locale: 'en', authenticated: false, teams: [] });
  await mount();
  expect(document.querySelector('.twui-onboarding h1')?.textContent).toBe('DSH Teamwork');
});

test('the team sidebar shows member count and the home title names the team space', async () => {
  vi.mocked(api.team).mockResolvedValue({ members: [{}, {}] });
  await mount(); await pick();
  const team = document.querySelector('.twui-nav-team')!;
  expect(team.querySelector('small')?.textContent).toBe('2 人');
  expect(team.textContent).not.toContain('管理员');
  expect(team.textContent).not.toContain('2 个团队');
  expect(document.querySelector('.twui-shell-title')?.textContent).toBe('Alpha - 团队协作空间');
});

test('the English home title uses Teamwork Space', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, locale: 'en' });
  await mount(); await pick();
  expect(document.querySelector('.twui-shell-title')?.textContent).toBe('Alpha - Teamwork Space');
});

test.each([0, 1, 2])('completes first sign-in and lands correctly with %i teams', async count => {
  vi.mocked(api.state).mockResolvedValue({ ...state, authenticated: false, teams: [], presets: [] });
  vi.mocked(api.login).mockImplementation(async (manual) => ({ url: 'https://example.com/plugin', automatic: !manual }));
  vi.mocked(api.authorize).mockImplementation(async () => { vi.mocked(api.state).mockResolvedValue({ ...state, teams: state.teams.slice(0, count), presets: [] }); });
  const open = vi.spyOn(window, 'open').mockReturnValue(null);
  try {
    await mount(); await click('在浏览器中继续');
    expect(document.body.textContent).toContain('等待你在浏览器中确认');
    expect(document.querySelector('a')?.href).toBe('https://example.com/plugin');
    // A loopback page shows no code: a browser elsewhere starts again without the return, and pastes the code.
    expect(document.querySelector('#teamwork-code')).toBeNull();
    await click('浏览器在另一台电脑上？改用授权码登录');
    expect(api.login).toHaveBeenLastCalledWith(true);
    await input('#teamwork-code', 'code'); await click('完成授权');
    if (!count) expect(document.body.textContent).toContain('接下来加入团队');
    else if (count === 1) {
      expect(document.querySelector('nav .twui-team-name')?.textContent).toBe('Alpha');
      expect(document.querySelector('nav .twui-select-trigger')).toBeNull();
    }
    else expect(document.body.textContent).toContain('先从哪个团队开始');
  } finally { open.mockRestore(); }
});

test('reports a timed-out login and starts a fresh authorization request', async () => {
  vi.useFakeTimers();
  vi.mocked(api.state).mockResolvedValue({ ...state, authenticated: false, teams: [] });
  vi.mocked(api.login).mockResolvedValue({ url: 'https://example.com/plugin', automatic: true });
  const open = vi.spyOn(window, 'open').mockReturnValue(null);
  try {
    await mount(); await click('在浏览器中继续');
    await act(async () => { await vi.advanceTimersByTimeAsync(600001); });
    expect(document.body.textContent).toContain('本次登录等待已超时');
    await click('重新开始登录'); expect(api.login).toHaveBeenCalledTimes(2);
    expect(document.body.textContent).not.toContain('本次登录等待已超时');
  } finally { open.mockRestore(); }
});

test('switches teams and survives a removed membership without changing the phone page or current session', async () => {
  vi.useFakeTimers();
  localStorage.setItem(`teamwork:team:${state.server}:${profile.id}`, 'all');
  await mount();
  expect(document.querySelector('.twui-select-trigger')?.textContent).toContain('Alpha');
  await act(async () => document.querySelector<HTMLButtonElement>('.twui-select-trigger')!.click());
  expect([...document.querySelectorAll('[role="option"]')].map(option => option.getAttribute('data-index'))).toEqual(['0', '1']);
  await act(async () => document.querySelector('[role="option"][data-index="1"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  expect(document.querySelector('.twui-shell-header')?.textContent).toContain('Beta');
  expect(document.querySelector('.twui-home-presets')).toBeNull();
  await settings('设备与远程访问');
  vi.mocked(api.state).mockResolvedValue({ ...state, teams: state.teams.slice(0, 1), presets: state.presets.slice(0, 1) });
  await act(async () => { await vi.advanceTimersByTimeAsync(5001); });
  expect(document.body.textContent).toContain('用手机 App 或网页「我的 DSH」操作');
  await navTo('首页');
  expect(document.querySelector('nav .twui-team-name')?.textContent).toBe('Alpha');
  expect(document.body.textContent).toContain('开始工作');
  expect(api.use).not.toHaveBeenCalled(); expect(api.decidePhone).not.toHaveBeenCalled();
});

const settingsOf = async (team: string) => {
  await settings('账号与服务器');
  const row = [...document.querySelectorAll('.twui-item')].find(r => r.querySelector('.twui-item-title')?.firstChild?.textContent === team)!;
  await act(async () => { [...row.querySelectorAll('button')].find(b=>b.textContent==='打开工作台')!.click(); });
};

test('each membership row copies its own full local workspace path',async()=>{
  const writeText=vi.fn(); Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText}});
  await mount(); await settings('账号与服务器');
  for(const row of document.querySelectorAll('.twui-account-team-row')) {
    const path=row.querySelector('code')!.title;
    expect(path).toBe(row.querySelector('strong')?.textContent==='Beta'?'/home/ada':'/home/ada/work');
    await act(async()=>row.querySelector<HTMLButtonElement>('button[aria-label="复制工作区路径"]')!.click());
    expect(writeText).toHaveBeenLastCalledWith(path);
  }
});

test('the home header opens the team overview after remote access, without a duplicate settings action', async () => {
  const opened = vi.spyOn(window, 'open').mockImplementation(() => null);
  try {
    await mount(); await pick();
    const actions = [...document.querySelectorAll('.twui-shell-actions button')].map(button => button.textContent);
    expect(actions).toEqual(['远程访问', '管理团队']);
    expect(document.querySelector('.twui-home-team-settings')?.textContent).not.toContain('管理团队');
    const title = document.getElementById('teamwork-home-collaboration')!;
    const note = title.nextElementSibling!;
    expect(note.textContent).toBe('继续推进事项，或和团队助理开始新工作');
    expect(note.classList.contains('twui-group-note')).toBe(true);
    expect(note.nextElementSibling?.textContent).toContain('找团队助理');
    await click('管理团队');
    expect(opened).toHaveBeenCalledWith('https://example.com/teams/a/overview', '_blank', 'noopener');
  } finally {
    opened.mockRestore();
  }
});

test('the home sidebar opens the published iOS and Android apps', async () => {
  const opened = vi.spyOn(window, 'open').mockReturnValue(null);
  try {
    await mount(); await pick();
    const card = document.getElementById('teamwork-home-mobile')!.closest('section')!;
    expect(card.textContent).toContain('配对这台电脑');
    await click('App Store');
    expect(opened).toHaveBeenLastCalledWith('https://apps.apple.com/us/app/dsh-teamwork/id6836742245', '_blank', 'noopener');
    await click('Google Play');
    expect(opened).toHaveBeenLastCalledWith('https://play.google.com/store/apps/details?id=com.dshteamwork.app', '_blank', 'noopener');
  } finally { opened.mockRestore(); }
});

test('shows the team’s default workspace as a directory that can be copied or changed', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  await mount(); await settingsOf('Beta');
  const row = document.querySelector('.twui-home-workspace-line')!;
  const path = row.querySelector('.twui-home-local-path')!;
  expect(row.querySelector('.twui-home-space-name')?.textContent).toBe('Beta');
  expect(path.textContent).toBe('/home/ada');
  expect(path.getAttribute('title')).toBe('/home/ada');
  expect([...row.querySelectorAll('button')].map(button => button.getAttribute('aria-label') ?? button.textContent)).toEqual(['复制工作区路径', '更改目录']);
  expect(row.parentElement?.textContent).toContain('优先使用此目录');
  expect(row.parentElement?.textContent).not.toContain('添加工作区');
  await press('复制工作区路径');
  expect(writeText).toHaveBeenCalledWith('/home/ada');
  expect(document.body.textContent).toContain('已复制工作区路径');
  expect(api.setWorkspace).not.toHaveBeenCalled();
});

test('the visible and copyable path update after saving even before the panel refresh returns', async () => {
  await mount(); await settingsOf('Beta');
  let finish!: (value:PanelState)=>void;
  vi.mocked(api.state).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
  await click('更改目录'); await click('work'); await click('使用此目录');
  const path = document.querySelector('.twui-home-workspace-line code')!;
  expect(path.firstElementChild?.textContent).toBe('/home/ada/work'); expect(path.getAttribute('title')).toBe('/home/ada/work');
  await act(async()=>finish({...state,teams:state.teams.map(t=>t.id==='b'?{...t,workspace:'/home/ada/work'}:t)}));
});

test('desktop uses the native picker even without error metadata and respects cancellation', async () => {
  vi.mocked(host.uiWorkspace.listDirectory).mockRejectedValue({rpcError:{code:'directory-picker/unavailable'}});
  vi.mocked(host.uiWorkspace.pickDirectory).mockResolvedValueOnce(null).mockResolvedValueOnce('/home/ada/work');
  await mount(); await settingsOf('Beta');
  await click('更改目录'); expect(api.setWorkspace).not.toHaveBeenCalled();
  await click('更改目录'); expect(api.setWorkspace).toHaveBeenCalledWith('b','/home/ada/work');
  expect(host.uiWorkspace.pickDirectory).toHaveBeenCalledTimes(2);
});

test('changes only the browsed team default, including a newly registered folder; cancel preserves it', async () => {
  let current = state;
  vi.mocked(api.state).mockImplementation(async () => current);
  vi.mocked(api.setWorkspace).mockImplementation(async (id,path) => { current={...current,teams:current.teams.map(t=>t.id===id?{...t,workspace:path}:t)}; });
  await mount(); await settingsOf('Beta');
  await click('更改目录'); await click('取消'); expect(api.setWorkspace).not.toHaveBeenCalled();
  await click('更改目录'); await click('work'); await click('使用此目录'); expect(api.setWorkspace).toHaveBeenCalledWith('b','/home/ada/work');
  expect(document.querySelector('.twui-home-local-path')?.getAttribute('title')).toBe('/home/ada/work');
  await click('更改目录'); await click('Demo'); await click('使用此目录');
  expect(host.workspaces.create).toHaveBeenCalledWith({path:'/home/ada/Demo'});
  expect(api.setWorkspace).toHaveBeenLastCalledWith('b','/home/ada/Demo'); expect(api.setAccess).not.toHaveBeenCalled();
});

test('My usage shows the member’s own use of the browsed team as the console does, in whole points, and their budget', async () => {
  vi.mocked(api.teamUsage).mockResolvedValue({
    since: '2026-10-21T00:00:00Z',
    totals: { calls: 12, points: '1234.916349266', unpriced: 1, input: 24000, cacheRead: 8000, output: 6000, reasoning: 2000 },
    days: [{ day: '2026-11-19', calls: 2, points: '0.4' }, { day: '2026-11-20', calls: 10, points: '1234.516349266' }],
    sources: [
      { kind: 'model', name: 'Claude Opus', labels: {}, calls: 10, points: '1234.5', input: 20000, output: 5000 },
      { kind: 'meter', name: 'cloud.computer', labels: { 'zh-CN': '云电脑' }, calls: 2, points: '0.4', input: 0, output: 0 },
    ],
    budget: { remaining: '96.5', state: 'known', resetAt: '2026-12-01T00:00:00Z', tokenLimited: false, exhausted: false },
    nearLimit: [{ scope: 'member', period: 'month', threshold: 80 }],
  });
  await mount(); await settingsOf('Alpha');
  // The team's settings keep where it works and what syncs; its usage is a page of the navigation, as in the console.
  expect(document.body.textContent).toContain('团队工作区');
  expect(document.body.textContent).not.toContain('每日积分');
  expect(api.teamUsage).not.toHaveBeenCalled();
  expect(document.querySelector('.twui-select-trigger')!.textContent).toContain('Alpha');
  expect(document.body.textContent).toContain('开始工作');
  await navTo('我的用量');
  expect(api.teamUsage).toHaveBeenCalledWith('a', 30);
  const text = document.body.textContent!;
  for (const shown of ['Alpha', '近 30 天', '1,235', '24,000', '其中缓存命中 8,000', '6,000', '其中推理 2,000', '每日用量', '当前额度', '按 DSH', 'Claude Opus', '云电脑', '<1', '预算剩余 97 积分', '你的本月预算已用 80%']) expect(text).toContain(shown);
  const models = document.querySelectorAll('table[aria-label="按模型与服务"] tbody tr');
  expect(models[0]?.textContent).toContain('20,000'); expect(models[0]?.textContent).toContain('5,000');
  expect(models[1]?.textContent).toContain('云电脑');
  expect(models[0]?.querySelector('.twui-provider-mark svg')).not.toBeNull();
  expect(models[1]?.querySelector('.twui-provider-mark')).toBeNull();
  expect(document.querySelector('.twui-shell-content > .twui-usage')).not.toBeNull();
  expect(document.querySelector('.twui-usage-daily-head + .twui-usage-readout')).not.toBeNull();
  expect(text).not.toContain('本期用量');
  expect(document.querySelector('[role="group"][aria-label="时间范围"]')?.parentElement?.querySelector('p')?.textContent).toContain('2026');
  expect(text.indexOf('当前额度')).toBeLessThan(text.indexOf('每日用量'));
  expect(text.indexOf('每日用量')).toBeLessThan(text.indexOf('按 DSH'));
  expect(text.indexOf('按 DSH')).toBeLessThan(text.indexOf('按模型与服务'));
  // Amounts are whole points everywhere on the page.
  expect(text).not.toMatch(/\d\.\d+ ?积分|1234\.9|96\.5/);
  // A meter shows by its name in the panel's language, never by its key.
  expect(text).not.toContain('cloud.computer');
});

test('My usage shows zero-point calls, DSH totals, period changes and retries without call details', async () => {
  vi.mocked(api.teamUsage).mockResolvedValue({
    since: '2026-11-06T00:00:00Z', until: '2026-12-06T00:00:00Z', timezone: 'UTC',
    totals: { calls: 33, points: '0', unpriced: 0, input: 100, cacheRead: 80, output: 20, reasoning: 0 },
    days: [{ day: '2026-12-05', calls: 33, points: '0' }],
    sources: [{ kind: 'model', name: 'MiniMax', labels: {}, calls: 33, points: '0' }],
    computers: [{ id: 'relay:one', name: 'My laptop', calls: 30, points: '0', input: 90, output: 18 }, { id: '', name: '', calls: 3, points: '0', input: 10, output: 2 }],
    budget: { remaining: null, state: 'unlimited', resetAt: null, tokenLimited: false, exhausted: false }, nearLimit: [],
  });
  await mount(); await pick(); await navTo('我的用量');
  expect(document.body.textContent).toContain('My laptop');
  expect(document.body.textContent).toContain('未记录 DSH');
  expect(document.body.textContent).not.toContain('没有调用');
  expect(document.body.textContent).not.toContain('最近调用');
  expect(document.body.textContent).not.toContain('当前额度');
  expect(document.body.textContent).not.toContain('在 Web 控制台打开');
  const header = document.querySelector('.twui-shell-header')!;
  expect(header.querySelector('.twui-shell-meta')?.textContent).toBe('仅统计你在当前团队的用量');
  expect(header.textContent).not.toContain('Demo');
  expect(header.querySelector('.twui-shell-actions button')?.textContent).toBe('刷新');
  expect(document.querySelector('.twui-usage-periods')).not.toBeNull();
  expect(document.querySelectorAll('.twui-usage-table')).toHaveLength(2);
  expect(document.querySelector('button[aria-label*="33 次"]')).not.toBeNull();
  await click('近 7 天'); expect(api.teamUsage).toHaveBeenLastCalledWith('a', 7);
  vi.mocked(api.teamUsage).mockRejectedValueOnce(new Error('offline'));
  await click('刷新'); expect(document.body.textContent).toContain('暂时读取不到');
  await click('重试'); expect(document.body.textContent).toContain('My laptop');
});

test('My usage says so when the usage cannot be read, and why', async () => {
  vi.mocked(api.teamUsage).mockRejectedValue(new Error('团队摘要暂不可用。 (teams/b/usage/stats: HTTP 403)'));
  await mount(); await settingsOf('Beta'); await navTo('我的用量');
  expect(api.teamUsage).toHaveBeenCalledWith('b', 30);
  expect(document.body.textContent).toContain('暂时读取不到');
  expect(document.body.textContent).toContain('teams/b/usage/stats: HTTP 403');
});

test('the navigation follows the console’s workspace: home, loops, artifacts, knowledge, my usage, then each kind of resource', async () => {
  await mount(); await pick();
  const labels = [...document.querySelectorAll<HTMLButtonElement>('nav button')].map(b => b.getAttribute('aria-label')).filter(Boolean);
  const order = ['首页', '协作事项', '共享页面', '知识文档', '我的用量', 'DSH 预设', 'DSH 插件', 'Skill 技能', 'MCP 连接器'];
  expect(labels.filter(label => order.includes(label!))).toEqual(order);
});

test('the loops header shows its introduction instead of the team name', async () => {
  await mount(); await pick(); await navTo('协作事项');
  const header = document.querySelector('.twui-shell-header')!;
  expect(header.querySelector('.twui-shell-meta')?.textContent).toBe('向同事发起一件事，一起推进，直到留下清晰的结果。');
  expect(header.textContent).not.toContain('Alpha');
});

test('the artifacts header shows the page lead instead of the team name', async () => {
  await mount(); await pick(); await navTo('共享页面');
  const lead = '团队的智能体做出来、给人看的成果。想改哪一页，回到它的会话里说一句。';
  const header = document.querySelector('.twui-shell-header')!;
  expect(header.querySelector('.twui-shell-meta')?.textContent).toBe(lead);
  expect(header.textContent).not.toContain('Alpha');
  expect(document.querySelector('.twui-artifact-list-head')).toBeNull();
  expect(document.querySelector('.twui-artifacts')?.firstElementChild?.className).toBe('twui-artifact-tabs');
  expect(document.querySelector('.twui-artifact-tabs [role=tab][data-align-end]')?.textContent).toBe('已归档');
  expect(header.querySelector('.twui-artifact-layout [role=radio][aria-checked=true]')).not.toBeNull();
});

test('knowledge space loads in the shell header and the space content grid', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, knowledge });
  const tree = { canCreateSpace: false, spaces: [{ id: 'sp1', name: 'Handbook', reading: 'team', canEdit: false, templatesFolderId: '', ownerId: 'u2', edits: 'direct', folders: [], documents: [] }] };
  let finish!: () => void;
  const loading = new Promise<void>(resolve => { finish = resolve; });
  vi.mocked(api.team).mockImplementation(async (_method, path) => {
    if (path === 'teams/a/knowledge') { await loading; return tree; }
    return path.endsWith('/proposals') ? { proposals: [] } : path.endsWith('/mentions') ? { documents: [] } : { members: [] };
  });
  await mount(); await pick(); await navTo('知识文档');
  const header = document.querySelector('.twui-shell-header')!;
  expect(header.querySelector('.twui-shell-title .twui-skeleton')).not.toBeNull();
  expect(header.querySelector('.twui-shell-meta .twui-skeleton')).not.toBeNull();
  expect(header.querySelectorAll('.twui-shell-actions .twui-skeleton')).toHaveLength(3);
  expect(header.querySelector('button')).toBeNull();
  const body = document.querySelector('.twui-kb-space-skeleton')!;
  expect(body.querySelector('.twui-kb-home .twui-loading-rows')).not.toBeNull();
  expect(body.querySelector('.twui-kb-home .twui-kb-card')).not.toBeNull();

  await act(async () => { finish(); });
  expect(header.querySelector('.twui-shell-title')?.textContent).toBe('Handbook');
  expect(header.querySelector('.twui-shell-actions')).toBeNull();
  expect(document.querySelector('.twui-kb-space-skeleton')).toBeNull();
});

test('an empty first space still leads to a proposal to create its first document', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, knowledge });
  const none = { count: 0, through: null, seen: null };
  const space = { id: 'sp1', name: 'Empty space', reading: 'team', canEdit: true, templatesFolderId: '', ownerId: 'u2', edits: 'direct', folders: [], documents: [] };
  const proposal = { id: 'p', spaceId: space.id, documentId: '', documentTitle: 'Proposed first page', author: { id: 'other', name: 'Lee' },
    state: 'pending', canDecide: true, actor: 'person', baseVersion: 0, createdAt: '2026-12-17T00:00:00Z' };
  vi.mocked(api.team).mockImplementation(async (_, path) => {
    if (path === 'attention') return { teams: [{ teamId: 'a', actions: { loops: 0, proposals: 1, joinRequests: 0 },
      fresh: { artifactShares: none, knowledgeMentions: none, knowledgeEdits: none }, extensions: {} }] };
    if (path === 'teams/a/knowledge') return { canCreateSpace: false, spaces: [space] };
    if (path.endsWith('/proposals')) return { proposals: [proposal] };
    return { members: [], documents: [], changes: [], entries: [] };
  });
  await mount(); await pick(); await navTo('知识文档');
  expect(document.querySelector('nav [aria-label="知识文档"] .twui-signal-dot')).not.toBeNull();
  await click('1 项待审批');
  expect(document.querySelector('.twui-resource-list')?.textContent).toContain(proposal.documentTitle);
});

test('a new login in the same team takes its own mention mark on the first Knowledge render', async () => {
  vi.useFakeTimers();
  const mentionedAt = '2026-12-16T00:00:00Z';
  const doc = { id: 'page', folderId: '', title: 'Design', currentVersion: 1, updatedAt: mentionedAt, updatedBy: { id: 'other', name: 'Kim' } };
  const space = { id: 'sp1', name: 'Handbook', reading: 'team', canEdit: false, templatesFolderId: '', ownerId: 'other', edits: 'direct', folders: [], documents: [doc] };
  const none = { count: 0, through: null, seen: null };
  let seen: string | null = mentionedAt;
  vi.mocked(api.state).mockResolvedValue({ ...state, knowledge });
  vi.mocked(api.team).mockImplementation(async (_, path) => {
    if (path === 'attention') return { teams: [{ teamId: 'a', actions: { loops: 0, proposals: 0, joinRequests: 0 },
      fresh: { artifactShares: none, knowledgeMentions: { count: seen ? 0 : 1, seen, through: mentionedAt, documents: seen ? [] : [{ spaceId: space.id, documentId: doc.id, through: mentionedAt }] }, knowledgeEdits: none }, extensions: {} }] };
    if (path === 'teams/a/knowledge') return { canCreateSpace: false, spaces: [space] };
    if (path.endsWith('/mentions')) return { documents: [{ ...doc, spaceId: space.id, mentionedAt, snippet: '' }] };
    return { members: [], proposals: [], changes: [], entries: [] };
  });
  await mount(); await pick(); await navTo('知识文档');
  const dots = () => document.querySelectorAll('.twui-kb-space-documents .twui-info-dot');
  expect(document.querySelector('.twui-kb-space-documents')?.textContent).toContain('Design');
  expect(dots()).toHaveLength(0);
  seen = null;
  vi.mocked(api.profile).mockResolvedValue({ ...profile, id: 'next-member' });
  vi.mocked(api.state).mockResolvedValue({ ...state, knowledge, authRevision: state.authRevision + 1 });
  await act(async () => { await vi.advanceTimersByTimeAsync(5001); });
  expect(dots()).toHaveLength(1);
});

test('only a visible, loaded current version clears its own mention, preserving updates in other spaces', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, knowledge });
  vi.mocked(api.knowledgeCopy).mockResolvedValue(null);
  vi.mocked(api.knowledgeFiles).mockRejectedValue(new Error('Unavailable'));
  const through = '2026-12-17T00:00:00Z';
  const who = { id: 'u2', name: 'Lee', handle: 'lee', image: null };
  const page = { id: 'page', folderId: '', title: 'Design', icon: '', currentVersion: 2, updatedAt: through, updatedBy: who };
  const space = { id: 's1', name: 'Handbook', reading: 'team', canEdit: false, templatesFolderId: '', ownerId: 'u2', edits: 'direct', folders: [], documents: [page] };
  const posts: unknown[] = [];
  const mentions = [{ spaceId: 's1', documentId: 'page', through }, { spaceId: 's2', documentId: 'other', through }];
  let createdAt = '2026-12-16T00:00:00Z';
  vi.mocked(api.team).mockImplementation(async (_, path, options) => {
    if (path === 'attention') return { teams: [{ teamId: 'a', actions: { loops: 0, proposals: 0, joinRequests: 0 },
      fresh: { artifactShares: { count: 0 }, knowledgeMentions: { count: mentions.length, through, seen: null, documents: mentions.slice() }, knowledgeEdits: { count: 0 } }, extensions: {} }] };
    if (path === 'teams/a/seen') { posts.push(options?.body); mentions.shift(); return {}; }
    if (path === 'teams/a/knowledge') return { canCreateSpace: false, spaces: [space] };
    if (path.endsWith('/documents/page')) return { ...page, spaceId: 's1', version: 2, text: 'Read me', versions: [{ number: 2, author: who, createdAt }], attachments: [], backlinks: [] };
    return { members: [], proposals: [], changes: [], entries: [], documents: [], comments: [] };
  });
  await mount(); await pick(); await navTo('知识文档');
  const spaces = () => [...document.querySelectorAll('.twui-nav-sub:has(.twui-info-dot)')].map(node => node.textContent);
  expect(spaces()).toEqual(['Handbook', 'Sales']);
  expect(document.querySelector('.twui-kb-space-documents .twui-info-dot')).not.toBeNull();
  const read = async () => act(async () => document.querySelector<HTMLButtonElement>('.twui-kb-space-documents .twui-kb-row')!.click());
  await read();
  expect(posts).toEqual([]);
  await act(async () => document.querySelector<HTMLButtonElement>('.twui-kb-back')!.click());
  const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
  try {
    createdAt = through;
    await read();
    expect(posts).toEqual([]);
    visibility.mockReturnValue('visible');
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(posts).toEqual([{ area: 'knowledgeMentions', documentId: 'page', through }]);
    expect(spaces()).toEqual(['Sales']);
    await act(async () => document.querySelector<HTMLButtonElement>('.twui-kb-back')!.click());
    expect(document.querySelector('.twui-kb-space-documents .twui-info-dot')).toBeNull();
  } finally { visibility.mockRestore(); }
});

test('opening an unrelated space cannot acknowledge agent edits in an owned space', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, knowledge });
  const through = '2026-12-17T00:00:00Z';
  const none = { count: 0, seen: null, through: null };
  const space = { id: 's1', name: 'Handbook', reading: 'team', canEdit: false, templatesFolderId: '', ownerId: 'other', edits: 'direct', folders: [], documents: [] };
  const posts: unknown[] = [];
  vi.mocked(api.team).mockImplementation(async (_, path, options) => {
    if (path === 'attention') return { teams: [{ teamId: 'a', actions: { loops: 0, proposals: 0, joinRequests: 0 },
      fresh: { artifactShares: none, knowledgeMentions: none, knowledgeEdits: posts.length ? none : { count: 1, seen: null, through, documents: [{ spaceId: 's2', documentId: 'other', through }] } }, extensions: {} }] };
    if (path === 'teams/a/seen') { posts.push(options?.body); return {}; }
    if (path === 'teams/a/knowledge') return { canCreateSpace: true, spaces: [space, { ...space, id: 's2', name: 'Sales', ownerId: profile.id }] };
    return { members: [], proposals: [], changes: [], entries: [], documents: [] };
  });
  await mount(); await pick(); await navTo('知识文档');
  expect(posts).toEqual([]);
  expect(document.querySelector('.twui-nav-item-with-action > .twui-nav-count .twui-info-dot')).not.toBeNull();
  const sales = document.querySelector<HTMLButtonElement>('.twui-nav-sub:has(.twui-info-dot)')!;
  expect(sales.textContent).toBe('Sales');
  await act(async () => sales.click());
  expect(posts).toEqual([{ area: 'knowledgeEdits', through }]);
  expect(document.querySelector('.twui-nav-sub .twui-info-dot')).toBeNull();
});

test('opening a space keeps mentions fresh; their list keeps marking only new mentions after acknowledging them', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, knowledge });
  const none = { count: 0, through: null, seen: null };
  const through = '2026-12-17T00:00:00Z';
  const before = '2026-12-16T00:00:00Z';
  const space = { id: 'sp1', name: 'Handbook', reading: 'team', canEdit: false, templatesFolderId: '', ownerId: 'u2', edits: 'direct', folders: [], documents: [] };
  const acknowledged: unknown[] = [];
  vi.mocked(api.team).mockImplementation(async (_, path, options) => {
    if (path === 'attention') return { teams: [{ teamId: 'a', actions: { loops: 0, proposals: 0, joinRequests: 0 },
      fresh: { artifactShares: none, knowledgeMentions: acknowledged.length ? { ...none, seen: through } : { count: 1, through, seen: before }, knowledgeEdits: none }, extensions: {} }] };
    if (path === 'teams/a/seen') { acknowledged.push(options?.body); return {}; }
    if (path === 'teams/a/knowledge') return { canCreateSpace: false, spaces: [space] };
    if (path.endsWith('/mentions')) return { documents: [before, through, through].map((mentionedAt, i) => ({ id: `d${i}`, title: `Page ${i}`, spaceId: space.id, mentionedAt, mentionSeen: i === 2, updatedAt: through, snippet: '' })) };
    return { members: [], proposals: [], changes: [], entries: [] };
  });
  await mount(); await pick(); await navTo('知识文档');
  expect(acknowledged).toEqual([]);
  await click('全部空间中有 1 条新提及');
  expect(acknowledged).toEqual([{ area: 'knowledgeMentions', through }]);
  expect(document.querySelectorAll('.twui-resource-list .twui-info-dot')).toHaveLength(1);
  expect(document.querySelector('.twui-resource-list strong')?.textContent).toBe('Page 1');
});

test('returns from a session to the last Teamwork page and knowledge location', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, knowledge });
  const tree = { canCreateSpace: false, spaces: [{ id: 'sp1', name: 'Handbook', reading: 'team', canEdit: false, templatesFolderId: '', ownerId: 'u2', edits: 'direct', folders: [], documents: [] }] };
  vi.mocked(api.team).mockImplementation(async (_method, path) =>
    path === 'teams/a/knowledge' ? tree : path.endsWith('/proposals') ? { proposals: [] }
    : path.endsWith('/activity') ? { entries: [] } : path.endsWith('/changes') ? { changes: [] }
    : path.endsWith('/mentions') ? { documents: [] } : { members: [] });
  await mount(); await pick(); await navTo('知识文档');
  expect(document.querySelector('.twui-shell-title')?.textContent).toBe('Handbook');

  expect(document.querySelector('.twui-shell-meta')?.textContent).toContain('全团队可读');
  expect(document.querySelector('.twui-shell-meta')?.textContent).toContain('0 篇文档 · 0 个文件夹');
  expect(document.querySelector('.twui-shell-actions')).toBeNull();
  expect(document.querySelector('.twui-kb-page h2')).toBeNull();

  act(() => root.unmount());
  await mount();
  expect(document.querySelector('.twui-shell-title')?.textContent).toBe('Handbook');
  expect(document.querySelector('.twui-kb-spaces')).toBeNull();
});

test('new space is an action beside Knowledge instead of a child entry', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, knowledge });
  vi.mocked(api.sync).mockResolvedValue(undefined);
  const tree = { canCreateSpace: true, spaces: [{ id: 'sp1', name: 'Handbook', reading: 'team', canEdit: true, templatesFolderId: '', ownerId: 'u2', edits: 'direct', folders: [], documents: [] }] };
  vi.mocked(api.team).mockImplementation(async (_method, path) =>
    _method === 'POST' && path === 'teams/a/knowledge/spaces' ? { id: 'sp2' }
    : path === 'teams/a/knowledge' ? tree : path.endsWith('/proposals') ? { proposals: [] }
    : path.endsWith('/activity') ? { entries: [] } : path.endsWith('/changes') ? { changes: [] }
    : path.endsWith('/mentions') ? { documents: [] } : { members: [] });
  await mount(); await pick();
  const action = document.querySelector<HTMLButtonElement>('nav button[aria-label="新建空间"]')!;
  expect(action).not.toBeNull();
  expect(action.textContent).toBe('空间');
  expect(action.closest('.twui-nav-item-with-action')?.querySelector('[aria-label="知识文档"]')).not.toBeNull();
  expect(action.closest('.twui-nav-item-with-action')?.querySelector('.twui-nav-count')).toBeNull();
  expect(document.querySelector('.twui-nav-children')).not.toBeNull();
  expect([...document.querySelectorAll('.twui-nav-sub')].some(item => item.textContent === '新建空间')).toBe(false);
  await act(async () => { action.click(); });
  expect(document.querySelector('.twui-confirm')?.textContent).toContain('新建空间');
  expect(document.querySelector('.twui-confirm input[aria-label="空间名称"]')?.classList.contains('twui-kb-create-space-input')).toBe(true);
  expect(document.querySelector('.twui-confirm')?.textContent).toContain('新空间对全队可读');
  expect(document.querySelector('.twui-confirm')?.textContent).toContain('最多 80 个字符');
  expect(document.querySelector('.twui-kb-page')).toBeNull();
  expect(document.querySelector('.twui-shell-title')?.textContent).toContain('Alpha');
  const create = [...document.querySelectorAll<HTMLButtonElement>('.twui-confirm button')].find(button => button.textContent === '创建')!;
  expect(create.disabled).toBe(true);
  await input('.twui-confirm input[aria-label="空间名称"]', 'New space');
  expect(create.disabled).toBe(false);
  await click('创建');
  expect(api.team).toHaveBeenCalledWith('POST', 'teams/a/knowledge/spaces', { body: { name: 'New space' } });
  expect(api.sync).toHaveBeenCalledTimes(1);
});

test('deleting a space automatically syncs and refreshes the panel', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, knowledge });
  vi.mocked(api.sync).mockResolvedValue(undefined);
  let removed = false;
  const space = { id: 'sp1', name: 'Handbook', reading: 'team', canEdit: true, templatesFolderId: '', ownerId: 'u2', edits: 'direct', folders: [], documents: [] };
  vi.mocked(api.team).mockImplementation(async (method, path) => {
    if (method === 'DELETE' && path.endsWith('/spaces/sp1')) { removed = true; return {}; }
    if (path === 'teams/a/knowledge') return { canCreateSpace: true, spaces: removed ? [] : [space] };
    if (path.endsWith('/proposals')) return { proposals: [] };
    if (path.endsWith('/activity')) return { entries: [] };
    if (path.endsWith('/changes')) return { changes: [] };
    if (path.endsWith('/mentions')) return { documents: [] };
    if (path.endsWith('/access')) return { reading: 'team', readers: [], editors: [] };
    return { members: [] };
  });
  await mount(); await pick(); await navTo('知识文档');
  expect([...document.querySelectorAll('.twui-shell-actions button')].map(button => button.textContent))
    .toEqual(['新建文档', '新建文件夹', '设置']);
  await click('设置');
  await click('删除空间');
  await input('.twui-confirm input[aria-label="空间名称"]', 'Handbook');
  await act(async () => { [...document.querySelectorAll<HTMLButtonElement>('.twui-confirm button')].find(button => button.textContent === '删除空间')!.click(); });
  expect(api.team).toHaveBeenCalledWith('DELETE', 'teams/a/knowledge/spaces/sp1');
  expect(api.sync).toHaveBeenCalledTimes(1);
});

test('knowledge home is only a guide when no space exists', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, knowledge });
  vi.mocked(api.team).mockImplementation(async (_method, path) =>
    path === 'teams/a/knowledge' ? { canCreateSpace: true, spaces: [] }
    : path.endsWith('/proposals') ? { proposals: [] } : { members: [] });
  await mount(); await pick(); await navTo('知识文档');
  expect(document.querySelector('.twui-kb-empty-guide')?.textContent).toContain('创建第一个空间');
  expect(document.querySelector('.twui-kb-feed')).toBeNull();
  expect(document.querySelector('.twui-kb-spaces')).toBeNull();
  expect(document.querySelector('.twui-kb-ask, .twui-kb-home input[type="search"]')).toBeNull();
  await click('新建空间');
  expect(document.querySelector('.twui-confirm')?.textContent).toContain('新建空间');
  expect(document.querySelector('.twui-kb-empty-guide')).not.toBeNull();
});

test('locks pairing generation and lets the member hide a still-valid code', async () => {
  let resolve!: (value: { code: string; link: string; expiresAt: string }) => void;
  vi.mocked(api.pairPhone).mockReturnValue(new Promise(r => { resolve = r; }));
  await mount(); await settings('设备与远程访问'); await click('配对新设备'); await click('配对新设备');
  expect(api.pairPhone).toHaveBeenCalledTimes(1);
  await act(async () => resolve({ code: '12345678', link: 'dshteamwork://pair?code=12345678', expiresAt: new Date(Date.now() + 60000).toISOString() }));
  expect(document.body.textContent).toContain('扫码或输入'); await click('取消');
  expect(document.querySelector('[aria-label="配对二维码"]')).toBeNull();
});

test('retries rejecting a request, then confirms a new request and revokes the resulting pairing', async () => {
  const pending = { id: 'phone', deviceName: 'Test phone', safetyCode: '1234 5678', phoneConfirmed: true, status: 'pending' as const, createdAt: new Date().toISOString(), lastUsedAt: null };
  let current: PanelState = { ...state, phones: [pending] };
  vi.mocked(api.state).mockImplementation(async () => current);
  vi.mocked(api.decidePhone).mockRejectedValueOnce(new Error('Relay offline')).mockImplementation(async (id, accept) => {
    current = { ...current, phones: accept ? [{ ...pending, status: 'confirmed' }] : [] };
  });
  vi.mocked(api.revokePhone).mockImplementation(async () => { current = { ...current, phones: [] }; });
  await mount(); await settings('设备与远程访问');
  // The request is step two, its safety code on its own line.
  expect(document.body.textContent).toContain('Test phone 请求配对');
  expect(document.body.textContent).toContain('1234 5678');
  await click('拒绝'); expect(document.body.textContent).toContain('等待你确认');
  await click('拒绝'); expect(document.body.textContent).not.toContain('等待你确认');
  current = { ...current, phones: [pending] };
  await navTo('首页'); await press('刷新'); await settings('设备与远程访问'); await click('确认配对');
  expect(document.body.textContent).toContain('Test phone 已配对');
  expect(document.body.textContent).not.toContain('等待你确认');
  await click('解除配对'); await act(async () => document.querySelector<HTMLButtonElement>('.twui-confirm [data-variant="primary"]')!.click());
  // With no device left, the page explains pairing in three steps again.
  expect(document.body.textContent).toContain('在手机或浏览器上用这台电脑的 DSH');
});

test('profile read retry stays on the account page instead of opening onboarding', async () => {
  vi.mocked(api.profile).mockRejectedValueOnce(new Error('Profile offline')).mockResolvedValueOnce(profile);
  await mount(); await settings('账号与服务器'); await click('重试');
  expect(document.querySelector('.twui-account-identity strong')?.textContent).toBe('Ada');
  expect(document.body.textContent).not.toContain('先从哪个团队开始');
});

test('hides a consumed code when a new pending phone replaces another pending phone', async () => {
  vi.useFakeTimers();
  const phone = { id: 'old', deviceName: 'Old request', status: 'pending' as const, createdAt: new Date().toISOString(), lastUsedAt: null };
  let current: PanelState = { ...state, phones: [phone] };
  vi.mocked(api.state).mockImplementation(async () => current);
  vi.mocked(api.pairPhone).mockResolvedValue({ code: '12345678', link: 'dshteamwork://pair?code=12345678', expiresAt: new Date(Date.now() + 60000).toISOString() });
  await mount(); await settings('设备与远程访问'); await click('配对新设备');
  expect(document.querySelector('[aria-label="配对二维码"]')).not.toBeNull();
  current = { ...current, phones: [{ ...phone, id: 'new', deviceName: 'New request' }] };
  await act(async () => { await vi.advanceTimersByTimeAsync(5001); });
  expect(document.querySelector('[aria-label="配对二维码"]')).toBeNull();
  expect(document.body.textContent).toContain('New request');
});

test('chooses a team, filters its resources without changing sessions, and shows the account identity', async () => {
  vi.mocked(api.state).mockResolvedValue(state); vi.mocked(api.profile).mockResolvedValue(profile);
  await mount(); expect(document.body.textContent).toContain('先从哪个团队开始');
  await act(async () => document.querySelector('article button')!.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  expect(document.querySelector('.twui-shell-header')?.textContent).toContain('Alpha');
  expect(document.querySelector('.twui-home-presets')).toBeNull();
  expect(api.use).not.toHaveBeenCalled(); expect(host.uiWorkspace.startSession).not.toHaveBeenCalled();
  // The team menu leads the navigation; sync and refresh sit in the home page's thin footer.
  expect(document.querySelector('nav .twui-select')).not.toBeNull();
  expect(document.querySelector('nav button[aria-label="刷新"]')).toBeNull();
  expect(document.querySelector('.twui-shell-footer button[aria-label="刷新"]')).not.toBeNull();
  expect(document.querySelector('header')!.textContent).toContain('Alpha');
  expect(document.querySelector('header')!.textContent).toContain('从这里开始今天的工作。');
  await settings('账号与服务器');
  const account = document.querySelector('.twui-account')!;
  expect(account.textContent).toContain(profile.email);
  expect(account.querySelector('#teamwork-locale')).toBeNull();
  expect(account.querySelector('input, form')).toBeNull();
  expect(account.querySelector('a[target="_blank"]')?.getAttribute('href')).toBe(`${state.server}/account`);
  // Memberships are listed with the account; each opens its team home.
  const rows = [...document.querySelectorAll('.twui-item')].filter(row => row.querySelector('.twui-badge'));
  expect(rows.map(row => row.querySelector('.twui-item-title')?.textContent)).toEqual(['Alpha', 'Beta']);
  const beta = rows.find(row => row.querySelector('.twui-item-title')?.textContent === 'Beta')!;
  await act(async () => { [...beta.querySelectorAll('button')].find(b=>b.textContent==='打开工作台')!.click(); });
  await navTo('首页');
  expect(document.querySelector('.twui-shell-header')?.textContent).toContain('Beta');
  expect(document.querySelector('.twui-shell-header')?.textContent).not.toContain('Alpha');
  await settings('设备与远程访问'); expect(document.body.textContent).toContain('用手机 App 或网页「我的 DSH」操作');
  // A resource page stays open while the panel is away.
  await navTo('DSH 插件');
  const current = () => [...document.querySelectorAll<HTMLButtonElement>('nav button')].find(b => b.getAttribute('aria-current') === 'page')?.getAttribute('aria-label');
  expect(current()).toBe('DSH 插件');
  act(() => root.unmount());
  await mount();
  expect(current()).toBe('DSH 插件');
});

test('keeps language settings in DSH rather than duplicating them in the account panel', async () => {
  await mount(); await settings('账号与服务器');
  expect(document.querySelector('#teamwork-locale')).toBeNull();
  expect(document.querySelector('.twui-account-language')).toBeNull();
  expect(document.querySelector('.twui-account-identity')?.textContent).toContain(profile.email);
});

test('never overlaps state polling while a slow request is pending', async () => {
  vi.useFakeTimers(); vi.mocked(api.state).mockReturnValue(new Promise(() => {}));
  await mount();
  await act(async () => { await vi.advanceTimersByTimeAsync(20000); });
  expect(api.state).toHaveBeenCalledTimes(1);
});

test('switching resource teams discards a late summary and does not block resource rendering', async () => {
  let finish!: (value: Awaited<ReturnType<typeof api.summary>>) => void;
  vi.mocked(api.summary).mockImplementation(id => id === 'a' ? new Promise(resolve => { finish = resolve; }) : Promise.resolve({ points: '8', budget: { remaining: '2', state: 'known', resetAt: null, tokenLimited: false, exhausted: false } }));
  await mount(); await click('选择团队');
  const select = async (index: number) => {
    await act(async () => document.querySelector<HTMLButtonElement>('.twui-select-trigger')!.click());
    await act(async () => document.querySelector(`[role="option"][data-index="${index}"]`)!.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  };
  expect(document.querySelector('.twui-shell-header')?.textContent).toContain('Alpha');
  await select(1); expect(document.body.textContent).toContain('预算剩余 2 积分');
  await act(async () => finish({ points: '1', budget: { remaining: '999', state: 'known', resetAt: null, tokenLimited: false, exhausted: false } }));
  expect(document.querySelector('.twui-shell-footer')?.textContent).not.toContain('999');
  expect(api.use).not.toHaveBeenCalled();
});

test('falls back to the host language only when DSH locale is unavailable', async () => {
  vi.useFakeTimers();
  vi.mocked(api.state).mockResolvedValue({ ...state, locale: 'en' });
  await mount();
  expect(document.body.textContent).toContain('Which team first?');
  expect(document.body.textContent).not.toMatch(/[\u4e00-\u9fff]/);
  vi.mocked(api.state).mockResolvedValue(state);
  await act(async () => { await vi.advanceTimersByTimeAsync(5001); });
  expect(document.body.textContent).toContain('先从哪个团队开始');
});

test('words a request that never reached the host in the panel’s language', async () => {
  const { HostUnreachable } = await import('../../src/web/api.js');
  vi.mocked(api.state).mockResolvedValueOnce({ ...state, locale: 'en' }).mockRejectedValue(new HostUnreachable('not-loaded'));
  vi.mocked(api.sync).mockRejectedValue(new HostUnreachable('offline'));
  await mount(); await click('Choose'); await press('Refresh');
  expect(document.querySelector('.twui-toast')?.textContent).toContain('Cannot reach DSH.');
  expect(document.querySelector('.twui-status-notice [role="alert"]')?.textContent).toContain('Restart DSH.');
});

test('finds the selected team assistant from home and leads the preset grid with it', async () => {
  const assistant = { ...state.presets[0], id: 'assistant-a', name: 'Alpha assistant', assistant: true };
  vi.mocked(api.state).mockResolvedValue({ ...state, locale: 'en', presets: [assistant, ...state.presets] });
  await mount(); await click('Choose');
  const featured = [...document.querySelectorAll<HTMLButtonElement>('button')].find(b => b.textContent?.includes('Find team assistant'))!;
  expect(featured.disabled).toBe(false);
  expect(document.querySelector('.twui-home-presets')).toBeNull();
  expect(document.body.textContent).not.toContain('Preset b');
  await act(async () => featured.click());
  // Team a's default folder is a DSH workspace, so the session opens there.
  expect(host.uiWorkspace.startSession).toHaveBeenCalledWith('ws-work', { agentPreset: 'team:a:assistant-a' });
  // On the presets page the assistant is the grid's first card, with nothing to install or remove.
  await navTo('Presets');
  const cards = [...document.querySelectorAll('.twui-team-card')];
  expect(cards[0]?.querySelector('h4')?.textContent).toBe('Alpha assistant');
  // Asking it is the card's one action; its details wait in the menu.
  expect(cardButtons(cards[0]!)).toEqual(['Ask the assistant']);
  expect((await cardMenu(cards[0]!)).map(b => b.textContent)).toEqual(['Details']);
  expect(document.querySelector('.twui-featured')).toBeNull();
  // The team's other presets follow as cards: what syncs here shows even before the catalogue lists it.
  const card = cards.find(c => c.querySelector('h4')?.textContent === 'Preset a');
  expect(card?.querySelector('.twui-team-card-meta')?.textContent).toContain('v1');
  expect(card?.textContent).toContain('On this DSH');
});

test('still offers a new session with the assistant while the open session already uses it', async () => {
  const assistant = { ...state.presets[0], id: 'assistant-a', name: 'Alpha assistant', assistant: true };
  const session = { id: 's1', model: null, preset: { id: 'assistant-a', teamId: 'a', name: 'Alpha assistant', version: 1 }, started: false, produced: { artifacts: 0, proposals: 0 } };
  vi.mocked(api.state).mockResolvedValue({ ...state, locale: 'en', session, presets: [assistant, ...state.presets] });
  await mount(); await click('Choose');
  const featured = [...document.querySelectorAll<HTMLButtonElement>('button')].find(b => b.textContent?.includes('Find team assistant'))!;
  expect(featured.textContent).not.toContain('In use'); expect(featured.textContent).not.toContain('Use here');
  await act(async () => featured.click());
  expect(host.uiWorkspace.startSession).toHaveBeenLastCalledWith('ws-work', { agentPreset: 'team:a:assistant-a' });
});

test('a preset always starts a session, even the one a started open session uses, and never switches the open one', async () => {
  const session = { id: 's1', model: null, preset: { id: 'preset-a', teamId: 'a', name: 'Preset a', version: 1 }, started: true, produced: { artifacts: 0, proposals: 0 } };
  vi.mocked(api.state).mockResolvedValue({ ...state, locale: 'en', session });
  await mount(); await click('Choose');
  await navTo('Presets');
  const rows = document.querySelector('.twui-resource-list')!;
  expect(rows.textContent).not.toContain('Use here');
  const start = [...rows.querySelectorAll<HTMLButtonElement>('button')].find(b => b.textContent === 'Start a session')!;
  expect(start.disabled).toBe(false);
  await act(async () => start.click());
  expect(host.uiWorkspace.startSession).toHaveBeenLastCalledWith('ws-work', { agentPreset: 'team:a:preset-a' });
  expect(api.use).not.toHaveBeenCalled();
});

test('draws each preset with the avatar its admin chose, or the one its name picks', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, locale: 'en', presets: [{ ...state.presets[0], avatar: 'legal' }, state.presets[1]] });
  await mount(); await click('Choose');
  await navTo('Presets');
  const plate = () => document.querySelector('.twui-resource-list .twui-tile-media rect')?.getAttribute('fill');
  expect(plate()).toBe(presetAvatar('legal', 'Preset a').plate);
  await act(async () => document.querySelector<HTMLButtonElement>('.twui-select-trigger')!.click());
  await act(async () => document.querySelector<HTMLElement>('[role="option"][data-index="1"]')!.click());
  expect(plate()).toBe(presetAvatar(undefined, 'Preset b').plate);
});

test('shows every team preset as a card, and installs one on this DSH alone or follows its latest version', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, locale: 'en' });
  const item = { kind: 'preset' as const, description: 'Standup notes', version: 2, author: 'Alice', authorPerson: { id: 'alice', name: 'Alice', handle: 'alice', image: null }, users: 3, recommended: 0, withdrawn: false, mine: false };
  vi.mocked(api.catalog).mockResolvedValue([
    { ...item, id: 'x', name: 'Daily notes' },
    { ...item, id: 'pinned', name: 'Pinned notes', recommended: 2, installed: { mode: 'pinned', version: 1 } },
    { ...item, id: 'here', name: 'Installed notes', installed: { mode: 'latest' } },
    { ...item, id: 'gone', name: 'Withdrawn notes', withdrawn: true },
  ]);
  vi.mocked(api.here).mockResolvedValue(undefined);
  await mount(); await click('Choose'); await navTo('Presets');
  await act(async () => { await Promise.resolve(); });
  // Every team preset is a card, installed or not, recommended at its top and what this DSH has at its foot.
  const card = (name: string) => [...document.querySelectorAll('.twui-team-card')].find(c => c.querySelector('h4')?.textContent === name)!;
  expect(document.body.textContent).toContain('Team presets');
  expect(card('Daily notes').textContent).toContain('Alice');
  expect(card('Daily notes').textContent).toContain('3 using');
  // The recommendation sits beside the name; what this DSH has leads the one line of facts under it.
  expect(card('Pinned notes').querySelector('.twui-team-card-title')?.textContent).toContain('Recommended · v2');
  expect(card('Pinned notes').querySelector('.twui-team-card-meta')?.textContent).toContain('Pinned to v1');
  expect(card('Installed notes').querySelector('.twui-team-card-meta')?.textContent).toContain('On this DSH');
  expect(card('Withdrawn notes').textContent).toContain('Withdrawn');
  expect(cardButtons(card('Withdrawn notes'))).toEqual([]);
  expect(card('Daily notes').querySelector('.twui-byline svg')).not.toBeNull();
  await click('Install here');
  expect(api.here).toHaveBeenCalledWith('a', 'x', { mode: 'latest' });
  await click('Follow latest');
  expect(api.here).toHaveBeenCalledWith('a', 'pinned', { mode: 'latest' });
});

test('offers the team’s version where this DSH has another version of a colleague’s plugin, and replaces it once confirmed', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, locale: 'en' });
  const item = { kind: 'plugin' as const, description: '', version: 1, author: 'Alice', users: 1, recommended: 0, withdrawn: false, mine: false };
  vi.mocked(api.catalog).mockResolvedValue([
    { ...item, id: 'theirs', name: 'Lint', package: 'lint', packageVersion: '2.0.0' },
    { ...item, id: 'own', name: 'Own', package: 'own', packageVersion: '2.0.0', mine: true },
    { ...item, id: 'same', name: 'Same', package: 'same', packageVersion: '1.0.0' },
  ]);
  vi.mocked(api.localPlugins).mockResolvedValue(['lint', 'own', 'same'].map(name => ({ name, title: name, version: '1.0.0', description: '', shareable: true, fromTeamwork: false, enabled: true })));
  vi.mocked(api.here).mockResolvedValue(undefined);
  vi.mocked(api.replacePlugin).mockResolvedValue({ message: 'Installed and enabled.' });
  await mount(); await click('Choose'); await navTo('Plugins');
  await act(async () => { await Promise.resolve(); });
  // Only a colleague's plugin at another version: the author's own differing version is theirs to share instead.
  const replace = [...document.querySelectorAll<HTMLButtonElement>('.twui-team-card button')].filter(b => b.textContent === 'Use team version');
  expect(replace.map(b => b.closest('.twui-team-card')?.querySelector('h4')?.textContent)).toEqual(['Lint']);
  await act(async () => replace[0].click());
  expect(document.querySelector('[role="dialog"]')?.textContent).toContain('Replace v1.0.0 on this DSH with the team’s v2.0.0?');
  const confirm = [...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find(b => b.textContent === 'Use team version')!;
  await act(async () => { confirm.click(); for (let i = 0; i < 5; i++) await Promise.resolve(); });
  expect(api.here).toHaveBeenCalledWith('a', 'theirs', { mode: 'latest' });
  expect(api.replacePlugin).toHaveBeenCalledWith('theirs', '2.0.0');
});

test('skills share the plugin cards: the author withdraws their own, a local skill says it is shared', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, locale: 'en' });
  const item = { description: '', version: 3, author: '', users: 2, recommended: 0, withdrawn: false, mine: false };
  vi.mocked(api.catalog).mockResolvedValue([
    { ...item, kind: 'skill', id: 'mine', name: 'Review', skillName: 'review', mine: true, installed: { mode: 'latest' } },
  ]);
  vi.mocked(api.localSkills).mockResolvedValue([{ id: 'review-folder', name: 'review', description: '', shareable: true }]);
  vi.mocked(api.withdraw).mockResolvedValue({ message: 'Withdrawn from the team.' });
  await mount(); await click('Choose'); await navTo('Skills');
  await act(async () => { await Promise.resolve(); });
  const card = (name: string) => [...document.querySelectorAll('.twui-team-card')].find(c => c.querySelector('h4')?.textContent === name)!;
  expect(card('Review').textContent).toContain('Shared by you');
  expect(card('Review').querySelector('.twui-team-card-meta')?.textContent).toContain('review · v3');
  const local = document.querySelector('section[aria-labelledby="teamwork-local-skills"]')!;
  expect(local.textContent).toContain('Shared · v3');
  expect([...local.querySelectorAll('button')].map(b => b.textContent)).toContain('Update in team');
  // Withdrawing is in the card's menu, beside uninstalling, and asks first.
  const choices = await cardMenu(card('Review'));
  expect(choices.map(b => b.textContent)).toEqual(['Stay on v3', 'Withdraw', 'Uninstall']);
  await act(async () => choices.find(b => b.textContent === 'Withdraw')!.click());
  const confirm = [...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find(b => b.textContent === 'Withdraw')!;
  await act(async () => { confirm.click(); for (let i = 0; i < 5; i++) await Promise.resolve(); });
  expect(api.withdraw).toHaveBeenCalledWith('a', 'mine');
});

test('the Connectors page lists the team’s connectors, linked to the service’s page, then this DSH’s own servers, sharing none', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, locale: 'en' });
  vi.mocked(api.localMcp).mockResolvedValue({ connectors: true, servers: [
    { name: 'notes', transport: 'streamable-http', url: 'https://notes.example.com/mcp', command: '', state: 'connected' },
    { name: 'files', transport: 'stdio', url: '', command: 'npx files-mcp', state: 'disabled' },
    { name: 'github', transport: 'streamable-http', url: '', command: '', team: 'a', owner: 'team', state: 'connecting', access: 'reconnect', icon: 'data:image/svg+xml;base64,PHN2Zy8+' },
    { name: 'linear', transport: 'streamable-http', url: '', command: '', team: 'a', owner: 'me', state: 'closed', access: 'connect' },
    { name: 'sentry', transport: 'streamable-http', url: '', command: '', team: 'b', owner: 'team', state: 'connected' },
  ] });
  await mount(); await click('Choose'); await navTo('Connectors');
  await act(async () => { await Promise.resolve(); await Promise.resolve(); });
  const connectors = document.querySelector('section[aria-labelledby="teamwork-team-connectors"]')!;
  const row = (section: Element, name: string) => [...section.querySelectorAll('.twui-table-row')].find(r => r.textContent?.includes(name))!;
  // Only this team's connectors, each saying whose it is.
  expect(row(connectors, 'github').textContent).toContain('The team’s');
  // A connector's icon is its mark, on the light plate; one with none keeps the kind's.
  expect(row(connectors, 'github').querySelector('img.twui-plated')!.getAttribute('src')).toBe('data:image/svg+xml;base64,PHN2Zy8+');
  expect(row(connectors, 'linear').querySelector('img')).toBeNull();
  expect(row(connectors, 'linear').textContent).toContain('Yours');
  expect(row(connectors, 'linear').textContent).toContain('Not connected');
  expect(document.querySelector('nav [aria-label="Connectors"]')?.getAttribute('aria-description')).toContain('Unavailable connectors: 1.');
  expect(document.body.textContent).toContain('Unavailable connectors: 1.');
  expect(connectors.textContent).not.toContain('sentry');
  expect(connectors.querySelector<HTMLAnchorElement>('a')!.href).toBe(`${state.server}/teams/a/connectors`);
  const local = document.querySelector('section[aria-labelledby="teamwork-local-mcp"]')!;
  expect(row(local, 'notes').textContent).toContain('Connected');
  expect(row(local, 'files').textContent).toContain('npx files-mcp');
  expect(local.textContent).not.toContain('github');
  // Nothing on the page shares a server or asks for a credential.
  expect(document.querySelectorAll('section[aria-labelledby="teamwork-local-mcp"] button, input[type="password"]')).toHaveLength(0);
});

test('a server that runs no connectors says where they are, with no link', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, locale: 'en' });
  await mount(); await click('Choose'); await navTo('Connectors');
  await act(async () => { await Promise.resolve(); await Promise.resolve(); });
  const connectors = document.querySelector('section[aria-labelledby="teamwork-team-connectors"]')!;
  expect(connectors.textContent).toContain('This server runs no connectors');
  expect(connectors.querySelector('a')).toBeNull();
});

test('a request waits for the device before it can be confirmed, and says so', async () => {
  const pending = { id: 'p', deviceName: 'Pixel', safetyCode: '27 81 46', phoneConfirmed: false, status: 'pending' as const, createdAt: new Date().toISOString(), lastUsedAt: null };
  vi.mocked(api.state).mockResolvedValue({ ...state, phones: [pending] });
  await mount(); await settings('设备与远程访问');
  expect(document.body.textContent).toContain('等待设备确认…');
  expect([...document.querySelectorAll<HTMLButtonElement>('button')].find(b => b.textContent === '确认配对')!.disabled).toBe(true);
  // A new code is still one click away while a request waits.
  expect([...document.querySelectorAll('button')].some(b => b.textContent === '配对新设备')).toBe(true);
});

test('while the relay reconnects, paired devices stay listed, dimmed and without actions', async () => {
  const phone = { id: 'phone', deviceName: 'Ada 的 iPhone', deviceKind: 'ios' as const, status: 'confirmed' as const, verified: true, createdAt: new Date().toISOString(), lastUsedAt: null };
  vi.mocked(api.state).mockResolvedValue({ ...state, relay: 'connecting', phones: [phone] });
  await mount(); await settings('设备与远程访问');
  expect(document.body.textContent).toContain('正在连接中转服务');
  expect(document.body.textContent).toContain('Ada 的 iPhone');
  expect([...document.querySelectorAll('button')].some(b => b.textContent === '解除配对')).toBe(false);
  expect([...document.querySelectorAll<HTMLButtonElement>('button')].find(b => b.textContent === '配对新设备')!.disabled).toBe(true);
});

test('a paired device shows a badge only when it must pair again, and its kind once', async () => {
  const at = new Date().toISOString();
  vi.mocked(api.state).mockResolvedValue({ ...state, phones: [
    { id: 'web', deviceName: '网页浏览器', deviceKind: 'web' as const, status: 'confirmed' as const, verified: true, createdAt: at, lastUsedAt: null },
    { id: 'old', deviceName: '旧 Pixel', deviceKind: 'android' as const, status: 'confirmed' as const, verified: false, createdAt: at, lastUsedAt: null },
  ] });
  await mount(); await settings('设备与远程访问');
  const table = document.querySelector('table.twui-device-table')!;
  expect([...table.querySelectorAll('thead th')].map(cell => cell.textContent)).toEqual(['设备', '使用情况', '操作']);
  expect(table.querySelectorAll('tbody tr')).toHaveLength(2);
  const row = (title: string) => [...table.querySelectorAll('tbody tr')].find(r => r.querySelector('th[scope="row"] .twui-device-name > span:nth-child(2)')?.textContent === title)!;
  expect(row('网页浏览器').querySelector('td:last-child button')?.textContent).toBe('解除配对');
  expect(row('网页浏览器').textContent).not.toContain('网页浏览器 ·');
  expect(row('网页浏览器').querySelector('.twui-badge, [data-tone]')).toBeNull();
  expect(row('旧 Pixel').textContent).toContain('需重新配对');
  expect(row('旧 Pixel').textContent).toContain('Android 手机 ·');
});

test('a team sidebar entry opens its team instead of the remembered team', async () => {
  localStorage.setItem(`teamwork:team:${state.server}:${profile.id}`, 'a');
  const container = document.createElement('div'); document.body.append(container); root = createRoot(container);
  await act(async () => root.render(<TeamworkPanel host={host} initialTeamId="b" />));
  expect(document.querySelector('.twui-select-trigger')?.textContent).toContain('Beta');
  expect(document.body.textContent).toContain('开始工作');
  expect(document.body.textContent).not.toContain('先从哪个团队开始');
});

test('home replaces preset cards and publication recommendations with collaboration items', async () => {
  vi.mocked(api.team).mockImplementation(async (_method, path, options) => {
    if (path.endsWith('/loops')) return { loops: options?.query?.box === 'mine' ? [{ id: 'loop-home', title: '核对发布方案', state: 'pending', updatedAt: new Date().toISOString() }] : [], counts: {} } as never;
    if (path.endsWith('/loop-drafts')) return { drafts: [] } as never;
    throw new Error('not mocked');
  });
  await mount(); await act(async () => document.querySelector<HTMLButtonElement>('article button')!.click());
  const section = document.getElementById('teamwork-home-collaboration')!.closest('section')!;
  expect(section.textContent).toContain('核对发布方案');
  expect(section.querySelector('h2, h3')?.textContent).toBe('开始工作');
  expect(document.body.textContent).not.toContain('等你处理');
  expect([...document.querySelectorAll('button')].filter(b => b.textContent === '全部协作事项')).toHaveLength(0);
  expect([...section.querySelectorAll('button')].some(b => b.textContent?.includes('找团队助理'))).toBe(true);
  expect(document.querySelector('.twui-home-presets')).toBeNull();
  expect(document.getElementById('teamwork-home-updates')).toBeNull();
  await act(async () => [...section.querySelectorAll('button')].find(b => b.textContent === '核对发布方案')!.click());
  expect(document.querySelector('nav button[aria-current="page"]')?.textContent).toContain('协作事项');
});

test('home quick starts use the real team assistant and append an unsent prompt without replacing a draft', async () => {
  const assistant = { ...state.presets[0], id: 'assistant-a', assistant: true };
  vi.mocked(api.state).mockResolvedValue({ ...state, presets: [assistant, ...state.presets] });
  vi.mocked(api.team).mockImplementation(async (_method, path) => {
    if (path.endsWith('/loops')) return { loops: [] } as never;
    if (path.endsWith('/loop-drafts')) return { drafts: [] } as never;
    throw new Error('not mocked');
  });
  await mount(); await pick();
  expect(host.uiWorkspace.startSession).not.toHaveBeenCalled();
  const shortcut = document.querySelector<HTMLButtonElement>('.twlp-home-shortcut')!;
  expect(shortcut.textContent).toContain('了解团队近况');
  await act(async () => shortcut.click());
  expect(host.uiWorkspace.startSession).toHaveBeenCalledWith('ws-work', { agentPreset: 'team:a:assistant-a', prompt: expect.stringContaining('团队近期的协作事项'), whenDraftExists: 'append' });
});

test('the navigation leads back home from any settings section', async () => {
  await mount();
  await act(async () => document.querySelector('article button')!.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  await settings('设备与远程访问');
  expect(document.body.textContent).not.toContain('开始工作');
  expect(document.querySelector('nav button[aria-current="page"]')?.getAttribute('aria-label')).toBe('Teamwork 设置');
  await navTo('首页');
  expect(document.body.textContent).toContain('开始工作');
  expect(document.body.textContent).not.toContain('团队最近更新');
  expect(document.body.textContent).not.toContain('当前会话');
});

test('follows DSH locale when the account has no explicit preference', async () => {
  let active = 'zh';
  const dshLocaleListeners = new Set<() => void>();
  host.locale = {
    getSnapshot: () => ({ active }),
    subscribe: listener => { dshLocaleListeners.add(listener); return () => { dshLocaleListeners.delete(listener); }; },
  };
  vi.mocked(api.state).mockResolvedValue({ ...state, locale: 'en' });
  vi.mocked(api.profile).mockResolvedValue({ ...profile, locale: 'en' });
  try {
    await mount();
    expect(document.body.textContent).toContain('先从哪个团队开始');
    active = 'en';
    act(() => { dshLocaleListeners.forEach(listener => listener()); });
    expect(document.body.textContent).toContain('Teamwork settings');
    expect(vi.mocked(setRequestLocale).mock.calls.at(-1)).toEqual(['en']);
  } finally {
    delete host.locale;
  }
});

const knowledge: PanelState['knowledge'] = {
  documents: 5, lastSuccess: new Date().toISOString(),
  spaces: [
    { teamId: 'a', id: 's1', name: 'Handbook', documents: 3, synced: true, path: '/home/ada/.dsh/dsh-teamwork/teamwork-knowledge/Alpha/Handbook' },
    { teamId: 'a', id: 's2', name: 'Sales', documents: 9, synced: false, path: '/home/ada/.dsh/dsh-teamwork/teamwork-knowledge/Alpha/Sales' },
    { teamId: 'b', id: 's3', name: 'Beta notes', documents: 2, synced: true, path: '/home/ada/.dsh/dsh-teamwork/teamwork-knowledge/Beta/Beta notes' },
  ],
};
const pick = async () => act(async () => document.querySelector('article button')!.dispatchEvent(new MouseEvent('click', { bubbles: true })));

test('shares stay local, acknowledge the displayed page summary only in front and never follow later polls', async () => {
  const first = '2026-12-16T00:00:00Z';
  let through = first;
  const none = { count: 0, through: null, seen: null };
  const seen: unknown[] = [];
  vi.mocked(api.team).mockImplementation(async (_, path, options) => {
    if (path === 'attention') return { teams: [{ teamId: 'a', actions: { loops: 0, proposals: 1, joinRequests: 0 },
      fresh: { artifactShares: { count: 4, through, seen: null }, knowledgeMentions: none, knowledgeEdits: none }, extensions: {} }] };
    if (path === 'teams/a/seen') { seen.push(options?.body); return {}; }
    throw new Error('Unavailable');
  });
  vi.mocked(api.artifacts).mockResolvedValue({ artifacts: [{ id: 'sample', title: 'Design', kind: 'html', sharing: 'members',
    owner: { id: 'owner', name: null }, currentVersion: 1, updatedAt: first, sharedAt: first, via: 'you' }], next: 'next', counts: { mine: 0, shared: 4 } });
  await mount(); await pick(); await navTo('共享页面');
  expect(document.querySelector('nav [aria-label="共享页面"] .twui-info-dot')).not.toBeNull();
  expect(document.querySelector('nav [aria-label="知识文档"] .twui-signal-dot')).not.toBeNull();
  const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
  try {
    await click('共享给我的4');
    expect(document.body.textContent).toContain('4 项新分享给你的作品');
    expect(seen).toEqual([]);
    through = '2026-12-17T00:00:00Z';
    visibility.mockReturnValue('visible');
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
    await act(async () => { await refreshAttention(); });
    expect(seen).toEqual([{ area: 'artifactShares', through: first }]);
  } finally { visibility.mockRestore(); }
});

test.each(['search', 'failed refresh'])('Shared keeps its first summary and row markers through a %s', async interruption => {
  const first = '2026-12-16T00:00:00Z';
  const none = { count: 0, through: null, seen: null };
  const posts: unknown[] = [];
  vi.mocked(api.team).mockImplementation(async (_, path, options) => {
    if (path === 'attention') return { teams: [{ teamId: 'a', actions: { loops: 0, proposals: 0, joinRequests: 0 },
      fresh: { artifactShares: posts.length ? { ...none, seen: first } : { count: 1, through: first, seen: null }, knowledgeMentions: none, knowledgeEdits: none }, extensions: {} }] };
    if (path === 'teams/a/seen') { posts.push(options?.body); return {}; }
    throw new Error('Unavailable');
  });
  vi.mocked(api.artifacts).mockResolvedValue({ artifacts: [{ id: 'sample', title: 'Design', kind: 'html', sharing: 'members',
    owner: { id: 'owner', name: null }, currentVersion: 1, updatedAt: first, sharedAt: first, via: 'you' }], next: null, counts: { mine: 0, shared: 1 } });
  await mount(); await pick(); await navTo('共享页面'); await click('共享给我的1');
  const summary = () => document.body.textContent?.includes('1 项新分享给你的作品');
  expect(summary()).toBe(true);
  expect(posts).toHaveLength(1);
  if (interruption === 'search') {
    await input('input[type="search"]', 'Design');
    expect(summary()).toBe(false);
    await input('input[type="search"]', '');
  } else {
    vi.mocked(api.artifacts).mockRejectedValueOnce(new Error('offline'));
    await act(async () => { window.dispatchEvent(new Event('focus')); });
    expect(document.querySelector('.twui-artifacts [role="alert"]')).not.toBeNull();
    await act(async () => { window.dispatchEvent(new Event('focus')); });
  }
  expect(summary()).toBe(true);
  expect(document.querySelector('.twui-artifact-row-title .twui-info-dot')).not.toBeNull();
  expect(posts).toEqual([{ area: 'artifactShares', through: first }]);
  await click('我的0'); await click('共享给我的1');
  expect(summary()).toBe(false);
  expect(document.querySelector('.twui-artifact-row-title .twui-info-dot')).toBeNull();
});

test('the workbench shows the team’s knowledge on this computer, and a failed sync with the copy agents still read', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, knowledge: { ...knowledge, lastError: 'Teamwork knowledge sync failed: the server could not be reached' } });
  vi.mocked(api.sync).mockResolvedValue(undefined);
  await mount(); await pick();
  // The knowledge page keeps the local copy and its sync failure; the home lists platform changes instead.
  await navTo('知识文档');
  const text = document.body.textContent!;
  expect(text).toContain('本机 1 个空间 · 3 篇');
  expect(text).toContain('Handbook');
  expect(text).not.toContain('Beta notes');
  expect(text).toContain('用本团队预设的会话只读本团队的文档');
  expect(text).toContain('知识文档同步失败');
  expect(text).toContain('同步的副本');
  // The host's English failure is for the terminal; the panel words it.
  expect(text).not.toContain('could not be reached');
  const banner = [...document.querySelectorAll('.twui-banner')].find(b => b.textContent?.includes('知识文档同步失败'))!;
  await act(async () => banner.querySelector('button')!.click());
  expect(api.sync).toHaveBeenCalledTimes(1);
});

test('Settings › Teams lists the shown team’s spaces, and a switch chooses whether one syncs', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, knowledge });
  vi.mocked(api.chooseKnowledgeSpace).mockResolvedValue(undefined);
  await mount(); await pick(); await navTo('知识文档');
  await click('选择同步的空间');
  const switches = [...document.querySelectorAll<HTMLButtonElement>('button[role="switch"]')];
  const firstRow = switches[0]!.closest('li')!;
  expect(firstRow.querySelector('.twui-home-space-details > .twui-home-space-name + .twui-home-space-path-line code')?.getAttribute('title')).toBe(knowledge.spaces[0].path);
  expect(firstRow.querySelector('.twui-home-space-details + [role="switch"]')).toBe(switches[0]);
  expect(switches.map(box => [
    box.closest('li')?.querySelector('.twui-home-space-name')?.textContent,
    box.closest('li')?.querySelector('.twui-home-local-path')?.textContent,
    box.getAttribute('aria-checked'), box.getAttribute('aria-label'),
  ])).toEqual([
    ['Handbook', '/home/ada/.dsh/dsh-teamwork/teamwork-knowledge/Alpha/Handbook', 'true', '同步「Handbook」到本机'],
    ['Sales', '/home/ada/.dsh/dsh-teamwork/teamwork-knowledge/Alpha/Sales', 'false', '同步「Sales」到本机'],
  ]);
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  await press('复制「Handbook」的副本路径');
  expect(writeText).toHaveBeenCalledWith(knowledge.spaces[0].path);
  expect(document.body.textContent).toContain('已复制知识副本路径');
  await act(async () => switches[1].click());
  expect(api.chooseKnowledgeSpace).toHaveBeenCalledWith('s2', true);
  expect(document.body.textContent).toContain('已开始同步「Sales」');
});

test('the home does not show the current session even when one is open', async () => {
  const preset = { ...state.presets[0], version: 3, tools: [{ name: 'read', required: true, state: 'available' as const }] };
  const session = { id: 's1', model: { provider: 'teamwork-a', model: 'deepseek-v4', team: true }, preset: { id: preset.id, teamId: 'a', name: preset.name, version: 2 }, started: true, produced: { artifacts: 1, proposals: 2 } };
  vi.mocked(api.state).mockResolvedValue({ ...state, knowledge, presets: [preset, state.presets[1]], session });
  host.sessions.list.getSnapshot = () => ({ byId: { s1: { id: 's1', retainedBy: { mainView: 1 } } } }) as never;
  try {
    await mount(); await pick();
    expect(document.body.textContent).not.toContain('当前会话');
  } finally { host.sessions.list.getSnapshot = () => ({ byId: sessionsById }); }
});

test('a search of the team’s knowledge lists matches, and one starts a session citing it, or copies its citation', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const assistant = { ...state.presets[0], id: 'assistant-a', name: 'Alpha assistant', assistant: true };
  vi.mocked(api.state).mockResolvedValue({ ...state, knowledge, presets: [assistant, ...state.presets] });
  vi.mocked(api.searchKnowledge).mockResolvedValue([{ documentId: 'doc_8f2a', version: 15, title: 'Release runbook', place: ['Handbook', 'Ops'], snippet: '…roll back within ten minutes…' }]);
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  await mount(); await pick(); await navTo('知识文档');
  await input('input[type="search"]', 'roll back');
  expect(api.searchKnowledge).not.toHaveBeenCalled();
  await act(async () => { await vi.advanceTimersByTimeAsync(300); });
  expect(api.searchKnowledge).toHaveBeenCalledWith('a', 'roll back');
  const text = document.body.textContent!;
  for (const shown of ['Release runbook', 'Handbook · Ops · v15', '…roll back within ten minutes…']) expect(text).toContain(shown);
  await click('在新会话中使用');
  expect(host.uiWorkspace.startSession).toHaveBeenCalledWith('ws-work', { agentPreset: 'team:a:assistant-a', prompt: '参考团队知识文档《Release runbook》（knowledge:doc_8f2a@15）：', whenDraftExists: 'replace' });
  await click('复制引用');
  expect(writeText).toHaveBeenCalledWith('knowledge:doc_8f2a@15');
  vi.mocked(api.searchKnowledge).mockResolvedValue([]);
  await input('input[type="search"]', 'nothing');
  await act(async () => { await vi.advanceTimersByTimeAsync(300); });
  expect(document.body.textContent).toContain('没有匹配的文档');
  // A space this computer does not sync is searched on the server: its document opens in the console, with nothing to cite.
  vi.mocked(api.searchKnowledge).mockResolvedValue([{ documentId: 'doc_9', version: 2, title: 'Pricing notes', place: ['Sales'], snippet: 'discount', online: true }]);
  await input('input[type="search"]', 'discount');
  await act(async () => { await vi.advanceTimersByTimeAsync(300); });
  const item = [...document.querySelectorAll('.twui-item')].find(node => node.textContent?.includes('Pricing notes'))!;
  expect(item.textContent).toContain('未同步');
  expect(item.textContent).not.toContain('复制引用');
  expect(item.textContent).toContain('打开');
});

test('knowledge opens its first space and hands the current document to the team assistant', async () => {
  const assistant = { ...state.presets[0], id: 'assistant-a', name: 'Alpha assistant', assistant: true };
  vi.mocked(api.state).mockResolvedValue({ ...state, knowledge, presets: [assistant, ...state.presets] });
  sessionsById = { 's-here': { id: 's-here', title: 'Release prep', displayTitle: 'Release prep' } };
  const at = new Date().toISOString();
  const who = { id: 'u2', name: 'Lee', handle: 'lee', image: null };
  const change = (n: number, sessionId: string, computer: string) => ({ documentId: 'd1', title: 'Runbook', spaceId: 'sp1', number: n, author: who, note: '', createdAt: at, actor: 'agent', client: 'plugin', computer, sessionId });
  const proposal = { id: 'p1', documentId: 'd1', documentTitle: 'Runbook', spaceId: 'sp1', baseVersion: 2, author: who, note: '', state: 'pending', stale: false, canDecide: true, reason: '', version: 3, createdAt: at, decidedAt: null, actor: 'person', client: 'web', computer: '', sessionId: '' };
  const mention = { id: 'd1', title: 'Runbook', spaceId: 'sp1', version: 3, titleMatch: false, heading: 'Release', snippet: '@[You](user)', updatedAt: at };
  const tree = { canCreateSpace: false, spaces: [{ id: 'sp1', name: 'Handbook', reading: 'team', canEdit: true, templatesFolderId: '', ownerId: 'u2', edits: 'direct', folders: [],
    documents: [{ id: 'd1', folderId: '', title: 'Runbook', icon: '', currentVersion: 3, updatedAt: at, updatedBy: who }] }] };
  const doc = { ...tree.spaces[0]!.documents[0]!, spaceId: 'sp1', canEdit: true, version: 3, text: '# Runbook\n\nRelease carefully.', updatedBy: who,
    versions: [{ number: 3, author: who, note: '', createdAt: at, actor: 'agent', client: 'plugin', computer: 'this-box', sessionId: 's-here' }], attachments: [], backlinks: [] };
  vi.mocked(api.knowledgeCopy).mockResolvedValue(null);
  vi.mocked(api.knowledgeFiles).mockRejectedValue(new Error('Unavailable'));
  vi.mocked(api.team).mockImplementation(async (_method, path) =>
    path === 'teams/a/knowledge' ? tree
    : path.endsWith('/changes') ? { changes: [change(3, 's-here', 'this-box'), change(2, 's-far', 'MacBook')] }
    : path.endsWith('/proposals') ? { proposals: [proposal] } : path.endsWith('/activity') ? { entries: [] } : path.endsWith('/mentions') ? { documents: [mention] }
    : path.endsWith('/access') ? { reading: 'team', readers: [], editors: [] }
    : path.endsWith('/comments') ? { comments: [] } : path.endsWith('/documents/d1') ? doc
    : _method === 'PUT' || _method === 'PATCH' ? {}
    : path === 'teams/a' ? { members: [] } : Promise.reject(new Error('Unavailable')));
  try {
    await mount(); await pick(); await navTo('知识文档');
    // A space is the landing page, with its own search and waiting card instead of the global feed.
    expect(document.querySelector('.twui-shell-title')?.textContent).toBe('Handbook');
    expect(document.querySelector('.twui-kb-feed')).toBeNull();
    expect(document.querySelectorAll('.twui-kb-attention').length).toBeGreaterThan(0);
    expect(document.querySelector('.twui-kb-tree')).toBeNull();
    expect(document.querySelector('.twui-kb-page [aria-label="修改建议"]')).toBeNull();
    expect(document.querySelector('.twui-kb-page [aria-label="提到我的"]')).toBeNull();
    const spaceHeader = document.querySelector('.twui-shell-header')!;
    for (const action of ['新建文档', '新建文件夹', '设置']) expect(spaceHeader.textContent).toContain(action);
    expect(spaceHeader.textContent).not.toContain('在控制台打开');
    expect(spaceHeader.textContent).not.toContain('以表格打开');
    expect(spaceHeader.querySelector('[aria-label^="“Handbook”的更多操作"]')).toBeNull();
    await click('设置');
    expect(document.querySelector('.twui-kb-head h2')?.textContent).toBe('Handbook 设置');
    expect(document.querySelector('.twui-kb-settings')?.textContent).toContain('模板目录');
    expect(document.querySelector('.twui-kb-settings')?.textContent).toContain('负责人');
    expect(document.querySelector('.twui-kb-settings [role="radiogroup"]')).not.toBeNull();
    expect(document.querySelector('.twui-confirm')).toBeNull();
    await input('input[aria-label="名称"]', 'Handbook 2');
    expect(vi.mocked(api.team).mock.calls.some(([method]) => method === 'PATCH')).toBe(false);
    await click('保存');
    const writes = vi.mocked(api.team).mock.calls.filter(([method]) => method === 'PUT' || method === 'PATCH');
    expect(writes.map(([method]) => method)).toEqual(['PUT', 'PATCH']);
    expect(writes[0]?.[1]).toContain('/spaces/sp1/access');
    expect(writes[1]?.[2]).toEqual({ body: { name: 'Handbook 2' } });
    await act(async () => { document.querySelector<HTMLButtonElement>('.twui-kb-head .twui-btn')!.click(); });
    expect(document.querySelector('input[aria-label="搜索Handbook中的文档"]')).not.toBeNull();
    expect(document.querySelector('.twui-kb-card')?.textContent).toContain('待我处理');
    expect(document.querySelector('input[aria-label="问知识文档"]')).toBeNull();
    expect(document.body.textContent).not.toContain('让智能体处理');
    await act(async () => { document.querySelector<HTMLButtonElement>('.twui-kb-space-documents .twui-kb-row')!.click(); });
    expect(document.body.textContent).toContain('这篇文档提到了你');
    expect(document.body.textContent).toContain('确认修改');
    // The test host has no editor chunk; an editable document still has no Edit/Done escape to a separate reading mode.
    expect([...document.querySelectorAll('button')].some(button => button.textContent === '编辑')).toBe(false);
    expect(document.body.textContent).not.toContain('完成');
    expect(document.querySelector('.twui-kb-doc-head')?.textContent).not.toContain('在控制台打开');
    // One click hands a useful, editable template to the session composer; there is no second composer here.
    const ask = [...document.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent === '问智能体')!;
    expect(ask.classList.contains('twui-kb-doc-ask')).toBe(true);
    expect(document.querySelector('.twui-kb-doc-head')!.contains(ask)).toBe(false);
    await click('问智能体');
    expect(host.uiWorkspace.startSession).toHaveBeenCalledTimes(1);
    expect(host.uiWorkspace.startSession).toHaveBeenLastCalledWith('ws-work', { agentPreset: 'team:a:assistant-a',
      prompt: '团队知识文档《Runbook》（knowledge:d1@3）。\n\n请根据这篇文档回答，并注明依据的章节。\n\n我的问题：【在这里替换为你的问题】\n\n例如：\n- 这篇文档的核心要点是什么？\n- 按文档完成【具体任务】时，有哪些步骤和注意事项？\n- 哪些内容不清楚、前后矛盾或可能已经过时？', whenDraftExists: 'replace' });
    expect(document.querySelector('.twui-kb-agent')).toBeNull();
    expect(document.querySelector('input[aria-label="就这篇文档提问"]')).toBeNull();
    await act(async () => { document.querySelector<HTMLButtonElement>('.twui-kb-back')!.click(); });
    expect(document.querySelector('.twui-kb-space-documents')?.textContent).toContain('Runbook');
  } finally { sessionsById = {}; }
});

test('space home holds the document tree and recently-deleted filter in one column', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, knowledge });
  vi.mocked(api.team).mockImplementation(async (_method, path) =>
    path === 'teams/a/knowledge' ? { canCreateSpace: false, spaces: [{ id: 'sp1', name: 'Handbook', reading: 'team', canEdit: true, templatesFolderId: '', ownerId: 'u2', edits: 'direct', folders: [], documents: [{ id: 'd1', folderId: '', title: 'Runbook', icon: '', currentVersion: 1, updatedAt: new Date().toISOString(), updatedBy: { id: 'u2', name: 'Lee', handle: 'lee', image: null } }] }] }
    : path.endsWith('/proposals') ? { proposals: [] } : path.endsWith('/activity') ? { entries: [] }
    : path.endsWith('/mentions') ? { documents: [] } : path.endsWith('/changes') ? { changes: [] }
    : path.endsWith('/deleted') ? { documents: [{ id: 'gone', title: 'Deleted runbook', spaceId: 'sp1', folderId: '', deletedBy: { id: 'u2', name: 'Lee' }, deletedAt: new Date().toISOString(), purgedAt: new Date().toISOString() }] } : { members: [] });
  await mount(); await pick(); await navTo('知识文档');
  expect(document.querySelector('.twui-kb-tree')).toBeNull();
  expect(document.querySelector('.twui-kb-space-documents')?.textContent).toContain('Runbook');
  expect(document.querySelector('.twui-kb-document-meta')?.textContent).toContain('版本');
  expect(document.querySelector('.twui-kb-document-meta')?.textContent).not.toContain('Handbook');
  expect(document.querySelector('.twui-kb-document-author .twui-person-avatar')).not.toBeNull();
  await act(async () => { document.querySelector<HTMLButtonElement>('.twui-kb-space-documents [aria-label="视图选项"]')!.click(); });
  const choices = () => [...document.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')];
  expect(choices().map(b => [b.textContent, b.getAttribute('aria-checked')])).toEqual([['文档', 'true'], ['已归档', 'false']]);
  await act(async () => { choices()[1]!.click(); });
  expect(document.querySelector('[role="menu"]')).toBeNull();
  expect(document.querySelector('.twui-kb-page [aria-label="已归档"]')?.textContent).toContain('Deleted runbook');
  await act(async () => { document.querySelector<HTMLButtonElement>('.twui-kb-page .twui-btn')!.click(); });
  expect(document.querySelector('.twui-kb-space-documents')?.textContent).toContain('Runbook');
});

test('a home model row shows its id, context and capabilities, and the whole row starts a session with it', async () => {
  const model = { id: 'model-config', teamId: 'a', teamName: 'Alpha', name: 'DeepSeek', version: 1, model: 'deepseek-v4', contextWindow: 131072, maxTokens: 8192, vision: true, reasoningEfforts: ['low', 'high'], contextWindowMissing: false, modelOffline: false };
  vi.mocked(api.state).mockResolvedValue({ ...state, models: [model] });
  vi.mocked(host.uiWorkspace.connectWorkspace).mockResolvedValue('session-new');
  vi.mocked(api.use).mockResolvedValue({ message: 'Selected' });
  await mount(); await pick();
  const section = [...document.querySelectorAll('section')].find(s => s.querySelector('h3')?.textContent === '模型服务')!;
  expect(section.textContent).toContain('deepseek-v4');
  expect(section.textContent).toContain('上下文 131K');
  expect(section.textContent).toContain('文本 · 视觉 · 推理');
  expect(section.querySelector('.twui-provider-mark')).not.toBeNull();
  const row = section.querySelector<HTMLButtonElement>('button.twui-artifact-row')!;
  expect(row.lastElementChild?.classList.contains('twui-home-model-start')).toBe(true);
  await act(async () => { row.click(); await Promise.resolve(); });
  expect(host.uiWorkspace.connectWorkspace).toHaveBeenCalledWith('ws-work');
  expect(api.use).toHaveBeenCalledWith('session-new', 'model-config');
  expect(host.uiWorkspace.openSession).toHaveBeenCalledWith('session-new');
});

test('the home keeps knowledge and artifacts without recommendations, and artifact browsing keeps its lists', async () => {
  const now = Date.now(), iso = (minutesAgo: number) => new Date(now - minutesAgo * 60000).toISOString();
  const author = { id: 'u3', name: 'Kim', handle: 'kim', image: 'https://example.com/api/avatars/kim' };
  vi.mocked(api.team).mockImplementation(async (_method, path) => {
    if (path === 'teams/a/knowledge/changes') return { changes: [{ documentId: 'doc_3', title: 'Pricing', spaceId: 'sp1', number: 7, author, actor: 'agent', client: 'plugin', computer: '', sessionId: '', note: 'New tiers', createdAt: iso(60 * 30) }] };
    if (path === 'teams/a/knowledge') return { canCreateSpace: false, spaces: [{ id: 'sp1', name: 'Handbook', reading: 'team', canEdit: false, templatesFolderId: '', ownerId: 'u2', edits: 'direct', folders: [], documents: [{ id: 'doc_3', folderId: '', title: 'Pricing', icon: 'tw:roadmap', currentVersion: 7, updatedAt: iso(60 * 30), updatedBy: author }] }] };
    if (path === 'teams/a/configs') return [
      { id: 'preset-1', kind: 'preset', name: 'Researcher', version: 3, updatedAt: iso(20) },
      { id: 'plugin-1', kind: 'plugin', name: 'Usage Stats', version: 2, updatedAt: iso(40) },
      { id: 'model-1', kind: 'model', name: 'DeepSeek', version: 1, updatedAt: iso(60) },
    ];
    return { members: [] };
  });
  vi.mocked(api.artifacts).mockImplementation(async (_team, list, before) => list === 'mine'
    ? before ? { artifacts: [{ id: 'art_2', title: 'Older chart', kind: 'svg', sharing: 'private', owner: { id: 'me', name: null }, currentVersion: 1, updatedAt: iso(9000), via: null }], next: null, counts: { mine: 2, shared: 1 } }
      : { artifacts: [{ id: 'art_1', title: 'Q4 report', kind: 'html', sharing: 'team', owner: { id: 'me', name: null }, currentVersion: 4, updatedAt: iso(10), via: null }], next: 'cursor', counts: { mine: 2, shared: 1 } }
    : { artifacts: [{ id: 'art_9', title: 'Roadmap', kind: 'html', sharing: 'team', owner: { id: 'u2', name: null, handle: 'lee' }, currentVersion: 2, updatedAt: iso(30), via: 'team' }], next: null, counts: { mine: 2, shared: 1 } });
  await mount(); await pick();
  const section = (title: string) => [...document.querySelectorAll('section')].find(s => s.getAttribute('aria-label') === title || s.querySelector('h3')?.textContent === title)!;
  const homeKnowledge = section('知识文档');
  expect(homeKnowledge.textContent).toContain('Pricing');
  expect(homeKnowledge.textContent).toContain('Kim · 智能体 · 版本 7 · Handbook · New tiers');
  expect(homeKnowledge.querySelector('.twui-artifact-time')?.textContent).toBe('1 天前');
  expect(homeKnowledge.querySelector('img.twui-person-avatar')?.getAttribute('src')).toBe('https://example.com/api/avatars/kim');
  expect(homeKnowledge.querySelector('input[type="search"]')).toBeNull();
  expect(homeKnowledge.querySelector('.twui-home-table')).not.toBeNull();
  const homeArtifacts = section('共享页面');
  expect(homeArtifacts.textContent).toContain('我的 2 · 共享给我 1');
  expect(homeArtifacts.querySelector('#teamwork-home-artifacts')?.nextElementSibling?.textContent).toBe('我的 2 · 共享给我 1');
  expect(homeArtifacts.textContent).toContain('Q4 report');
  expect(homeArtifacts.textContent).toContain('Roadmap');
  expect(homeArtifacts.querySelector('.twui-home-table')).not.toBeNull();
  expect(homeArtifacts.querySelector('.twui-artifact-row')?.lastElementChild?.classList.contains('twui-artifact-time')).toBe(true);
  expect(section('团队最近更新')).toBeUndefined();
  expect(document.body.textContent).not.toContain('与你相关');
  expect(document.body.textContent).not.toContain('当前会话');
  const byline = (text: string) => [...document.querySelectorAll('.twui-byline')].find(b => b.textContent!.includes(text))!;
  await navTo('共享页面');
  expect(api.artifacts).toHaveBeenCalledWith('a', 'mine');
  expect(section('共享页面').textContent).toContain('Q4 report');
  await click('显示更多');
  expect(api.artifacts).toHaveBeenCalledWith('a', 'mine', 'cursor');
  expect(section('共享页面').textContent).toContain('Older chart');
  expect(section('共享页面').textContent).not.toContain('显示更多');
  const tab = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find(b => b.textContent === '共享给我的1')!;
  expect(section('共享页面').textContent).toContain('我的2');
  await act(async () => { tab.click(); await Promise.resolve(); });
  expect(api.artifacts).toHaveBeenCalledWith('a', 'shared');
  const shared = section('共享页面').textContent!;
  expect(shared).toContain('Roadmap');
  expect(shared).toContain('@lee · 全队');
  expect(shared).toContain('@lee · 版本 2');
  expect(section('共享页面').querySelector('.twui-artifact-row')?.lastElementChild?.textContent).toBe('30 分钟前');
  expect(byline('@lee · 全队').querySelector('.twui-person-avatar')).not.toBeNull();
  expect(section('共享页面').querySelector('.twui-byline')).toBe(byline('@lee · 全队'));
  expect(shared).not.toContain('Q4 report');
  // An administrator lists only what a member would (platform ADR 0106).
  expect([...document.querySelectorAll('[role="tab"]')].map(tab => tab.textContent)).not.toContain('团队全部');
});

test('returns from a session to the last shared artifact detail', async () => {
  const person = { id: 'me', name: 'Ada', handle: 'ada', image: null };
  vi.mocked(api.artifacts).mockResolvedValue({
    artifacts: [{ id: 'art_1', title: 'Q4 report', kind: 'html', sharing: 'team', owner: person, currentVersion: 2, updatedAt: new Date().toISOString(), updatedBy: person, via: null }],
    next: null, counts: { mine: 1, shared: 0 },
  });
  const detail = {
    id: 'art_1', title: 'Q4 report', kind: 'html', sharing: 'team', owner: person, currentVersion: 2, updatedAt: new Date().toISOString(), access: 'owner', members: [],
    versions: [{ number: 2, author: person, createdAt: new Date().toISOString(), note: 'Latest', actor: 'agent', client: 'dsh', computer: 'this-box', sessionId: 'source-session', size: 100 }],
  };
  vi.mocked(api.team).mockImplementation(async (_method, path) => path === 'teams/a/knowledge' ? { canCreateSpace: false }
    : path.endsWith('/activity') ? { entries: [] } : path === 'teams/a/artifacts/art_1' ? detail : { members: [] });
  vi.mocked(api.artifactView).mockResolvedValue({ path: '/teamwork-a/art_1/2/', origin: null, expiresAt: new Date(Date.now() + 3600000).toISOString() });
  await mount(); await pick(); await navTo('共享页面');
  await act(async () => { document.querySelector<HTMLButtonElement>('.twui-artifact-row')!.click(); await Promise.resolve(); });
  expect(document.querySelector('.twui-artifact-page')?.getAttribute('aria-label')).toBe('Q4 report');

  act(() => root.unmount());
  await mount();
  await act(async () => { await Promise.resolve(); await Promise.resolve(); });
  expect(document.querySelector('.twui-artifact-page')?.getAttribute('aria-label')).toBe('Q4 report');
  expect(document.querySelector('.twui-artifacts')).toBeNull();
});

test('DSH’s settings window holds Teamwork’s page: the account, the teams and their spaces, and devices; a team opens in the panel', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, knowledge });
  const close = vi.fn();
  const container = document.createElement('div'); document.body.append(container); root = createRoot(container);
  await act(async () => { root.render(<TeamworkSettings host={host} close={close} />); });
  expect([...document.querySelectorAll('[role="tab"]')].map(tab => tab.textContent)).toEqual(['账号与服务器', '设备与远程访问', '自定义导航栏']);
  expect(document.querySelector('.twui-account-identity')?.textContent).toContain(profile.email);
  expect(document.querySelector('button[role="switch"]')).toBeNull();
  expect(document.body.textContent).not.toContain('切换账号');
  await click('自定义导航栏');
  expect(document.body.textContent).toContain('统一显示一个导航入口');
  expect(document.body.textContent).toContain('每个团队显示一个入口');
  await act(async () => document.querySelectorAll<HTMLButtonElement>('[role="tab"]')[0].click());
  await click('打开工作台');
  expect(close).toHaveBeenCalledTimes(1);
  expect(host.layout?.selectPanel).toHaveBeenCalledWith('dsh-teamwork');
  expect(localStorage.getItem(`teamwork:team:${state.server}:${profile.id}`)).toBe('a');
});

test.each(['http://127.0.0.1:6000/', 'dsh-app://app/'])('%s saves one workspace scope for both teams and keeps team switches independent', async url => {
  vi.stubGlobal('location', new URL(url));
  const teams = [{ id: 'a', name: 'Alpha', enabled: true }, { id: 'b', name: 'Beta', enabled: true }];
  const remote = { mode: 'team' as const, workspaceIds: [], workspaces: [{id:'w', title:'Design', path:'/design'}] };
  let data: Awaited<ReturnType<typeof api.readAccess>> = {teams, remote};
  vi.mocked(api.readAccess).mockImplementation(async () => data);
  vi.mocked(api.setAccess).mockImplementation(async change => data = 'relocatedId' in change ? data : 'enabled' in change
    ? {...data, teams: data.teams.map(team => team.id === change.teamId ? {...team, enabled:change.enabled} : team)}
    : {...data, remote:{...remote,...change}});
  await mount(); await settings('账号与服务器');
  const switches = () => [...document.querySelectorAll<HTMLButtonElement>('.twui-account-page button.twui-switch[role="switch"]')];
  expect(switches().map(b => b.getAttribute('aria-label'))).toEqual([expect.stringContaining('Alpha'),expect.stringContaining('Beta')]);
  expect(document.querySelector('.twui-account-page input[type=checkbox], .twui-account-page select')).toBeNull();
  for (const enabled of [false,true]) {
    await act(async () => switches()[0].click());
    expect(api.setAccess).toHaveBeenLastCalledWith({teamId:'a',enabled});
    expect(switches().map(b => b.getAttribute('aria-checked'))).toEqual([String(enabled),'true']);
  }
  await click('设备与远程访问');
  const security = [...document.querySelectorAll('section')].find(el => el.querySelector(':scope > div > h3')?.textContent === '安全')!;
  const trigger = () => security.querySelector<HTMLButtonElement>('button[aria-haspopup="listbox"]')!;
  const choices = ['仅已启用团队的工作区','已启用团队的工作区及指定工作区','全部可访问工作区'];
  for (const [index, mode] of [[1,'selected'],[2,'all'],[0,'team']] as const) {
    const calls = vi.mocked(api.setAccess).mock.calls.length;
    await act(async () => trigger().click());
    const options = [...security.querySelectorAll<HTMLElement>('[role="listbox"] [role="option"]')];
    expect(options.map(el => el.textContent)).toEqual(choices);
    await act(async () => options[index].click());
    if (mode === 'selected') await act(async () => security.querySelector<HTMLButtonElement>('.twui-switch[aria-label*="Design"]')!.click());
    expect(security.querySelector('select,input[type=checkbox]')).toBeNull();
    expect(vi.mocked(api.setAccess).mock.calls).toHaveLength(calls);
    await click('保存工作区范围');
    expect(api.setAccess).toHaveBeenLastCalledWith({mode,workspaceIds:mode === 'selected' ? ['w'] : []});
    expect(trigger().textContent).toContain(choices[index]);
  }
});
test('a desktop write refusal keeps the last confirmed team setting and shows the reason', async () => {
  vi.stubGlobal('location', new URL('dsh-app://app/'));
  vi.mocked(api.readAccess).mockResolvedValue({teams:[{id:'a',name:'Alpha',enabled:true}],remote:{mode:'team',workspaceIds:[],workspaces:[]}});
  vi.mocked(api.setAccess).mockRejectedValue(new Error('Host declined this change'));
  await mount(); await settings('账号与服务器');
  const teamSwitch = () => document.querySelector<HTMLButtonElement>('[role="switch"][aria-label*="Alpha"]')!;
  await act(async () => teamSwitch().click());
  expect(teamSwitch().getAttribute('aria-checked')).toBe('true');
  expect(document.body.textContent).toContain('Host declined this change');
  expect(api.setAccess).toHaveBeenCalledTimes(1);
});
test('no remote controls are offered without a verified personal account', async () => {
  vi.mocked(api.readAccess).mockResolvedValue({teams:[{id:'a', name:'Alpha', enabled:true}], remote:null});
  await mount(); await settings('账号与服务器');
  const teamSwitch = document.querySelector<HTMLButtonElement>('[role="switch"][aria-label*="Alpha"]');
  if (teamSwitch) { expect(teamSwitch.disabled).toBe(true); await act(async () => teamSwitch.click()); }
  await click('设备与远程访问');
  expect(document.body.textContent).not.toContain('保存工作区范围');
  expect(api.setAccess).not.toHaveBeenCalled();
});
test('the local owner reconnects a moved team folder without editing the allowed workspaces', async () => {
  const team = {id:'team-a',name:'Alpha',enabled:true};
  const remote={mode:'team' as const,workspaceIds:[],workspaces:[]};
  vi.mocked(api.readAccess).mockResolvedValue({teams:[{...team,relocated:{previous:'/old',candidates:[{id:'w',path:'/new'}]}}],remote});
  vi.mocked(api.setAccess).mockResolvedValue({teams:[team],remote});
  await mount(); await settings('设备与远程访问'); expect(document.body.textContent).toContain('在原位置找不到团队目录： /old');
  await click('使用这个位置 · /new'); expect(api.setAccess).toHaveBeenCalledWith({teamId:'team-a',relocatedId:'w'});
  expect(document.body.textContent).not.toContain('在原位置找不到团队目录');
});
test('a personal account with no teams can still configure its computer-wide scope', async () => {
  vi.mocked(api.state).mockResolvedValue({...state, teams:[]});
  vi.mocked(api.readAccess).mockResolvedValue({teams:[], remote:{mode:'selected', workspaceIds:[], workspaces:[]}});
  await mount(); await settings('设备与远程访问');
  expect(document.body.textContent).toContain('没有其他可开放的工作区');
  expect(document.querySelector('.twui-remote-scope [aria-haspopup="listbox"]')).not.toBeNull();
});

test('dismissing a knowledge recovery notice acknowledges only the displayed batch', async () => {
  const recovery = { directory:'/saved-knowledge', id:'cdf1b4a6-c8aa-481a-881c-53710497fb86' };
  vi.mocked(api.state).mockResolvedValue({...state,knowledge:{...state.knowledge,recovery}});
  vi.mocked(api.acknowledgeKnowledgeRecovery).mockImplementation(async () => {vi.mocked(api.state).mockResolvedValue(state);});
  await mount(); await settings('账号与服务器'); expect(document.body.textContent).toContain('原知识文件已保存在这里');
  await click('不再提示'); expect(api.acknowledgeKnowledgeRecovery).toHaveBeenCalledWith(recovery.id);
  expect(document.body.textContent).not.toContain('原知识文件已保存在这里');
});

test('account settings group identity, teams, sync and server, with logout last', async () => {
  await mount(); await settings('账号与服务器');
  const page = document.querySelector('.twui-account-page')!;
  expect([...document.querySelectorAll('[role="tab"]')].map(tab => tab.textContent)).toEqual(['账号与服务器', '设备与远程访问', '自定义导航栏']);
  expect(page.lastElementChild?.classList.contains('twui-sign-out')).toBe(true);
  const identity = page.querySelector('.twui-account-profile')!;
  expect(identity.closest('.twui-card')).toBeNull();
  expect(identity.textContent).toContain('@ada');
  expect(identity.textContent!.indexOf('@ada')).toBeLessThan(identity.textContent!.indexOf(profile.email));
  expect(identity.querySelector('a.twui-account-profile-action')?.getAttribute('href')).toBe(`${state.server}/account`);
  const text = page.textContent!;
  expect(text).not.toContain('加入或创建团队');
  expect(text.indexOf('我的账号')).toBeLessThan(text.indexOf('我的团队'));
  expect(text.indexOf('我的团队')).toBeLessThan(text.indexOf('同步'));
  expect(text).not.toContain('DSH 连接');
  expect(text).not.toContain('更改');
  const sync = [...page.querySelectorAll('.twui-detail-section')].find(section => section.querySelector('.twui-section-title')?.textContent?.startsWith('同步'))!;
  expect(sync.querySelector('.twui-section-title')?.textContent).toBe('同步');
  expect(sync.querySelector('.twui-setting-title')?.textContent).toContain('自动同步');
  expect(sync.querySelector('.twui-setting-title')?.textContent).toContain('example.com');
  expect(sync.querySelectorAll('.twui-setting-row')).toHaveLength(1);
  expect(text).not.toContain('切换账号');
  expect(page.querySelector('button[role="switch"]')).toBeNull();
});

test('home settings only change knowledge spaces for the currently selected team', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, knowledge });
  await mount(); await pick();
  const local = () => document.querySelector('.twui-home-team-settings')!;
  expect(local().textContent).toContain('/home/ada/work');
  expect([...local().querySelectorAll('button[role="switch"]')].map(box => box.closest('li')?.querySelector('.twui-home-space-name')?.textContent)).toEqual(['Handbook', 'Sales']);
  expect([...local().querySelectorAll('.twui-home-space-row .twui-home-local-path')].map(path => path.textContent)).toEqual([
    '/home/ada/.dsh/dsh-teamwork/teamwork-knowledge/Alpha/Handbook', '/home/ada/.dsh/dsh-teamwork/teamwork-knowledge/Alpha/Sales',
  ]);
  await act(async () => { local().querySelector<HTMLButtonElement>('button[role="switch"]')!.click(); });
  expect(api.chooseKnowledgeSpace).toHaveBeenCalledWith('s1', false);
  await settingsOf('Beta');
  expect(local().textContent).toContain('/home/ada');
  expect(local().textContent).not.toContain('Handbook');
});

test.each(['account', 'devices'] as const)('settings loading skeleton matches the %s layout', async section => {
  vi.mocked(api.state).mockReturnValue(new Promise(() => {}));
  settingsWindow.open(section);
  const container = document.createElement('div'); document.body.append(container); root = createRoot(container);
  await act(async () => { root.render(<TeamworkSettings host={host} close={() => {}} />); });
  const loading = document.querySelector('.twui-settings-loading')!;
  expect(loading.getAttribute('aria-busy')).toBe('true');
  expect(loading.querySelectorAll('[role="tab"]')).toHaveLength(3);
  expect(loading.querySelector('.twui-setting-skeleton-row')).not.toBeNull();
  expect(loading.querySelector('.twui-account-identity') !== null).toBe(section === 'account');
  const nextTab = loading.querySelectorAll<HTMLButtonElement>('[role="tab"]')[section === 'account' ? 1 : 0]!;
  await act(async () => { nextTab.click(); });
  expect(loading.querySelector('.twui-account-identity') !== null).toBe(section !== 'account');
  act(() => { settingsWindow.open('account'); });
});

test('initial plugin loading preserves the sidebar and home columns', async () => {
  vi.mocked(api.state).mockReturnValue(new Promise(() => {}));
  await mount();
  expect(document.querySelector('.twui-shell-nav')).not.toBeNull();
  expect(document.querySelector('.twui-columns[aria-busy="true"]')).not.toBeNull();
  expect(document.querySelector('.twui-loading-document')).not.toBeNull();
});

test('draws each team’s icon as the web console does: its background and initials, or its picture until that fails', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, teams: [
    { ...state.teams[0]!, name: 'Acme Infra', icon: 'tw:dawn' },
    { ...state.teams[1]!, icon: 'https://example.com/api/avatars/pic' },
  ] });
  // Two teams and none chosen yet: the chooser lists them, each with its icon.
  await mount();
  expect(document.body.textContent).toContain('先从哪个团队开始');
  const marks = [...document.querySelectorAll('.twui-list .twui-item')].map(item => item.querySelector('.twui-team-icon')!);
  expect(marks[0]!.tagName.toLowerCase()).toBe('svg');
  expect(marks[0]!.querySelector('rect[fill="#A2441F"]')).not.toBeNull();
  expect(marks[0]!.querySelector('text')!.textContent).toBe('AI');
  expect(marks[1]!.getAttribute('src')).toBe('https://example.com/api/avatars/pic');
  await act(async () => { marks[1]!.dispatchEvent(new Event('error')); });
  const fallback = [...document.querySelectorAll('.twui-list .twui-item')][1]!.querySelector('.twui-team-icon')!;
  expect(fallback.tagName.toLowerCase()).toBe('svg');
  expect(fallback.querySelector('text')!.textContent).toBe('B');
});

test('shows the account as the web console does: its picture, or its letter over the face its id picks', async () => {
  vi.mocked(api.profile).mockResolvedValue({ ...profile, image: 'https://example.com/api/avatars/me' });
  await mount(); await settings('账号与服务器');
  expect(document.querySelector('.twui-account-identity img.twui-person-avatar')?.getAttribute('src')).toBe('https://example.com/api/avatars/me');
  await act(async () => { document.querySelector('.twui-account-identity img')!.dispatchEvent(new Event('error')); });
  const face = document.querySelector('.twui-account-identity svg.twui-person-avatar')!;
  expect(face.querySelector('text')!.textContent).toBe('A');
});

// Last: once DSH declares its settings window, it stays declared for the module.
test('with DSH’s settings window, Teamwork settings open it at Teamwork’s page, or say where it is when that fails', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, phones: [{ id: 'p', deviceName: 'Pixel', status: 'pending', createdAt: new Date().toISOString(), lastUsedAt: null }] });
  const open = vi.fn(() => true);
  settingsWindow.declare(open);
  await mount(); await pick();
  await navTo('Teamwork 设置');
  expect(open).toHaveBeenCalledTimes(1);
  expect(document.querySelector('nav button[aria-current="page"]')?.getAttribute('aria-label')).toBe('首页');
  expect(document.body.textContent).toContain('开始工作');
  await click('远程访问');
  expect(open).toHaveBeenCalledTimes(2);
  expect(settingsWindow.section()).toBe('devices');
  act(() => { settingsWindow.open('account'); });
  // A DSH whose window cannot be opened at a page: the panel says where the settings went instead of keeping its own.
  settingsWindow.declare(() => { throw new Error('No shell'); });
  await navTo('Teamwork 设置');
  expect(document.querySelector('[role="tab"]')).toBeNull();
  expect(document.body.textContent).toContain('Teamwork 的账号和设备设置在 DSH 的设置窗口里');
  expect(document.body.textContent).toContain('有 1 台设备在「设备」里等你批准');
});

test('a panel that cannot read its first state says so as DSH’s lists do, and recovers on retry', async () => {
  const { HostUnreachable } = await import('../../src/web/api.js');
  vi.mocked(api.state).mockRejectedValueOnce(new HostUnreachable('offline'));
  await mount();
  const failure = document.querySelector('.twui-empty')!;
  expect(failure.querySelector('[role="alert"]')?.textContent).toBe('Could not read the team status');
  expect(failure.textContent).toContain('Cannot reach DSH.');
  expect(document.querySelector('.twui-banner')).toBeNull();
  vi.mocked(api.state).mockResolvedValue(state);
  await click('Try again');
  expect(document.querySelector('.twui-empty [role="alert"]')).toBeNull();
  expect(document.body.textContent).toContain('先从哪个团队开始');
});


test('the full-width team header collapses independently and remembers its rail state', async () => {
  await mount(); await pick();
  const header = document.querySelector('.twui-nav-team-header')!;
  expect(header.textContent).not.toContain('管理员');
  expect(header.querySelector('.twui-select-trigger')).not.toBeNull();
  await press('收起侧栏');
  expect(document.querySelector('.twui-shell')?.getAttribute('data-nav-collapsed')).toBe('true');
  expect(localStorage.getItem('teamwork:sidebar-collapsed')).toBe('true');
  expect(document.querySelector('[role="listbox"]')).toBeNull();
  expect(document.querySelector('.twui-shell-title')?.textContent).toContain('Alpha');
  act(() => root.unmount()); await mount();
  expect(document.querySelector('.twui-shell')?.getAttribute('data-nav-collapsed')).toBe('true');
  await press('展开侧栏');
  expect(document.querySelector('.twui-shell')?.getAttribute('data-nav-collapsed')).toBe('false');
  expect(localStorage.getItem('teamwork:sidebar-collapsed')).toBe('false');
});

test('one team has no team-switch affordance but keeps the collapse control', async () => {
  vi.mocked(api.state).mockResolvedValue({ ...state, teams: state.teams.slice(0, 1) });
  await mount();
  expect(document.querySelector('.twui-nav-team-header .twui-select')).toBeNull();
  expect(document.querySelector('.twui-nav-team-single')?.tagName).toBe('DIV');
  expect(document.querySelector('.twui-nav-team-header')?.hasAttribute('data-switchable')).toBe(false);
  expect(document.querySelector('.twui-nav-team-header .twui-nav-collapse')).not.toBeNull();
  expect(document.querySelector('.twui-nav-profile')?.contains(document.querySelector('.twui-nav-settings'))).toBe(false);
});

test('canceling global space creation preserves the page underneath', async () => {
  vi.mocked(api.team).mockImplementation(async (_method, path) => path.endsWith('/knowledge') ? { canCreateSpace: true, spaces: [] } : { members: [] });
  await mount(); await pick(); await navTo('DSH 预设');
  const title = document.querySelector('.twui-shell-title')?.textContent;
  await press('新建空间');
  expect(document.querySelector('.twui-confirm')).not.toBeNull();
  expect(document.querySelector('.twui-shell-title')?.textContent).toBe(title);
  expect(document.querySelector('.twui-kb')).toBeNull();
  await click('取消');
  expect(document.querySelector('.twui-confirm')).toBeNull();
  expect(document.querySelector('.twui-shell-title')?.textContent).toBe(title);
  expect(api.team).not.toHaveBeenCalledWith('POST', expect.anything(), expect.anything());
});


test.each([true, false])('loading chrome matches the loaded navigation with collapsed=%s', async (collapsed) => {
  localStorage.setItem('teamwork:sidebar-collapsed', String(collapsed));
  let loaded!: (state: PanelState) => void;
  vi.mocked(api.state).mockReturnValue(new Promise(resolve => { loaded = resolve; }));
  await mount();
  expect(document.querySelector('.twui-shell')?.getAttribute('data-nav-collapsed')).toBe(String(collapsed));
  expect(document.querySelector('.twui-shell-nav-head .twui-nav-team-single .twui-nav-team-mark')).not.toBeNull();
  expect(document.querySelector('.twui-shell-nav-head .twui-nav-collapse')).not.toBeNull();
  expect(document.querySelector('.twui-shell-nav-head .twui-nav-expand')).not.toBeNull();
  expect(document.querySelectorAll('.twui-loading-nav-items .twui-nav-item')).toHaveLength(5);
  expect(document.querySelectorAll('.twui-loading-nav-items .twui-loading-nav-icon')).toHaveLength(5);
  expect(document.querySelector('.twui-shell-nav-foot')?.innerHTML).toContain('twui-nav-profile-text');
  expect(document.querySelector('.twui-shell-nav-foot .twui-nav-account .twui-nav-profile-text')).not.toBeNull();
  expect(document.querySelector('.twui-shell-nav-foot .twui-nav-settings')).not.toBeNull();
  expect(document.querySelectorAll('.twui-shell-nav button')).toHaveLength(0);
  await act(async () => { loaded(state); });
  expect(document.querySelector('.twui-shell')?.getAttribute('data-nav-collapsed')).toBe(String(collapsed));
  expect(document.querySelectorAll('.twui-shell-nav .twui-loading-identity')).toHaveLength(0);
});
