/** Never enqueue work against a vanished folder or silently switch it to a different one. */
export declare function checkSessionWorkspace(cwd?: string): Promise<void>;
/** The scheduler also serves unrelated sessions, which remain the host's responsibility. */
export declare function checkScheduledWorkspace(cache: string, cwd?: string): Promise<void>;
/** Resolve existing components (including aliases above the cache); missing suffixes keep their names. */
export declare function workspaceLocation(path: string): string;
export declare function sameWorkspace(a: string, b: string): boolean;
/** Filter the same bindings used to start local sessions. A grant alone is not a team binding. */
export declare function remoteTeamDirectories(paths: readonly string[], teams: readonly string[], owned: Readonly<Record<string, string>>, dedicated: (id: string) => string | undefined): {
    directories: string[];
    teamDirectories: Record<string, string>;
    dedicatedDirectories: Record<string, string>;
};
/** Aliases above the cache are valid. No component inside its owned workspace subtree may be a link. */
export declare function ownedWorkspacePath(cache: string, key: string, layout?: 'legacy' | 'flat'): string | undefined;
/** The directories a session may start in: where DSH was started, then its workspaces, each once and in that order. */
export declare function startDirectories(started: string, workspaces: {
    path: string;
}[]): string[];
export declare const teamWorkspacesPath: (cachePath: string) => string;
/** A folder another team holds, or the shared default folder: a folder is at most one team's (platform ADR 0112). */
export declare class WorkspaceTaken extends Error {
    constructor();
}
export declare class TeamWorkspaces {
    private readonly path;
    private state?;
    private writes;
    constructor(path: string);
    private load;
    /** Every listed team's default among `directories`: its saved choice, registered dedicated folder, then the shared fallback. */
    defaults(teamIds: readonly string[], directories: readonly string[], fallback: string | undefined, dedicated?: (id: string) => string | undefined): Promise<Record<string, string>>;
    /**
     * Each listed team's own workspace among `directories`, the folder whose sessions work for it: its saved choice, else
     * its registered dedicated folder. Never the shared default folder, and never a folder two teams claim (a choice
     * saved before folders became exclusive), so no folder resolves to two teams.
     */
    owned(teamIds: readonly string[], directories: readonly string[], shared: string | undefined, dedicated?: (id: string) => string | undefined): Promise<Record<string, string>>;
    /**
     * Saves a team's workspace; the caller has checked the team and that `path` is one of the offered directories.
     * Refuses a folder another team saved and any of `refused` (the shared default folder, other teams' dedicated ones).
     */
    set(teamId: string, path: string, refused?: readonly string[]): Promise<void>;
    /** Saves an automatic default only while the member has not chosen one; returns whether it wrote the choice. */
    setIfUnset(teamId: string, path: string): Promise<boolean>;
}
export interface TeamWorkspaceTeam {
    teamId: string;
    teamName: string;
}
export interface TeamWorkspaceCreator {
    list(): {
        id: string;
        path: string;
        title?: string;
        setTitle?(title: string): Promise<unknown>;
    }[];
    create(path: string, title?: string): Promise<{
        id: string;
        path: string;
    }>;
    insertBefore(id: string, beforeId?: string): Promise<unknown>;
}
/** Provisioning fills only unset choices. Access follows the current enabled team's folder. */
export declare class TeamWorkspaceProvisioner {
    private readonly choices;
    private readonly pathFor;
    private readonly warn;
    private readonly prepare?;
    private operations;
    constructor(choices: TeamWorkspaces, pathFor: (id: string) => string | undefined, warn: (team: TeamWorkspaceTeam, error: unknown) => void, prepare?: ((id: string, registry: TeamWorkspaceCreator) => {
        path?: string;
        title: string | null;
        remember: (title: string | null) => void;
    } | undefined) | undefined);
    provision(teams: readonly TeamWorkspaceTeam[], registry: TeamWorkspaceCreator | undefined): Promise<void>;
}
type HostWorkspace = {
    id: string;
    path?: string;
    defaultEnvironmentId?: string;
};
export interface HostRegistry {
    resolveBySession?(sessionId: string): HostWorkspace | undefined;
    list(): (HostWorkspace & {
        title: string;
        sessionIds: readonly string[];
        setTitle?(title: string): Promise<unknown>;
    })[];
    create(path: string, title?: string): Promise<HostWorkspace>;
    insertBefore(id: string, beforeId?: string): Promise<unknown>;
    readonly pinnedSessionIds: readonly string[];
    readonly archivedSessionIds: readonly string[];
    readonly environments?: {
        mainDirectory(id: string): string;
    };
}
/** DSH 0.4 resolves the default environment on each read. Never substitute a session's cwd. */
export declare function workspaceRegistry(host: HostRegistry): {
    matchesSession(sessionId: string, cwd: string): boolean;
    list: () => {
        id: string;
        title: string;
        sessionIds: readonly string[];
        path: string;
        setTitle: ((title: string) => Promise<unknown>) | undefined;
    }[];
    create(path: string, title?: string): Promise<{
        id: string;
        path: string;
    }>;
    insertBefore: (id: string, beforeId?: string) => Promise<unknown>;
    readonly pinnedSessionIds: readonly string[];
    readonly archivedSessionIds: readonly string[];
};
export {};
//# sourceMappingURL=team-workspaces.d.ts.map