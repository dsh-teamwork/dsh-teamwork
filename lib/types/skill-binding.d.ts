export interface SkillScope {
    accountId: string;
    sessionId: string;
    epoch: number;
    /** The session's team, when it has one. */
    team?: string;
    teams: {
        id: string;
        name: string;
        icon?: string | null;
    }[];
    modelTeamId?: string;
    provider: string;
    model: string;
}
export declare class SkillBindings {
    private readonly bind;
    /** `bind` records the session's team (src/session-team.ts) and attaches it; it throws when another team holds it. */
    constructor(bind: (sessionId: string, teamId: string) => void);
    context(s: SkillScope): {
        teamId: string | undefined;
        revision: string;
        fixed: boolean;
        modelLabel: string;
        requiresDisclosure: boolean;
        crossTeams?: {
            id: string;
            name: string;
            icon?: string | null;
        }[] | undefined;
        teams: {
            id: string;
            name: string;
            icon?: string | null;
        }[];
    };
    /** Binds an unbound session to `teamId`; synchronous within the single DSH Host, so no await between check and bind. */
    select(s: SkillScope, teamId: string, expectedRevision: string): {
        teamId: string | undefined;
        revision: string;
        fixed: boolean;
        modelLabel: string;
        requiresDisclosure: boolean;
        crossTeams?: {
            id: string;
            name: string;
            icon?: string | null;
        }[] | undefined;
        teams: {
            id: string;
            name: string;
            icon?: string | null;
        }[];
    };
    accepts(s: SkillScope, teamId: string, revision: string): boolean;
}
//# sourceMappingURL=skill-binding.d.ts.map