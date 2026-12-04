/**
 * A person's avatar when they have no picture: their initial in paper over
 * an abstract head in profile, on one of the team icons' plates
 * (team-icons.ts). The head is drawn faintly, in paper with its hair in the
 * plate's accent, so the letter on top stays the thing that is read. Short
 * hair, a bun or long hair, facing either way, on twelve plates: seventy-two
 * faces. A person gets the one their account id picks, so they look the same
 * on every client and in every team, unless they chose another: then
 * `users.image` holds `pf:` and that face (`personFaceId`, ADR 0089). A client
 * clips the square to a circle.
 *
 * The DSH plugin's panel draws these too. It cannot import this package, so it
 * keeps a byte-for-byte copy (`src/web/person-avatars.ts` in its repository),
 * and the end-to-end suite fails when the two differ
 * (`server/e2e/avatars_test.go`): change this file, then copy it there.
 */
export interface PersonAvatarArt {
    plate: string;
    accent: string;
    /** The hair, in the accent. */
    hair: string;
    /** The head and shoulders, in paper. */
    face: string;
    /** The transform that places the profile on the 32-unit square, facing the way it picked. */
    transform: string;
}
/** The square a face is drawn on, the paper of its letter and head, and how faint the head is. */
export declare const PERSON_AVATAR_STYLE: {
    readonly size: 32;
    readonly paper: "#F8F5EF";
    readonly faceOpacity: 0.2;
    readonly hairOpacity: 0.5;
};
declare const HAIRS: {
    readonly short: "M7.4 14.2C7.3 8.3 12.2 4.1 18.4 4.2C22.9 4.3 25.6 6.6 26.4 9.8C23.2 8.6 19.8 9.4 17.8 11.8C16.4 13.4 15.9 15.6 16.3 17.6L14.8 17.9C13.9 16.4 12.4 15.9 11.2 16.6C10.2 17.2 9.9 18.4 10.2 19.6L9 20.4C7.9 18.6 7.4 16.5 7.4 14.2Z";
    readonly bun: string;
    readonly long: "M4.2 33C3.6 26.6 3.8 18.6 6 12.6C8.2 6.8 13 3.8 18.6 4C22.6 4.2 25.3 6.4 26.2 9.6C22.4 8.8 18.8 10 16.8 12.6C14.6 15.6 14 20.2 14.4 25C14.7 28.2 15.6 30.8 17 33Z";
};
/** Slightly larger than the square and shifted, so the head frames the letter rather than sitting under it. */
declare const FACING: {
    readonly right: "matrix(1.15 0 0 1.15 -5.5 -1.5)";
    readonly left: "matrix(-1.15 0 0 1.15 37.5 -1.5)";
};
/** One of the faces: a team icon plate's id, the hair and the way it faces. */
export interface PersonFace {
    plate: string;
    hair: keyof typeof HAIRS;
    facing: keyof typeof FACING;
}
/** The prefix `users.image` names a chosen face with, as against a picture's address. */
export declare const PERSON_FACE = "pf:";
/** How many faces there are to pick from. */
export declare const PERSON_AVATAR_COUNT: number;
/** The face a person who chose none gets, picked from their account id. */
export declare function pickPersonFace(seed: string): PersonFace;
/** How `users.image` names a face the person chose: `pf:{plate}.{hair}.{facing}`. */
export declare function personFaceId(face: PersonFace): string;
/** The face `users.image` names, or null for a picture, nothing, or a face this client does not know. */
export declare function personFaceOf(image: string | null | undefined): PersonFace | null;
/** Another face than `current`, at random: what "shuffle" offers. */
export declare function shufflePersonFace(current: PersonFace, random?: () => number): PersonFace;
/** What draws a face. */
export declare function personFaceArt(face: PersonFace): PersonAvatarArt;
/** What a person's avatar is drawn from: their picture, or their chosen face, or the one their id picks. */
export type PersonAvatarFace = {
    kind: 'image';
    src: string;
} | {
    kind: 'art';
    face: PersonFace;
    art: PersonAvatarArt;
};
/** The avatar of a person whose `users.image` is `image`; `seed` (their account id) picks the face when they chose none. */
export declare function personAvatar(image: string | null | undefined, seed: string): PersonAvatarFace;
/** The letter a person's avatar shows: the first of their name, else of their email, upper-cased. */
export declare function personInitial(name?: string | null, email?: string | null): string;
export {};
