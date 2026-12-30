import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import { type TeamworkClient } from './client.js';
import { type workNotes } from './work-notes.js';
import { type SkillScope } from './skill-binding.js';
type Grant = {
    accountId: string;
    teamId: string;
    requestId: string;
    revision: string;
    invocationId: string;
    state: string;
    lifetime: AbortController;
    page?: 'content' | 'live';
};
interface Options {
    notes?: ReturnType<typeof workNotes>;
    checkNotesTeam?(agent: Agent, team: string): void;
    directory: string;
    client: TeamworkClient;
    lookup(id: string): Agent | undefined;
    scope(agent: Agent): SkillScope;
    /** Binds the session to a team, once (src/session-team.ts); throws when another team holds it. */
    bind(sessionId: string, teamId: string): void;
    ready(agent: Agent): Promise<void>;
}
/** An omitted action checks tool visibility; dispatch always checks the individual page operation. */
export declare function allowsPageAction(page: Grant['page'], action?: string): boolean;
export declare function installSkillService(ctx: Context, options: Options): {
    request: (method: string, raw: unknown, admitted: () => boolean, pairingId?: string, signal?: AbortSignal) => Promise<{
        text: string;
        confirmation: `${string}-${string}-${string}-${string}-${string}`;
    } | {
        text: string;
        confirmation?: undefined;
    } | {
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
    } | {
        invocationId: string;
        state: string;
    }>;
    native: (agent: Agent, raw: string, signal: AbortSignal) => Promise<string>;
    pageTeam: (agent: Agent, action?: string) => string | undefined;
    restricted: (agent: Agent) => boolean;
};
export {};
//# sourceMappingURL=skill-service.d.ts.map