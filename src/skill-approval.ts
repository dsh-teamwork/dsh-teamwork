/** One foreground, owner-routed confirmation. A pre-execute policy decision or
 * an automatic approval answer is not evidence the member reviewed the edit. */
import { randomUUID } from 'node:crypto';
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import { z } from 'zod';
import { proposalText } from './knowledge-tool.js';
import { MAX_MESSAGE } from './secure-channel.js';

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,32}$/);
const update = z.strictObject({
  action: z.literal('knowledge_update'), documentId: id, baseVersion: z.number().int().positive().safe(),
  content: z.string().min(1).max(1 << 20), note: z.string().trim().min(1).max(200),
});
const approve = 'Allow this update once';
const reject = 'Cancel';
const answer = z.strictObject({ answers: z.tuple([z.strictObject({
  id: z.string(), selected: z.tuple([z.literal(approve)]), custom: z.literal('').optional(),
})]) });

// The plugin also loads on Hosts without the optional user-questions package.
// Do not import it at runtime or fall back to a model question, a timed reply
// (answerable after the original call), or the auto-reviewable approval channel.
interface Questions { ask(request: {agent: Agent; questions: object[]; signal: AbortSignal}): Promise<unknown> }

export async function askSkillUpdate(ctx: Context, agent: Agent, teamId: string, input: unknown, signal: AbortSignal): Promise<boolean> {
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
    const data = update.parse(input);
    const content = await proposalText(undefined, data.documentId, data.baseVersion, data.content, undefined);
    if (!content.trim() || !permitsInteraction()) return false;

    const questionId = randomUUID();
    const target = `${teamId} / ${data.documentId} · v${data.baseVersion}`;
    const question = `Replace the knowledge document ${target} or submit this replacement for review?`;
    const detail = `Note / 说明: ${JSON.stringify(data.note)}\n\nFull replacement / 完整替换正文:\n${content}`;
    const item = {
      id: questionId, question, detail, options: [{ label: reject }, { label: approve }],
      intent: {
        kind: 'approval', approve, reject, subject: { name: 'Teamwork' },
        display: {
          question: { en: question, 'zh-CN': `确认替换知识库文档 ${target} 的内容或提交替换提案？` },
          approve: { en: approve, 'zh-CN': '仅允许本次更新' },
        },
      },
    };
    // Leave room for the RPC envelope. Never ask for a truncated replacement.
    if (Buffer.byteLength(JSON.stringify(item)) > MAX_MESSAGE - 16384) return false;
    const reply = answer.safeParse(await service.ask({ agent, questions: [item], signal }));
    return reply.success && reply.data.answers[0].id === questionId && permitsInteraction() &&
      JSON.stringify(update.parse(input)) === JSON.stringify(data);
  } catch {
    // Includes absent providers, an invalid version marker and cancelled/late replies.
    return false;
  }
}
