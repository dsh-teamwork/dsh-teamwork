import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import type { PresetContext } from './preset-context.js';
import type { TeamworkClient } from './client.js';
/** Refuses a filter the action's route would silently ignore, naming the ones it takes. */
export declare function checkFilters(action: string, given: Record<string, string> | undefined): void;
export interface NativePresetDefinition {
    id: string;
    name?: string;
    description?: string;
    plugins: unknown[];
}
/** A local preset is convertible only when its sole behavioral change from the host default is the persona prefix. */
export declare function nativePresetDraft(local: NativePresetDefinition, host: NativePresetDefinition): {
    kind: "preset";
    name: string;
    data: {
        inheritModel: boolean;
        description: string;
        systemPrompt: string;
        outputDescription: string;
        instructions: string;
        requiredTools: never[];
        optionalTools: never[];
        pluginDependencies: never[];
    };
};
/** The published preset in the console, independent of the member's sync choices. */
export declare function presetUrl(server: string, teamId: string, configId: string): string;
/** The server is authoritative for access; a team preset fixes the destination, otherwise the member chooses among their teams. */
export declare function registerAssistantTools(ctx: Context, client: TeamworkClient, preset: (agent: Agent) => PresetContext | undefined, nativePreset: (id: string) => ReturnType<typeof nativePresetDraft>, sync: () => Promise<unknown>, install: (id: string, version: string) => Promise<string>): void;
//# sourceMappingURL=assistant-tools.d.ts.map