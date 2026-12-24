import { z } from 'zod';
export declare const folderNameField: {
    readonly type: "string";
    readonly minLength: 1;
    readonly maxLength: 80;
};
export declare const folderName: z.ZodString;
/** Include citation and review metadata in the tool result, preserving the document's own front matter. */
export declare function withFrontMatter(documentId: string, version: number, text: string, reviewBy?: string): string;
/** Remove only the metadata added by read; the caller checks the identity and version before proposing. */
export declare function stripFrontMatter(text: string): {
    text: string;
    documentId?: string;
    version?: number;
};
export declare function knowledgeEvidence(text: string): string;
//# sourceMappingURL=knowledge-text.d.ts.map