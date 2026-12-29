import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';

type Kind = 'data' | 'page' | 'document' | 'space' | 'private' | 'rename';
const actions: Record<Kind, RegExp> = {
  data: /^(?:更新(?:看板|页面)数据|update (?:dashboard|page) data)/i,
  page: /^(?:更新(?:页面|看板)(?:内容)?|update (?:page|dashboard)(?: content)?)/i,
  document: /^(?:更新(?:知识库)?文档|update document)/i,
  space: /^(?:新建文档到|创建文档到|create document in)/i,
  private: /^(?:新建私有页面|创建私有页面|create private page)/i,
  rename: /^(?:重命名页面|rename page)/i,
};

/** Only a complete instruction with an exact destination. Never search a whole message for a verb and an unrelated ID. */
export function targets(text: string, kind: Kind, id: string, team: string) {
  const path = kind === 'space' ? 'knowledge/spaces' : kind === 'document' ? 'knowledge' : 'artifacts';
  const prefix = kind === 'space' || kind === 'document' ? kind : 'artifact';
  return text.split(/[\n。；;]/).some(line => {
    const target = line.trim().replace(/^(?:请|please\s+)/i, '');
    const match = actions[kind].exec(target);
    if (!match) return false;
    const rest = target.slice(match[0].length);
    if (kind === 'private') return rest === '';
    if (!/^[\s:：]/.test(rest) || !/^[\w-]{21}$/.test(id)) return false;
    const value = rest.replace(/^[\s:：]+/, '');
    return value === id || value === prefix + ':' + id ||
      value.replace(/^https?:\/\/[^/]+/, '') === `/teams/${team}/${path}/${id}`;
  });
}

interface Scheduler {
  history(input: { id: string; limit: number }): Promise<{ records?: { messageId: string; targetSessionId: string; prompt?: string }[] }>;
  view(input: { id: string }): Promise<{ prompt?: string; status?: string }>;
}

export type Origin = { kind: 'member' | 'task' | 'unknown'; text: string; scheduled: boolean };
/** A reminder's saved delivery, not the model-visible envelope or a tool result, supplies authority. */
export async function originOf(ctx: Context, agent?: Agent): Promise<Origin> {
  const unknown: Origin = { kind: 'unknown', text: '', scheduled: false };
  if (!agent || agent.session.header.origin === 'subagent') return unknown;
  const events = await agent.session.readEvents?.() ?? [];
  const start = events.findLastIndex(e => e.type === 'turn/start' || e.type === 'turn/end');
  if (events[start]?.type === 'turn/end') return unknown;
  const messages = events.slice(start + 1).filter(e => e.type === 'user/message')
    .map(e => e.data).filter(m => String(m.source.kind) !== 'notice');
  unknown.scheduled = messages.some(m => String(m.source.kind) === 'schedule');
  const msg = messages[0];
  if (!msg || messages.length !== 1 || start < 0) return unknown;
  const text = typeof msg.content === 'string' ? msg.content : msg.content?.filter(p => p.type === 'text').map(p => p.text).join('\n') ?? '';
  if (msg.source.kind === 'user') return { kind: 'member', text, scheduled: false };
  if (!unknown.scheduled) return unknown;
  try {
    const batch = /^reminders_json: (.+)$/m.exec(text);
    const rows = batch ? JSON.parse(batch[1]!) : [{ schedule_id: JSON.parse(/^schedule_id_json: (.+)$/m.exec(text)![1]!) }];
    if (!Array.isArray(rows) || rows.length !== 1 || typeof rows[0]?.schedule_id !== 'string') return unknown;
    const id = rows[0].schedule_id;
    const delivered = batch ? rows[0].reminder_prompt : JSON.parse(/^reminder_prompt_json: (.+)$/m.exec(text)![1]!);
    if (typeof delivered !== 'string') return unknown;
    const schedule = ctx.get('schedule') as Scheduler | undefined;
    if (!schedule || !msg.id) return unknown;
    const record = (await schedule.history({ id, limit: 20 })).records?.find(r =>
      r.messageId === msg.id && r.targetSessionId === agent.session.header.id);
    const current = await schedule.view({ id });
    if (current.status !== 'paused' && record?.prompt && record.prompt === delivered && current.prompt === record.prompt)
      return { kind: 'task', text: record.prompt, scheduled: true };
  } catch { /* Legacy or missing receipts require review. */ }
  return unknown;
}

/** Keep ordinary write requests distinct from drafts, read-only questions and unrelated tool results. */
export function memberWrite(origin: Origin, kind: Kind, id: string, name?: string) {
  const text = origin.text.trim();
  if (origin.kind !== 'member' || /\b(?:draft|preview|shared|share|review|do not|never)\b|草稿|预览|共享|分享|先确认|不要|仅查看/i.test(text)) return false;
  if (!/^(?:请|帮我|请帮我|please\s+)?(?:创建|新建|生成|制作|保存|更新|修改|写入|重命名|(?:create|make|save|update|edit|rename|write)\b)/i.test(text)) return false;
  const verb = text.replace(/^(?:请帮我|请|帮我|please\s+)/i, '');
  if (kind === 'private' || kind === 'space') {
    if (!/^(?:创建|新建|生成|制作|保存|写入|(?:create|make|save|write)\b)/i.test(verb)) return false;
  } else if (kind === 'rename') {
    if (!/^(?:重命名|rename\b)/i.test(verb)) return false;
  } else if (!/^(?:更新|修改|写入|(?:update|edit|write)\b)/i.test(verb)) return false;
  if ((kind === 'page' || kind === 'data') && (kind === 'data') !== /数据|\b(?:state|data|record)\b/i.test(text)) return false;
  if (kind === 'private') return /\b(?:page|dashboard|report|slides|artifact|deck)\b|页面|看板|报告|幻灯片/i.test(text);
  if (kind === 'space' && !/\b(?:knowledge|document|space)\b|知识库|文档|知识空间/i.test(text)) return false;
  return (id.length === 21 && text.split(/[^\w-]+/).includes(id)) ||
    (!!name && (text.includes('「' + name + '」') || text.includes('“' + name + '”') || text.includes('"' + name + '"')));
}

export function fileNamed(text: string, path: string) {
  return text.split(/[\s,，;；"“”「」]+/).includes(path);
}

export function destructive(before: string, after: string) {
  return !after.trim() || (before.trim().length >= 100 && after.trim().length * 2 < before.trim().length);
}
