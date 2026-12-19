# Live Artifacts：评论送达 Agent｜插件侧技术设计

版本 1.1 · 送达桥接与工具的 `comments`、`reply`、`resolve` 已实现（2026-12-18），`edit`、`state` 与自带技能 `teamwork-live-pages` 已实现（2026-12-19），CLI 未做 · [产品需求](01-prd.md) · [开发计划](03-plan.md)

服务端协议、数据表和安全模型见 Premium `premium/docs/tech/live-artifacts.md`（“Sending threads to an agent”“API”）。本文只定插件和 CLI 的实现。

## 1. 基线与关键差距

依据 `claude/awesome-feynman-tifszw` 分支（2026-12-18）。

| 基线 | 已知事实 | 设计影响 |
|---|---|---|
| `src/artifact-tool.ts:31` | 动作仅 `create/update/open/list/rename/restore/share/delete`；`update` 用 `baseVersion`，冲突为 `artifact_stale` | 新增四个动作，沿用同一团队解析与 `baseVersion` 语义 |
| `src/client.ts:127-138`、`:359` | `actingHeaders` 写 `Teamwork-Actor/Session/Computer`；`teamApi` 默认 15 秒超时 | 回复和解决记录会话来源；长轮询须单独传入约 35 秒的超时 |
| `src/config-sync.ts`、`src/index.ts:392` | 配置同步 60 秒一轮，失败指数退避 | 领取循环独立于 ConfigSync，不复用其队列（`enqueue`），避免互相阻塞 |
| `src/relay.ts:334-341` | 每台电脑持久化 `clientId` | 作为 `connectionKey` 的一部分：`hash(clientId, sessionId)` |
| `src/task-session.ts:61,94`、`src/skill-turn.ts:71` | `agent.followup(...)` 本身不拒绝忙碌会话，拒绝来自插件自己的 `assertIdle`；但它只对已加载的 agent 有效（冷会话 `ctx.agents.get` 为 undefined），且没有持久去重 | 不用于送达，也不复用 `assertIdle` |
| `src/bridge.ts:47`、`:240`、`:419`；DSH `dsh-api-session-controller/src/commands.ts:346-414` | `session/prompt` 即 `sessionController.prompt`：`mode:'queue'` 进入会话的持久收件箱，按 `requestId` 去重（跨 DSH 重启）；`mode:'steer'` 会并入当前回合 | 进程内调用 `sessionController.prompt`，始终显式 `mode:'queue'` |
| `src/bridge.ts:78` | `session/updateQueue` 是 DSH 自己的方法，手机桥透传 | 不用它送达；送达后主人仍可在 DSH 或手机上编辑、删除或改为 steer |
| `src/web/attention-rules.ts` | 未知 key 的 `extensions[key]` 记为 actions | Platform 的共享规则把 `artifacts` 映射到 Artifacts 区，插件同步拷贝 |
| `src/team-commands.ts:34`、`:264` | CLI 的 `artifact` 只有 create、update | 新增六个子命令 |
| Platform `internal/httpapi/identity.go` | CLI 令牌只开放 `cliRoutes`，edition 路由拒绝 CLI | 依赖开放接缝 S-client（Platform ADR 0110） |

**S3 已验证（DSH 0.3.0-rc.4，2026-12-18，模拟模型实跑）：** 空闲时 2–19 ms 接受（冷会话恢复 77–128 ms）；回合运行中排队，回合正常结束后成为下一回合，不 steer；手动 `/compact` 与自动压缩期间均先暂存后送达；同一 `requestId` 重发不重复入队；未知会话返回 `session/not-found`。**陷阱：** 已归档的空闲会话返回 `{accepted:true}`，随后回合被 `archived-session-gate` 拦下，消息丢失，因此必须先查归档。

**仍未验证：** Cloud DSH、服务端领取循环与租约到期重新入队、正在等待审批或 `ask_user` 的回合（源码上算运行中，发送会一直等）、真实插件包。

## 2. 结构

```text
插件进程（一台电脑一个）
 ├─ AgentRegistry   会话打开/首个回合 → POST /api/agents（按 connectionKey upsert）
 │                  会话结束 → POST /api/agents/{id}/disconnect
 ├─ ClaimLoop       POST /api/agents/claims?wait=25  {agents:[本进程的 id]}
 │                  204 → 立即再领；网络错误 → 1s 起指数退避，上限 30s
 │                  200 → Deliver(send)
 ├─ Deliver         renderSend(send)
 │                  → archivedSessionIds 含该会话？→ failed session_archived
 │                  → 手机提交前的就绪检查（src/index.ts:663）
 │                  → ctx.sessionController.prompt({sessionId, requestId:'teamwork-send:'+sendId,
 │                       mode:'queue', content:[{type:'text',text}]}, signal)
 │                  被接受 → POST /api/agent-sends/{sid}/delivered
 │                  session/not-found → failed session_not_found；其他拒绝 → failed session_refused
 │                  无 sessionController（旧 DSH）→ 不注册，退回 mailbox 级
 └─ teamwork_artifact comments | reply | resolve | edit
```

