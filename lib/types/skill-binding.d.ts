export interface SkillScope {
    accountId: string;
    sessionId: string;
    epoch: number;
    preset: string;
    fixedTeam?: string;
    teams: {
        id: string;
        name: string;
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
        teams: {
            id: string;
            name: string;
        }[];
        teamId: string | undefined;
        revision: string;
        fixed: boolean;
        modelLabel: string;
        requiresDisclosure: boolean;
    };
    /** Synchronous compare + replace within the single DSH Host; never await between checking and replacing. */
    select(s: SkillScope, teamId: string, expectedRevision: string): {
        teams: {
            id: string;
            name: string;
        }[];
        teamId: string | undefined;
        revision: string;
        fixed: boolean;
        modelLabel: string;
        requiresDisclosure: boolean;
    };
    accepts(s: SkillScope, teamId: string, revision: string): boolean;
}
//# sourceMappingURL=skill-binding.d.ts.map