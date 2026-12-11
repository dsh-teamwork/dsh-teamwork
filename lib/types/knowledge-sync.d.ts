import { type KnowledgeManifest, type TeamworkClient } from './client.js';
import type { KnowledgeHit, KnowledgeStatus } from './panel.js';
/** One attachment on disk: the digest of the bytes it holds, and its path in the copy (`/`-separated). */
export interface KnowledgeFile {
    digest: string;
    path: string;
}
/**
 * One document on disk: its team, the version it holds, when it is due for review (or empty), its path in the copy,
 * and its attachments by name.
 */
export interface KnowledgeEntry {
    teamId: string;
    version: number;
    reviewBy: string;
    path: string;
    attachments: Record<string, KnowledgeFile>;
}
export type KnowledgeState = Record<string, KnowledgeEntry>;
/** The manifest without the spaces the member chose not to sync. */
export declare function withoutSpaces(manifest: KnowledgeManifest, excluded: ReadonlySet<string>): KnowledgeManifest;
/**
 * A document's text as the copy holds it: `knowledge: {documentId}@{version}` first in its front matter, then
 * `knowledge-review-by: {day}` when it has a review date (`reviewBy`, a time; its day in UTC). A text that opens with
 * front matter of its own gets the lines inside it; any other text gets a block of its own.
 */
export declare function withFrontMatter(documentId: string, version: number, text: string, reviewBy?: string): string;
/** The inverse of `withFrontMatter`: the text without its lines, and the document and version it named. */
export declare function stripFrontMatter(text: string): {
    text: string;
    documentId?: string;
    version?: number;
};
/**
 * A name as one path segment on any file system: no separators, control or reserved characters, no leading dot (a
 * hidden file is one grep and ripgrep skip), no trailing dot or space, no Windows device name, and bounded in length.
 */
export declare function segment(name: string): string;
/**
 * An attachment's name as one path segment, split before its extension: `segment` on the part before it, so the
 * length bound never cuts the extension off, and the extension as it is (letters and digits only).
 */
export declare function attachmentSegment(name: string): {
    stem: string;
    extension: string;
};
/**
 * Where each document of a manifest goes in the copy, and its attachments in `{title}.files/` beside it. Names that
 * come out the same after `segment`, compared without case as a case-insensitive file system would, are told apart by
 * the id of the later document, or the start of the later attachment's digest. An attachment larger than the server's
 * limit is left out, should a manifest ever list one.
 */
export declare function knowledgePaths(manifest: KnowledgeManifest): {
    documents: Map<string, KnowledgeEntry>;
    spaces: Map<string, string>;
};
/** The document layout alone, for callers that do not need the space paths shown by the panel. */
export declare function knowledgeLayout(manifest: KnowledgeManifest): Map<string, KnowledgeEntry>;
/** One attachment of a sync's plan: its document and name, and where its wanted bytes go. */
export interface KnowledgeAttachmentItem {
    id: string;
    teamId: string;
    name: string;
    file: KnowledgeFile;
}
/**
 * What a sync does to bring the copy from `state` to `wanted`, given the files `present` on disk: keep what holds the
 * wanted version or digest where it should be, move what holds it elsewhere, and fetch the rest. A document's text
 * and its attachments are planned apart, so a renamed document's attachments move with it whether or not its text
 * changed. Whatever is not kept, moved or fetched is left for the sweep to delete.
 */
export declare function knowledgePlan(state: KnowledgeState, wanted: Map<string, KnowledgeEntry>, present: Set<string>): {
    keep: [string, KnowledgeEntry][];
    move: {
        id: string;
        from: string;
        to: KnowledgeEntry;
    }[];
    fetch: [string, KnowledgeEntry][];
    files: {
        keep: KnowledgeAttachmentItem[];
        move: {
            item: KnowledgeAttachmentItem;
            from: string;
        }[];
        fetch: KnowledgeAttachmentItem[];
    };
};
export declare class KnowledgeSync {
    private client;
    private state;
    private spaces;
    private excluded;
    private lastSuccess?;
    private lastError?;
    /** The revision only indicates that another operation may have changed the on-disk index. */
    private owner?;
    private revision;
    private flight?;
    private repeat;
    private held;
    private ownership;
    private downloading?;
    private flightStillGranted?;
    private enqueue;
    private allowed;
    constructor(client: TeamworkClient);
    /** The copy's folder, which the agent is told about. */
    get root(): string;
    /** Reads what the last run left on disk, for the account restored with it. */
    restore(): Promise<void>;
    private load;
    /** Local-access installations authorize the identity, not the incidental lifetime of a credential. */
    private ours;
    private writes;
    private current;
    /** Stop in-flight downloads before waiting for earlier writes. Revocation never needs the platform. */
    restrictAccess(): Promise<void>;
    private reconcileKnowledgeAccess;
    acknowledgeRecovery(id: string): Promise<void>;
    /** How the copy stands for the signed-in account. */
    status(): KnowledgeStatus;
    /**
     * The documents of team `teamId` in the copy whose title or text holds every word of `query`, ignoring case: those
     * matching in the title first, then by how often the words occur. Reads the copy itself, so it finds only what is
     * synced here.
     */
    search(teamId: string, query: string, limit?: number): Promise<KnowledgeHit[]>;
    /**
     * Chooses whether the copy holds space `spaceId`; the next sync fetches or deletes its documents. A space the
     * member has not chosen, a new one included, is synced.
     */
    chooseSpace(spaceId: string, synced: boolean): Promise<void>;
    private summary?;
    /** How many documents the copy holds for the signed-in account. */
    count(): number;
    /** The synced document `id`: its team, version and path in the copy. */
    find(id: string): KnowledgeEntry | undefined;
    /** Document `id` as the copy holds it, when it is team `teamId`'s: the version and its text, without the copy's own lines. */
    read(teamId: string, id: string): Promise<{
        version: number;
        text: string;
    } | undefined>;
    /** Where the copy holds attachment `name` of document `id`, and its digest. */
    attachment(id: string, name: string, teamId?: string): {
        path: string;
        digest: string;
    } | undefined;
    /**
     * Each team the copy holds a document of: its id, its folder (absolute; the first segment of its documents' paths)
     * and how many documents it holds, in the order of the account's teams, then of the knowledge manifest.
     */
    teams(): {
        teamId: string;
        folder: string;
        documents: number;
    }[];
    /** Resolve a guide only when handing its directory to a session; never traverse individual documents here. */
    guideFolder(teamId: string): string | undefined;
    private readState;
    private writeState;
    /** One incremental flight at a time; a save during a run asks for one more delta pass after it. */
    sync(signal?: AbortSignal): Promise<void>;
    /** Brings the copy in step with the server; a failed item keeps its previous version. */
    private run;
}
/** Sign-out and endpoint changes never own the complete knowledge directory. */
export declare function clearKnowledgeCopy(root: string, statePath: string): Promise<void>;
//# sourceMappingURL=knowledge-sync.d.ts.map