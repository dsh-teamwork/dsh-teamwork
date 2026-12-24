/**
 * `teamwork_knowledge`: the platform authorizes each operation in the session's team. The `tree` action
 * lists readable documents without fetching their bodies. In a space that takes an editor's agent's changes
 * directly, and for a member who edits it, the server saves it as the next version at once and tells the space's
 * owner (platform ADR 0081); otherwise it is a proposal an editor accepts or declines. Nothing here changes access.
 * Files the proposal's text names as `![[name]]` or `[[name]]` are uploaded first, as attachments of the document.
 *
 * Agents manage folders, not membership. Only a space owner or team administrator can manage permissions in person.
 */
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import { type TeamworkClient } from './client.js';
/** The server's limit on a document's text, checked here so a text too large is not read or sent at all. */
export declare const MAX_TEXT: number;
export declare function teamStatus(client: TeamworkClient, teamId: string): {
    teamId: string;
    teamName: string;
    role: "admin" | "member";
    edition: "community" | "premium" | undefined;
    access: "read" | "write" | undefined;
    capabilities: {
        knowledge: boolean;
        artifacts: boolean;
        artifactState: boolean;
        loops: boolean;
        cloudDsh: boolean;
        assistant: boolean;
        webSearch: boolean;
    } | undefined;
    runtime: {
        environment: "cloud" | "local";
    };
};
/** Archiving a document always requires approval. Content changes have a separate foreground review. */
export declare function knowledgeNeedsApproval(raw: unknown): {
    action: 'archive';
    documentId: string;
} | null;
/** The words of the approval DSH shows the member, in English and Chinese, keyed as approvalText's (artifact-tool.ts). */
export declare function knowledgeApprovalText(title: string): {
    en: string;
    zh: string;
};
/** The folder a path of names leads to from a space's root: its id, '' for the root; an unknown name is refused with the choices. */
export declare function folderByNames(folders: {
    id: string;
    parentId: string;
    name: string;
}[], names: string[]): string;
/**
 * The text of a new document: `content`, or the file at `path` inside the session's folder. A text carrying another
 * document's `knowledge:` line is that document's copy, so it is refused: a change to it is proposed, not created.
 */
export declare function newDocumentText(cwd: string | undefined, content: string | undefined, path: string | undefined): Promise<string>;
/**
 * The files a proposal attaches: each inside the session's folder, as `path` is, at most 20 MiB, and named by its base
 * name, which must differ from every other one's.
 */
export declare function proposalAttachments(cwd: string | undefined, paths: string[]): Promise<{
    name: string;
    bytes: Uint8Array;
}[]>;
/**
 * The text a proposal sends: `content`, or the file at `path`, which must resolve inside the session's folder after
 * following links. The copy's `knowledge:` front matter line is removed; one naming another document, or a version
 * other than `baseVersion`, is refused, since the change would then not be the one the agent meant.
 */
export declare function proposalText(cwd: string | undefined, documentId: string, baseVersion: number, content: string | undefined, path: string | undefined): Promise<string>;
export interface KnowledgeToolOptions {
    client: TeamworkClient;
    /** The session's team (src/session-team.ts): its session changes only its own team's documents. */
    team?: (agent: Agent) => string | undefined;
}
export declare function registerKnowledgeTool(ctx: Context, options: KnowledgeToolOptions): void;
/** The same bound session as knowledge, with no team enumeration. */
export declare function registerTeamTool(ctx: Context, { client, team }: KnowledgeToolOptions): void;
//# sourceMappingURL=knowledge-tool.d.ts.map