import type { LocalAccess } from './local-access.js';
import { z } from 'zod';
import type { PanelArtifactList, PanelArtifactListName, PanelInbox, PanelKeep, PanelProfile, PanelSummary, PanelTeamUsage } from './panel.js';
import type { Locale } from './locale.js';
import type { ArtifactViewAddress, TeamApiMethod } from './team-api.js';
/**
 * A plugin's, skill's or MCP server's icon as the platform reads it from its source (platform ADR 0104): an image data
 * URL, drawn as an image; anything else is dropped.
 */
export declare const itemIcon: RegExp;
/**
 * What this sign-in runs on, for the account's devices page (platform `POST /api/auth/plugin/token`, `device`): the
 * computer's name, as the server keeps it (control characters dropped, trimmed, at most 64 characters), or nothing
 * when it has none. A server from before the field ignores it.
 */
export declare function deviceName(computer: string): string | undefined;
/** `GET /api/teams`, as far as sync reads it: each team's id and icon. */
declare const connectorSchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    owner: z.ZodEnum<{
        team: "team";
        me: "me";
    }>;
    url: z.ZodString;
    connectedAt: z.ZodString;
}, z.core.$strip>;
/** One connector a member connected in a team, as the server proxies it. */
export type TeamConnector = z.infer<typeof connectorSchema>;
/** `GET /api/configs`: every team the member is in, each with its configuration (platform ADR 0013). */
export declare const snapshotSchema: z.ZodObject<{
    teams: z.ZodArray<z.ZodObject<{
        teamId: z.ZodString;
        teamName: z.ZodString;
        teamIcon: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        role: z.ZodEnum<{
            admin: "admin";
            member: "member";
        }>;
        configs: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"model">;
            modelId: z.ZodString;
            data: z.ZodObject<{
                vision: z.ZodOptional<z.ZodBoolean>;
                reasoningEfforts: z.ZodOptional<z.ZodArray<z.ZodEnum<{
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                    max: "max";
                }>>>;
                offline: z.ZodOptional<z.ZodBoolean>;
                provider: z.ZodString;
                model: z.ZodString;
                contextWindow: z.ZodOptional<z.ZodNumber>;
                maxTokens: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strip>;
            builtin: z.ZodOptional<z.ZodLiteral<"team-assistant">>;
            id: z.ZodString;
            name: z.ZodString;
            version: z.ZodNumber;
            updatedAt: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>, z.ZodObject<{
            kind: z.ZodLiteral<"preset">;
            data: z.ZodObject<{
                avatar: z.ZodOptional<z.ZodString>;
                description: z.ZodOptional<z.ZodString>;
                instructions: z.ZodOptional<z.ZodString>;
                outputDescription: z.ZodOptional<z.ZodString>;
                requiredTools: z.ZodOptional<z.ZodArray<z.ZodString>>;
                optionalTools: z.ZodOptional<z.ZodArray<z.ZodString>>;
                systemPrompt: z.ZodDefault<z.ZodString>;
                sandbox: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
                    "read-only": "read-only";
                }>>>;
            }, z.core.$strip>;
            builtin: z.ZodOptional<z.ZodLiteral<"team-assistant">>;
            id: z.ZodString;
            name: z.ZodString;
            version: z.ZodNumber;
            updatedAt: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>, z.ZodObject<{
            kind: z.ZodLiteral<"plugin">;
            data: z.ZodObject<{
                packageId: z.ZodOptional<z.ZodString>;
                sha256: z.ZodOptional<z.ZodString>;
                package: z.ZodString;
                version: z.ZodString;
                providesTools: z.ZodOptional<z.ZodArray<z.ZodString>>;
                description: z.ZodDefault<z.ZodString>;
                icon: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            }, z.core.$strip>;
            builtin: z.ZodOptional<z.ZodLiteral<"team-assistant">>;
            id: z.ZodString;
            name: z.ZodString;
            version: z.ZodNumber;
            updatedAt: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>, z.ZodObject<{
            kind: z.ZodLiteral<"skill">;
            data: z.ZodObject<{
                archiveId: z.ZodString;
                sha256: z.ZodString;
                name: z.ZodString;
                description: z.ZodString;
                files: z.ZodDefault<z.ZodArray<z.ZodString>>;
                icon: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            }, z.core.$strip>;
            builtin: z.ZodOptional<z.ZodLiteral<"team-assistant">>;
            id: z.ZodString;
            name: z.ZodString;
            version: z.ZodNumber;
            updatedAt: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>, z.ZodObject<{
            kind: z.ZodLiteral<"mcp">;
            data: z.ZodObject<{
                serverName: z.ZodString;
                transport: z.ZodLiteral<"streamable-http">;
                url: z.ZodString;
                headers: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodString>>;
                credentials: z.ZodDefault<z.ZodArray<z.ZodObject<{
                    ref: z.ZodString;
                    label: z.ZodString;
                    help: z.ZodOptional<z.ZodString>;
                }, z.core.$strip>>>;
                description: z.ZodDefault<z.ZodString>;
                icon: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            }, z.core.$strip>;
            builtin: z.ZodOptional<z.ZodLiteral<"team-assistant">>;
            id: z.ZodString;
            name: z.ZodString;
            version: z.ZodNumber;
            updatedAt: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>], "kind">>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type Snapshot = z.infer<typeof snapshotSchema>;
export type TeamSnapshot = Snapshot['teams'][number];
export type TeamConfig = TeamSnapshot['configs'][number];
/** Every team's configuration in one list. Ids are the server's primary keys, so they are unique across teams. */
export declare const allConfigs: (snapshot?: Snapshot) => TeamConfig[];
export declare const findConfig: (snapshot: Snapshot | undefined, id: string) => {
    kind: "model";
    modelId: string;
    data: {
        provider: string;
        model: string;
        vision?: boolean | undefined;
        reasoningEfforts?: ("minimal" | "low" | "medium" | "high" | "xhigh" | "max")[] | undefined;
        offline?: boolean | undefined;
        contextWindow?: number | undefined;
        maxTokens?: number | undefined;
    };
    id: string;
    name: string;
    version: number;
    builtin?: "team-assistant" | undefined;
    updatedAt?: string | undefined;
} | {
    kind: "preset";
    data: {
        systemPrompt: string;
        avatar?: string | undefined;
        description?: string | undefined;
        instructions?: string | undefined;
        outputDescription?: string | undefined;
        requiredTools?: string[] | undefined;
        optionalTools?: string[] | undefined;
        sandbox?: "read-only" | undefined;
    };
    id: string;
    name: string;
    version: number;
    builtin?: "team-assistant" | undefined;
    updatedAt?: string | undefined;
} | {
    kind: "plugin";
    data: {
        package: string;
        version: string;
        description: string;
        packageId?: string | undefined;
        sha256?: string | undefined;
        providesTools?: string[] | undefined;
        icon?: string | undefined;
    };
    id: string;
    name: string;
    version: number;
    builtin?: "team-assistant" | undefined;
    updatedAt?: string | undefined;
} | {
    kind: "skill";
    data: {
        archiveId: string;
        sha256: string;
        name: string;
        description: string;
        files: string[];
        icon?: string | undefined;
    };
    id: string;
    name: string;
    version: number;
    builtin?: "team-assistant" | undefined;
    updatedAt?: string | undefined;
} | {
    kind: "mcp";
    data: {
        serverName: string;
        transport: "streamable-http";
        url: string;
        headers: Record<string, string>;
        credentials: {
            ref: string;
            label: string;
            help?: string | undefined;
        }[];
        description: string;
        icon?: string | undefined;
    };
    id: string;
    name: string;
    version: number;
    builtin?: "team-assistant" | undefined;
    updatedAt?: string | undefined;
} | undefined;
/** The team a configuration belongs to. */
/** A team's model by the id DSH selects it by. */
export declare const teamModel: (snapshot: Snapshot | undefined, teamId: string, modelId: string) => {
    kind: "model";
    modelId: string;
    data: {
        provider: string;
        model: string;
        vision?: boolean | undefined;
        reasoningEfforts?: ("minimal" | "low" | "medium" | "high" | "xhigh" | "max")[] | undefined;
        offline?: boolean | undefined;
        contextWindow?: number | undefined;
        maxTokens?: number | undefined;
    };
    id: string;
    name: string;
    version: number;
    builtin?: "team-assistant" | undefined;
    updatedAt?: string | undefined;
} | undefined;
export declare const teamOf: (snapshot: Snapshot | undefined, configId: string) => {
    teamId: string;
    teamName: string;
    role: "admin" | "member";
    configs: ({
        kind: "model";
        modelId: string;
        data: {
            provider: string;
            model: string;
            vision?: boolean | undefined;
            reasoningEfforts?: ("minimal" | "low" | "medium" | "high" | "xhigh" | "max")[] | undefined;
            offline?: boolean | undefined;
            contextWindow?: number | undefined;
            maxTokens?: number | undefined;
        };
        id: string;
        name: string;
        version: number;
        builtin?: "team-assistant" | undefined;
        updatedAt?: string | undefined;
    } | {
        kind: "preset";
        data: {
            systemPrompt: string;
            avatar?: string | undefined;
            description?: string | undefined;
            instructions?: string | undefined;
            outputDescription?: string | undefined;
            requiredTools?: string[] | undefined;
            optionalTools?: string[] | undefined;
            sandbox?: "read-only" | undefined;
        };
        id: string;
        name: string;
        version: number;
        builtin?: "team-assistant" | undefined;
        updatedAt?: string | undefined;
    } | {
        kind: "plugin";
        data: {
            package: string;
            version: string;
            description: string;
            packageId?: string | undefined;
            sha256?: string | undefined;
            providesTools?: string[] | undefined;
            icon?: string | undefined;
        };
        id: string;
        name: string;
        version: number;
        builtin?: "team-assistant" | undefined;
        updatedAt?: string | undefined;
    } | {
        kind: "skill";
        data: {
            archiveId: string;
            sha256: string;
            name: string;
            description: string;
            files: string[];
            icon?: string | undefined;
        };
        id: string;
        name: string;
        version: number;
        builtin?: "team-assistant" | undefined;
        updatedAt?: string | undefined;
    } | {
        kind: "mcp";
        data: {
            serverName: string;
            transport: "streamable-http";
            url: string;
            headers: Record<string, string>;
            credentials: {
                ref: string;
                label: string;
                help?: string | undefined;
            }[];
            description: string;
            icon?: string | undefined;
        };
        id: string;
        name: string;
        version: number;
        builtin?: "team-assistant" | undefined;
        updatedAt?: string | undefined;
    })[];
    teamIcon?: string | null | undefined;
} | undefined;
/**
 * A server address as the plugin stores and calls it: https anywhere, plain http only on
 * this machine, no query or fragment, no trailing slash. Throws a message for the member.
 */
export declare function serverAddress(input: string): string;
/** An artifact the server refused: its status, code (`artifact_stale`, `artifact_too_large`, …) and what it said was wrong. */
export declare class ArtifactError extends Error {
    readonly status: number;
    readonly code: string;
    readonly detail: string;
    constructor(status: number, code: string, detail: string);
}
/** A knowledge request the server refused: its status and code (`knowledge_stale`, `knowledge_not_found`, …). */
export declare class KnowledgeError extends Error {
    readonly status: number;
    readonly code: string;
    readonly detail: string;
    constructor(status: number, code: string, detail: string);
}
/** `GET /api/knowledge` (platform docs/tech/knowledge.md, "The sync manifest"): every document the member reads, per team and space. */
export declare const knowledgeManifestSchema: z.ZodObject<{
    teams: z.ZodArray<z.ZodObject<{
        teamId: z.ZodString;
        teamName: z.ZodString;
        spaces: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            documents: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                folders: z.ZodArray<z.ZodString>;
                title: z.ZodString;
                version: z.ZodNumber;
                reviewBy: z.ZodDefault<z.ZodString>;
                attachments: z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    size: z.ZodNumber;
                    digest: z.ZodString;
                }, z.core.$strip>>;
            }, z.core.$strip>>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
/** The server's limit on one knowledge attachment, which the copy and the tool hold too. */
export declare const MAX_ATTACHMENT: number;
/** An attachment's digest as the manifest names it: the first 24 bytes of its SHA-256, base64url. */
export declare const attachmentDigest: (bytes: Uint8Array) => string;
export type KnowledgeManifest = z.infer<typeof knowledgeManifestSchema>;
/**
 * Who acts on the team's knowledge and artifacts (platform ADR 0090): an agent in a session, the default, or the
 * member themself in the panel. The server records it with each change; the computer it names only when the relay has
 * not seen this DSH.
 */
export type Acting = {
    actor?: 'agent' | 'person';
    sessionId?: string;
    computer?: string;
};
/** The headers an acting request carries. A header holds printable ASCII only, so a name outside it is left to the relay's. */
export declare function actingHeaders(acting: Acting | undefined): Record<string, string>;
export declare class TeamworkClient {
    readonly cachePath: string;
    private request;
    readonly localAccess?: LocalAccess | undefined;
    private token?;
    private verifier?;
    private snapshot?;
    private epoch;
    private operations;
    private enqueue;
    private server;
    constructor(endpoint: string, cachePath: string, request?: typeof fetch, localAccess?: LocalAccess | undefined);
    private identity?;
    private credentialKey;
    /** The DSH Teamwork server this client signs in to and syncs from. */
    get endpoint(): string;
    /**
     * Points the client at another server. A token and a team belong to one server, so
     * this signs out and drops the cached configuration, as `logout` does.
     */
    setEndpoint(endpoint: string): Promise<void>;
    /**
     * Where the sign-in is kept across restarts (platform ADR 0060): the token and the server it belongs to, beside the
     * cache and readable by this user alone. The server can revoke it, and it lapses after 30 days unused.
     */
    get tokenPath(): string;
    private saveToken;
    private forgetToken;
    /** Best effort: a token the server is not told about still lapses after 30 days unused. */
    private revoke;
    /** The sign-in page's address; with `redirectUri`, the page sends the code there instead of showing it. */
    beginLogin(redirectUri?: string): string;
    /** Takes the code alone, or a whole `teamwork dsh authorize <code>` line (or an older page's `/teamwork authorize <code>`), as pasted. */
    completeLogin(pasted: string): Promise<void>;
    private api;
    downloadPackage(teamId: string, id: string, digest: string): Promise<string>;
    /** A team skill's archive, held to its published digest (src/team-skills.ts unpacks it). */
    downloadSkill(teamId: string, archiveId: string, digest: string): Promise<Buffer>;
    /**
     * Uploads a packed skill (src/skill-archive.ts) as the member's archive, unpublished until a configuration names it;
     * the server reads it again and answers with what it found, held here to the digest packed.
     */
    uploadSkill(teamId: string, bytes: Buffer, signal: AbortSignal): Promise<{
        id: string;
        name: string;
        description: string;
        sha256: string;
    }>;
    /**
     * Publishes an artifact (docs/tech/artifacts.md in the platform repository): a new one, or a version on top of
     * `baseVersion`. `files` are paths within the artifact and their bytes; the server holds every rule and limit, and says which broke.
     */
    publishArtifact(teamId: string, input: {
        artifactId?: string;
        title?: string;
        kind: 'html' | 'svg';
        note: string;
        sessionId: string;
        computer: string;
        baseVersion?: number;
    }, files: {
        path: string;
        bytes: Uint8Array;
    }[], signal: AbortSignal): Promise<{
        id: string;
        teamId: string;
        version: number;
        title: string;
        kind: "html" | "svg";
    }>;
    /**
     * Whether the signed-in server searches the web for its members (the hosted service does, on its own key; a
     * self-hosted server has no such route): true, false, or undefined when the server could not be asked.
     */
    webSearchOffered(signal?: AbortSignal): Promise<boolean | undefined>;
    /**
     * The team connectors this member connected, by team (premium docs/tech/connectors.md): each with the address the
     * server proxies it at, and when it was last connected. An empty record where the server has no connectors (a
     * self-hosted one answers 404) or the sign-in is refused; undefined when the server could not be asked.
     */
    connectors(signal?: AbortSignal): Promise<Record<string, TeamConnector[]> | undefined>;
    /** One web search through the signed-in server; only the query and the count leave this computer. */
    webSearch(query: string, count: number | undefined, signal?: AbortSignal): Promise<{
        url: string;
        title?: string | undefined;
        snippet?: string | undefined;
        summary?: string | undefined;
        publishedAt?: string | undefined;
    }[]>;
    /** The knowledge copy beside the cache (src/knowledge-sync.ts), as `teamwork-packages` is beside it. */
    get knowledgePath(): string;
    /** Which version of each document the copy holds, and where. */
    get knowledgeStatePath(): string;
    private knowledgeRequest;
    /** What the member reads of every team's knowledge; a server without knowledge (404) holds none. */
    knowledgeManifest(signal?: AbortSignal): Promise<KnowledgeManifest>;
    /** One document's text at `version`, or at its current version when none is named. */
    readKnowledge(teamId: string, documentId: string, version: number | undefined, signal?: AbortSignal): Promise<{
        id: string;
        title: string;
        version: number;
        text: string;
        reviewBy: string;
    }>;
    private attachmentPath;
    /** An attachment as the platform serves it to the member, its headers and all, for the panel (`KnowledgeFiles`). */
    knowledgeAttachment(teamId: string, documentId: string, name: string, init: {
        headers: Record<string, string>;
        signal: AbortSignal;
    }): Promise<Response>;
    /** One attachment's bytes, held to the manifest's `digest` and to the size limit, so a cut-off body never lands in the copy. */
    readKnowledgeAttachment(teamId: string, documentId: string, name: string, digest: string, signal?: AbortSignal): Promise<Buffer<ArrayBuffer>>;
    /**
     * Uploads `bytes` as the attachment `name` of a document the member reads. The same name with the same bytes is
     * the same attachment (200); other bytes are `knowledge_name_taken`, since a name keeps its bytes for the document's life.
     */
    attachKnowledge(teamId: string, documentId: string, name: string, bytes: Uint8Array, signal: AbortSignal, acting?: Acting): Promise<{
        name: string;
        contentType: string;
        size: number;
    }>;
    /**
     * Proposes `text` as a document's next version on `baseVersion`, as the session's agent. In a space that takes an
     * editor's agent's changes, and for a member who edits it, the server saves it at once (platform ADR 0081).
     */
    proposeKnowledge(teamId: string, documentId: string, input: {
        baseVersion: number;
        text: string;
        note: string;
        computer: string;
        sessionId: string;
    }, signal: AbortSignal): Promise<{
        id: string;
        documentId: string;
        documentTitle: string;
        baseVersion: number;
        state: string;
        version: number;
    }>;
    /** The server's search of team `teamId`'s documents the member reads, synced here or not (at most 30, query ≤100 characters). */
    searchKnowledgeOnline(teamId: string, query: string, signal?: AbortSignal): Promise<{
        id: string;
        title: string;
        spaceId: string;
        version: number;
        heading: string;
        snippet: string;
        updatedAt: string;
    }[]>;
    /**
     * What waits for the member in team `teamId`'s knowledge: documents mentioning them, their own proposals pending or
     * decided in the last 14 days, and other members' changes; each at most 10, newest first.
     */
    teamInbox(teamId: string, signal?: AbortSignal, now?: number): Promise<PanelInbox>;
    /** One page of team `teamId`'s artifacts: the member's own, those shared with them, or an administrator's all. */
    listArtifacts(teamId: string, list: PanelArtifactListName, before?: string, signal?: AbortSignal): Promise<PanelArtifactList>;
    /** A person with their picture as an address the panel can load from anywhere (`accountImage`). */
    private person;
    /**
     * Proposes a new document in a space the member reads, in folders that exist there by name (platform ADR 0092). In a
     * space that takes an editor's agent's changes directly, and for a member who edits it, the server makes it at once.
     */
    proposeNewKnowledge(teamId: string, input: {
        spaceId: string;
        folders: string[];
        title: string;
        text: string;
        note: string;
        computer: string;
        sessionId: string;
    }, signal: AbortSignal): Promise<{
        id: string;
        documentId: string;
        documentTitle: string;
        state: string;
        version: number;
    }>;
    /**
     * A request the panel makes as the member themself (src/team-api.ts says which may pass): the platform's status and
     * JSON, whatever the status, so the panel can tell a refusal's code. It throws only when the platform was not reached.
     * A FormData body goes as multipart (an artifact's files, from `/teamwork artifact`); any other as JSON.
     */
    teamApi(method: TeamApiMethod, path: string, query: string, body: unknown, acting: Acting, signal?: AbortSignal): Promise<{
        status: number;
        body: unknown;
    }>;
    /** A version's view address, minted for this member (`ArtifactViews` serves it here). */
    artifactView(teamId: string, artifactId: string, version: number, acting?: Acting, signal?: AbortSignal): Promise<ArtifactViewAddress>;
    /** A file of a view address; the address is the capability, so no token goes with it. */
    artifactFile(url: string, init: {
        headers: Record<string, string>;
        signal: AbortSignal;
    }): Promise<Response>;
    /** The files of an artifact's version, fetched through a view address minted for this member, as the console's frame fetches them. */
    readArtifact(teamId: string, artifactId: string, version: number, signal: AbortSignal): Promise<{
        path: string;
        bytes: Uint8Array;
    }[]>;
    publishPlugin(teamId: string, bytes: Buffer, sha256: string, input: {
        name: string;
        description: string;
        configId?: string;
        baseVersion: number;
    }, signal: AbortSignal): Promise<unknown>;
    assistantChange(teamId: string, action: string, input: Record<string, unknown>, signal: AbortSignal): Promise<unknown>;
    exportUsage(teamId: string, filters: Record<string, string>, signal: AbortSignal): Promise<string>;
    /**
     * Everything a team shares, for the panel to browse beyond what syncs here: its presets and plugins with their
     * recommendations, which computer this is and what each of the member's computers has (the server's ADR 0098), and
     * its members' names. Read with the plugin's own sign-in.
     */
    catalog(teamId: string): Promise<{
        configs: {
            id: string;
            kind: string;
            name: string;
            version: number;
            data: Record<string, unknown>;
            updatedAt?: string | undefined;
            builtin?: string | undefined;
            assetOwnerId?: string | undefined;
            assetArchived?: boolean | undefined;
            recommendedVersion?: number | undefined;
        }[];
        catalogue: {
            users: Record<string, number>;
            installs: {
                configId: string;
                hostId: string;
                mode: "pinned" | "latest";
                version?: number | undefined;
            }[];
            archived: {
                id: string;
                kind: string;
                name: string;
                version: number;
                data: Record<string, unknown>;
                updatedAt?: string | undefined;
                builtin?: string | undefined;
                assetOwnerId?: string | undefined;
                assetArchived?: boolean | undefined;
                recommendedVersion?: number | undefined;
            }[];
            host?: string | undefined;
        };
        members: {
            userId: string;
            handle?: string | undefined;
            name?: string | null | undefined;
            image?: string | null | undefined;
        }[];
    }>;
    /**
     * Installs a team preset or plugin on this computer alone, following its latest version or pinned to one, or takes it
     * off this computer with null (`PUT` and `DELETE …/installs/{id}`).
     */
    setHere(teamId: string, id: string, keep: PanelKeep | null): Promise<void>;
    /**
     * Withdraws one of the member's own items from the team (`DELETE …/configs/{id}`, which the server takes from its
     * owner as a withdrawal): it stays where it is installed and installs nowhere new.
     */
    withdraw(teamId: string, id: string): Promise<void>;
    /** Narrow team operations; credentials never enter model-visible results. */
    assistantRead(teamId: string, action: 'configs' | 'usage' | 'budgets' | 'members' | 'submissions' | 'history' | 'providers', signal: AbortSignal, filters?: Record<string, string>): Promise<any>;
    sync(): Promise<{
        teams: {
            teamId: string;
            teamName: string;
            role: "admin" | "member";
            configs: ({
                kind: "model";
                modelId: string;
                data: {
                    provider: string;
                    model: string;
                    vision?: boolean | undefined;
                    reasoningEfforts?: ("minimal" | "low" | "medium" | "high" | "xhigh" | "max")[] | undefined;
                    offline?: boolean | undefined;
                    contextWindow?: number | undefined;
                    maxTokens?: number | undefined;
                };
                id: string;
                name: string;
                version: number;
                builtin?: "team-assistant" | undefined;
                updatedAt?: string | undefined;
            } | {
                kind: "preset";
                data: {
                    systemPrompt: string;
                    avatar?: string | undefined;
                    description?: string | undefined;
                    instructions?: string | undefined;
                    outputDescription?: string | undefined;
                    requiredTools?: string[] | undefined;
                    optionalTools?: string[] | undefined;
                    sandbox?: "read-only" | undefined;
                };
                id: string;
                name: string;
                version: number;
                builtin?: "team-assistant" | undefined;
                updatedAt?: string | undefined;
            } | {
                kind: "plugin";
                data: {
                    package: string;
                    version: string;
                    description: string;
                    packageId?: string | undefined;
                    sha256?: string | undefined;
                    providesTools?: string[] | undefined;
                    icon?: string | undefined;
                };
                id: string;
                name: string;
                version: number;
                builtin?: "team-assistant" | undefined;
                updatedAt?: string | undefined;
            } | {
                kind: "skill";
                data: {
                    archiveId: string;
                    sha256: string;
                    name: string;
                    description: string;
                    files: string[];
                    icon?: string | undefined;
                };
                id: string;
                name: string;
                version: number;
                builtin?: "team-assistant" | undefined;
                updatedAt?: string | undefined;
            } | {
                kind: "mcp";
                data: {
                    serverName: string;
                    transport: "streamable-http";
                    url: string;
                    headers: Record<string, string>;
                    credentials: {
                        ref: string;
                        label: string;
                        help?: string | undefined;
                    }[];
                    description: string;
                    icon?: string | undefined;
                };
                id: string;
                name: string;
                version: number;
                builtin?: "team-assistant" | undefined;
                updatedAt?: string | undefined;
            })[];
            teamIcon?: string | null | undefined;
        }[];
    }>;
    private syncOnce;
    /** The cached configuration, and the sign-in kept for this server, as the last run left them. */
    restore(computerOnly?: boolean): Promise<{
        teams: {
            teamId: string;
            teamName: string;
            role: "admin" | "member";
            configs: ({
                kind: "model";
                modelId: string;
                data: {
                    provider: string;
                    model: string;
                    vision?: boolean | undefined;
                    reasoningEfforts?: ("minimal" | "low" | "medium" | "high" | "xhigh" | "max")[] | undefined;
                    offline?: boolean | undefined;
                    contextWindow?: number | undefined;
                    maxTokens?: number | undefined;
                };
                id: string;
                name: string;
                version: number;
                builtin?: "team-assistant" | undefined;
                updatedAt?: string | undefined;
            } | {
                kind: "preset";
                data: {
                    systemPrompt: string;
                    avatar?: string | undefined;
                    description?: string | undefined;
                    instructions?: string | undefined;
                    outputDescription?: string | undefined;
                    requiredTools?: string[] | undefined;
                    optionalTools?: string[] | undefined;
                    sandbox?: "read-only" | undefined;
                };
                id: string;
                name: string;
                version: number;
                builtin?: "team-assistant" | undefined;
                updatedAt?: string | undefined;
            } | {
                kind: "plugin";
                data: {
                    package: string;
                    version: string;
                    description: string;
                    packageId?: string | undefined;
                    sha256?: string | undefined;
                    providesTools?: string[] | undefined;
                    icon?: string | undefined;
                };
                id: string;
                name: string;
                version: number;
                builtin?: "team-assistant" | undefined;
                updatedAt?: string | undefined;
            } | {
                kind: "skill";
                data: {
                    archiveId: string;
                    sha256: string;
                    name: string;
                    description: string;
                    files: string[];
                    icon?: string | undefined;
                };
                id: string;
                name: string;
                version: number;
                builtin?: "team-assistant" | undefined;
                updatedAt?: string | undefined;
            } | {
                kind: "mcp";
                data: {
                    serverName: string;
                    transport: "streamable-http";
                    url: string;
                    headers: Record<string, string>;
                    credentials: {
                        ref: string;
                        label: string;
                        help?: string | undefined;
                    }[];
                    description: string;
                    icon?: string | undefined;
                };
                id: string;
                name: string;
                version: number;
                builtin?: "team-assistant" | undefined;
                updatedAt?: string | undefined;
            })[];
            teamIcon?: string | null | undefined;
        }[];
    } | undefined>;
    platformCredential(): string;
    sessionRevision(): number;
    authenticated(): boolean;
    /** Independent of configuration sync: only the member's own budget leaves the host. */
    summary(teamId: string): Promise<PanelSummary>;
    /** The member's own selected rolling period; current quota is read independently, and stale accounts are dropped. */
    teamUsage(teamId: string, days?: number): Promise<PanelTeamUsage>;
    profile(): Promise<PanelProfile>;
    updateProfile(input: {
        name?: string | null;
        locale: Locale;
    }): Promise<PanelProfile>;
    /** The profile with its picture as an address the panel can load from anywhere (`accountImage`). */
    private withImage;
    rawCurrent(): {
        teams: {
            teamId: string;
            teamName: string;
            role: "admin" | "member";
            configs: ({
                kind: "model";
                modelId: string;
                data: {
                    provider: string;
                    model: string;
                    vision?: boolean | undefined;
                    reasoningEfforts?: ("minimal" | "low" | "medium" | "high" | "xhigh" | "max")[] | undefined;
                    offline?: boolean | undefined;
                    contextWindow?: number | undefined;
                    maxTokens?: number | undefined;
                };
                id: string;
                name: string;
                version: number;
                builtin?: "team-assistant" | undefined;
                updatedAt?: string | undefined;
            } | {
                kind: "preset";
                data: {
                    systemPrompt: string;
                    avatar?: string | undefined;
                    description?: string | undefined;
                    instructions?: string | undefined;
                    outputDescription?: string | undefined;
                    requiredTools?: string[] | undefined;
                    optionalTools?: string[] | undefined;
                    sandbox?: "read-only" | undefined;
                };
                id: string;
                name: string;
                version: number;
                builtin?: "team-assistant" | undefined;
                updatedAt?: string | undefined;
            } | {
                kind: "plugin";
                data: {
                    package: string;
                    version: string;
                    description: string;
                    packageId?: string | undefined;
                    sha256?: string | undefined;
                    providesTools?: string[] | undefined;
                    icon?: string | undefined;
                };
                id: string;
                name: string;
                version: number;
                builtin?: "team-assistant" | undefined;
                updatedAt?: string | undefined;
            } | {
                kind: "skill";
                data: {
                    archiveId: string;
                    sha256: string;
                    name: string;
                    description: string;
                    files: string[];
                    icon?: string | undefined;
                };
                id: string;
                name: string;
                version: number;
                builtin?: "team-assistant" | undefined;
                updatedAt?: string | undefined;
            } | {
                kind: "mcp";
                data: {
                    serverName: string;
                    transport: "streamable-http";
                    url: string;
                    headers: Record<string, string>;
                    credentials: {
                        ref: string;
                        label: string;
                        help?: string | undefined;
                    }[];
                    description: string;
                    icon?: string | undefined;
                };
                id: string;
                name: string;
                version: number;
                builtin?: "team-assistant" | undefined;
                updatedAt?: string | undefined;
            })[];
            teamIcon?: string | null | undefined;
        }[];
    } | undefined;
    current(): {
        teams: {
            teamId: string;
            teamName: string;
            role: "admin" | "member";
            configs: ({
                kind: "model";
                modelId: string;
                data: {
                    provider: string;
                    model: string;
                    vision?: boolean | undefined;
                    reasoningEfforts?: ("minimal" | "low" | "medium" | "high" | "xhigh" | "max")[] | undefined;
                    offline?: boolean | undefined;
                    contextWindow?: number | undefined;
                    maxTokens?: number | undefined;
                };
                id: string;
                name: string;
                version: number;
                builtin?: "team-assistant" | undefined;
                updatedAt?: string | undefined;
            } | {
                kind: "preset";
                data: {
                    systemPrompt: string;
                    avatar?: string | undefined;
                    description?: string | undefined;
                    instructions?: string | undefined;
                    outputDescription?: string | undefined;
                    requiredTools?: string[] | undefined;
                    optionalTools?: string[] | undefined;
                    sandbox?: "read-only" | undefined;
                };
                id: string;
                name: string;
                version: number;
                builtin?: "team-assistant" | undefined;
                updatedAt?: string | undefined;
            } | {
                kind: "plugin";
                data: {
                    package: string;
                    version: string;
                    description: string;
                    packageId?: string | undefined;
                    sha256?: string | undefined;
                    providesTools?: string[] | undefined;
                    icon?: string | undefined;
                };
                id: string;
                name: string;
                version: number;
                builtin?: "team-assistant" | undefined;
                updatedAt?: string | undefined;
            } | {
                kind: "skill";
                data: {
                    archiveId: string;
                    sha256: string;
                    name: string;
                    description: string;
                    files: string[];
                    icon?: string | undefined;
                };
                id: string;
                name: string;
                version: number;
                builtin?: "team-assistant" | undefined;
                updatedAt?: string | undefined;
            } | {
                kind: "mcp";
                data: {
                    serverName: string;
                    transport: "streamable-http";
                    url: string;
                    headers: Record<string, string>;
                    credentials: {
                        ref: string;
                        label: string;
                        help?: string | undefined;
                    }[];
                    description: string;
                    icon?: string | undefined;
                };
                id: string;
                name: string;
                version: number;
                builtin?: "team-assistant" | undefined;
                updatedAt?: string | undefined;
            })[];
            teamIcon?: string | null | undefined;
        }[];
    } | undefined;
    /** The token `useToken` last took, a computer's: sync does not ask it for what only a member may read. */
    private provided;
    private computerScope?;
    private tokenChanges;
    private liveComputer?;
    private computerLifetime;
    computerVerificationSignal(): AbortSignal;
    stopComputerVerification(): void;
    /** Only account-bound member caches or a live singleton computer snapshot can claim a knowledge copy. */
    knowledgeOwner(): string | undefined;
    private supervisorGeneration;
    private appliedGeneration;
    private verification?;
    teamVerificationPending(): boolean;
    awaitTeamVerification(signal?: AbortSignal): Promise<boolean>;
    private finishVerification;
    /**
     * Takes a token the host's supervisor provides instead of a browser sign-in (`tokenFile`, docs/development.md).
     * Replacing one token with another keeps the session revision, since short-lived tokens are renewed for the
     * same computer; signing in from none, or out to none, moves it and drops the cached configuration on the way out.
     */
    useToken(token: string | undefined, tokenFile?: string): Promise<void>;
    /** Drops the configuration and the knowledge copy, which belong to the account that synced them. */
    clear(): Promise<void>;
    logout(): Promise<void>;
    /** Forgets the token here and revokes it at the server that issued it, so a copy of it opens nothing either. */
    private logoutOnce;
}
/**
 * Reconcile only registrations owned by this plugin, for every team at once. The host's local registry is never
 * enumerated or mutated. A registration is `team:<teamId>:<configId>`, and a team's new name re-registers its entries.
 * Only presets are registered: a team model is already in the model picker through `platformAdapter`, and an
 * empty preset that only selected it listed every model a second time in the mode menu.
 */
export declare class TeamOverlay {
    private register;
    private teams;
    private owned;
    /** `teams` runs first on every apply, with the teams as synced: the plugin keeps one model provider per team there. */
    constructor(register: (id: string, preset: Extract<TeamConfig, {
        kind: 'preset';
    }>, team: TeamSnapshot) => Promise<() => Promise<void>>, teams: () => void | Promise<void>);
    private operations;
    apply(snapshot?: Snapshot): Promise<void>;
    private reconcile;
}
/** A team plugin while it is still pinned at the version the member confirmed; a sync that moved the pin finds none. */
export declare function pinnedPlugin(snapshot: Snapshot | undefined, id: string, version: string): Extract<TeamConfig, {
    kind: 'plugin';
}> | undefined;
/**
 * The name of the team model that cannot run here for want of its `contextWindow`. Without it the adapter cannot
 * size it: a guessed window either overstates the model or leaves the host's compaction, which reserves its headroom
 * out of the window, no room at all. Nothing is guessed; the model stays unusable until the team configures the real
 * window.
 */
export declare function unsizedModel(config: TeamConfig): string | undefined;
/**
 * The name of the hosted model its service has taken out of service (`offline`): offered to no session until it is
 * back, when the team's configuration still names it.
 */
export declare function offlineModel(config: TeamConfig): string | undefined;
/** Why a team model cannot run here, as the member reads it; the panel words its own. */
export declare function modelLimitProblem(config: TeamConfig): string | undefined;
/**
 * The server the member picked in the panel, kept beside the configuration cache
 * (`teamwork-cache.json` → `teamwork-cache.server.json`). Absent, the profile's
 * `apiEndpoint` applies, which defaults to the hosted service.
 */
export declare class ServerChoice {
    readonly path: string;
    constructor(path: string);
    static beside(cachePath: string): ServerChoice;
    read(): Promise<string | undefined>;
    write(server: string | undefined): Promise<void>;
}
export {};
//# sourceMappingURL=client.d.ts.map