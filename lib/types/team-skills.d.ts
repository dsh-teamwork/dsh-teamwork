import type { Snapshot } from './client.js';
/** What the plugin uses of DSH's skill registry (`@deepseek-ai/dsh-skill`), as src/bundled-skills.ts does. */
export interface SkillRegistry {
    register(skill: {
        name: string;
        description: string;
        content: string;
        source: string;
        path: string;
        resourceBase: {
            kind: 'directory';
            path: string;
        };
    }): () => void;
}
export declare const skillsDirectory: (cachePath: string) => string;
export declare class TeamSkills {
    private root;
    private download;
    private warn;
    private scopes;
    /** The folders unpacked here and their registrations, by folder. */
    private installed;
    /** What the last snapshot installs here, as soon as it arrives: a skill still downloading is already on the list. */
    private wanted;
    private operations;
    constructor(root: string, download: (teamId: string, archiveId: string, sha256: string) => Promise<Uint8Array>, warn: (message: string) => void);
    /** Register only into one session's team scope (src/session-team.ts); never register globally. */
    attachTeam(team: string, registry: SkillRegistry): () => void;
    /** The skills installed here from a team, named by team and entry rather than by the folder each is in. */
    local(): Array<{
        id: string;
        name: string;
        description: string;
        team: string;
    }>;
    /** Brings this computer to the skills `snapshot` holds; one that fails to install is reported and retried next sync. */
    apply(snapshot: Snapshot | undefined): Promise<void>;
    private register;
    private texts;
    private read;
    private reconcile;
    /** Deletes every folder under the root that no installed skill is in: older versions, removed skills, other accounts'. */
    private prune;
}
//# sourceMappingURL=team-skills.d.ts.map