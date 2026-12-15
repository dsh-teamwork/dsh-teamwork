import type { Agent } from '@deepseek-ai/dsh-agent';
import type { TeamworkClient } from './client.js';
import type { SkillBindings, SkillScope } from './skill-binding.js';
import { type SkillReceipts } from './skill-receipts.js';
/** Only reachable from an admitted paired client. Never prompt, switch bindings, or install tools. */
export declare function crossTeamPanel(client: TeamworkClient, receipts: SkillReceipts, bindings: SkillBindings): (raw: unknown, pairing: string, resolve: (id: string) => {
    agent: Agent;
    scope: SkillScope;
}, signal?: AbortSignal) => Promise<{
    text: string;
    confirmation: `${string}-${string}-${string}-${string}-${string}`;
} | {
    text: string;
    confirmation?: undefined;
}>;
//# sourceMappingURL=skill-cross-team.d.ts.map