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
declare module '@deepseek-ai/cordis' {
    interface Context {
        teamworkPreset: PresetContext;
    }
}
export declare const inject: string[];
export declare const Config: z<PresetContext>;
/**
 * Which knowledge a session reads: in a session with a team (src/session-team.ts), only its team's folder; in any other session, every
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
/**
 * Metadata and literal prompt live in the same native preset generation. The preset's team's skills, MCP servers and
 * knowledge come with the session's team (src/session-team.ts), not with the preset.
 */
export declare function apply(ctx: Context, config: PresetContext): void;
//# sourceMappingURL=preset-context.d.ts.map