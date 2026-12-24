/**
 * `teamwork_loop`: the agent's part in a team's loops, requests that need someone's answer (docs/tech/loops.md and ADR
 * 0094 in the platform repository). It lists the member's loops, reads one, and keeps a draft of a loop to open or of
 * a reply. A draft reaches nobody: the member reads it in the Teamwork panel or the console, changes what they like,
 * and sends it or throws it away, and the server refuses every step from an agent (`loop_needs_person`). So drafting
 * needs no approval, and the panel shows a new draft at once. A draft records the agent, its computer and its
 * session, which the loop keeps once it is sent (platform ADR 0090).
 */
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import { z } from 'zod';
import type { TeamworkClient } from './client.js';
declare const input: z.ZodDiscriminatedUnion<[z.ZodObject<{
    action: z.ZodLiteral<"list">;
    subject: z.ZodOptional<z.ZodString>;
    box: z.ZodOptional<z.ZodEnum<{
        mine: "mine";
        archived: "archived";
        done: "done";
        waiting: "waiting";
    }>>;
    teamId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"read">;
    loopId: z.ZodString;
    teamId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"draft_request">;
    kind: z.ZodEnum<{
        ask: "ask";
        do: "do";
        review: "review";
        handoff: "handoff";
    }>;
    title: z.ZodString;
    body: z.ZodString;
    to: z.ZodOptional<z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>>;
    everyone: z.ZodOptional<z.ZodBoolean>;
    subject: z.ZodOptional<z.ZodString>;
    refs: z.ZodOptional<z.ZodArray<z.ZodString>>;
    dueAt: z.ZodOptional<z.ZodString>;
    version: z.ZodOptional<z.ZodNumber>;
    quote: z.ZodOptional<z.ZodString>;
    anchor: z.ZodOptional<z.ZodString>;
    draftId: z.ZodOptional<z.ZodString>;
    teamId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"draft_reply">;
    loopId: z.ZodString;
    body: z.ZodString;
    refs: z.ZodOptional<z.ZodArray<z.ZodString>>;
    draftId: z.ZodOptional<z.ZodString>;
    teamId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>], "action">;
export type LoopInput = z.infer<typeof input>;
export interface LoopToolOptions {
    client: TeamworkClient;
    team: (agent: Agent) => string | undefined;
}
export declare function registerLoopTool(ctx: Context, options: LoopToolOptions): void;
export {};
//# sourceMappingURL=loop-tool.d.ts.map