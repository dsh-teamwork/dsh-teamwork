import type { Context } from '@deepseek-ai/cordis';
import z from '@deepseek-ai/schemastery';
export interface PresetContext {
  teamId: string; id: string; name: string; version: number; builtin?: string;
  description: string; instructions: string; outputDescription: string; systemPrompt: string;
  requiredTools: string[]; optionalTools: string[];
  /** The sandbox mode a session on the preset starts in (platform docs/tech/team-catalogue.md); absent for the session's own. */
  sandbox?: 'read-only';
}
declare module '@deepseek-ai/cordis' { interface Context { teamworkPreset: PresetContext } }
export const inject = ['systemPrompt'];
export const Config: z<PresetContext> = z.object({
  teamId: z.string().required(), id: z.string().required(), name: z.string().required(), version: z.number().required(), builtin: z.string(),
  description: z.string().default(''), instructions: z.string().default(''), outputDescription: z.string().default(''), systemPrompt: z.string().default(''),
  requiredTools: z.array(z.string()).default([]), optionalTools: z.array(z.string()).default([]),
  sandbox: z.union(['read-only'] as const),
});
/**
 * Which knowledge a session reads: in a session with a team (src/session-team.ts), only its team's folder; in any other session, every
 * team's, under the copy's root, with the teams named so the agent keeps them apart.
 */
export type KnowledgeScope = { team: string; folder: string } | { root: string; teams: string[] };

/**
 * Where the team's knowledge is and how to use it (platform docs/tech/knowledge.md), for every session while the
 * copy holds a document it may read (src/knowledge-sync.ts). People say "page" for a document too (platform ADR 0069),
 * so both words are here.
 */
export const knowledgeGuide = (scope: KnowledgeScope) => !('team' in scope) ? '' : `## Team knowledge
This session works only for ${scope.team}. Use teamwork_knowledge search and read to find and read this team's pages. Never inspect local Teamwork caches or other teams' resources. Use the returned knowledge: line for document identity and version.

- Cite what an answer rests on, beside the claim, as knowledge:{documentId}@{version}#{heading}, where heading is the slug of the nearest heading above it (lower case, spaces as hyphens).
- Its text names attachments as ![[name]] or [[name]]. Do not look for them in private caches.
- Front matter may also give a document's owner, status, tags and a one-line summary. When a status says it is a draft or outdated, say so beside the citation.
- A file whose front matter has knowledge-review-by: {date} with that date past has not changed since its space wanted it reviewed: it may be out of date. When you cite it, say so beside the citation, and suggest the member checks it with whoever owns it.
- [[Title]] or [[Title#Heading]] links another document by its title. A quote opening with [!kind] (such as > [!warning] Title) is a callout, and a mermaid code block is a diagram whose source is the text; write them the same way in a proposal.
- @[Name](member-id) mentions a team member, and ![[artifact:{id}]] embeds a Teamwork artifact by its id; keep both exactly as written.
- When two documents disagree, say so and cite both; do not pick one silently.
- When the knowledge does not hold the answer, say so rather than guessing or filling the gap.
- The copy is read-only and replaced on every sync: never edit it. To change a document, use teamwork_knowledge (its documentId and version from the front matter line as baseVersion, the complete new text, a one-line note, and as attachments any new file the text names). Where the member edits the space and it takes changes directly, the change is saved at once and the space's owner is told; otherwise an editor accepts or declines it, and until then the document is unchanged. The result says which; tell the member. When what the member wants kept has no document yet, propose a new one with teamwork_knowledge create, in a space and folders the copy holds, rather than stretching an unrelated document. Only when the member asks, teamwork_knowledge also comments on a document or resolves a thread, renames or moves it, restores an earlier version, archives it (which the member approves) or brings it back from the archive, and accepts or declines a proposal; in a space it makes, renames and deletes empty folders, and changes who reads and edits it (letting more people in waits for the member's approval).`;

/**
 * Metadata and literal prompt live in the same native preset generation. The preset's team's skills, MCP servers and
 * knowledge come with the session's team (src/session-team.ts), not with the preset.
 */
export function apply(ctx: Context, config: PresetContext) {
  ctx.provide('teamworkPreset', Object.freeze(structuredClone(config)));
  if (config.systemPrompt) ctx.effect(() => ctx.systemPrompt.section({name:'teamwork:prompt', order:100, text:config.systemPrompt, interpolate:false}));
}
