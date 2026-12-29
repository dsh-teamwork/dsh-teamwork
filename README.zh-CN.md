<div align="center">

<img src="https://raw.githubusercontent.com/dsh-teamwork/dsh-teamwork/main/assets/readme/icon-256.png" width="96" height="96" alt="DSH Teamwork">

# DSH Teamwork

**从一个人的 DSH，到整个团队的 AI 工作空间。**

既要商业 AI 产品的完整体验，也要开源生态的自由与掌控。

**模型自己选，数据自己管，成果留给团队。**

[![npm](https://badgen.net/npm/v/@dsh-teamwork/dsh-teamwork)](https://www.npmjs.com/package/@dsh-teamwork/dsh-teamwork)
[![CI](https://github.com/dsh-teamwork/dsh-teamwork/actions/workflows/ci.yml/badge.svg)](https://github.com/dsh-teamwork/dsh-teamwork/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)

[开源自建](https://github.com/dsh-teamwork/dsh-teamwork-platform) · [托管服务](https://www.dshteamwork.com) · [使用指南](docs/zh-CN/guide.md)

[English](README.md) · 简体中文

</div>

DSH Teamwork 基于 DeepSeek Harness（DSH）开源生态构建。在桌面或终端开始工作，用网页或手机跟进进度，把报告分享给同事审阅。团队可以自主选择模型，统一管理权限和预算，也可以在自己的服务器上部署开源社区版。

本仓库提供 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 插件。可连接 [托管服务](https://www.dshteamwork.com)，也可用 `docker compose` 部署[开源社区版服务器](https://github.com/dsh-teamwork/dsh-teamwork-platform)（Apache-2.0）。

![成员在桌面、终端、手机和网页上的 DSH 都接到 Teamwork，再接到各家模型](https://raw.githubusercontent.com/dsh-teamwork/dsh-teamwork/main/assets/readme/overview.zh-CN.gif)

插件面板和网页控制台都支持英文和简体中文；面板跟随 DSH 的语言。在 DSH 网页版或桌面版输入 `/teamwork`，可为尚未绑定的会话选定团队，只能绑定一次。直接在 `/teamwork` 后描述任务，确认选择后会自动执行。使用终端或不支持选择的客户端时，请从团队工作区开始会话。需要在 DSH 外执行命令时，使用[独立的 Teamwork 命令行工具](cli/README.md)。截图和动图均来自本地演示团队。

## 一个人用

- ✅ **手机上接着干。** 用 Teamwork App 配对正在运行的 DSH 电脑，在外面也能发任务、看回复实时输出、回答 Agent 的提问。Agent 要写文件会先来问你，手机上看清楚、点一下就继续。

  ![手机发出测试要求，办公室电脑上的 DSH 开始执行](https://raw.githubusercontent.com/dsh-teamwork/dsh-teamwork/main/assets/readme/phone-runs.zh-CN.gif)

  ![只读会话要写文件，先在手机上请求批准，点允许后继续](https://raw.githubusercontent.com/dsh-teamwork/dsh-teamwork/main/assets/readme/phone-approve.zh-CN.gif)

- ✅ **几台电脑一处看。** 网页控制台的「我的 DSH」列出你登录过的每台电脑，可以直接打开它的会话。
- ✅ **定时任务。** 在网页和手机上管理电脑上 DSH 的定时任务：一次、每 N 分钟、每天、每周或 cron，可以立即运行、暂停和查看结果。
- ✅ **联网搜索不用自己的 key。** 登录到提供搜索的服务器（托管服务提供）后，DSH 的「网页搜索与抓取」里会出现 **Teamwork**，通过服务器搜索。
- ✅ **数据看板。** 输入 `/teamwork 做一个每周销售看板`。服务器支持共享数据时，可更新已授权的数据，无需重新发布页面。需要定时更新时，请明确说明。
- ✅ **调研报告和演示稿。** 同样使用 `/teamwork`，无需另选技能。调研报告包含编号引用、来源日期和资料缺口，可导出 PDF 和 Markdown。演示稿附逐页讲稿，支持全屏演示，可导出 PDF 和可编辑的 PowerPoint 文件。

手机与电脑之间经中转端到端加密，中转只转发、看不到内容；配对用扫码加两端核对安全码。

### 每天自动更新看板和提交日报

在绑定团队的会话里创建定时任务。将下面两行里的占位符替换为对应链接中的 ID，每行只写一个授权操作。

```text
更新看板数据 <页面ID>
新建文档到 <知识空间ID>
按北京时间统计昨天的数据，保留其他日期，回读核对。按日期查重，日报已存在则跳过新建。分别报告看板更新、日报保存或待审状态及链接。
```

持续更新同一篇文档时，把第二行换成“更新文档 <文档ID>”。知识空间的审核要求仍然生效。详见[会话与定时任务的默认权限](docs/permissions.zh-CN.md)。

## 几个人一起用

- ✅ **好用的插件和技能，分享一次全组可用。** 成员把它们直接发布到团队目录，管理员可以推荐其中一个版本。每次发布都留有版本，可以对比、导出备份和恢复。发布不会自动在成员电脑上安装代码，装不装插件由成员自己决定。

- ✅ **模型密钥只放在服务器上。** 团队模型的调用走所选服务器的模型网关，供应商密钥在网页的安全表单里填写、保存在服务端，成员电脑上没有。
- ✅ **用量和预算看得清。** 按成员、按模型查看用量；团队、成员和供应商都能分别设上限。

  ![网页控制台的使用量页面，团队预算本月已用 62%](https://raw.githubusercontent.com/dsh-teamwork/dsh-teamwork/main/assets/readme/usage-budget.zh-CN.png)

- ✅ **在 `/teamwork` 里管理团队。** 管理员直接查看成员、入队申请、邀请、用量、预算、模型和团队目录，每项修改都按实际发送的内容在 DSH 中确认后执行。
- ✅ **智能体读得到的团队知识。** 智能体在线检索 Teamwork，只能读取会话所属团队中你有权访问的文档，回答时会注明文档和小节。你可以在面板里阅读、编辑和讨论，也可以把文档或空间交给智能体处理。智能体可提交修改建议供审核，在允许的空间里也可直接保存。
- ✅ **产物。** agent 把做好的报告、演示稿或看板发布到团队，所有者在任意设备上打开并共享；面板里能看到每个版本出自哪台电脑、哪个会话，是本机会话时点一下就能打开。
- ✅ **DSH 里的团队工作台。** Teamwork 面板左侧导航分为首页（在团队工作区开启会话、与你相关、当前会话）、共享页面、知识库、插件、技能、连接器、我的用量；DSH 设置窗口的 Teamwork 页有三个标签：**账号与服务器**、**设备与远程访问**和**自定义导航栏**。

资源在所选团队内部分享。发布后团队成员可以使用；发布不会在任何人的电脑上安装东西。Teamwork 面板的「插件」「技能」两个页面各自列出这台 DSH 已有的、团队里的更多内容，以及你可以分享的本地内容：本地插件（遵循 npm 的包文件规则准备，但不会运行 npm、生命周期脚本或任何子进程）和 DSH 技能文件夹里的技能。每次分享都要在最终预览确认后才发布。「连接器」页列出你在团队里的全部连接器及其状态（由 Teamwork 服务用你自己的账号运行，凭据不会到你的电脑），未连接或失效的可直接跳到服务上的页面处理，然后是 DSH 自己设置里的 MCP 服务器。

一个会话最多属于一个团队。在团队工作区开启的会话为该团队工作；在其他地方，用 `/teamwork` 选定团队后绑定一次。属于团队的会话能用该团队的技能、已连接的工具和知识，也能向它发布；任何会话都保留 DSH 自己的预设和模型。

打开本机 Teamwork 设置中的**账号与服务器 → 我的团队**，每个团队右侧的开关默认开启。关闭只影响这台 DSH，不是退出团队。你在面板里亲自编辑文档时按本人权限操作；会话只有属于该团队后，才能访问团队知识库或向团队发布内容。在这台电脑上，网页和手机共用一份工作区设置，按 Teamwork 服务和账号分别保存。默认仅开放已启用团队的工作区。要开放其他工作区，请打开**设备与远程访问**，在**安全**下方的「网页和手机可访问的工作区」中勾选指定工作区，或选择全部可开放的工作区。切换团队不会改变这项设置；已停用团队的工作区始终不开放。

如果你没有加入任何团队，也没有手动保存过访问范围，网页和手机默认不能访问任何工作区，原生 DSH Web 入口也会隐藏。要恢复工作区访问，请在**设备与远程访问 → 安全**中勾选指定工作区，或选择**全部可访问工作区**，然后保存。勾选指定工作区只会开放这些工作区，不会开放原生 DSH Web。

关闭或离开团队会收回属于该团队的会话的访问权限。托管电脑若无法确认成员身份，必须在线同步并确认唯一团队，才开放其专属工作区，不能额外授权其他目录。同一台托管电脑续签凭证后，待同一服务重新确认团队，原工作区和会话即可继续使用。

在这台电脑上，任何会话都能选择任一已启用团队的模型。选用模型不会让会话获得该团队的知识库访问权或发布权限。工作区范围约束的是通过 Teamwork 连接这台电脑的操作：启用限制时，不能远程打开完整 DSH 网页。这不改变本机文件权限，也不接管云宿主自己的直连通道。

## 安装

**DSH 桌面版：**在应用中打开 **Plugins → Add plugin（插件 → 添加插件）**，输入以下包名，安装并启用。若提示重启，按提示操作。

```text
@dsh-teamwork/dsh-teamwork
```

桌面版由应用管理自己的 profile。安装和更新都从应用内操作；CLI 中的 `web` 属于另一个 profile。

**DSH CLI／网页版：**安装到实际使用的 profile：

```sh
dsh plugin --profile web add @dsh-teamwork/dsh-teamwork
dsh web
```

如果 web 进程已经启动，遵循宿主的重新加载／重启提示。使用自定义 profile 时，将 `web` 换成对应名称。

| 要求 | 支持范围 |
| --- | --- |
| 声明的 DSH 兼容范围 | `>=0.2.2-rc.3 <0.3.0-0 \|\| 0.3.0-alpha.1 \|\| >=0.3.0-rc.1 <0.4.0-0 \|\| 0.4.0-alpha.1 \|\| 0.4.x` |
| CI 宿主版本 | 主测试为 `0.3.0-rc.4`，另跑 DSH 的 `latest` 与 `alpha`；`alpha` 还有每周定时，用于提前预警 |
| Node.js | 以 DSH 宿主要求为准；DSH 0.3 要求 Node.js 24.22.3+（或 26.13.1+）。桌面版提供自己的运行时。 |

CI 使用 Linux 和 pnpm 9.15.9。其他宿主、包管理器组合仍遵循各自的构建脚本及安装策略，详见[安装与更新排查](docs/zh-CN/guide.md#安装与更新)。

## 开始使用

1. 在 DSH 侧栏打开 **Teamwork**，选择“在浏览器中登录”。
2. 在团队服务中登录并授权这台 DSH，网页会自动交回授权码。浏览器在另一台电脑上时，改用授权码登录，粘贴网页显示的授权码。
3. 选择团队并刷新资源。如果还没有团队成员身份，先在网页控制台创建或加入团队。
4. 在 DSH 中选择团队工作区并新建会话，会话会自动关联该团队。

可以先问：

> 同步团队配置，并查看我本月的使用量。

会话使用你选择的模型：团队模型或你自己的模型。

## 成员与管理员

| 成员 | 团队管理员 |
| --- | --- |
| 查看共享资源、自己的使用量及适用预算。 | 查看获授权的团队使用量，管理团队、成员和供应商预算。 |
| 发布本地插件和技能，包括更新。 | 推荐成员资产，管理团队自有版本。 |
| 使用团队的技能和连接器，明确确认后安装插件。 | 管理团队配置，准备历史版本恢复。 |

修改操作使用 DSH 的真实审批流程，服务端会重新检查权限。供应商密钥和账号密码通过网页安全表单输入。
[使用指南](docs/zh-CN/guide.md)说明了命令、配置、设备连接，以及“已发布、已选中、已同步、已安装”的区别。

## 服务与数据

- 默认连接 `https://www.dshteamwork.com`。可在 Teamwork 登录页切换到[自建社区版服务器](https://github.com/dsh-teamwork/dsh-teamwork-platform)。
- 团队模型请求经过所选服务器。供应商密钥保留在服务端；提示词和模型上下文经过其模型网关。
- 登录状态保存在缓存旁的 `<cache>.token.json`（仅本人可读），重启 DSH 后无需重新登录。连续 30 天未使用会失效，在 Teamwork 面板中退出（或运行 `teamwork dsh logout`）会同时在服务端撤销。配置缓存不能代替登录。
- 设备连接需要在线的 web／桌面宿主，手机还需要匹配的 App。配对允许访问账号在这台 DSH 上有权限的个人与各团队会话。

[数据、设备配对和恢复说明](docs/zh-CN/guide.md#数据与设备连接)列出了本地信息、发往服务器的信息和配对通道的保护范围。

## 帮助与开发

- [中文使用指南](docs/zh-CN/guide.md) · [English guide](docs/en/guide.md)
- [开发参考](docs/development.md)（英文）：构建、真实宿主检查、运行机制及发布。
- [提交问题](https://github.com/dsh-teamwork/dsh-teamwork/issues)：附上 DSH／插件版本、系统、profile 类型及脱敏错误。
- [Teamwork 服务](https://www.dshteamwork.com) · [社区版服务器](https://github.com/dsh-teamwork/dsh-teamwork-platform)

## 许可证

[Apache License 2.0](LICENSE)。DSH Teamwork 名称和鲸鱼标识另受 [NOTICE](NOTICE) 约束，分叉项目应使用自己的品牌。
