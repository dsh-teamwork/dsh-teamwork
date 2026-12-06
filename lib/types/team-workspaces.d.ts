/** The directories a session may start in: where DSH was started, then its workspaces, each once and in that order. */
export declare function startDirectories(started: string, workspaces: {
    path: string;
}[]): string[];
export declare const teamWorkspacesPath: (cachePath: string) => string;
export declare const teamWorkspaceDiscoveryPath: (cachePath: string) => string;
/** One newly discovered team's readable workspace, with the id's last 8 characters telling names apart. */
export declare function teamWorkspacePath(cachePath: string, teamId: string, teamName: string): string;
export declare class TeamWorkspaces {
    private readonly path;
    private state?;
    private writes;
    constructor(path: string);
    private load;
    /** Every listed team's default among `directories`: its saved choice, else `fallback`. */
    defaults(teamIds: readonly string[], directories: readonly string[], fallback: string | undefined): Promise<Record<string, string>>;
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
    }[];
    create(path: string, title?: string): Promise<{
        id: string;
        path: string;
    }>;
    insertBefore(id: string, beforeId?: string): Promise<unknown>;
}
/**
 * Gives only teams discovered after the restored baseline a workspace of their own. The discovery file makes an
 * upgrade non-destructive: with no marker, teams already in the configuration cache are the baseline, not new teams.
 * A fresh install has an empty baseline, so its first successful sync provisions every team it discovers.
 */
export declare class TeamWorkspaceProvisioner {
    private readonly cachePath;
    private readonly choices;
    private readonly warn;
    private seen;
    private operations;
    private readonly discoveryPath;
    constructor(cachePath: string, choices: TeamWorkspaces, warn: (team: TeamWorkspaceTeam, error: unknown) => void);
    private enqueue;
    /** Restores the discovery marker, or records the cached teams as the old-team baseline on first run. */
    restore(teams: readonly TeamWorkspaceTeam[]): Promise<void>;
    /**
     * Creates and registers `workspaces/{teamName}-{shortTeamId}` beside the cache for each newly discovered team. A
     * failure leaves the team's fallback untouched and is retried later; one failure does not block the others.
     */
    provision(teams: readonly TeamWorkspaceTeam[], registry: TeamWorkspaceCreator | undefined): Promise<void>;
}
//# sourceMappingURL=team-workspaces.d.ts.map