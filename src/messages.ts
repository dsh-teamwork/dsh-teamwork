/**
 * The host's errors and results that the Teamwork panel can show. Everything
 * the host prints is English: `/teamwork` output, logs, the sign-in callback
 * page. Only while it answers one of the panel's requests (`speaking`) does it
 * word these in DSH's active locale, supplied by the browser for each request;
 * the machine locale is only a fallback when no request locale is available.
 */

import { AsyncLocalStorage } from 'node:async_hooks';
import { pickLocale, translator, type Locale } from './locale.js';

const en = {
  'request.invalid': 'The request could not be read.',
  'request.failed': 'The action did not complete.',
  'request.missing': '{field} is missing.',
  'field.team': 'Team',
  'field.code': 'Authorization code',
  'field.server': 'Server address',
  'field.session': 'Session',
  'field.config': 'Configuration ID',
  'field.plugin': 'Plugin ID',
  'field.version': 'Version',
  'field.device': 'Device',
  'field.space': 'Knowledge space',
  'field.artifact': 'Artifact',
  'field.document': 'Document',
  'artifacts.noView': 'This DSH cannot show an artifact here; open it in the console.',
  'field.key': 'Key',
  'field.email': 'Email address',
  'field.workspace': 'Workspace',
  'profile.nameTooLong': 'A display name can be at most 80 characters.',
  'profile.badLocale': 'Choose English or Simplified Chinese.',
  'server.invalid': 'That is not a server address. Enter the full address, for example https://www.dshteamwork.com.',
  'server.https': 'A server address must use https; only this computer (localhost) may use http.',
  'server.extra': 'A server address cannot contain a query, a fragment or account details.',
  'auth.signedOut': 'Sign in to Teamwork first.',
  'auth.hostManaged': 'This DSH is signed in to Teamwork by its host, so it cannot sign in or out here.',
  'nativeWeb.pin': 'Native Web is not available while a device PIN is set. Turn the PIN off first.',
  'nativeWeb.noWeb': 'Native Web needs DSH’s own Web server on this computer. Start DSH Web (dsh web) and try again.',
  'auth.changed': 'The signed-in account changed. Try again.',
  'slash.signIn': 'Not signed in to Teamwork. Sign in in the Teamwork panel, or run teamwork dsh login on this computer.',
  'summary.team': 'Sync first, and choose a team you are in.',
  'summary.unavailable': 'The team summary is unavailable right now.',
  'phone.notFound': 'This device is no longer paired.',
  'phone.relayBusy': 'The relay cannot handle this right now. Try again in a moment.',
  'phone.relayOff': 'Not connected to the relay, so devices cannot be managed.',
  'use.pick': 'Choose a team model or preset ID.',
  'preset.notPersonaOnly': 'This preset changes plugins or their settings. Only a preset that changes nothing but the default persona can be shared without losing what it does.',
  'preset.noPersona': 'This preset has no persona prompt to share.',
  'model.noContextWindow': 'The team model “{name}” has no context window (contextWindow) configured, so it cannot be used yet. Ask a team admin to set it in the console, then sync again.',
  'model.offline': 'The team model “{name}” has been taken offline by the service that hosts it, so it cannot be used. Choose another model.',
  'use.missingTools': 'Required tools are missing: {tools}. Install or enable them in the local plugin manager first.',
  'use.started': 'This session has started, and DSH does not switch presets after that. Start a new session with this preset.',
  'use.notLoaded': 'This session is not loaded yet. Open it or send a message in it, then try again.',
  'use.done': 'This session now uses {name}. Your local defaults are unchanged.',
  'install.pick': 'Choose a team plugin ID.',
  'install.pinChanged': 'The team changed this plugin’s version. Confirm the install again.',
  'install.noManager': 'This DSH has no plugin manager.',
  'install.exists': 'This plugin is already installed. Manage it in the local plugin manager; team sync never overwrites it.',
  'install.changed': 'The account or the plugin changed during the install. Confirm it again.',
  'install.incomplete': 'The install did not finish ({reason}).{diagnostic} Check the diagnostics in the local plugin manager, then check again.',
  'install.diagnostic': '\nDSH diagnostic: {diagnostic}\n',
  'install.notEnabled': 'The plugin was downloaded but not enabled: it could not be confirmed to only add configuration, or it conflicts with local configuration. Check it in the local plugin manager.',
  'install.restart': 'Installed. Restart DSH to use it.',
  'install.done': 'Installed and enabled.',
  'uninstall.done': 'Uninstalled from this DSH.',
  'uninstall.restart': 'Uninstalled. Restart DSH to unload it.',
  'uninstall.pick': 'Choose a plugin installed in this DSH profile.',
  'replace.restart': 'The installed version is removed when DSH restarts. Restart DSH, then install the team version.',
  'enabled.on': 'Enabled.',
  'enabled.off': 'Disabled.',
  'enabled.restart': 'Changed. Restart DSH to apply it.',
  'withdraw.done': 'Withdrawn from the team. Where it is installed it stays; it installs nowhere new.',
  'withdraw.notMine': 'Only something you shared can be withdrawn here.',
  'share.changed': 'The installed plugin changed. Refresh the local list and try again.',
  'share.unavailable': 'This local plugin cannot be shared in its current state. Check its package and compatibility diagnostics.',
  'share.previewUnavailable': 'The prepared plugin is no longer available. Prepare it again before publishing.',
  'preset.localUnavailable': 'This local preset cannot be converted without losing capabilities.',
  'preset.previewUnavailable': 'The prepared preset is no longer available. Prepare it again before publishing.',
  'skill.previewUnavailable': 'The checked skill is no longer available. Check its folder again before sharing.',
  'skill.unpackable': 'That folder cannot be shared as a skill: {reason}',
  'skill.localUnavailable': 'That skill is no longer in DSH’s skills folder. Refresh and choose again.',
  'workspace.unknownTeam': 'This DSH has not synced that team. Sync, then try again.',
  'workspace.unknownDirectory': 'That folder is not one of this DSH’s workspaces. Add it as a workspace in DSH first.',
};

