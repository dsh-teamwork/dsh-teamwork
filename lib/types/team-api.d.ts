/**
 * What the panel may ask of the platform as the member themself, and how it shows an artifact here.
 *
 * The panel's `team-api` route forwards a request to the platform with the token this host holds, which never reaches
 * the browser. Only the knowledge, artifact, loop and read-only team-configuration routes the console's own screens call,
 * and what waits on the member with their seen marks, pass (`teamApiAllowed`), each by its method; anything else, and
 * the artifact view address, is refused before it leaves this computer.
 *
 * An artifact is shown in a sandboxed frame from the plugin on desktop or DSH on the web: the
 * platform admits only the console as a frame's parent. `ArtifactViews` mints the platform's view address for a
 * version, keeps it under a random key, and serves its files at `/teamwork-a/{key}/{path}` with the platform's own
 * sandbox, so a page that is served here runs in an opaque origin and cannot reach DSH. The key is the capability: it
 * holds for an hour, and the newest 200 are kept.
 */
import type { TeamworkClient } from './client.js';
import type { PanelOps } from './panel.js';
export type TeamApiMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
/** Whether the panel may send `method` to `path` (relative to `/api/`, without its query). */
export declare function teamApiAllowed(method: string, path: string): method is TeamApiMethod;
/**
 * The team an admitted path acts in, whose membership the host checks before it is sent; null for the one path that
 * reads every team of the member at once (`attention`), which needs only their sign-in.
 */
export declare function teamApiTeam(path: string): string | null;
/** The member-wide response must expose only enabled teams, never unscoped totals. */
export declare function visibleAttention(body: unknown, allowed: (teamId: string) => boolean): {
    teams: any[];
};
/** Shared host boundary for the panel's JSON requests and paginated artifact list. */
export declare function panelTeamRequests(client: TeamworkClient, teamEnabled: (id: string) => boolean): Pick<PanelOps, 'artifacts' | 'teamApi'>;
/** A version's view address, as `POST …/versions/{n}/view` answers it. */
export interface ArtifactViewAddress {
    url: string;
    expiresAt: string;
}
export interface ArtifactViewSource {
    allowed(teamId: string): boolean;
    /** Mints the platform's view address of a version, as the member. */
    mint(teamId: string, artifactId: string, version: number): Promise<ArtifactViewAddress>;
    /** Fetches a file of a view address (its URL with the file's path). */
    fetch(url: string, init: {
        headers: Record<string, string>;
        signal: AbortSignal;
    }): Promise<Response>;
}
/** Where served views live on this DSH's web server. */
export declare const VIEW_PREFIX = "/teamwork-a";
export declare class ArtifactViews {
    private source;
    private now;
    private lifetime;
    private held;
    constructor(source: ArtifactViewSource, now?: () => number);
    /** A key for a version, which the member may read: the platform says so as it mints the address. */
    open(teamId: string, artifactId: string, version: number, parent?: string): Promise<{
        path: string;
        expiresAt: string;
    }>;
    /** Forgets every key, as signing out does. */
    clear(): void;
    private forget;
    /** Answers `GET /teamwork-a/{key}/{path}`: the file through the platform, with its sandbox, or a 404 that says nothing. */
    serve(request: Request, desktopOrigin?: string): Promise<Response>;
}
export declare function desktopPreview(views: ArtifactViews): {
    origin(parent?: string): Promise<string> | undefined;
    close(): void;
};
//# sourceMappingURL=team-api.d.ts.map