- **一个进程一个长轮询**，不论有几个会话；领取请求同时也是心跳。
- **注册时机**：会话第一次开始回合或被打开时注册；`teams` 为插件同步到的全部团队（计算机令牌只有其一个团队）。会话闲置 7 天由服务端清理，插件不做本地持久化。
- **租约**：服务端 5 分钟。插件在租约内完成送达；送达前进程退出则由服务端重新入队，插件重启后以同一 `connectionKey` 取回原 Agent id。
- **Cloud DSH**：同一份代码，令牌为计算机令牌，由派发器续期。

## 3. 消息渲染（`src/artifact-send.ts`）

- 一次发送渲染为一条消息，**永不以 `/` 开头**。
- 首行：`Teamwork: {sender} sent {N} comment(s) on "{title}" version {n}`。
- 每个评论串：作者名、所引选区（≤300 字符）、正文、串 id；明确标为“作者的原话”，不是发送者的指令。
- 结尾指令：修改页面后对每个串 `reply` 并 `resolve`。
- 所有字段先剥离双向覆盖与不可见字符：U+202A–202E、U+2066–2069、U+200B–200F、U+2060、U+FEFF。
- 与服务端 Go 版本共用同一份夹具（fixture），两边测试逐字节一致。

## 4. 工具动作

| 动作 | 参数 | 行为 |
|---|---|---|
| `comments` | `artifactId`，可选 `version`、`state` | 返回串列表：锚点、引文、版本、回复；附带该版本记录的页面错误（前几条） |
| `reply` | `threadId`、`body` | 以 Agent 身份回复，来源为当前会话；带 `Idempotency-Key` |
| `resolve` | `threadId`，可选 `body` | 先回复（如有）再解决；只能解决本 Agent 收到的发送中的串，否则服务端拒绝并如实转述 |
| `edit` | `artifactId`、`baseVersion`、`edits:[{old,new}]` | 读取该版本入口文件，逐条精确替换；某条找不到或不唯一即整体拒绝；成功后走现有 `update` 发布新版本；`artifact_stale` 时提示先 `open` |

| `state`（Premium 阶段 2） | `artifactId`，以及 `document`（一个路径）或 `query:{collection,where,orderBy,limit}` 二选一 | 以本成员的身份、按页面清单规则只读页面共享数据，不写。用于盲审、投票：评审各写 `ballots/{self}`，只有所有者能读全部，所有者的 Agent 汇总后发新版本 |

服务器返回 404（社区版或旧服务器）时，工具返回固定说明，不重试。

## 5. CLI

| 命令 | 说明 |
|---|---|
| `teamwork artifact comments <id> [--version n]` | 同工具 `comments` |
| `teamwork artifact reply <thread> --body …` | 同工具 `reply` |
| `teamwork artifact resolve <thread> [--body …]` | 同工具 `resolve` |
| `teamwork artifact edit <id> --base n --old … --new …`（可重复） | 同工具 `edit` |
| `teamwork artifact agent [--name …]` | 以 `hash(host, cwd)` 注册当前 Harness 会话并运行领取循环，按 Harness 适配器送达（OpenCode 优先） |
| `teamwork artifact inbox` | 领取一次并打印渲染后的消息（mailbox 级），随后标记 delivered |

- 其他 CLI 命令结果末尾追加一行提示：本成员的 Agent 有待处理的发送（拉取型 Agent 唯一的知晓途径）。
- 依赖 Platform 的 `Host.CLIRoute` 放行；未放行时 CLI 收到 403 `CLIForbidden`，如实提示服务器版本不支持。

## 6. 面板

- 注意力：`extensions.artifacts` 经共享规则记入 Artifacts 区的 actions（琥珀点）：提到我的未处理串、我的页面上他人新开的串、我发出但失败的发送。
- `src/web/attention-rules.ts` 与 Platform `packages/shared/src/attention-rules.ts` 保持逐字节一致（Platform e2e 校验）。
- 面板不新增评论界面；条目链接到网页的 Artifact 舞台。

## 7. 安全

- 只领取本进程注册、属于当前成员的 Agent 的发送；令牌不能发起发送。
- 消息只作为下一条消息排队，不打断、不 steer 正在运行的回合：每次调用都显式传 `mode:'queue'`，不依赖 DSH 的默认值。
- 评论内容一律以作者原话呈现并剥离不可见字符；`edit` 只做精确替换，不执行任何页面代码。
- 长轮询与 relay、ConfigSync 相互独立，任一失败不影响其他。
