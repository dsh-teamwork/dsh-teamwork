import type { Snapshot } from './client.js';
/** The mounted host preset, never a client-supplied team or a display name. */
export declare function validTeamPreset<T extends {
    teamId: string;
    id: string;
    version: number;
}>(snapshot: Snapshot | undefined, preset: T | undefined | null): T | undefined;
export declare function visibleProvider(provider: string, preset?: {
    teamId: string;
}): boolean;
//# sourceMappingURL=session-access.d.ts.map