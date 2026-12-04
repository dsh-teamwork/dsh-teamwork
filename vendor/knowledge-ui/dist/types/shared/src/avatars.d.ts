/**
 * The preset avatars: one vector library the web console, the phone app and
 * the DSH plugin's panel all draw, so a preset looks the same wherever a
 * member meets it. The plugin cannot import this package, so it keeps a
 * byte-for-byte copy (`src/web/avatars.ts` in its repository), and the
 * end-to-end suite fails when the two differ (`server/e2e/avatars_test.go`):
 * change this file, then copy it there.
 *
 * An avatar is an abstract emblem of a role, not a pictogram of a tool or a
 * drawing of a person: two or three flat shapes (circles, arcs, rounded bars)
 * composed to suggest what the role does (a balance for legal, a stack of
 * coins for finance), in paper and one accent on the role's own plate
 * (docs/design.md, "Preset avatars").
 *
 * Each is drawn on a 32-unit square: the plate is the whole square with the
 * logo's corner, then each layer in order, filled and/or stroked in one of
 * three tones — paper, the avatar's plate (a cut-out) or its accent — with
 * round caps and joins. Shapes stay clear of the plate's rounded corners, so
 * no client needs a clip. Nothing here knows the DOM or React Native.
 *
 * A preset stores the avatar's id (`PresetData.avatar`). The id is the stored
 * contract: an avatar may be redrawn freely, but an id once published is never
 * renamed or reused. The console's editor always stores one; a preset with
 * none (written before avatars, imported from a file, or a DSH's own) or with
 * one this client does not know gets one picked from its name, the one thing
 * every surface shows of it, so every client draws the same.
 */
export type PresetAvatarTone = 'figure' | 'plate' | 'accent';
export interface PresetAvatarLayer {
    d: string;
    fill?: PresetAvatarTone;
    stroke?: PresetAvatarTone;
    /** Stroke width in units of the 32-unit square; 1 when omitted. */
    width?: number;
}
export interface PresetAvatar {
    id: string;
    plate: string;
    accent: string;
    layers: readonly PresetAvatarLayer[];
}
/** The square every avatar is drawn on, and the paper its shapes are drawn in. */
export declare const PRESET_AVATAR_STYLE: {
    readonly size: 32;
    /** The logo's corner: 22 % of the side. */
    readonly radius: 7;
    /** Paper: the mark's fluke (docs/design.md, "Brand colours"). */
    readonly figure: "#F8F5EF";
};
/** The colour a layer's tone is painted in, for this avatar. */
export declare function presetAvatarColor(avatar: PresetAvatar, tone: PresetAvatarTone): string;
export declare const PRESET_AVATARS: readonly PresetAvatar[];
/** The id a preset stores: lowercase letters, digits and hyphens, as the server accepts it. */
export declare const PRESET_AVATAR_ID: RegExp;
/**
 * The avatar a preset shows: the one it chose when this client knows it,
 * otherwise one picked from `seed` (the preset's name), the same on every client.
 */
export declare function presetAvatar(chosen: string | null | undefined, seed: string): PresetAvatar;
