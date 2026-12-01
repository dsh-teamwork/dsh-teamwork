/**
 * `teamwork_knowledge`: the agent changes a team knowledge document (docs/tech/knowledge.md in the platform
 * repository). Reading needs no tool, since the agent searches the synced copy (src/knowledge-sync.ts) with its own
 * file tools. The one action is `propose`, recorded as the agent's: in a space that takes an editor's agent's changes
 * directly, and for a member who edits it, the server saves it as the next version at once and tells the space's
 * owner (platform ADR 0081); otherwise it is a proposal an editor accepts or declines. Nothing here changes access.
 * Files the proposal's text names as `![[name]]` or `[[name]]` are uploaded first, as attachments of the document.
 */
import type { Context } from '@deepseek-ai/cordis';
import { type TeamworkClient } from './client.js';
import { type KnowledgeSync } from './knowledge-sync.js';
/** The server's limit on a document's text, checked here so a text too large is not read or sent at all. */
export declare const MAX_TEXT: number;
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
}
export declare function registerKnowledgeTool(ctx: Context, options: KnowledgeToolOptions): void;
//# sourceMappingURL=knowledge-tool.d.ts.map