const zhCN: Record<keyof typeof en, string> = {
  'request.invalid': '请求格式无效。',
  'request.failed': '操作没有完成。',
  'request.missing': '缺少{field}。',
  'field.team': '团队',
  'field.code': '授权码',
  'field.server': '服务器地址',
  'field.session': '会话',
  'field.config': '配置 ID',
  'field.plugin': '插件 ID',
  'field.version': '版本',
  'field.device': '设备',
  'field.space': '知识空间',
  'field.artifact': '共享页面',
  'field.document': '文档',
  'artifacts.noView': '此 DSH 无法在这里显示共享页面，请在控制台中打开。',
  'field.key': '密钥',
  'field.email': '邮箱地址',
  'field.workspace': '工作区',
  'profile.nameTooLong': '显示名称不能超过 80 个字符。',
  'profile.badLocale': '请选择 English 或简体中文。',
  'server.invalid': '服务器地址无效，请输入完整地址，例如 https://www.dshteamwork.com。',
  'server.https': '服务器地址必须使用 https；只有本机地址（localhost）可以用 http。',
  'server.extra': '服务器地址不能包含查询参数、片段或账号信息。',
  'auth.signedOut': '请先登录 Teamwork。',
  'auth.hostManaged': '这台 DSH 的 Teamwork 登录由宿主提供，无法在这里登录或退出。',
  'nativeWeb.pin': '设置了设备 PIN 时无法使用原生 Web，请先关闭 PIN。',
  'nativeWeb.noWeb': '原生 Web 需要这台电脑上运行 DSH 自己的 Web 服务。请启动 DSH Web（dsh web）后再试。',
  'auth.changed': '登录状态已改变，请重试。',
  'slash.signIn': '尚未登录 Teamwork。请在 Teamwork 面板中登录，或在这台电脑上运行 teamwork dsh login。',
  'summary.team': '请先同步，并选择你所在的团队。',
  'summary.unavailable': '团队摘要暂不可用。',
  'phone.notFound': '这台设备已不在配对列表中。',
  'phone.relayBusy': '中转服务暂时无法处理，请稍后再试。',
  'phone.relayOff': '还没有连上中转服务，无法管理设备。',
  'use.pick': '请选择团队模型或预设 ID。',
  'preset.notPersonaOnly': '这个预设改动了插件或插件设置。只有除默认人设外没有其他改动的预设，才能分享而不丢失功能。',
  'preset.noPersona': '这个预设没有可分享的人设提示词。',
  'model.noContextWindow': '团队模型「{name}」没有配置上下文窗口（contextWindow），暂时不能使用。请团队管理员在控制台补充后重新同步。',
  'model.offline': '团队模型「{name}」已被托管方下线，暂时不能使用。请改用其他模型。',
  'use.missingTools': '缺少必需工具：{tools}。请先通过本地插件管理器安装或启用。',
  'use.started': '会话已开始或正在执行，DSH 不允许切换预设。请新建会话后选择该预设。',
  'use.notLoaded': '当前会话尚未加载，请先在会话中发送或打开它后再试。',
  'use.done': '本会话已选择 {name}。本地默认配置未改变。',
  'install.pick': '请选择团队插件 ID。',
  'install.pinChanged': '团队已更新这个插件的版本，请重新确认安装。',
  'install.noManager': '宿主没有插件管理服务。',
  'install.exists': '插件已存在，请通过本地插件管理器管理，团队同步不会覆盖它。',
  'install.changed': '安装期间账号或插件配置已变化，请重新确认。',
  'install.incomplete': '安装未完成（{reason}）。{diagnostic}请在本地插件管理器查看诊断后重新检查。',
  'install.diagnostic': '\nDSH 诊断：{diagnostic}\n',
  'install.notEnabled': '插件已下载但未启用：无法确认它只新增配置，或存在本地配置冲突。请在本地插件管理器中检查。',
  'install.restart': '已安装，请重启 DSH 生效。',
  'install.done': '插件已安装并启用。',
  'uninstall.done': '已从这台 DSH 卸载。',
  'uninstall.restart': '已卸载，请重启 DSH 使其完全退出。',
  'uninstall.pick': '请选择这个 DSH profile 里安装的插件。',
  'replace.restart': '旧版本要在 DSH 重启后才会删除。请重启 DSH，再安装团队版本。',
  'enabled.on': '已启用。',
  'enabled.off': '已停用。',
  'enabled.restart': '已更改，请重启 DSH 生效。',
  'withdraw.done': '已从团队下架。已经装了的地方保留，之后不能再安装。',
  'withdraw.notMine': '这里只能下架你自己上传的内容。',
  'share.changed': '本机插件已变化，请刷新本地列表后重试。',
  'share.unavailable': '这个本地插件当前无法分享，请检查包信息和兼容性诊断。',
  'share.previewUnavailable': '准备好的插件已不可用，请重新检查后再发布。',
  'preset.localUnavailable': '这个本地预设无法在不丢失能力的情况下转换。',
  'preset.previewUnavailable': '准备好的预设已不可用，请重新检查后再发布。',
  'skill.previewUnavailable': '检查过的技能已不可用，请重新检查它的文件夹后再分享。',
  'skill.unpackable': '这个文件夹不能作为技能分享：{reason}',
  'skill.localUnavailable': '这个技能已经不在 DSH 的技能文件夹里了，请刷新后重新选择。',
  'workspace.unknownTeam': '这台 DSH 还没有同步该团队，请先同步再试。',
  'workspace.unknownDirectory': '该文件夹不是这台 DSH 的工作区，请先在 DSH 中添加为工作区。',
};

export type HostMessage = keyof typeof en;

/** The machine locale, used only when a panel caller did not supply DSH's active locale. */
export function systemLocale(): Locale {
  return pickLocale(Intl.DateTimeFormat().resolvedOptions().locale || process.env.LANG);
}

const speaker = new AsyncLocalStorage<Locale>();

/** DSH's request locale, with the machine locale only as a fallback for callers that did not provide one. */
export function panelLocale(): Locale { return speaker.getStore() ?? systemLocale(); }

/** Runs one panel request, so what it says is in the panel's language. */
export function speaking<T>(locale: Locale, answer: () => T): T { return speaker.run(locale, answer); }

/** English, except inside `speaking`. */
export function say(key: HostMessage, values?: Record<string, string | number>) {
  return translator({ en, 'zh-CN': zhCN }, speaker.getStore() ?? 'en')(key, values);
}
