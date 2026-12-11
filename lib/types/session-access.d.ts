import { type Snapshot } from './client.js';
/** The mounted host preset, never a client-supplied team or a display name. */
export declare function validTeamPreset<T extends {
    teamId: string;
    id: string;
    version: number;
}>(snapshot: Snapshot | undefined, preset: T | undefined | null): T | undefined;
/** Models belong to this verified account on this DSH, not to the preset running a session. */
export declare function visibleModel(snapshot: Snapshot | undefined, provider: string, model?: string): boolean;
//# sourceMappingURL=session-access.d.ts.map