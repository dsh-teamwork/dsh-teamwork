/** A local snapshot, never supplied by a remote caller. Ownership is taken from the host registry. */
export interface RemoteWorkspacePolicy {
  allowed: ReadonlySet<string>;
  workspaces: readonly { id: string; path?: string; sessionIds: readonly string[] }[];
}
export function sessionAllowed(policy: RemoteWorkspacePolicy, id: unknown) {
  if (typeof id !== 'string') return false;
  const owner = policy.workspaces.find(w => w.sessionIds.includes(id));
  return !!owner && policy.allowed.has(owner.id);
}
export function creationWorkspace(policy: RemoteWorkspacePolicy, input: unknown) {
  if (!input || typeof input !== 'object') return undefined;
  const req = input as Record<string, unknown>;
  if (req.cwd !== undefined && req.workspaceId !== undefined) return undefined;
  const w = policy.workspaces.find(w => typeof req.workspaceId === 'string' ? w.id === req.workspaceId : typeof req.cwd === 'string' && w.path === req.cwd);
  return w && policy.allowed.has(w.id) ? w.id : undefined;
}
