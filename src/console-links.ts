/**
 * Where a member opens what an agent made or changed, in the web console. An agent gives the member these links; only
 * who may read the thing can open it. It imports nothing, so the CLI bundles it as the plugin does.
 */

export function teamUrl(server: string, teamId: string, page: 'home' | 'knowledge' | 'loops' | 'artifacts' = 'home') {
  return `${server}/teams/${encodeURIComponent(teamId)}/${page}`;
}

export function artifactUrl(server: string, teamId: string, artifactId: string) {
  return `${teamUrl(server, teamId, 'artifacts')}/${encodeURIComponent(artifactId)}`;
}

export function knowledgeSpaceUrl(server: string, teamId: string, spaceId: string) {
  return `${teamUrl(server, teamId, 'knowledge')}/spaces/${encodeURIComponent(spaceId)}`;
}

export function knowledgeDocumentUrl(server: string, teamId: string, documentId: string, version?: number) {
  return `${teamUrl(server, teamId, 'knowledge')}/${encodeURIComponent(documentId)}${version === undefined ? '' : `?version=${version}`}`;
}

/** A proposal, which its author and the space's editors read. */
export function knowledgeProposalUrl(server: string, teamId: string, proposalId: string) {
  return `${teamUrl(server, teamId, 'knowledge')}/proposals/${encodeURIComponent(proposalId)}`;
}
