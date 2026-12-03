/**
 * What the panel is given for a team's icon (platform ADR 0086). The server stores `tw:{id}` for one of the shared
 * backgrounds, or the path of a picture its admin uploaded (`/api/avatars/{id}`, served to anyone holding the id).
 * The panel draws the first itself and loads the second from this server, so a path becomes this server's full
 * address; anything else is dropped, and the panel draws the background the team's id picks, as the web console does
 * for a team with no icon. The panel never loads an address the server did not make.
 */
export declare function teamIconAddress(icon: string | null | undefined, endpoint: string): string | null;
/**
 * An account's picture as the panel loads it (platform ADR 0085, 0087). The server keeps an uploaded picture, and now
 * Google's, in its own avatar storage and names it by path, which becomes this server's full address. An account made
 * earlier may still hold Google's `https` address until its owner next signs in with Google; the panel shows that too,
 * as the web console does, and loads it without a referrer. A drawn face the person chose, `pf:` and its name
 * (platform ADR 0089), is kept as it is for `PersonAvatar` to draw. Anything else is dropped, and the panel draws the
 * face the account's id picks.
 */
export declare function accountImage(image: string | null | undefined, endpoint: string): string | null;
//# sourceMappingURL=team-icon.d.ts.map