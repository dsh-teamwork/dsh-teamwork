# Live Artifacts：评论送达 Agent｜插件侧产品需求

版本 1.0 · 产品决策已确认（2026-12-10、2026-12-18），工程待评审 · 适用 DSH 插件、Cloud DSH 插件、Teamwork CLI

配套：[技术设计](02-design.md) · [开发与验收计划](03-plan.md)

完整的产品与技术方案在 Premium 仓库：`premium/docs/prd/live-artifacts.md`、`premium/docs/tech/live-artifacts.md`。开放接缝在 Platform 仓库 `docs/tech/artifacts.md` 的 “What an edition may add”。本目录只写插件和 CLI 承担的部分；三处冲突时以 Premium 技术方案为准。

## 1. 产品目标

成员在共享页面（Artifact）上评论，页面的主人或贡献者把评论**主动发送**给自己的某个 Agent。插件把这批评论作为该 DSH 会话的下一条消息交给 Agent，Agent 修改页面、发布新版本、在每个评论串里回复并标记解决。整条链路是：**评论 → Agent → 新版本 → 已解决**。

评论、发送队列、页面运行时都是托管版（Premium）的能力。插件侧的工具动作、发送桥和 CLI 命令是开放代码：服务器没有对应路由时返回 404，工具如实告诉 Agent“该服务器不支持评论”。

## 2. 决策基线

| ID | 已确认决策 | 插件侧约束 |
|---|---|---|
| D1 | 只在团队内，不开放外部 | 不做访客链接；所有调用带成员令牌 |
| D2 | 评论是托管版能力 | 插件代码开放，路由不存在时安静降级 |
| D3 | 不做浏览回执 | 插件不上报“谁看过” |
| D4 | 查看者付费 | 插件不代任何人调用模型；页面 `model` 调用由服务端以查看者身份计费 |
| D5 | 只有人能发送，且只能发给自己的 Agent | Agent 令牌不能发起发送；插件只领取本成员、本进程注册的 Agent 的发送 |
| D6 | 不打断正在运行的回合 | 发送进入会话下一条消息的队列，不做 steer，不中断 |
| D7 | 第三方 Harness 通过 CLI 接入 | `teamwork artifact agent` / `inbox`，OpenCode 优先 |

## 3. 用户场景

| 用户 | 要完成的任务 | 成功标准 |
|---|---|---|
| 页面主人（笔记本上的 DSH） | 把同事的三条评论发给生成页面的那个会话 | 10 秒内进入会话；正在运行时排在回合结束后；页面出现新版本，三条评论均有回复并已解决 |
| Cloud DSH 用户 | 电脑合上后仍能处理评论 | 云电脑插件用计算机令牌领取并处理，同上 |
| OpenCode 用户 | 在 OpenCode 里处理评论 | `teamwork artifact agent` 注册会话后能领取；`reply`、`resolve` 生效 |
| 只能拉取的 Harness | 没有插件系统 | `teamwork artifact inbox` 领取并打印；其他 CLI 命令结果末尾提示有待处理的发送 |

## 4. 范围

首发（Premium 阶段 1）：`teamwork_artifact` 新增 `comments`、`reply`、`resolve`、`edit`；发送桥（注册、长轮询领取、送达、失败上报、断开）；CLI 的 `artifact comments|reply|resolve|edit|agent|inbox`；面板注意力中的“等待处理的评论”。

`state` 只读动作已实现（Premium 阶段 2，Agent 只读不写，用于盲审、投票），自带技能 `teamwork-live-pages` 教 Agent 写多人共用的页面。后置：页面 `agent` 能力（MCP Apps `ui/message` 暂存到会话草稿）、更多 Harness 适配器。

不做：插件内的评论 UI（评论在网页和手机上看）、替人发送、在会话忙时打断。
