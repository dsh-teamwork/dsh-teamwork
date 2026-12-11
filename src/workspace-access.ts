import type { RemoteWorkspacePolicy } from './remote-workspaces.js';

export type RemoteWorkspaceChoice = { mode: 'team' } | { mode: 'selected'; workspaceIds: readonly string[] } | { mode: 'all' };
/** Team-owned workspace identities include disabled teams. A member's old default folder is never a grant. */
export function remoteWorkspacePolicy(workspaces: RemoteWorkspacePolicy['workspaces'], teams: readonly { enabled: boolean; workspaceId?: string }[], choice: RemoteWorkspaceChoice = { mode: 'team' }): RemoteWorkspacePolicy {
  const allowed = new Set<string>();
  for (const w of workspaces) {
    const owners = teams.filter(t => t.workspaceId === w.id);
    if (owners.length ? owners.every(t => t.enabled) : choice.mode === 'all' || (choice.mode === 'selected' && choice.workspaceIds.includes(w.id))) allowed.add(w.id);
  }
  return { allowed, workspaces };
}
/** Native Web forwards the complete owner interface including access settings. Even all workspaces is not this grant. */
export function nativeWebAvailable(nativeWebEnabled: boolean, workspacePolicyEnforced: boolean): boolean {
  return nativeWebEnabled && !workspacePolicyEnforced;
}
