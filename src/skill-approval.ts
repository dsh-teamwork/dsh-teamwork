/** One foreground, owner-routed confirmation of a knowledge update or an administrator's change, shown exactly as it
 * will be sent. A pre-execute policy decision or an automatic approval answer is not evidence the member reviewed it. */
import { randomUUID } from 'node:crypto';
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import { z } from 'zod';
import { newDocumentText, proposalText } from './knowledge-tool.js';
import { knowledgeCreation } from './skill-actions.js';
import { adminChangeSchemas, adminPreview, isAdminChange } from './skill-admin.js';
import { MAX_MESSAGE } from './secure-channel.js';

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,32}$/);
const update = z.strictObject({
  action: z.literal('knowledge_update'), documentId: id, baseVersion: z.number().int().positive().safe(),
  content: z.string().min(1).max(1 << 20), note: z.string().trim().min(1).max(200),
});
const change = z.discriminatedUnion('action', adminChangeSchemas);
const approve = 'Allow this once';
// The host localizes approve but has no display.reject field.
const reject = 'Cancel / 取消';
const answer = z.strictObject({ answers: z.tuple([z.strictObject({
  id: z.string(), selected: z.tuple([z.literal(approve)]), custom: z.literal('').optional(),
})]) });

// The plugin also loads on Hosts without the optional user-questions package.
// Do not import it at runtime or fall back to a model question, a timed reply
// (answerable after the original call), or the auto-reviewable approval channel.
export interface Questions { ask(request: {agent: Agent; questions: object[]; signal: AbortSignal}): Promise<unknown> }

/** Whether `teamwork_task` asks before running these arguments. */
export const needsApproval = (input: unknown) => {
  const action = (input as { action?: unknown } | null)?.action;
  return action === 'knowledge_create' || action === 'knowledge_update' || isAdminChange(action);
};

async function preview(teamId: string, input: unknown): Promise<{ data: unknown; en: string; zh: string; detail: string; detailZh?: string } | undefined> {
  if ((input as { action?: unknown } | null)?.action === 'knowledge_create') {
    const data = knowledgeCreation.parse(input);
    const content = await newDocumentText(undefined, data.content, undefined);
    const target = [teamId, data.spaceId, ...data.folders, data.title].join(' / ');
    return { data, en: `Create ${target} or submit it for review?`, zh: `确认新建 ${target} 或提交新建提案？`, detail: `${JSON.stringify(data.note)}\n\n${content}` };
  }
  if ((input as { action?: unknown } | null)?.action === 'knowledge_update') {
    const data = update.parse(input);
    const content = await proposalText(undefined, data.documentId, data.baseVersion, data.content, undefined);
    if (!content.trim()) return undefined;
    const target = `${teamId} / ${data.documentId} · v${data.baseVersion}`;
    return { data, en: `Replace the knowledge document ${target} or submit this replacement for review?`,
      zh: `确认替换知识库文档 ${target} 的内容或提交替换提案？`,
      detail: `Note / 说明: ${JSON.stringify(data.note)}\n\nFull replacement / 完整替换正文:\n${content}` };
  }
  const data = change.parse(input);
  const words = adminPreview(data);
  return { data, en: `${words.en} (team ${teamId})`, zh: `${words.zh}（团队 ${teamId}）`, detail: words.detail };
}

export async function askSkillApproval(ctx: Context, agent: Agent, teamId: string, input: unknown, signal: AbortSignal): Promise<boolean> {
  return askChangeApproval(ctx, agent, teamId, () => preview(teamId, input), signal);
}

/** A tool policy can auto-allow a call. Only the foreground member's exact answer approves publication. */
export async function askChangeApproval(ctx: Context, agent: Agent, teamId: string, show: () => ReturnType<typeof preview>, signal: AbortSignal): Promise<boolean> {
  try {
    const permitsInteraction = () => {
      if (signal.aborted || ctx.agents.get(agent.id) !== agent || agent.session.header.origin === 'subagent') return false;
      const approval = ctx.get('approval');
      return !!approval && typeof approval.overrideOf === 'function' &&
        (approval.overrideOf(agent.session) ?? approval.config.policy ?? 'ask') === 'ask';
    };
    if (!id.safeParse(teamId).success || !permitsInteraction()) return false;
    const service = ctx.get('userQuestions') as Questions | undefined;
    if (typeof service?.ask !== 'function') return false;
    const shown = await show();
    if (!shown || !permitsInteraction()) return false;

    const questionId = randomUUID();
    const { data, en: question, zh, detail, detailZh } = shown;
    const item = {
      id: questionId, question, detail, options: [{ label: reject }, { label: approve }],
      intent: {
        kind: 'approval', approve, reject, subject: { name: 'Teamwork' },
        display: {
          question: { en: question, 'zh-CN': zh },
          ...(detailZh && { detail: { en: detail, 'zh-CN': detailZh } }),
          approve: { en: approve, 'zh-CN': '仅允许这一次' },
        },
      },
    };
    // Leave room for the RPC envelope. Never ask for a truncated replacement.
    if (Buffer.byteLength(JSON.stringify(item)) > MAX_MESSAGE - 16384) return false;
    const reply = answer.safeParse(await service.ask({ agent, questions: [item], signal }));
    return reply.success && reply.data.answers[0].id === questionId && permitsInteraction() &&
      JSON.stringify((await show())?.data) === JSON.stringify(data);
  } catch {
    // Includes absent providers, an invalid version marker and cancelled/late replies.
    return false;
  }
}

export function askNoteMove(ctx:Context,agent:Agent,teamId:string,detail:string,signal:AbortSignal){
  return askChangeApproval(ctx,agent,teamId,async()=>({data:detail,en:'Move this private work note to the selected folder?',zh:'确认将这篇私人工作笔记移动到指定目录？',detail}),signal);
}
