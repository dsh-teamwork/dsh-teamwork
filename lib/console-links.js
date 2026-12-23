/**
 * Where a member opens what an agent made or changed, in the web console. An agent gives the member these links; only
 * who may read the thing can open it. It imports nothing, so the CLI bundles it as the plugin does.
 */
export function teamUrl(server, teamId, page = 'home') {
    return `${server}/teams/${encodeURIComponent(teamId)}/${page}`;
}
export function artifactUrl(server, teamId, artifactId) {
    return `${teamUrl(server, teamId, 'artifacts')}/${encodeURIComponent(artifactId)}`;
}
export function knowledgeSpaceUrl(server, teamId, spaceId) {
    return `${teamUrl(server, teamId, 'knowledge')}/spaces/${encodeURIComponent(spaceId)}`;
}
export function knowledgeDocumentUrl(server, teamId, documentId, version) {
    return `${teamUrl(server, teamId, 'knowledge')}/${encodeURIComponent(documentId)}${version === undefined ? '' : `?version=${version}`}`;
}
/** A proposal, which its author and the space's editors read. */
export function knowledgeProposalUrl(server, teamId, proposalId) {
    return `${teamUrl(server, teamId, 'knowledge')}/proposals/${encodeURIComponent(proposalId)}`;
}
//# sourceMappingURL=console-links.js.map