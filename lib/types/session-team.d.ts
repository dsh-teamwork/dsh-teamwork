import type { Context } from '@deepseek-ai/cordis';
import type * as McpClient from '@deepseek-ai/dsh-mcp-client';
import type * as HostScope from '@deepseek-ai/dsh-scope';
import type { TeamConnectors } from './team-connectors.js';
import type { SkillRegistry } from './team-skills.js';
declare module '@deepseek-ai/cordis' {
    interface Events {
        /** A session was given its team (src/index.ts): the team's tools now show to it (src/agent-tool.ts). */
        'teamwork/session-team'(agent: import('@deepseek-ai/dsh-agent').Agent): void;
    }
}
/**
 * Where the team's knowledge is and how to use it (platform docs/tech/knowledge.md), for a session with a team. People say "page" for a document too (platform ADR 0069),
 * so both words are here.
 */
export declare const knowledgeGuide: (team: string) => string;
/** Only a live local activation can borrow its owner's team. Never persist a child binding. */
export declare function inheritSessionTeam<A extends object>(agent: A, host: {
    header: (agent: A) => {
        origin?: string;
        parentSession?: string;
        delegationDepth?: number;
    };
    lookup: (id: string) => A | undefined;
    rootOf: (agent: A) => A;
    restricted: (agent: A) => boolean;
    team: (root: A) => string | undefined;
    attach: (agent: A, team: string) => Promise<void>;
}): Promise<void>;
/** The team whose workspace contains `directory`, through real paths; the innermost when two nest; none without one. */
export declare function workspaceTeam(directory: string, workspaces: Readonly<Record<string, string>>): string | undefined;
/** A session already bound to another team: a binding is never replaced (ADR 0113). */
export declare class SessionTeamBound extends Error {
    readonly teamId: string;
    constructor(teamId: string);
}
/** Each session's team, by session id. A fork is a new session id, so it starts unbound and resolves its own. */
export declare class SessionTeams {
    readonly path: string;
    private teams;
    private writes;
    constructor(path: string);
    /** A missing file starts empty; an unreadable one too, since a lost binding is resolved again from the folder. */
    load(): Promise<void>;
    get(sessionId: string): string | undefined;
    /**
     * Binds the session to `teamId`; returns whether it was unbound. Recording the same team again changes nothing;
     * another team is refused. The change is in memory at once and on disk when `written` settles.
     */
    bind(sessionId: string, teamId: string): {
        bound: boolean;
        written: Promise<void>;
    };
    /** Writes are serialized and atomic, with the same 0600 file mode as the configuration cache. */
    private save;
}
/** `teamwork-cache.json` → `teamwork-cache.session-teams.json`. */
export declare const sessionTeamsPath: (cachePath: string) => string;
/** What a session's team brings, as the plugin (src/index.ts) provides it. */
export interface McpHost {
    client: typeof McpClient;
    scopeOf(ctx: Context): unknown;
    createScope: typeof HostScope.createScope;
}
export interface SessionTeamService {
    mcpHost: McpHost;
    attachMcp: TeamConnectors['attachSession'];
    attachSkills(teamId: string, registry: SkillRegistry): () => void;
    knowledgeGuide(teamId: string): string;
}
/**
 * Gives one agent its team's skills, MCP servers and knowledge section, through a context scoped to that agent
 * (`createScope(ctx, agent)`), so no other session sees them and disposing the scope takes them all away.
 */
export declare function attachSessionTeam(ctx: Context, teamId: string, service: SessionTeamService): () => Promise<void>;
//# sourceMappingURL=session-team.d.ts.map