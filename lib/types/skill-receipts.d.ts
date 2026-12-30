import { z } from 'zod';
/** Hash the complete, canonical operation, including target, base version and any attachment digests. */
export declare function skillPayloadHash(payload: string | Uint8Array): string;
declare const keySchema: z.ZodObject<{
    accountId: z.ZodString;
    teamId: z.ZodString;
    sessionId: z.ZodString;
    requestId: z.ZodString;
    stepId: z.ZodString;
    payloadHash: z.ZodString;
}, z.core.$strict>;
export type SkillReceiptKey = z.infer<typeof keySchema>;
declare const reference: z.ZodObject<{
    kind: z.ZodEnum<{
        admin: "admin";
        document: "document";
        artifact: "artifact";
        folder: "folder";
        proposal: "proposal";
        loopDraft: "loopDraft";
    }>;
    id: z.ZodString;
    version: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type SkillResourceRef = z.infer<typeof reference>;
export type SkillReceipt = {
    state: 'unknown';
} | {
    state: 'succeeded';
    ref: SkillResourceRef;
};
/**
 * Host-local at-most-once gate. Use a private persistent directory outside the workspace, scoped to one
 * server/profile. Authorize the current user before both calls. Only the process winning mkdir may dispatch;
 * a crash, timeout or missing acknowledgement never releases its claim. No TTL or automatic replay: this
 * cannot prove whether the remote server committed. Only server-side receipts could resolve that ambiguity.
 */
export declare class SkillReceipts {
    private readonly root;
    constructor(directory: string);
    status(key: SkillReceiptKey): Promise<SkillReceipt | undefined>;
    run(key: SkillReceiptKey, write: () => Promise<SkillResourceRef>): Promise<SkillReceipt>;
}
export {};
//# sourceMappingURL=skill-receipts.d.ts.map