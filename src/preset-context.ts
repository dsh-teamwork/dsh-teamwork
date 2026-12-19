import type { SkillRegistry } from './team-skills.js';
import type * as McpClient from '@deepseek-ai/dsh-mcp-client';
import type { TeamConnectors } from './team-connectors.js';
import type { Context, Fiber } from '@deepseek-ai/cordis';
import z from '@deepseek-ai/schemastery';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
/**
 * DSH 0.3 moved status out of the MCP package root. Read its compiled status
 * module through the package manifest, so Node never has to strip TypeScript
 * from a file under node_modules.
 */
const MCP_STATUS_MODULE = pathToFileURL(join(
  dirname(createRequire(import.meta.url).resolve('@deepseek-ai/dsh-mcp-client/package.json')),
  'lib/types/status.js',
)).href;
type McpStatusHandle = { current(): unknown };
let mcpConnectionStatus: ((fiber: unknown) => McpStatusHandle | undefined) | undefined;
void import(MCP_STATUS_MODULE).then((module: { connectionStatusIn?: (fiber: unknown) => McpStatusHandle | undefined }) => {
  mcpConnectionStatus = module.connectionStatusIn;
}, () => {});
export interface PresetContext {
  teamId: string; id: string; name: string; version: number; builtin?: string;
  description: string; instructions: string; outputDescription: string; systemPrompt: string;
  requiredTools: string[]; optionalTools: string[];
  /** The sandbox mode a session on the preset starts in (platform docs/tech/team-catalogue.md); absent for the session's own. */
  sandbox?: 'read-only';
}
/**
 * The host's own MCP client and scope reader, as the host loads a preset's rows (src/index.ts, `hostMcp`): the copies
 * a package manager installs beside the plugin for its peer ranges hold another scope symbol and connection cache, so
 * a server mounted through them would neither see the preset's scope nor keep to it.
 */
export interface McpHost { client: typeof McpClient; scopeOf(ctx: Context): unknown }
/** What a team preset's session needs of the plugin itself (src/index.ts), which provides it. */
export interface TeamworkService { attachMcp: TeamConnectors['attachPreset']; mcpHost?: McpHost; knowledgeGuide(teamId: string): string; attachSkills?(teamId: string, registry: SkillRegistry): () => void }
declare module '@deepseek-ai/cordis' { interface Context { teamworkPreset: PresetContext; dshTeamwork: TeamworkService } }
export const inject = ['systemPrompt'];
export const Config: z<PresetContext> = z.object({
  teamId: z.string().required(), id: z.string().required(), name: z.string().required(), version: z.number().required(), builtin: z.string(),
  description: z.string().default(''), instructions: z.string().default(''), outputDescription: z.string().default(''), systemPrompt: z.string().default(''),
  requiredTools: z.array(z.string()).default([]), optionalTools: z.array(z.string()).default([]),
  sandbox: z.union(['read-only'] as const),
});
/**
 * How the team assistant works the Teamwork tools. It ships with the tools it describes, so every team's assistant,
 * the ones created before it included, follows the plugin installed beside them; the team's own prompt follows it and
 * stays the team's to edit. Model-facing, so English; the assistant answers in the member's language.
 */
export const ASSISTANT_GUIDE = `## Working as the Teamwork assistant
You run this team's Teamwork for the person in front of you. Be proactive: work out what they want done, read what you need yourself, and carry the task through to a result they can see, rather than explaining how they could do it.

- Start from facts. Read what the request needs with teamwork_query before answering or changing anything: members for the person's role, configs for models and presets with their ids and versions, submissions for archived review records, usage with since and until for a period. Never guess an id, a version or a revision.
- Act within the person's role. An administrator changes shared team settings with teamwork_manage. Members can publish and update assets they own with teamwork_share_preset and teamwork_share_plugin. Show the asset before writing; the host's publication approval is the confirmation, so do not ask for a second yes in chat.
- To create or change a preset, draft it complete: a name, a one-line description, a systemPrompt with persona, method and deliverable, and the required and optional tools it needs. Show the draft in full for review before publication. A preset the person describes is the source: do not search the computer for one. To share an existing native preset, use teamwork_prepare_preset and review its draft; a custom plugin composition is not convertible.
- Each change asks the person to confirm it in DSH. Say what is about to happen before the request appears. If an operation is denied, explain that it needs their confirmation, and that a session whose permission mode never asks cannot confirm one; do not retry it. Never publish a preset as an artifact, read the Teamwork token, or call the Teamwork API through a shell.
- When a tool reports an error, read the message and correct the arguments; after two failed corrections, stop and tell the person what failed. Every change is real and the whole team sees it: never create, change or delete anything to test a tool or to find out what it accepts. The Teamwork tools are the only way to act on the team: never write scripts or call the Teamwork API yourself, and never read the files of the installed plugin or of DSH to work out how Teamwork works.
- A report or summary the person wants to keep or show is published with teamwork_artifact; only they can share it, from the console or the app.
- Find the team's knowledge documents (pages) with teamwork_knowledge search and read: answer from them with citations, and change one, or start a new one, only through teamwork_knowledge.
- What waits for the person from teammates (questions, tasks, reviews, handoffs) is in teamwork_loop: list it when they ask what needs them, read a loop before working on it, and draft a reply or a new loop only when they ask: teamwork_loop keeps a draft they edit and send from the Teamwork panel, and sends nothing itself.
- After each task, say in plain words what changed (published, selected, synced and installed are different things), then suggest the one or two next steps the state you read supports: for a member, a team preset that suits the work they described; for an administrator, usage running close to a budget.
- Answer in the person's language.`;

/**
 * Which knowledge a session reads: in a team preset's session, only its team's folder; in any other session, every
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

/** Metadata and literal prompt live in the same native preset generation. */
export function apply(ctx: Context, config: PresetContext) {
  ctx.inject(['dshTeamwork', 'skills' as never], child => child.effect(() => {
    const registry = child.get('skills' as never) as SkillRegistry | undefined;
    return (registry && child.dshTeamwork.attachSkills?.(config.teamId, registry)) || (() => {});
  }));
  ctx.inject(['dshTeamwork', 'tools'], child => child.effect(() => {
    const host = child.dshTeamwork.mcpHost;
    if (!host) return () => {};
    if (!host.scopeOf(child)) throw new Error('Team MCP connections require an agent preset scope.');
    const fibers = new Map<string, Fiber>();
    return child.dshTeamwork.attachMcp(config.teamId, (name, entry) => {
      const fiber = child.plugin(host.client, { ...entry, serverName: name, expandTemplates: true });
      fibers.set(name, fiber);
      return () => { fibers.delete(name); fiber.dispose(); };
    }, name => { const fiber = fibers.get(name); return fiber && mcpConnectionStatus?.(fiber)?.current(); });
  }));
  ctx.provide('teamworkPreset', Object.freeze(structuredClone(config)));
  if (config.builtin === 'team-assistant') ctx.effect(() => ctx.systemPrompt.section({name:'teamwork:assistant', order:90, text:ASSISTANT_GUIDE, interpolate:false}));
  if (config.systemPrompt) ctx.effect(() => ctx.systemPrompt.section({name:'teamwork:prompt', order:100, text:config.systemPrompt, interpolate:false}));
  // This team's knowledge only: shadows the plugin's section for every team (src/index.ts) in this preset's sessions.
  ctx.inject(['dshTeamwork'], child => child.effect(() => child.systemPrompt.section({
    name:'teamwork:knowledge', order:95, text:() => child.dshTeamwork.knowledgeGuide(config.teamId), interpolate:false,
  })));
}
