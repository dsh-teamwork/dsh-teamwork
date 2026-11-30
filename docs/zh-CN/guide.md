# 使用 DSH Teamwork

[中文 README](../../README.zh-CN.md) · [English](../en/guide.md)

连接团队服务、同步资源，再为新会话选择预设。团队资源以增量方式加入 DSH，本地配置和默认模型继续独立使用。

## 安装与更新

桌面版从应用内 **Plugins → Add plugin** 安装；CLI web profile 使用
`dsh plugin --profile web add @dsh-teamwork/dsh-teamwork`。更新、启用及诊断也应通过同一个 profile 的插件管理器，遵循宿主的重载／重启提示。CLI 用 `dsh plugin --profile web update --latest @dsh-teamwork/dsh-teamwork` 更新；不加 `--latest` 时，0.10 之后的 0.11 这样的新版本不会被装上。

- **版本被拒绝：**核对 DSH 与插件版本。声明范围为 `>=0.2.2-rc.1 <0.3.0-0`，CI 覆盖 rc.1、rc.2、rc.3。选择兼容且已发布的插件版本；范围声明不代表实测过所有未来版本。
- **没有选到刚发布的版本：**部分宿主应用最短发布时间策略。可在 [npm 版本页](https://www.npmjs.com/package/@dsh-teamwork/dsh-teamwork?activeTab=versions)核实后指定精确版本。GitHub main 中的版本可能仍在等待 npm 发布。
- **构建脚本等待处理：**pnpm 11 可能因依赖脚本暂停安装，使用宿主的构建审核流程。本地隔离 Linux CLI 检查中，明确拒绝 `@google/genai`、`protobufjs` 的脚本后，安装和基础集成检查通过；这与 DSH 版本兼容检查是两件事。
- **安装成功但桌面版没有出现：**CLI 的 `web` profile 不属于桌面应用，应在应用内安装。
- **旧版安装后 DSH 启动失败：**早期插件可能把自己的 DSH 核心包安装到 hoisted profile，覆盖升级后的宿主。先备份 profile，通过宿主恢复流程升级插件并重新安装依赖；仅停用旧插件不会清除这些包。

## 登录与选择团队

在 Teamwork 中选择浏览器登录。插件会启动最多十分钟的本机回传监听；无法回传时，把网页显示的授权行粘贴到面板或 DSH 命令输入框。一次性授权码有效期为两分钟。

授权完成后立即同步，默认每 60 秒刷新。用团队下拉框浏览一个或所有团队；改变浏览范围不改变已有会话的目标团队，也不能把手机授权限制到这个团队。一个账号可以加入多个团队。

同步后的每个团队在这台电脑上都有一个**默认工作区**：在面板里用该团队的预设、从手机 App 或网页控制台为该团队新建的会话都会在这个文件夹打开，除非成员在那边另选。未设置时，它是 DSH 的默认工作区，没有就用 DSH 的第一个工作区；一个工作区都没有时，才是 DSH 启动时所在的目录。在团队的**设置**页（**我的团队** → **设置**）里用 DSH 自己的工作区菜单修改，其中的**添加工作区…**可以选择任意文件夹。在工作区里新建的会话会列在 DSH 侧边栏的该工作区下；不在工作区里的文件夹中新建的会话列在 Ungrouped 下。

同一个**设置**页还会按网页控制台**我的用量**的布局显示你在该团队近 30 天的用量：调用次数、积分、输入 Token（含缓存命中）和输出 Token（含推理）、每日积分、分别用在哪些模型（以及云电脑等计量服务）上，还有你的预算、重置时间和接近上限的提醒。积分取整显示。每次调用的明细在网页控制台的**我的用量**里。

在网页控制台创建或加入团队。新团队会获得内置助理，已有团队不自动补建；重命名团队不会自动重命名助理。助理排在面板预设的最前面，点击“问问助理”即可用它新建会话；点击卡片上的示例问题，会新建会话并把问题填进输入框，可修改后再发送。为助理选择可用模型后，要求它读取真实状态再操作。

### 没有浏览器时

在没有浏览器的服务器上，可以用 `dsh-teamwork` 在那台机器的终端里完成 Teamwork 面板的操作，前提是 DSH 正以同一个用户在那里运行。DSH profile 里的那一份不在 `PATH` 上，所以先安装一次命令（更新插件后再装一次）：`npm install -g @dsh-teamwork/dsh-teamwork`。

```sh
dsh-teamwork server https://teamwork.example.com   # 仅自托管团队，在登录前设置
dsh-teamwork login                # 之后：authorize <code>
dsh-teamwork status
dsh-teamwork device pair --guided # 另有 list、accept <id>、reject <id>、revoke <id>
dsh-teamwork web on               # 原生 DSH Web（见下文）；另有 off、disconnect
```

它通过 DSH home 里插件目录下的一个 socket 连接正在运行的 DSH（见下文），只有该用户能打开。支持 Linux 和 macOS。

服务器上的个人 DSH 也一样：
- **登录**：`dsh-teamwork login` 打印登录链接，在任意浏览器中打开并确认授权，页面会显示授权码。回到服务器运行 `dsh-teamwork authorize <code>` 完成登录。如果浏览器与 DSH 在同一台电脑上，可以用 `dsh-teamwork login --browser` 自动完成授权回调。
- **同步**：`dsh-teamwork status` 和 `dsh-teamwork sync` 查看并同步团队配置。
- **配对设备**：`dsh-teamwork device pair` 打印配对码，并在终端里画出手机 App 的配对二维码；浏览器在 Teamwork 网页的**我的 DSH**里输入配对码。`dsh-teamwork device list` 显示等待中设备的安全码和设备类型（iOS 手机、Android 手机或 Web 浏览器），与设备上的一致时用 `dsh-teamwork device accept <id>` 确认；`reject` 和 `revoke` 用于拒绝或移除。

也可用 `dsh-teamwork device pair --guided`。终端会等待新设备。保持手机配对页面打开，核对安全码并在手机上确认，然后把手机显示的安全码输入终端即可完成配对。

## 选择模型或预设

每个团队预设都显示管理员在网页控制台为它选的头像，与控制台和手机 App 上的一致。在团队预设或团队模型上点击“开启会话”，即用它打开一个会话：该工作区里还没发过消息的空白会话会被复用，不会越开越多；当前打开的会话保持不变。已开始的会话保留原预设代次，使用新会话采用更新。跨重启不保证重建已删除的旧预设；发现版本不一致时会阻止团队推理并给出恢复指引。

必需工具和固定版本的插件依赖必须就绪，可选工具缺失只提示。工具已注册仍须满足 DSH 授权与运行条件。团队模型经过团队服务；继承本地模型的预设继续使用所继承的模型。

## 分享与添加预设和插件

在网页控制台的**预设和插件**里分享预设或插件。通过校验后，团队所有人都能看到，它也会添加到你自己的 DSH。如果让助理准备本地内容，助理会先展示预设或插件包的内容，再由 DSH 请你确认发布。也可以在 Teamwork 面板的**插件**标签中找到这个 profile 的第三方本地插件（不包含 Teamwork 自身），点击**分享到 Teamwork**。本地准备会在进程内执行 npm 的文件选择规则，不运行脚本或子进程，最终预览确认前不会上传。发布后会尝试同步，安装仍是独立步骤。

在**预设和插件**里点条目旁的**添加**，它就会同步到 DSH，之后自动跟随最新版本，除非你固定某个版本。团队推荐的已经在你的 DSH 里，也可以移除。你有的内容会同步到你登录的每台 DSH（包括以后新接入的），除非你在条目详情的**在哪些 DSH 上**里取消勾选那台。DSH 里的 Teamwork 面板会在本机已有的内容下方列出团队的其他预设和插件：**安装到这台**只装到当前这台 DSH，**从这台 DSH 移除**只从这台去掉。实际安装插件前，DSH 会请你预览并确认。

**版本记录**（入口在预设和插件页面顶部）保留历史版本，管理员可以从历史恢复团队配置。成员分享的条目保留自己的版本历史，管理员可以把团队推荐切换到较早的版本。

## 页面

让 agent 做一份报告、演示稿、看板或图表并发布：它的 `teamwork_artifact` 工具会把页面上传到你的团队，默认只有你能看，agent 会给你页面在控制台中的链接，会话里也会出现一张卡片，在网页控制台中点开即可在会话旁查看。要求修改会生成新版本，旧版本保留。页面可以是一个 `index.html` 及其加载的文件，或一个 `index.svg`，来自会话工作区内的文件夹；每个版本最多 255 个文件、16 MiB。只有你本人可以在控制台的“共享页面”里把它共享给指定成员或全队，agent 无法共享。共享给你的页面，可以让你的 agent 取回到自己会话的工作区，修改后以你的名义发布新版本。页面在沙箱中运行，无法以查看者的身份操作 Teamwork。

## 知识文档

团队的知识文档，也就是控制台 **知识文档** 里的文档（页面），无需指明即可被你的 agent 使用。每次同步时，插件会把你有权阅读的所有文档以只读副本保存在缓存旁的 `teamwork-knowledge` 中（默认 `~/.dsh/dsh-teamwork/teamwork-knowledge`），每个团队、每个空间一个文件夹，并告诉每个会话它的位置。agent 会搜索这份副本，用 `knowledge:{documentId}@{version}#{heading}` 注明回答所依据的文档和标题；两份文档说法不一致、或知识文档里没有答案时，它会如实说明。只下载新增和变更的文档；你不再有权阅读的文档，会在下一次同步时从副本中删除。文档的图片和文件放在它旁边的 `{title}.files` 文件夹中，正文以 `![[name]]` 或 `[[name]]` 引用它们。

agent 不会直接修改文档：它的 `teamwork_knowledge` 工具只提交修改建议（正文引用的新图片或文件会一并上传为附件，每个最多 20 MiB），由该空间的编辑者在控制台接受或拒绝，此前文档保持不变。退出登录会删除副本。知识文档需要支持它的 Teamwork 服务端。

## 命令

在 DSH 命令输入框中运行，不是在系统 shell 中。ID 可通过 `/teamwork list` 查看。

| 命令 | 用途 |
| --- | --- |
| `/teamwork login` | 打开浏览器授权。 |
| `/teamwork authorize <code>` | 兑换备用授权码。 |
| `/teamwork pin reset` | 清除你自己在这台计算机上的 PIN 和锁定，再从插件面板或用 `dsh-teamwork pin set` 设置新的。 |
| `/teamwork status` | 查看登录、同步和最近错误。 |
| `/teamwork sync` | 刷新团队资源。 |
| `/teamwork list` | 列出配置 ID。 |
| `/teamwork info [id]` | 检查当前或可选预设的说明与就绪状态。 |
| `/teamwork new <id>` | 从最新预设创建会话，不直接启动任务。 |
| `/teamwork use <id>` | 在空白会话中选择团队资源。 |
| `/teamwork tools` | 查看可见工具名和条件。 |
| `/teamwork plugins [presetId]` | 检查已发布插件依赖。 |
| `/teamwork install <id>[@<version>]` | 预览精确版本安装，检查后追加 `confirm` 确认。 |
| `/teamwork session [check]` | 查看会话状态；`check` 额外刷新团队权限和就绪状态。 |
| `/teamwork continue <instruction>` | 检查后发送后续指令。 |
| `/teamwork cancel` | 请求原生取消，保留待处理输入与已产生的文件修改。 |
| `/teamwork retry` | 预览恢复；`retry confirm` 发送恢复指令，不重放工具调用。 |
| `/teamwork logout` | 在服务端撤销登录，并删除保存的令牌、团队缓存与注册。 |

个人 DSH 默认关闭设备连接 PIN。服务器终端可用 `dsh-teamwork pin set` 设置或更改四位 PIN（输入不回显），用 `dsh-teamwork pin clear` 关闭保护。手机和远程 Web 仅验证 PIN。可在本机的设备配对面板中设置四位 PIN、修改或关闭保护。PIN 和锁定状态保存在主机上，切换账号后继续生效。新机主可在本机配对面板修改或关闭 PIN。

继续和重试不会插队；会话、模型、配置或登录身份变化会使确认失效。退出不卸载明确安装过的插件；被移除成员的下一次服务端请求将被拒绝。

## 配置

默认服务器为 `https://www.dshteamwork.com`，可在登录页改为自建服务。除本机回环地址外须使用 HTTPS。切换服务器会退出登录并清除旧服务器的团队资源。

插件把登录状态、团队缓存和设备 PIN 保存在 DSH home（`$DSH_HOME`，否则 `~/.dsh`）下的 `dsh-teamwork/` 中，与从哪个目录启动 DSH 无关。

高级 profile 配置可覆盖已插入的插件条目：

```yaml
- id: dsh-teamwork
  config:
    apiEndpoint: https://teamwork.example.com
    cachePath: /absolute/path/to/private/teamwork-cache.json
    autoSync: true
    syncIntervalMs: 60000
```

`syncIntervalMs` 接受 10000–86400000 之间的整数毫秒。`autoSync: false` 关闭登录触发与定时同步，手动同步仍可用。不要重复复制包内的 `insert` 条目。

由宿主自行为 DSH 登录的环境（例如 DSH Teamwork 云电脑）可以把 `tokenFile` 设为一个文件的绝对路径，文件内容是插件令牌。插件启动时读取它，并跟随之后的每次变化（包括原子替换）；文件为空或不存在即视为退出登录。此模式下不能在插件里登录、退出或切换服务器，服务器由 `apiEndpoint` 指定，也不会连接手机中转。

要从网页版「我的 DSH」和手机 App 的「会话 → 右上角设置 → Web Relay」打开这台 DSH 的完整 Web 界面，请在 Teamwork 面板的设备安全设置中开启「原生 DSH Web」；在服务器上可运行 `dsh-teamwork web on`（`dsh-teamwork web off` 关闭，`dsh-teamwork status` 查看状态）。它默认关闭，开启后立即生效，无需重启。它需要这台电脑运行 DSH 自己的 Web 服务（`dsh web`）且未设置设备 PIN，仅适用于个人电脑。该入口的 HTTPS 由 Teamwork 服务器终止，服务器须已配置桌面 Web 域名。退出登录或切换服务器会自动关闭。开启期间，面板会显示是否正在被使用；点「断开所有访问」或运行 `dsh-teamwork web disconnect` 会结束当前所有会话，开关保持开启。会话在 30 分钟没有数据传输或打开满 8 小时后也会自动结束。

## 数据与设备连接

登录状态保存在缓存旁（仅本人可读），重启后无需重新登录，连续 30 天未使用会失效；团队配置以私有文件权限缓存。旧缓存不是登录授权。网络失败时保留缓存；401／403 会清除团队注册并暂停同步，等待重新登录。供应商密钥保留在服务端，团队模型的提示词与上下文经过其网关。agent 发布的页面保存在 Teamwork 服务端，所有者共享前仅本人可见；会话其余内容仍留在本机。知识文档副本只包含你有权阅读的内容，退出登录即删除；修改建议会发送文本、说明、本机名称和会话 ID。

托管服务可提供中转，需要匹配的 Teamwork App 与在线的 DSH web／桌面宿主。仅启动 headless 的主机对设备请求返回 503；社区版不提供托管中转。

配对需要相同账号、两端核对安全码并在电脑批准。配对可访问本机账号有权限的个人和各团队会话，不增加团队权限。私有认证加密通道保护手机请求与普通附件；中转仍可见账号／设备元数据、公钥、时间和大小。团队模型网关是另一条数据边界；两端须使用匹配协议版本。

配对密钥保存在本机。信任密钥变化或丢失时需要重新配对。电脑解除配对会立即关闭通道；设备端解除需要电脑的加密确认，离线电脑需要重新连线。

## 获取帮助

查看 `/teamwork status`、本地插件管理器和团队服务控制台。向 [Issues](https://github.com/dsh-teamwork/dsh-teamwork/issues) 提供 DSH／插件版本、系统、profile 类型、包管理器版本和脱敏诊断。公开前移除令牌、授权行、配对码、供应商密钥及私有团队数据。构建、测试及协议见[开发参考](../development.md)。
