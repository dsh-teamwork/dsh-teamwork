import { z } from 'zod';
import type { SessionId } from '@deepseek-ai/dsh-session';
import type { MessageAttachment } from './phone-files.js';
export declare const wireAttachment: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"file">;
    attachmentId: z.ZodString;
    name: z.ZodOptional<z.ZodString>;
    bytes: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"image">;
    attachmentId: z.ZodString;
    name: z.ZodOptional<z.ZodString>;
    bytes: z.ZodNumber;
    mediaType: z.ZodEnum<{
        "image/png": "image/png";
        "image/jpeg": "image/jpeg";
        "image/webp": "image/webp";
        "image/gif": "image/gif";
    }>;
    width: z.ZodOptional<z.ZodNumber>;
    height: z.ZodOptional<z.ZodNumber>;
    originalDimensions: z.ZodOptional<z.ZodOptional<z.ZodObject<{
        width: z.ZodNumber;
        height: z.ZodNumber;
    }, z.core.$strip>>>;
}, z.core.$strict>], "kind">;
export type AttachmentClaim = z.infer<typeof wireAttachment>;
export interface AttachmentHistory {
    observeSession(id: SessionId, options: {
        projectionMode: 'none';
    }): Promise<{
        readonly header: {
            readonly id: string;
        };
        readonly events: readonly {
            type: string;
            data: unknown;
        }[];
        [Symbol.dispose](): void;
    }>;
}
/** A read lease covers one immutable cut, including on-disk sessions without a running agent. */
export declare function resolveSessionAttachment(history: AttachmentHistory | undefined, sessionId: string, claimed: AttachmentClaim): Promise<MessageAttachment | undefined>;
//# sourceMappingURL=session-attachment.d.ts.map