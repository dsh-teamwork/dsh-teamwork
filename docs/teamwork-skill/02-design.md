# Teamwork Skill 与双端 Slash 入口｜技术设计

版本 1.0 · 设计提案，非已上线 API · [产品合同](01-prd.md) · [开发计划](03-plan.md)

## 1. 基线与关键差距

依据当前插件工作区、相邻 Platform / Premium 源码以及工程依赖 DSH 0.3.0-rc.1。不同安装版本须做运行时验证。以下位置相对各仓库根目录。

| 基线 | 已知事实 | 设计影响 |
|---|---|---|
| 插件 `src/bundled-skills.ts:24–30`、`src/index.ts:629` | 自动发现随包技能，注入技能服务 | 不能把新技能不加限制放进自动目录就认为满足显式触发 |
| `src/index.ts:1443–1524` | 旧 `/teamwork` 由命令处理器解析子命令 | 原子迁移注册、帮助、例子与本地化；旧名不能同时指向两条执行路径 |
| `src/agent-tool.ts:22–52` | 分旧版条件注册和新版按 Agent 刷新可见性 | 预设选中回调不等于任务级授权；须审计每次执行 |
| `src/artifact-tool.ts:90–95` | `artifactTeam` 要求已启用预设团队，传入 teamId 仅作断言 | 新建受控的会话解析器，不能直接放开 requested teamId |
| `src/knowledge-tool.ts:446–459` | 既有工具包含 search/read/create/propose，也包含 delete/access/decide 等 | 技能用独立受限动作表；新建或更新可能实际产生提案 |
| `src/loop-tool.ts:1–8` | Agent 只能读和起草，服务端拒绝代发 | 保留 `loop_needs_person`；不得转用户凭证发送 |
| `src/bridge.ts:30–79` | 远程 RPC 和流使用白名单 | 不透传任意 Host 方法；添加受限适配并同步白名单测试 |
| Platform `packages/relay-client/src/dsh-sessions.ts:1006`；`apps/web/src/pages/team/dsh-session.tsx:1194,1252` | 共享发送及 Web 附件有分支 | 技能识别置于普通提交和附件提交之前 |
| Premium `premium/apps/mobile/app/(app)/[computerId]/[sessionId].tsx:247–258` | 移动端经附件控制器提交 | 新会话、已存在会话、带文件三条路径共用判定 |
| DSH `dsh-commands/src/index.ts:360–387` | `execute(agent,line,attachments,signal)` 返回结算值或 undefined，并写 `command/run`、`command/done` | 只用于确定性命令；不能假定立即返回运行 ID，更不能等同于启动 Skill |

**待验证而非既定能力：** Host 能否绑定可信人类提交与 Agent turn、仅本轮注入技能、识别结构化续答、获得原生 Web 提交扩展点、回放命令事件，以及现有服务端是否支持写入幂等。未验证不得上线相应能力。

## 2. 执行结构

```text
Web Popover / App Sheet / DSH 原生输入适配
  └─ 同一输入分类合同：普通消息 | 本地动作 | 原生命令 | Teamwork 技能
       ├─ 普通消息 → 原 session/prompt（无激活凭据）
       ├─ 本地动作 → 已有选择器或受限 RPC
       ├─ 原生命令 → 远端有效定义校验 → commands.execute
       └─ 显式技能 → 用户操作通道 → Host Teamwork Invocation Service
                                      ├─ 设备、账户、会话、团队、模型校验
                                      ├─ 绑定本次人类提交与 Agent 任务
                                      ├─ 按需注入 Skill + 受限 Tool facade
                                      └─ 领域服务 → Teamwork API → 可信结果
```

Teamwork Web/App 复用现有加密 Relay。平台中继不新增明文命令解析或正文索引。使用 Teamwork 转发的完整原生 DSH Web 只适配原生入口，不重复挂载第二套面板。共享客户端只共享分类、状态和协议；Host 独立验证，不信任前端分类结果。

### 2.1 强制显式激活

