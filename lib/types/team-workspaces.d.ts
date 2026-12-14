/** Resolve existing components (including aliases above the cache); missing suffixes keep their names. */
export declare function workspaceLocation(path: string): string;
export declare function sameWorkspace(a: string, b: string): boolean;
/** Aliases above the cache are valid. No component inside its owned workspace subtree may be a link. */
export declare function ownedWorkspacePath(cache: string, key: string, layout?: 'legacy' | 'flat'): string | undefined;
/** The directories a session may start in: where DSH was started, then its workspaces, each once and in that order. */
export declare function startDirectories(started: string, workspaces: {
    path: string;
}[]): string[];
export declare const teamWorkspacesPath: (cachePath: string) => string;
export declare class TeamWorkspaces {
    private readonly path;
    private state?;
    private writes;
    constructor(path: string);
    private load;
    /** Every listed team's default among `directories`: its saved choice, registered dedicated folder, then the shared fallback. */
    defaults(teamIds: readonly string[], directories: readonly string[], fallback: string | undefined, dedicated?: (id: string) => string | undefined): Promise<Record<string, string>>;
    /** Saves a team's default; the caller has checked the team and that `path` is one of the offered directories. */
    set(teamId: string, path: string): Promise<void>;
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
/** The remote grant follows the authenticated team's stable workspace, never a user-selected default. */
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
//# sourceMappingURL=team-workspaces.d.ts.map