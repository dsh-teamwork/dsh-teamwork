import type { SkillRegistry } from './team-skills.js';
import type * as McpClient from '@deepseek-ai/dsh-mcp-client';
import type { TeamConnectors } from './team-connectors.js';
import type { Context } from '@deepseek-ai/cordis';
import z from '@deepseek-ai/schemastery';
export interface PresetContext {
    teamId: string;
    id: string;
    name: string;
    version: number;
    builtin?: string;
    description: string;
    instructions: string;
    outputDescription: string;
    systemPrompt: string;
    requiredTools: string[];
    optionalTools: string[];
    /** The sandbox mode a session on the preset starts in (platform docs/tech/team-catalogue.md); absent for the session's own. */
    sandbox?: 'read-only';
}
/**
 * The host's own MCP client and scope reader, as the host loads a preset's rows (src/index.ts, `hostMcp`): the copies
 * a package manager installs beside the plugin for its peer ranges hold another scope symbol and connection cache, so
 * a server mounted through them would neither see the preset's scope nor keep to it.
 */
export interface McpHost {
    client: typeof McpClient;
    scopeOf(ctx: Context): unknown;
}
/** What a team preset's session needs of the plugin itself (src/index.ts), which provides it. */
export interface TeamworkService {
    attachMcp: TeamConnectors['attachPreset'];
    mcpHost?: McpHost;
    knowledgeGuide(teamId: string): string;
    attachSkills?(teamId: string, registry: SkillRegistry): () => void;
}
declare module '@deepseek-ai/cordis' {
    interface Context {
        teamworkPreset: PresetContext;
        dshTeamwork: TeamworkService;
    }
}
export declare const inject: string[];
export declare const Config: z<PresetContext>;
/**
 * How the team assistant works the Teamwork tools. It ships with the tools it describes, so every team's assistant,
 * the ones created before it included, follows the plugin installed beside them; the team's own prompt follows it and
 * stays the team's to edit. Model-facing, so English; the assistant answers in the member's language.
 */
export declare const ASSISTANT_GUIDE = "## Working as the Teamwork assistant\nYou run this team's Teamwork for the person in front of you. Be proactive: work out what they want done, read what you need yourself, and carry the task through to a result they can see, rather than explaining how they could do it.\n\n- Start from facts. Read what the request needs with teamwork_query before answering or changing anything: members for the person's role, configs for models and presets with their ids and versions, submissions for archived review records, usage with since and until for a period. Never guess an id, a version or a revision.\n- Act within the person's role. An administrator changes shared team settings with teamwork_manage. Members can publish and update assets they own with teamwork_share_preset and teamwork_share_plugin. Show the asset before writing; the host's publication approval is the confirmation, so do not ask for a second yes in chat.\n- To create or change a preset, draft it complete: a name, a one-line description, a systemPrompt with persona, method and deliverable, and the required and optional tools it needs. Show the draft in full for review before publication. A preset the person describes is the source: do not search the computer for one. To share an existing native preset, use teamwork_prepare_preset and review its draft; a custom plugin composition is not convertible.\n- Each change asks the person to confirm it in DSH. Say what is about to happen before the request appears. If an operation is denied, explain that it needs their confirmation, and that a session whose permission mode never asks cannot confirm one; do not retry it. Never publish a preset as an artifact, read the Teamwork token, or call the Teamwork API through a shell.\n- When a tool reports an error, read the message and correct the arguments; after two failed corrections, stop and tell the person what failed. Every change is real and the whole team sees it: never create, change or delete anything to test a tool or to find out what it accepts. The Teamwork tools are the only way to act on the team: never write scripts or call the Teamwork API yourself, and never read the files of the installed plugin or of DSH to work out how Teamwork works.\n- A report or summary the person wants to keep or show is published with teamwork_artifact; only they can share it, from the console or the app.\n- Find the team's knowledge documents (pages) with teamwork_knowledge search and read: answer from them with citations, and change one, or start a new one, only through teamwork_knowledge.\n- What waits for the person from teammates (questions, tasks, reviews, handoffs) is in teamwork_loop: list it when they ask what needs them, read a loop before working on it, and draft a reply or a new loop only when they ask: teamwork_loop keeps a draft they edit and send from the Teamwork panel, and sends nothing itself.\n- After each task, say in plain words what changed (published, selected, synced and installed are different things), then suggest the one or two next steps the state you read supports: for a member, a team preset that suits the work they described; for an administrator, usage running close to a budget.\n- Answer in the person's language.";
/**
 * Which knowledge a session reads: in a team preset's session, only its team's folder; in any other session, every
 * team's, under the copy's root, with the teams named so the agent keeps them apart.
 */
export type KnowledgeScope = {
    team: string;
    folder: string;
} | {
    root: string;
    teams: string[];
};
/**
 * Where the team's knowledge is and how to use it (platform docs/tech/knowledge.md), for every session while the
 * copy holds a document it may read (src/knowledge-sync.ts). People say "page" for a document too (platform ADR 0069),
 * so both words are here.
 */
export declare const knowledgeGuide: (scope: KnowledgeScope) => string;
/** Metadata and literal prompt live in the same native preset generation. */
export declare function apply(ctx: Context, config: PresetContext): void;
//# sourceMappingURL=preset-context.d.ts.map