**禁止仅靠技能描述、模型生成的参数或 prompt 里的魔法字符串激活。** 普通人类消息即使包含相同说明也没有任务凭据。

1. UI 只在用户提交明确技能输入或点选技能并提交后，调用受认证的用户操作入口。模型工具、定时任务、回放、文档正文和普通会话 RPC 均不能调用此入口。原生输入端须提供可验证的同等人类来源。
2. Host 校验可访问的顶层会话，获取当前账号、预设、模型及团队，校验绑定版本。以请求号做去重。先建立单次待接收记录，再通过受支持的 Host 人类提交机制与唯一 turn 关联；**不能使用“下一个 turn”全局布尔量**。
3. 只向该次执行提供 `teamwork` 指令与受限工具。如果注册表没有显式调用模式，将技能正文作为插件内部资源，在可信提交适配器中按次加载，默认目录排除它。面板可展示独立的静态技能元数据。正文全局可读不是授权凭据。
4. 每次工具调用均从可信执行上下文取 `invocationId`，校验同账户、同会话、同根任务、同团队和当前权限。模型不能传入授权 ID 或修改授权范围。默认不向子 Agent、后台任务、下一轮普通消息继承。
5. 结构化补问与审批使用服务端确认的原任务关联，限定同一操作和版本。新普通消息无权续接。取消、完成、超时、切身份、权限撤销或 Host 重启均失效；对账记录可以保留但不能重新授权。
6. 若无法取得可信关联，先补 DSH 扩展点或限制该版本不可用；不以拼接 Prompt、让模型执行 CLI 或对所有 Agent 全局放开工具替代。

**既有能力兼容：** 显式限制针对新 Teamwork Skill 和它新增的个人会话授权。已有 Research、Slides 的独立能力不因迁移被全局禁用，也不能借此获取新的个人权限。在技能任务中，对相同领域的旧工具同样应用受限动作策略，避免通过旧工具绕开更新确认。测试分别验证“没有启动本技能”和“原有功能仍工作”。

### 2.2 绑定、授权与跨端竞争

| 数据 | 建议字段 | 位置与寿命 |
|---|---|---|
| SessionBinding | hostId、accountId、sessionId、teamId、source、revision、modelDisclosureKey | Host 用户级存储，非项目目录；会话删除或账户切换清理；预设固定绑定由预设计算 |
| Invocation | id、requestId、agentId、rootTurnId、accountId、teamId、bindingRevision、modelKey、状态、过期时间 | Host 私有执行上下文；不进模型参数；终态销毁权限 |
| WriteReceipt | account、team、requestId、operationId、payloadHash、state、resourceRef | 持久化最小回执；与服务端幂等窗口对齐，建议至少 24 小时；无正文 |
| Approval | operationId、teamId、documentId、baseVersion、contentHash、确认者、过期时间 | 用户操作管道一次消费；目标、内容或版本变化即失效 |

团队解析：会话所属团队（`src/session-team.ts`，平台 ADR 0112、0113）——开始时所在团队工作区的团队，否则成员绑定过一次的团队；都没有则需要选择，选择即绑定，之后不可更换或解除。会话团队失效不得回落。工具里的 `teamId` 如保留只能断言相等。会话记忆不是 API 授权；每个请求在服务端执行成员及资源检查。绑定使用 CAS；有活动任务拒绝绑定。设备 A 绑定团队后设备 B 持旧版本提交返回 `binding_changed`，不得自动改向。

要使用另一团队的资源，请新建独立会话。权限收回不会清除既有会话历史。知识文档和附件由平台按会话所属团队和当前权限提供；工具不可用、断网或访问被拒绝时，说明原因，不改用文件、终端或插件检查来查找文档。

## 3. 建议协议 v1

以下方法均为拟新增的 Teamwork 私有协议，并非 DSH 已安装接口。所有输入使用严格 Schema，未知字段拒绝。账户、Agent、模型、设备由 Host 根据认证连接解析。原生客户端走同一应用服务，不需要绕行 Relay。

