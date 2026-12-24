import { randomUUID } from 'node:crypto';
import type { Agent } from '@deepseek-ai/dsh-agent';
import { z } from 'zod';
import type { TeamworkClient } from './client.js';
import { PhoneSessionError } from './phone-session.js';
import { skillAction } from './skill-actions.js';
import type { SkillBindings, SkillScope } from './skill-binding.js';
import { skillPayloadHash, type SkillReceipts } from './skill-receipts.js';

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,32}$/);
const base = { sessionId: z.string().min(1).max(256), teamId: id, bindingRevision: z.string().length(64), requestId: z.uuid() };
const write = { ...base, title: z.string().min(1).max(120).regex(/^[^\r\n]+$/).refine(s => s.trim() === s),
  prompt: z.string().max(1 << 20).refine(s => !!s.trim()), confirmation: z.uuid().optional() };
const request = z.discriminatedUnion('operation', [
  z.strictObject({ ...base, operation: z.literal('knowledge_search'), prompt: z.string().trim().min(1).max(100) }),
  z.strictObject({ ...base, operation: z.literal('knowledge_read'), prompt: id }),
  z.strictObject({ ...base, operation: z.literal('knowledge_tree'), prompt: z.literal('') }),
  z.strictObject({ ...base, operation: z.literal('team_members'), prompt: z.string().trim().max(100) }),
  z.strictObject({ ...write, operation: z.literal('knowledge_create'), spaceId: id }),
  z.strictObject({ ...write, operation: z.literal('artifact_create') }),
]);

// User-facing plain text, not a model tool response or executable HTML.
function display(action: string, text: string): string {
  const data = JSON.parse(text);
  switch (action) {
    case 'team_members': return data.members.map((m: {name?: string; handle: string}) => [m.name, '@' + m.handle].filter(Boolean).join(' · ')).join('\n') + (data.more ? '\n…' : '') || '0';
    case 'knowledge_tree': return data.spaces.map((s: {id: string; name: string; url: string}) => `${s.name} · ${s.id}\n${s.url}`).join('\n') || '0';
    case 'knowledge_read': return `${data.title} · ${data.id} · v${data.version}\n${data.url}\n\n${data.text}`;
    default: return (data.next ? `${data.results.length} / ${data.total}\n` : '') + data.results.map((d: {title: string; id: string; snippet?: string; url: string}) =>
      `${d.title} · ${d.id}\n${d.url}${d.snippet ? `\n${d.snippet}` : ''}`).join('\n\n') || '0';
  }
}

/** Only reachable from an admitted paired client. Never prompt, switch bindings, or install tools. */
export function crossTeamPanel(client: TeamworkClient, receipts: SkillReceipts, bindings: SkillBindings) {
  const previews = new Map<string, { digest: string; expires: number }>();
  return async (raw: unknown, pairing: string, resolve: (id: string) => {agent: Agent; scope: SkillScope}, signal?: AbortSignal) => {
    const parsed = request.safeParse(raw);
    if (!parsed.success) throw new PhoneSessionError('invalid_request');
    const data = parsed.data;
    const { sessionId, teamId, requestId, operation: action, prompt } = data;
    const { agent, scope } = resolve(sessionId);
    const valid = () => {
      const now = resolve(sessionId);
      const context = bindings.context(now.scope);
      return !signal?.aborted && now.agent === agent && now.scope.sessionId === sessionId &&
        context.revision === data.bindingRevision && !!context.crossTeams?.some(t => t.id === teamId);
    };
    if (!valid()) throw new PhoneSessionError('preset_changed');
    const writing = 'title' in data;
    if (writing) {
      const { confirmation, ...payload } = data;
      const digest = skillPayloadHash(JSON.stringify([pairing, scope.accountId, payload]));
      const now = Date.now();
      for (const [token, entry] of previews) if (entry.expires <= now) previews.delete(token);
      if (!confirmation) {
        if (previews.size >= 256) throw new PhoneSessionError('busy');
        const token = randomUUID();
        previews.set(token, { digest, expires: now + 300_000 });
        return { text: '', confirmation: token };
      }
      if (previews.get(confirmation)?.digest !== digest) throw new PhoneSessionError('invalid_request');
      previews.delete(confirmation); // consume synchronously before any asynchronous work
    }
    const note = 'Teamwork';
    const args = action === 'knowledge_create' ? { action, spaceId: data.spaceId, title: data.title, content: prompt, note }
      : action === 'artifact_create' ? { action, title: data.title, content: prompt, kind: 'html', note }
      : action === 'knowledge_read' ? { action, documentId: prompt } : prompt ? { action, query: prompt } : { action };
    const text = await skillAction({ client, receipts, agent, accountId: scope.accountId, teamId, requestId,
      isolatedOrigin: randomUUID(), approved: writing, signal, valid }, args);
    if (!valid()) throw new PhoneSessionError('preset_changed');
    return { text: writing ? text : display(action, text) };
  };
}
