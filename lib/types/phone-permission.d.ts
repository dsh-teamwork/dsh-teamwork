/**
 * A session's permission preset as a phone or the console sees and switches it (DSH's own `/permission`, from
 * `@deepseek-ai/dsh-permission-presets`): the presets DSH offers, the session's current one, and which of them a
 * remote device may pick. A preset that leaves the workspace's sandbox or skips approval is `risky`: a client confirms
 * it once.
 */
/** What the plugin reads of DSH's `permissionPresets` service. */
export interface PermissionPresets {
    catalog(): {
        options: {
            value: string;
            name: string;
            description?: string;
        }[];
        defaultPreset: string;
    };
    current(session: unknown): string;
    resolve(name: string): {
        sandbox: string;
        approval: string;
    };
    set?(session: unknown, name: string): void;
}
export interface PhonePermissions {
    fullAccessOffer?: {
        id: string;
        callId: string;
        preset: string;
    };
    /** The session's preset, or `custom` when its settings match none; null for a session not started yet. */
    current: string | null;
    /** The preset a new session starts with. */
    defaultPreset: string;
    options: {
        id: string;
        name: string;
        description?: string;
        risky: boolean;
    }[];
}
/** A preset name as `/permission` takes it: one word, so nothing more can ride on the command line. */
export declare const PRESET_NAME: RegExp;
export declare function riskyPreset(presets: PermissionPresets, name: string): boolean;
export declare function phonePermissions(presets: PermissionPresets, session?: unknown, fullAccessOffer?: PhonePermissions['fullAccessOffer']): PhonePermissions;
type SessionLog = {
    snapshotEvents(): readonly {
        type: string;
        data: unknown;
    }[];
};
type Approval = {
    agent: {
        session: SessionLog;
    };
    callId?: string;
    toolName: string;
    signal?: AbortSignal;
};
/** One per live session, never per connection. No offer survives settlement, cancellation or use. */
export declare class FullAccessOffers {
    private readonly sessions;
    track(request: Approval, next: () => unknown): Promise<unknown>;
    offer(session: SessionLog, presets: PermissionPresets): {
        id: string;
        callId: string;
        preset: string;
    } | undefined;
    consume(session: SessionLog, presets: PermissionPresets, preset: string, id: string): boolean;
}
export {};
//# sourceMappingURL=phone-permission.d.ts.map