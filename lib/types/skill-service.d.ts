import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import type { TeamworkClient } from './client.js';
import { type SkillScope } from './skill-binding.js';
interface Options {
    directory: string;
    client: TeamworkClient;
    lookup(id: string): Agent | undefined;
    scope(agent: Agent): SkillScope;
    ready(agent: Agent): Promise<void>;
}
export declare function installSkillService(ctx: Context, options: Options): {
    request: (method: string, raw: unknown, admitted: () => boolean) => Promise<{
        invocationId: string;
        state: string;
    } | {
        teams: {
            id: string;
            name: string;
        }[];
        teamId: string | undefined;
        revision: string;
        fixed: boolean;
        modelLabel: string;
        requiresDisclosure: boolean;
    }>;
    native: (agent: Agent, raw: string, signal: AbortSignal) => Promise<string>;
    restricted: (agent: Agent) => boolean;
};
export {};
//# sourceMappingURL=skill-service.d.ts.map