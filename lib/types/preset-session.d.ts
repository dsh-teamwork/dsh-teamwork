import { z } from 'zod/v4';
import type { PresetContext } from './preset-context.js';
declare const stampSchema: z.ZodObject<{
    teamId: z.ZodString;
    id: z.ZodString;
    version: z.ZodNumber;
}, z.core.$strip>;
export type PresetStamp = z.infer<typeof stampSchema> | null;
/**
 * The team preset revision each session started on, so a resumed session whose
 * preset has since changed is stopped instead of silently running the new one.
 *
 * Kept in a file of the plugin's own, beside the configuration cache, and not in
 * the session log: DSH refuses to reopen a session whose log holds an event type
 * it does not know, and a third-party plugin cannot write the ignorable records it
 * accepts. A fork is a new session id, so it starts without a stamp and takes the
 * revision it first runs on.
 */
export declare class PresetStamps {
    readonly path: string;
    private stamps;
    private writes;
    constructor(path: string);
    /** Reads the file; a missing or unreadable one starts empty, since a lost stamp is retaken on the next request. */
    load(): Promise<void>;
    get(sessionId: string): PresetStamp;
    set(sessionId: string, preset: Pick<PresetContext, 'teamId' | 'id' | 'version'>): Promise<void>;
    clear(sessionId: string): Promise<void>;
    /** Writes are serialized and atomic, with the same 0600 file mode as the configuration cache. */
    private save;
}
/** The stamp file sits beside the configuration cache: `teamwork-cache.json` → `teamwork-cache.sessions.json`. */
export declare function presetStampPath(cachePath: string): string;
export declare function sameRevision(stamp: PresetStamp, current: PresetContext): boolean;
/**
 * The sandbox mode to set as a session takes `preset`: its own, when the session had no team preset or another one,
 * and nothing when it keeps the same preset (a resume, or a later version) or the member already chose a mode
 * (`modeChosen`), so a mode the member relaxed with `/permission` stays relaxed.
 */
export declare function startingSandbox(before: PresetStamp, preset: Pick<PresetContext, 'teamId' | 'id' | 'sandbox'>, chosen: boolean): "read-only" | undefined;
/**
 * Whether a session's log holds a sandbox mode the member chose: one in a session that has had a turn (a fork of one,
 * or one whose stamp was lost). A session with no turn yet holds only the host's default, which DSH Web writes from
 * its composer as it creates every session, so it is no choice to keep.
 */
export declare function modeChosen(events: readonly {
    type: string;
}[], lastTurn: number): boolean;
export declare function toolReport(preset: Pick<PresetContext, 'requiredTools' | 'optionalTools'>, lookup: (name: string) => 'available' | 'conditional' | 'missing' | 'unknown'): {
    state: "missing" | "unknown" | "available" | "conditional";
    name: string;
    required: boolean;
}[];
export declare function assertBlank(boundary: {
    openTurnStartSeq: unknown;
    lastTurn: number;
}): void;
export {};
//# sourceMappingURL=preset-session.d.ts.map