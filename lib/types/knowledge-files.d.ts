/**
 * A knowledge document's attachments, shown in the panel as the console shows them: an image in the text, a PDF or
 * any other file opened from its link. The platform serves them only with the member's token, which never reaches the
 * browser, so this DSH's web server serves them at `/teamwork-k/{key}/{name}`: from the knowledge copy when it holds
 * the file (src/knowledge-sync.ts), else from the platform as the member. The key names one document, holds for an
 * hour, and the newest 200 are kept; the platform's headers go with every file, so none runs anything here: every type
 * but a PDF under a sandbox, and only an image or a PDF shown rather than downloaded.
 */
export interface KnowledgeFileSource {
    allowed(teamId: string): boolean;
    /** Where the copy holds attachment `name` of document `documentId`, with its digest, or nothing. */
    local(teamId: string, documentId: string, name: string): {
        path: string;
        digest: string;
    } | undefined;
    /** The platform's answer for the attachment, fetched as the member. */
    fetch(teamId: string, documentId: string, name: string, init: {
        headers: Record<string, string>;
        signal: AbortSignal;
    }): Promise<Response>;
}
/** Where documents' attachments are served on this DSH's web server. */
export declare const FILES_PREFIX = "/teamwork-k";
export declare class KnowledgeFiles {
    private source;
    private now;
    private lifetime;
    private held;
    constructor(source: KnowledgeFileSource, now?: () => number);
    /** A key for a document's attachments; the platform says on each file whether the member reads it. */
    open(teamId: string, documentId: string): {
        path: string;
        expiresAt: string;
    };
    /** Forgets every key, as signing out does. */
    clear(): void;
    /** Answers `GET /teamwork-k/{key}/{name}`: the file, or a 404 that says nothing. */
    serve(request: Request): Promise<Response>;
    private fromCopy;
}
//# sourceMappingURL=knowledge-files.d.ts.map