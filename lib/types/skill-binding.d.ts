export interface SkillScope {
    accountId: string;
    sessionId: string;
    epoch: number;
    preset: string;
    fixedTeam?: string;
    teams: {
        id: string;
        name: string;
        icon?: string | null;
    }[];
    provider: string;
    model: string;
}
export declare class SkillBindings {
    private readonly directory;
    constructor(directory: string);
    private path;
    private stamp;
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
    /** Synchronous compare + replace within the single DSH Host; never await between checking and replacing. */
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