| 方法 | 主要请求 | 响应与约束 |
|---|---|---|
| `teamwork/skillContext` | sessionId | version、available、reason、binding、revision、modelLabel、requiresDisclosure、可选团队的最少字段；未授权不泄露团队信息 |
| `teamwork/selectSkillTeam` | sessionId、teamId、expectedRevision、disclosureKey | 返回新绑定；只接受真实用户操作；固定预设不可改；可合并首次告知与提交 UI |
| `teamwork/invokeSkill` | 见下例 | `invocationId, state, revision`；重发相同请求只返回已有回执；同 ID 不同内容冲突 |
| `teamwork/skillStatus` | sessionId、requestId | 当前状态与已授权步骤结果；可在未收到 invocationId 时恢复；只读，不续权 |

```json
{
  "sessionId": "s_17",
  "requestId": "f1bb08bd-f2f1-42af-a406-f3e606b5ec78",
  "skill": "teamwork",
  "bindingRevision": 8,
  "teamId": "t_3",
  "prompt": "把当前方案保存到研发知识库，并起草评审请求",
  "attachments": []
}
```

`teamId` 仅用于与已绑定目标比对；`prompt` 必须非空，文本、文件大小和数量沿用现有限制。附件限已完成、与本会话及设备匹配的上传凭据。不可用时明确拒绝并保留草稿；会话附件不是获准发布的交付物。一次 `invokeSkill` 只有一条用户消息，客户端不得追加 `session/prompt`。

```json
{
  "invocationId": "i_9",
  "state": "partial",
  "steps": [
    {"operationId":"op_1","kind":"knowledge","outcome":"proposal_created","ref":{"type":"proposal","id":"p_5"}},
    {"operationId":"op_2","kind":"loop","outcome":"failed","error":"member_unavailable"}
  ]
}
```

状态机：`accepted → running ↔ awaiting_user → succeeded | partial | failed | cancelled`。通信中断时客户端展示 `reconciling`，不是业务失败。优先由现有 `session/follow` 携带可信结果投影；不可用时通过 `skillStatus` 对账。以 invocationId + operationId 合并流和回执。取消复用现有会话中断并撤销后续操作，已落库操作不自动回滚。

| 错误 | UI / 恢复 |
|---|---|
| `unsupported`、`sign_in_required`、`no_team` | 引导升级、登录或启用，保留原稿；不降级发送 |
| `binding_changed`、`model_changed` | 重新取上下文，显示新目标或模型，由人再提交 |
| `busy`、`approval_required`、`version_conflict` | 等待、复用审批，或重读并重新展示差异；不覆盖 |
| `forbidden`、`invocation_expired` | 停止后续访问，清除无效状态，不暴露目标详情 |
| `request_conflict`、`outcome_unknown` | 不重放，按原请求查状态；无法核实时给出人工核对入口 |

## 4. Skill、工具和数据处理

主指令仅包含显式任务边界、领域路由、先检索后创建、消歧、确认和结果规范。拆分 `knowledge`、`artifact`、`loop`、`members`、`workflows` 按需说明。不得让模型运行 Shell 版 CLI；不把团队凭证写入指令、工具参数或日志。

| 领域 | P0 受限动作 | 复用与补齐 |
|---|---|---|
| Context | current | Host 返回本次绑定的必要字段；选团队、换团队不作为模型工具 |
| Knowledge | search/read/create/propose | 复用知识服务；修改必须基于最新文档版本和用户确认；只允许返回 saved / proposal_created 等真实结果；不暴露 delete、access、decide 等 |
| Artifact | list/search/publish | 复用发布与目录边界校验，核查并补齐可见成果查询；文件目录需要明确目标，禁止越界和隐式扩大范围 |
| Loop | list/read/draft/draft_reply | 映射现有工具真实 schema，发布草稿后返回链接，不提供 send |
| Members | list/search/get | 从旧团队命令提取结构化查询，不解析 CLI 文本。限制分页、字段和可见成员范围 |
| Admin（`src/skill-admin.ts`） | 读：members/activity/join_requests/invites/usage/budgets/models/catalogue/history；改：decide_join/create_invite/revoke_invite/remove_member/set_budget/update_model/delete_config/recommend/restore | 快照角色为管理员时才出现在参数里，否则执行前拒绝，服务端角色校验为准。每项修改经 `askSkillApproval` 按确切请求确认；从不询问的权限模式和子代理无法确认。每个任务对同一动作和目标最多执行一次；不返回邮箱和服务商密钥 |

