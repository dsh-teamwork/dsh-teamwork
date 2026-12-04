/**
 * A team's icon (docs/adr/0086-a-team-has-an-icon.md): the team's initials in
 * paper over an abstract background, or a picture its admin uploaded. The
 * backgrounds are drawn here, once, for every client: a plate in the brand's
 * corner and two or three soft shapes in one accent, kept to the edges so the
 * letters in the middle stay legible. A client clips them to the plate.
 *
 * `teams.icon` holds `tw:{id}` for a background the admin chose, an uploaded
 * picture's address (`/api/avatars/{id}`), or nothing, when the background is
 * picked from the team's id so that every team still looks like itself. The
 * ids are the stored contract: a background may be redrawn freely, but an id
 * once published is never renamed or reused. One this client does not know is
 * treated as none.
 *
 * The DSH plugin's panel draws these too. It cannot import this package, so it
 * keeps a byte-for-byte copy (`src/web/team-icons.ts` in its repository), and
 * the end-to-end suite fails when the two differ (`server/e2e/avatars_test.go`):
 * change this file, then copy it there.
 */
/** One shape of a background, in its accent or in paper, at its opacity. */
export interface TeamIconShape {
    d: string;
    tone: 'accent' | 'paper';
    opacity: number;
}
export interface TeamIconArt {
    id: string;
    plate: string;
    accent: string;
    shapes: readonly TeamIconShape[];
}
/** The square a background is drawn on, its corner, and the paper its letters are set in. */
export declare const TEAM_ICON_STYLE: {
    readonly size: 32;
    readonly radius: 7;
    readonly paper: "#F8F5EF";
};
/** The prefix `teams.icon` names a background with, as against an uploaded picture's address. */
export declare const TEAM_ICON_ART = "tw:";
export declare const TEAM_ICONS: readonly TeamIconArt[];
/** The id `tw:{id}` may name, as the server accepts it. */
export declare const TEAM_ICON_ID: RegExp;
/** Up to two letters for a team: the first of its first two words ("Acme Infra" → "AI"), or its first character. */
export declare function teamInitials(name: string): string;
/** What a team's icon is drawn from: an uploaded picture, or a background with the team's initials. */
export type TeamIconFace = {
    kind: 'image';
    src: string;
} | {
    kind: 'art';
    art: TeamIconArt;
    letters: string;
};
/**
 * The face of a team's icon: its picture, its chosen background, or else a
 * background picked from its id, the same on every client.
 */
export declare function teamIcon(icon: string | null | undefined, team: {
    id: string;
    name: string;
}): TeamIconFace;
/** The background a team that chose none shows, picked from its id. */
export declare function pickTeamIcon(seed: string): TeamIconArt;
