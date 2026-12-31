/** Shared by ordinary DSH tools, the team assistant and explicit Teamwork tasks. */
export declare const CITATION_GUIDE = "In chat, cite same-team documents and pages by copying the returned citation verbatim after the relevant claim, alone on a line with blank lines around it. No bullets, punctuation, backticks, Markdown links or duplicate URLs. Use the version read or saved (knowledge:{documentId}@{version} or artifact:{artifactId}@{version}); prefer the matching section citation with #heading when available. Only for an explicitly live link use the same citation without @version. Never invent IDs, versions or anchors. If no citation is returned, use the exact returned URL. Pending proposals need their review URL and pending status.";
export declare function artifactCitation(id: string, version?: number): {
    citation: string;
} | {
    citation?: undefined;
};
export declare function documentCitation(id: string, version: number, heading?: string): {
    citation: string;
};
export declare function documentReferences(id: string, version: number, text: string): {
    sections: {
        title: string;
        citation: string;
    }[];
    citation: string;
};
//# sourceMappingURL=citations.d.ts.map