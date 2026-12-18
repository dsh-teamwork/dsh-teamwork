# Live Artifacts：评论送达 Agent｜插件侧开发与验收计划

版本 1.0 · [产品需求](01-prd.md) · [技术设计](02-design.md) · 相对排期，不代表已开始实施。

插件侧工作属于 Premium 计划的阶段 0（S3 验证）和阶段 1。阶段 2 才把团队助手作为发送目标，那部分全在服务端，插件无改动。

## 1. 依赖

| 依赖 | 所在 | 状态 |
|---|---|---|
| S-client：`Identity.Client`、`Host.CLIRoute` | Platform | 计划中（ADR 0110） |
| S-attention：`artifacts` key 映射 | Platform `packages/shared/src/attention-rules.ts` | 计划中 |
| 评论、Agent、发送路由 | Premium `liveartifacts` | 计划中 |
| `session/prompt` 排队语义 | DSH | 由 S3 验证 |

## 2. 任务

| 编号 | 交付物与完成定义 | 依赖 | 人日 |
|---|---|---|---:|
| P0 | S3 验证（用完即弃）：注册、单进程长轮询、`session/prompt` 送达；运行中排队、压缩期间暂缓、中途杀进程后租约到期重新入队、会话归档后失败；笔记本与 Cloud DSH 各一遍 | 无 | 2–3 |
| P1 | `src/artifact-send.ts` 渲染器与共享夹具；Unicode 剥离测试 | 服务端夹具 | 1 |
| P2 | AgentRegistry 与 ClaimLoop：独立超时、退避、进程退出时 disconnect；单元测试覆盖 204/200/网络错误/租约丢失 | P0 | 3–4 |
| P3 | Deliver：就绪检查、`session/prompt`、delivered/failed 上报；会话不存在、归档、拒绝三种失败 | P0,P2 | 2–3 |
| P4 | 工具四个动作及 404 降级；`edit` 的精确替换（缺失、不唯一、`artifact_stale`） | 服务端路由 | 3 |
| P5 | CLI 六个子命令、待处理提示、OpenCode 适配 | S-client | 3–4 |
| P6 | 面板注意力 key、共享规则拷贝 | S-attention | 0.5 |
| P7 | 文档：`docs/en/guide.md`、`docs/zh-CN/guide.md`、`docs/development.md`、发布说明 | P2–P6 | 1 |

合计约 15.5–19.5 人日。

## 3. 验收

- **单元**：渲染器与 Go 版逐字节一致；`edit` 的替换规则；领取循环在网络错误和 204 下的节奏；服务器 404 时的工具说明。
- **端到端**（Premium `premium/server/e2e`）：真实 DSH 会话发布页面，第二个账号评论，主人把评论发给该会话，插件领取并作为下一条消息提交，会话回复并解决，发送显示 addressed。
- **OpenCode**（Platform `server/e2e`，`opencode_test.go` 固定的版本）：`teamwork artifact agent` 注册、领取、回复、解决。
- **手工**：运行中的回合不被打断；面板琥珀点随“提到我”出现、回复后消失。
