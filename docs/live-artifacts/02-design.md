# Live Artifacts：评论送达 Agent｜插件侧技术设计

版本 1.0 · 设计提案，非已上线 API · [产品需求](01-prd.md) · [开发计划](03-plan.md)

服务端协议、数据表和安全模型见 Premium `premium/docs/tech/live-artifacts.md`（“Sending threads to an agent”“API”）。本文只定插件和 CLI 的实现。

## 1. 基线与关键差距

依据 `claude/awesome-feynman-tifszw` 分支（2026-12-18）。

| 基线 | 已知事实 | 设计影响 |
|---|---|---|
| `src/artifact-tool.ts:31` | 动作仅 `create/update/open/list/rename/restore/share/delete`；`update` 用 `baseVersion`，冲突为 `artifact_stale` | 新增四个动作，沿用同一团队解析与 `baseVersion` 语义 |
| `src/client.ts:127-138`、`:359` | `actingHeaders` 写 `Teamwork-Actor/Session/Computer`；`teamApi` 默认 15 秒超时 | 回复和解决记录会话来源；长轮询须单独传入约 35 秒的超时 |
| `src/config-sync.ts`、`src/index.ts:392` | 配置同步 60 秒一轮，失败指数退避 | 领取循环独立于 ConfigSync，不复用其队列（`enqueue`），避免互相阻塞 |
| `src/relay.ts:334-341` | 每台电脑持久化 `clientId` | 作为 `connectionKey` 的一部分：`hash(clientId, sessionId)` |
| `src/task-session.ts:94`、`src/skill-turn.ts:71` | `agent.followup(...)` 可注入，但会话忙时拒绝 | 不用于送达（忙时会失败） |
| `src/bridge.ts:47`、`:240`、`:419` | 手机端提示走 DSH Remote API `session/prompt`，DSH 在回合运行时排队 | 送达走同一路径，并复用手机提示前的会话准入与就绪检查（以 S3 验证为准） |
| `src/bridge.ts:78` | `session/updateQueue` 只是手机桥的透传 | 不用它送达 |
| `src/web/attention-rules.ts` | 未知 key 的 `extensions[key]` 记为 actions | Platform 的共享规则把 `artifacts` 映射到 Artifacts 区，插件同步拷贝 |
| `src/team-commands.ts:34`、`:264` | CLI 的 `artifact` 只有 create、update | 新增六个子命令 |
| Platform `internal/httpapi/identity.go` | CLI 令牌只开放 `cliRoutes`，edition 路由拒绝 CLI | 依赖开放接缝 S-client（Platform ADR 0110） |

**待验证而非既定能力：** `session/prompt` 在回合运行和压缩期间是否只排队、不 steer；插件能否在进程内调用与手机桥相同的提交路径；会话归档时如何得知。未验证不得上线。

## 2. 结构

```text
插件进程（一台电脑一个）
 ├─ AgentRegistry   会话打开/首个回合 → POST /api/agents（按 connectionKey upsert）
 │                  会话结束 → POST /api/agents/{id}/disconnect
 ├─ ClaimLoop       POST /api/agents/claims?wait=25  {agents:[本进程的 id]}
 │                  204 → 立即再领；网络错误 → 1s 起指数退避，上限 30s
 │                  200 → Deliver(send)
 ├─ Deliver         renderSend(send) → 会话就绪检查 → session/prompt
 │                  被接受 → POST /api/agent-sends/{sid}/delivered
 │                  会话不存在/归档/拒绝 → …/failed {reason}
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
- 消息只作为下一条消息排队，不打断、不 steer 正在运行的回合。
- 评论内容一律以作者原话呈现并剥离不可见字符；`edit` 只做精确替换，不执行任何页面代码。
- 长轮询与 relay、ConfigSync 相互独立，任一失败不影响其他。
