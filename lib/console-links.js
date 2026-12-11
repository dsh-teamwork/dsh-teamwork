/**
 * Where a member opens what an agent made or changed, in the web console. An agent gives the member these links; only
 * who may read the thing can open it. It imports nothing, so the CLI bundles it as the plugin does.
 */
export function artifactUrl(server, teamId, artifactId) {
    return `${server}/teams/${encodeURIComponent(teamId)}/artifacts/${encodeURIComponent(artifactId)}`;
}
export function knowledgeDocumentUrl(server, teamId, documentId) {
    return `${server}/teams/${encodeURIComponent(teamId)}/knowledge/${encodeURIComponent(documentId)}`;
}
/** A proposal, which its author and the space's editors read. */
export function knowledgeProposalUrl(server, teamId, proposalId) {
    return `${server}/teams/${encodeURIComponent(teamId)}/knowledge/proposals/${encodeURIComponent(proposalId)}`;
}
//# sourceMappingURL=console-links.js.map