import type { RemoteWorkspacePolicy } from './remote-workspaces.js';
export type RemoteWorkspaceChoice = {
    mode: 'team';
} | {
    mode: 'selected';
    workspaceIds: readonly string[];
} | {
    mode: 'all';
};
/** Team-owned workspace identities include disabled teams. A member's old default folder is never a grant. */
export declare function remoteWorkspacePolicy(workspaces: RemoteWorkspacePolicy['workspaces'], teams: readonly {
    enabled: boolean;
    workspaceId?: string;
    choice?: RemoteWorkspaceChoice;
}[]): RemoteWorkspacePolicy;
/** Native Web forwards the complete owner interface including access settings. Even all workspaces is not this grant. */
export declare function nativeWebAvailable(nativeWebEnabled: boolean, workspacePolicyEnforced: boolean): boolean;
//# sourceMappingURL=workspace-access.d.ts.map