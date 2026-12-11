export function sessionAllowed(policy, id) {
    if (typeof id !== 'string')
        return false;
    const owner = policy.workspaces.find(w => w.sessionIds.includes(id));
    return !!owner && policy.allowed.has(owner.id);
}
export function creationWorkspace(policy, input) {
    if (!input || typeof input !== 'object')
        return undefined;
    const req = input;
    if (req.cwd !== undefined && req.workspaceId !== undefined)
        return undefined;
    const w = policy.workspaces.find(w => typeof req.workspaceId === 'string' ? w.id === req.workspaceId : typeof req.cwd === 'string' && w.path === req.cwd);
    return w && policy.allowed.has(w.id) ? w.id : undefined;
}
//# sourceMappingURL=remote-workspaces.js.map