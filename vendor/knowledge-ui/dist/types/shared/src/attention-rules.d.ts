/** Only an action with a destination on this client may leave its module. */
export interface Fresh {
    count: number;
    through: string | null;
    seen: string | null;
    documents?: {
        spaceId: string;
        documentId: string;
        through: string;
    }[];
}
export type SeenArea = 'artifactShares' | 'knowledgeMentions' | 'knowledgeEdits';
export interface TeamAttention {
    teamId: string;
    actions: {
        loops: number;
        proposals: number;
        joinRequests: number;
    };
    fresh: Record<SeenArea, Fresh>;
    extensions: Record<string, number>;
}
export interface AttentionSummary {
    actions: number;
    info: number;
}
export type AttentionLevel = 'none' | 'info' | 'action';
export declare function attentionLevel({ actions, info }: AttentionSummary): AttentionLevel;
export declare function sectionAttention(team: TeamAttention | undefined, key: string): AttentionSummary;
export declare function actionCount(team: TeamAttention | undefined, keys: readonly string[]): number;
/** An event without a timestamp (e.g. a team-wide share) or a mark not yet loaded is never new. */
export declare function isNew(at: string | undefined, seen: string | null | undefined): boolean;
