# Teamwork Skill / Slash：首轮开发与验证记录

**结论：核心链路在 DSH 0.3.0-rc.1 上可行。当前为开发候选，不是上线验收。** 首轮通过补丁交付。后续已经应用到 Platform 和 Premium 的工作树，并在此基础上继续开发。不要再次应用首轮补丁。未提交、推送或部署。

## 跨仓接入复验

- 已在合入执行过程展示改动的本地工作树上验证：Host 547 项、共享包 257 项（另 1 项跳过）、Web 会话与执行记录 49 项、App 367 项通过。三个工程的相关 TypeScript 检查通过。
- 移动端可按本地化命令说明过滤。未知回执不再清空草稿；可查询原请求或放弃当前草稿，后者不撤销已提交的任务。显式选择技能后仍拦截旧登录参数，Host 同样拒绝携带这些参数的请求。
- 正式集成必须先合入 Platform，再在 Premium 同步上游公开模块。当前本机仅将手机应用的 `node_modules/@dsh-teamwork/relay-client` 链接指向该应用 `.expo/slash-relay` 中的 Platform 源码快照；该快照不随源码提交、不会自动更新。原链接目标保存在快照的 `original-link` 中。上游同步后，在 Premium 重新安装工作区依赖，确认手机依赖指回 `packages/relay-client` 而非快照，再做发布构建。不要在上游同步之前单独发布 App。

## 实现与验证结论

| 事项 | 本轮证据与处理 |
|---|---|
| 显式调用 | DSH 的普通技能扫描可能匹配正文中的 `/name`，不满足首字符显式激活。因此用用户操作入口进入一次性技能任务，未向全局模型目录注册可自动加载的同名技能。旧参数命令迁移至 `/teamwork-cli`，独立 CLI 不变。 |
| 工具采样 | 实际顺序是 claim → 工具快照 → pre-step。按精确的 Agent 与 Host 消息 ID 在 claim 声明专属工具，pre-step 验证消息并注入指令，执行再检查本次工具定义与绑定。离线真实运行时验证成员查询仅访问一次服务；后一普通轮即使再次请求同名工具也无团队访问。 |
| 预设和数据 | 未绑定会话首次选择团队并展示模型，团队绑定后固定；当前团队、模型和成员身份变化使旧版本失效。DSH 网页版与桌面版使用原生选项：`/teamwork` 确认后只绑定，`/teamwork 查找登录方案` 确认后自动提交原任务。取消或跳过不绑定、不提交。旧选择码不可用；终端或不支持选项的客户端使用团队工作区。 |
| 写入 | 文档更新要求人工问答确认和在线版本检查；提案与直接保存区分。页面默认作者私有，不代表分享给团队。`teamwork_task` 的内联发布限 HTML/SVG；动态看板、调研报告和演示稿按需加载说明后，通过 `teamwork_artifact` 在授权范围内操作。Loop 只保存草稿。 |
| 防重 | Host 对同一请求和同一类写步骤做持久防重。一次任务每种写动作最多一次；服务端尚无跨 Host 原子幂等，失联后不确定结果禁止自动重放。`ended` 只说明该轮结束，不是业务成功。重启或再次手工发送新请求，不等价于同一请求号重试。 |
| 原生控制 | `/compact`、`/plan`、`/goal` 的受限调用校验第一方定义与一次票据，`/permission` 复用原有选择器。当前版本压缩不收参数；目标命令只允许新建，编辑、暂停、恢复、清除复用已有目标管理，不从任意文本透传。 |

## 本轮测试

| 范围 | 结果 | 限制 |
|---|---|---|
| 插件 Host | 65 套、547 项通过；Host 和 Web TypeScript 检查通过 | 包含可选的真实 AgentLoop 测试，模型和团队 HTTP 返回由测试替身提供 |
| 插件面板 UI | 6 套、149 项通过 | 不是浏览器截图验收 |
| DSH CLI 临时安装 | `tests/host/run.mjs --assistant` 及 `--presets` 两项通过 | 使用临时 profile、测试团队和本地安装，不操作用户生产团队 |
| 共享 Relay 客户端 | 242 项通过、1 项跳过 | 隔离副本 |
| Platform Web | 会话测试 44 项通过、类型检查通过 | 隔离副本，非 Web 全量或浏览器 E2E |
| App | Jest 54 套、364 项通过、类型检查通过 | 隔离副本，非 iOS / Android 真机测试 |

## 首轮补丁集成方法（仅供原始基线复现，不含后续修复）

插件基线 `235471a`，Platform `baeedbad`，Premium `26fd8d53`。交付补丁存于本机插件仓被忽略的 `.teamwork/slash-delivery/`，不在公开仓发布闭源移动端代码。下面命令从插件仓根目录执行。**先在独立开发分支应用 Platform 补丁，完成正常评审和上游合入，再按 Premium 仓规则同步上游公开代码，最后应用 Mobile 补丁。** 两份补丁均已通过各自基线的 `git apply --check --whitespace=error`。

```sh
DELIVERY="$PWD/.teamwork/slash-delivery"
git -C ../dsh-teamwork-platform apply --check "$DELIVERY/platform.patch"
git -C ../dsh-teamwork-platform apply "$DELIVERY/platform.patch"
# 在 Premium 基线已包含上述共享模块之后：
git -C ../dsh-teamwork-premium apply --check "$DELIVERY/mobile.patch"
git -C ../dsh-teamwork-premium apply "$DELIVERY/mobile.patch"
```

在干净构建环境按各仓约定重建正式发布产物。Host 离线测试所需的 `DSH_TEST_RUNTIME` 依赖见 `tests/skill-runtime.test.ts` 开头；不配置时运行时用例会跳过。真实 CLI 测试需 `DSH_CLI` 指向已安装 CLI 的 `lib/bin.js`。不要将本地 Web 开发构建差异、测试日志、个人缓存或移动端补丁纳入公开插件版本。

## 放量前仍需验证

1. 用受控测试账户跑真实 Web、iOS、Android → 加密 Relay → Host → 测试团队四域闭环，核对真实资料权限、审批正文可见性、深链与网络中断恢复。当前不支持技能任务附带文件，界面应保留草稿并明确拒绝。
2. 按开发计划完成双端 40 例真实模型任务评测、12 组阻断验收及跨版本升级回滚，补充非默认工具注册表、不同 DSH 版本和自定义预设覆盖。单元测试不能替代模型误写率评估。
3. Web 刷新或 App 进程退出后的进行中请求标识恢复、跨 Host 写入对账、逐步骤富结果和文档差异视图尚未完整实现。当前为同一组件存活期内查询请求状态，更新确认展示完整替换内容而非行级差异。
4. 受限工具的创建、发布意图目前仍部分依赖模型遵循指令；不得将其当作对不可信文档的绝对防护。上线前针对检索内容诱导写入、共享范围歧义和重复手动提交做专项验收。