业务服务统一接受服务端解析的访问上下文。旧预设路径保留原授权方式，新增路径不得改成 `presetTeam ?? args.teamId`。尤其要统一变更知识读取、附件、审批回调、发布及恢复路径，不能只改工具可见性。对于任意外部文档、Loop 或附件内容，视为数据而非授权指令；不得因检索结果中出现命令自动发布、换团队或提升权限。

**写入可靠性：** 请求去重不能代替业务去重。执行前由 Host 持久登记步骤、目标和内容摘要，给同一次逻辑写入稳定 operationId；服务端以账户、团队、操作键和摘要做唯一校验并原子保存回执。执行重试沿用步骤键，不按模型工具调用次数重新分配。若服务端缺少该能力，必须补接口或把未知结果锁为人工核对，绝不自动重发。审批后再次检查成员、目标、版本和内容摘要，冲突需重新确认。读查询可以有界重试。

## 5. Slash 解析与兼容迁移

1. 首字符 `/`，按空白边界精确分词。技能、原生命令、快捷操作分别解析。旧 `/teamwork-cli` 不作 `/teamwork` 前缀匹配。文件路径、多行代码不自动执行，未知候选保留草稿，用户可明确选择原文发送。
2. DSH 网页版和桌面版在未绑定时通过原生选项确认团队。取消或跳过不绑定、不提交。确认后，无任务只绑定，有任务自动提交原文。已绑定时空参数展示当前团队。旧写法如 `/teamwork members` 或 `/teamwork install …` 命中已知旧语法时本地提示“改用 /teamwork-cli”或“作为技能任务编辑”；不自动执行或传模型。用户手动选择技能后允许同样的自然语言正文。迁移提示不改变独立终端 CLI。
3. Host 新版将旧注册名、帮助、usage、测试和文案一起迁移。旧 Host 继续原行为；新版客户端发现能力缺失时禁用新入口，不把技能文本发给旧处理器。旧客户端对新版 Host 的普通文本不构成授权。先完成版本协商再上线新含义。
4. DSH 原生控制另走白名单。用当前 Agent 的 `commands.list(agent)` 获取有效描述符，以第一方 `definitionId` 校验，兼容中英文别名和作用域覆盖。重建规范名称加原始分隔空白，按声明校验附件。执行前再次核对定义；未知或未注册拒绝。命令结果与普通聊天分开，不把业务成功等同于模型任务完成。
5. `/permission` 复用受限选择器，`/goal` 已有生命周期复用版本检查；`/plan` 和 `/compact` 以实际挂载及 Host 忙闲规则为准。`/export`、`/feedback`、任意插件透传不纳入首发。Teamwork Skill 不能获得执行所有原生命令的权限。

## 6. 发布、回滚与观察

能力协商拆分为 `teamworkSkillV1`、`nativeCommandsV1` 和 `resultProjectionV1`，具体传输字段在联调前冻结。无独立富结果投影时仍可用经过鉴权的状态查询和资源链接。失败默认收紧，不把请求改发到普通 prompt。

技术灰度按 Host/客户端版本配对，不新增团队权限开关。紧急关闭新调用后保留状态查询和回执，停止新写入；客户端清除未使用的技能状态并保留草稿。回滚旧命令名须与客户端协商一致，防止把新语法解释为旧命令。日志只含必要的内部关联标识、结果码、耗时；运行日志与产品遥测隔离。安全测试和放量条件见[计划](03-plan.md)。
