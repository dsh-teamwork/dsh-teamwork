/**
 * Where a member opens what an agent made or changed, in the web console. An agent gives the member these links; only
 * who may read the thing can open it. It imports nothing, so the CLI bundles it as the plugin does.
 */
export declare function artifactUrl(server: string, teamId: string, artifactId: string): string;
export declare function knowledgeDocumentUrl(server: string, teamId: string, documentId: string): string;
/** A proposal, which its author and the space's editors read. */
export declare function knowledgeProposalUrl(server: string, teamId: string, proposalId: string): string;
//# sourceMappingURL=console-links.d.ts.map