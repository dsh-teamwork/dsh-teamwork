/** Shared by ordinary DSH tools, the team assistant and explicit Teamwork tasks. */
export const CITATION_GUIDE = 'In chat, cite same-team documents and pages by copying the returned citation verbatim after the relevant claim, alone on a line with blank lines around it. No bullets, punctuation, backticks, Markdown links or duplicate URLs. Use the version read or saved (knowledge:{documentId}@{version} or artifact:{artifactId}@{version}); prefer the matching section citation with #heading when available. Only for an explicitly live link use the same citation without @version. Never invent IDs, versions or anchors. If no citation is returned, use the exact returned URL. Pending proposals need their review URL and pending status.';
export function artifactCitation(id, version) {
    return version ? { citation: `artifact:${id}@${version}` } : {};
}
export function documentCitation(id, version, heading = '') {
    const slug = heading.trim().toLowerCase().replace(/\s+/g, '-');
    const anchor = /^[\p{L}\p{N}_-]+$/u.test(slug) ? '#' + slug : '';
    return { citation: `knowledge:${id}@${version}${anchor}` };
}
// Only offer unambiguous plain headings. Rich headings can still use the document citation.
export function documentReferences(id, version, text) {
    const sections = [];
    const seen = new Set();
    let fence = '';
    let front = /^---\r?\n/.test(text);
    for (const [index, line] of text.split(/\r?\n/).entries()) {
        if (front) {
            if (index && line === '---')
                front = false;
            continue;
        }
        if (fence) {
            if (line.trim().startsWith(fence) && /^(`+|~+)$/.test(line.trim()))
                fence = '';
            continue;
        }
        const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line);
        if (marker) {
            fence = marker[1];
            continue;
        }
        const title = /^ {0,3}#{1,6}[ \t]+(.+)/.exec(line)?.[1].replace(/[ \t]+#+\s*$/, '').trim();
        if (!title || title.length > 160)
            continue;
        const { citation } = documentCitation(id, version, title);
        if (!citation.includes('#') || seen.has(citation))
            continue;
        seen.add(citation);
        sections.push({ title, citation });
        if (sections.length === 64)
            break;
    }
    return { ...documentCitation(id, version), sections };
}
//# sourceMappingURL=citations.js.map