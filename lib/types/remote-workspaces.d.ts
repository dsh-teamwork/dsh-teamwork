/** A local snapshot, never supplied by a remote caller. Ownership is taken from the host registry. */
export interface RemoteWorkspacePolicy {
    allowed: ReadonlySet<string>;
    workspaces: readonly {
        id: string;
        path?: string;
        sessionIds: readonly string[];
    }[];
}
export declare function sessionAllowed(policy: RemoteWorkspacePolicy, id: unknown): boolean;
export declare function creationWorkspace(policy: RemoteWorkspacePolicy, input: unknown): string | undefined;
//# sourceMappingURL=remote-workspaces.d.ts.map