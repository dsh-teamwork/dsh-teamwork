import type { Snapshot } from './client.js';
import type { PanelAccess, PanelAccessChange } from './panel.js';
type Workspace = {
    id: string;
    path: string;
    title: string;
    sessionIds: readonly string[];
};
/** Persistent grants are namespaced by the verified principal, not by a display name or a login token. */
export declare class LocalAccess {
    readonly cachePath: string;
    private confirmed;
    private managed;
    private signals;
    private owners;
    private data;
    private damaged;
    private views;
    constructor(cachePath: string);
    private get path();
    load(): Promise<void>;
    private persist;
    bind(snapshot: Snapshot, server: string, account: string, onlineComputer?: boolean): void;
    private key;
    signal(s: Snapshot, id: string): AbortSignal;
    invalidate(s: Snapshot): void;
    private enabled;
    private choice;
    filter(s: Snapshot): Snapshot;
    workspacePath(s: Snapshot | undefined, id: string): string | undefined;
    prepareWorkspace(s: Snapshot | undefined, id: string, registered: readonly {
        path: string;
        title?: string;
    }[]): {
        path: string | undefined;
        title: string | null;
        remember: (title: string | null) => void;
    } | undefined;
    /** An unowned or legacy managed directory must never become an extra grant. */
    private extras;
    private rows;
    isPersonalTeamOwner(s: Snapshot | undefined): boolean;
    private fingerprint;
    workspaceConsent(s: Snapshot | undefined, id: string, w: Workspace): {
        proof: string;
        granted: boolean;
    } | undefined;
    clearWorkspaceConsent(s: Snapshot, id: string): void;
    policy(snapshot: Snapshot | undefined, workspaces: readonly Workspace[], owned?: Readonly<Record<string, string>>): {
        allowed: ReadonlySet<string>;
        workspaces: readonly Workspace[];
    } | undefined;
    private relocated;
    read(s: Snapshot | undefined, ws: readonly Workspace[], owned?: Readonly<Record<string, string>>): PanelAccess;
    set(s: Snapshot | undefined, ws: readonly Workspace[], change: PanelAccessChange, owned?: Readonly<Record<string, string>>): Promise<void | {
        from: string;
        to: string;
    }>;
}
export {};
//# sourceMappingURL=local-access.d.ts.map