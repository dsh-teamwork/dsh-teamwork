/**
 * `teamwork_knowledge`: the agent changes a team knowledge document (docs/tech/knowledge.md in the platform
 * repository). Reading needs no tool, since the agent searches the synced copy (src/knowledge-sync.ts) with its own
 * file tools. The one action is `propose`, recorded as the agent's: in a space that takes an editor's agent's changes
 * directly, and for a member who edits it, the server saves it as the next version at once and tells the space's
 * owner (platform ADR 0081); otherwise it is a proposal an editor accepts or declines. Nothing here changes access.
 * Files the proposal's text names as `![[name]]` or `[[name]]` are uploaded first, as attachments of the document.
 *
 * The agent also does to a document what its member may, recorded as the agent's (platform ADR 0090): `comment` on it
 * (on words of its text, or in reply to a thread), `rename` and `move` it, `restore` an earlier version as the next one
 * (which undoes a change and keeps every version), `delete` it to the archive, which waits for the member's
 * approval in DSH whatever else the policy allows (`knowledgeNeedsApproval`), and `undelete` it from there; it `resolve`s
 * a comment thread and `decide`s a proposal, accepting it or declining it with a reason, as an editor of its space would.
 * In a space it makes, renames and deletes (empty) folders, and changes who reads and edits it (`access`); letting more
 * people in waits for the member's approval, as deleting does.
 */
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import { type TeamworkClient } from './client.js';
import { type KnowledgeSync } from './knowledge-sync.js';
import type { PresetContext } from './preset-context.js';
/** The server's limit on a document's text, checked here so a text too large is not read or sent at all. */
export declare const MAX_TEXT: number;
/** What waits for the member's approval: deleting a document, or opening a space to more people (the whole team, or anyone added). */
export type KnowledgeApproval = {
    action: 'delete';
    documentId: string;
} | {
    action: 'access';
    space: string;
    teamId?: string;
    team: boolean;
    readers: string[];
    editors: string[];
};
/** Whether a call waits for the member's approval, and what for; removing people or narrowing reading does not. */
export declare function knowledgeNeedsApproval(raw: unknown): KnowledgeApproval | null;
/** The approval's words for opening a space: to the whole team, and whom it adds as a reader or an editor. */
export declare function knowledgeAccessApprovalText(space: string, change: {
    team: boolean;
    readers: string[];
    editors: string[];
}): {
    en: string;
    zh: string;
};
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
 * The text of a new document: `content`, or the file at `path` inside the session's folder. A text carrying a synced
 * document's `knowledge:` line is that document's copy, so it is refused: a change to it is proposed, not created.
 */
export declare function newDocumentText(cwd: string | undefined, content: string | undefined, path: string | undefined): Promise<string>;
/**
 * The space a new document goes to: one the member reads whose id or name is `space`, in the session's team preset's
 * team, else the named team, else the only team holding such a space. None, or several to choose from, is refused
 * with the choices.
 */
export declare function spaceFor(spaces: {
    teamId: string;
    id: string;
    name: string;
}[], space: string, presetTeam: string | undefined, teamId: string | undefined, teamName: (id: string) => string): {
    teamId: string;
    id: string;
    name: string;
};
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
    knowledge: KnowledgeSync;
    /** The session's team preset: its session changes only its own team's documents. */
    preset?: (agent: Agent) => PresetContext | undefined;
}
export declare function registerKnowledgeTool(ctx: Context, options: KnowledgeToolOptions): void;
//# sourceMappingURL=knowledge-tool.d.ts.map