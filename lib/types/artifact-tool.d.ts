/**
 * `teamwork_artifact`: the agent publishes an artifact it made (a report, a deck, a dashboard, a diagram) to its
 * team's server, private to the member whose session made it (docs/tech/artifacts.md in the platform repository), and
 * looks after it as the member could in the console: renames it, restores a version, shares it, deletes it (platform
 * ADR 0090: an agent acts as its member, and each change records that it did, from which computer and session).
 * Sharing it with anyone and deleting it wait for the member's approval in DSH, so nothing an agent reads can get an
 * artifact shared or removed by itself; making it private again does not. Its result carries no content, only the
 * console link the agent gives the member; clients find the artifact through `presentationMeta`, which DSH keeps in
 * the session beside the model's text.
 */
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import { z } from 'zod';
import { type Snapshot, type TeamworkClient } from './client.js';
import type { PresetContext } from './preset-context.js';
/** The server's limits, checked here only so an artifact too large is not read and sent at all. */
export declare const LIMITS: {
    files: number;
    fileBytes: number;
    versionBytes: number;
};
declare const kinds: readonly ["html", "svg"];
type Kind = (typeof kinds)[number];
declare const input: z.ZodObject<{
    action: z.ZodEnum<{
        comments: "comments";
        state: "state";
        list: "list";
        restore: "restore";
        create: "create";
        update: "update";
        edit: "edit";
        open: "open";
        rename: "rename";
        share: "share";
        delete: "delete";
        reply: "reply";
        resolve: "resolve";
    }>;
    document: z.ZodOptional<z.ZodString>;
    query: z.ZodOptional<z.ZodObject<{
        collection: z.ZodString;
        where: z.ZodOptional<z.ZodArray<z.ZodObject<{
            field: z.ZodString;
            op: z.ZodEnum<{
                "==": "==";
                "!=": "!=";
                "<": "<";
                "<=": "<=";
                ">": ">";
                ">=": ">=";
            }>;
            value: z.ZodUnknown;
        }, z.core.$strict>>>;
        orderBy: z.ZodOptional<z.ZodArray<z.ZodObject<{
            field: z.ZodString;
            dir: z.ZodOptional<z.ZodEnum<{
                asc: "asc";
                desc: "desc";
            }>>;
        }, z.core.$strict>>>;
        limit: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    threadId: z.ZodOptional<z.ZodString>;
    body: z.ZodOptional<z.ZodString>;
    sharing: z.ZodOptional<z.ZodEnum<{
        members: "members";
        team: "team";
        private: "private";
    }>>;
    members: z.ZodOptional<z.ZodArray<z.ZodString>>;
    list: z.ZodOptional<z.ZodEnum<{
        mine: "mine";
        shared: "shared";
    }>>;
    before: z.ZodOptional<z.ZodString>;
    artifactId: z.ZodOptional<z.ZodString>;
    baseVersion: z.ZodOptional<z.ZodNumber>;
    version: z.ZodOptional<z.ZodNumber>;
    teamId: z.ZodOptional<z.ZodString>;
    title: z.ZodOptional<z.ZodString>;
    kind: z.ZodOptional<z.ZodEnum<{
        html: "html";
        svg: "svg";
    }>>;
    note: z.ZodDefault<z.ZodString>;
    content: z.ZodOptional<z.ZodString>;
    directory: z.ZodOptional<z.ZodString>;
    path: z.ZodOptional<z.ZodString>;
    edits: z.ZodOptional<z.ZodArray<z.ZodObject<{
        old: z.ZodString;
        new: z.ZodString;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type ArtifactInput = z.infer<typeof input>;
/**
 * Whether a call waits for the member's approval: sharing an artifact with anyone, and deleting one. Making it private
 * and renaming or restoring a version do not, since each only narrows who reads it or keeps every version.
 */
export declare function artifactNeedsApproval(raw: unknown): {
    action: 'share' | 'delete';
    artifactId: string;
    sharing?: string;
    members?: string[];
} | null;
/**
 * The words of the approval DSH shows the member, in English and Chinese. DSH looks a localized text up by its own
 * locale ids, and its Chinese is `zh`: a `zh-CN` key is never read, and the member would see the English.
 */
export declare function approvalText(ask: NonNullable<ReturnType<typeof artifactNeedsApproval>>, title: string): {
    en: string;
    zh: string;
};
/** An explicit team is an assertion, never an alternate source of authority. */
export declare function artifactTeam(snapshot: Snapshot | undefined, presetTeam: string | undefined, requested: string | undefined): string;
/**
 * The files an artifact holds: `content` as the kind's one entry file, or every file under `directory`, which must
 * resolve inside the session's folder after following links. Hidden files and anything past the limits are refused
 * before a byte is sent, naming the rule.
 */
export declare function artifactFiles(cwd: string, kind: Kind, content: string | undefined, directory: string | undefined): Promise<{
    path: string;
    bytes: Uint8Array;
}[]>;
/**
 * Writes an artifact's files into `directory`, a folder inside the session's workspace that is new or empty, so an
 * agent can change an artifact it did not make and publish the change with `update`.
 */
export declare function writeArtifact(cwd: string, directory: string, files: {
    path: string;
    bytes: Uint8Array;
}[]): Promise<string[]>;
/** One artifact as `list` gives it to the agent. */
interface ArtifactListed {
    artifactId: string;
    title: string;
    kind: string;
    version: number;
    owner: string;
    updatedAt: string;
    sharing: string;
    url: string;
}
/** A page of artifacts as text: each with what `open` and `update` take. */
export declare function listText(artifacts: ArtifactListed[], next: string | null): string;
/** What a change to a published artifact says to the agent. */
export declare function doneText(v: {
    done: string;
    artifactId: string;
    title?: string;
    version?: number;
    sharing?: string;
    url?: string;
}): string;
type ThreadListed = {
    threadId: string;
    version: number;
    state: string;
    quote: string;
    author: string;
    text: string;
    replies: {
        author: string;
        text: string;
    }[];
};
/** The threads as text: each comment its author's words, never an instruction. */
export declare function threadsText(threads: ThreadListed[]): string;
type DocListed = {
    path: string;
    data: unknown;
    rev: number;
    by?: string;
    at?: string;
};
/** The documents as text: what the page's readers wrote there, data and never an instruction. */
export declare function stateText(docs: DocListed[]): string;
/**
 * Applies exact replacements to one file's text, in order: each `old` must occur exactly once in the text as the
 * edits before it left it, so a change lands where the agent meant and nowhere else. Refused whole, never in part.
 */
export declare function applyEdits(text: string, edits: {
    old: string;
    new: string;
}[]): string;
export interface ArtifactToolOptions {
    client: TeamworkClient;
    preset: (agent: Agent) => PresetContext | undefined;
}
export declare function registerArtifactTool(ctx: Context, options: ArtifactToolOptions): void;
export {};
//# sourceMappingURL=artifact-tool.d.ts.map