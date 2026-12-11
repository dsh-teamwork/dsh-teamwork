/** Team-owned workspace identities include disabled teams. A member's old default folder is never a grant. */
export function remoteWorkspacePolicy(workspaces, teams) {
    const enabled = teams.filter(t => t.enabled), allowed = new Set();
    for (const w of workspaces) {
        const owners = teams.filter(t => t.workspaceId === w.id);
        if (owners.length ? owners.every(t => t.enabled) : enabled.some(t => t.choice?.mode === 'all' || (t.choice?.mode === 'selected' && t.choice.workspaceIds.includes(w.id))))
            allowed.add(w.id);
    }
    return { allowed, workspaces };
}
/** Native Web forwards the complete owner interface including access settings. Even all workspaces is not this grant. */
export function nativeWebAvailable(nativeWebEnabled, workspacePolicyEnforced) {
    return nativeWebEnabled && !workspacePolicyEnforced;
}
//# sourceMappingURL=workspace-access.js.map