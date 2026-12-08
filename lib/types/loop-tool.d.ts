/**
 * `teamwork_loop`: the agent's part in a team's loops, requests that need someone's answer (docs/tech/loops.md and ADR
 * 0093 in the platform repository). It lists the member's loops, reads one, opens one and replies in one; every other
 * step (claiming, forwarding, declining, following up, closing) is the member's own, in the panel or the console, and
 * the server refuses it from an agent (`loop_needs_person`). Opening and replying reach other people, so each waits
 * for the member to approve the full text in DSH whatever any other policy allows (`loopNeedsApproval`); a refusal
 * stands. Each is recorded as the member's agent's, from which computer and session (platform ADR 0090).
 */
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import { z } from 'zod';
import type { TeamworkClient } from './client.js';
import type { PresetContext } from './preset-context.js';
declare const input: z.ZodDiscriminatedUnion<[z.ZodObject<{
    action: z.ZodLiteral<"list">;
    box: z.ZodDefault<z.ZodEnum<{
        mine: "mine";
        all: "all";
        done: "done";
        waiting: "waiting";
    }>>;
    teamId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"read">;
    loopId: z.ZodString;
    teamId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"open">;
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
    teamId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"reply">;
    loopId: z.ZodString;
    body: z.ZodString;
    refs: z.ZodOptional<z.ZodArray<z.ZodString>>;
    teamId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>], "action">;
export type LoopInput = z.infer<typeof input>;
type Person = {
    id: string;
    name: string | null;
    handle: string;
};
type Summary = {
    id: string;
    kind: string;
    title: string;
    audience: string;
    state: string;
    owner: Person;
    role: string | null;
    myState: string | null;
    progress: {
        replied: number;
        total: number;
    };
    updatedAt: string;
};
type Detail = Summary & {
    participants: {
        person: Person;
        role: string;
        state: string;
    }[];
    events: {
        type: string;
        by: Person;
        body: string;
        to: Person | null;
        refs: string[];
        actor: string;
        createdAt: string;
    }[];
    unreadable: {
        ref: string;
        people: Person[];
    }[] | null;
};
/** Whether a call waits for the member's approval: opening a loop and replying in one, each of which others read. */
export declare function loopNeedsApproval(raw: unknown): Extract<LoopInput, {
    action: 'open' | 'reply';
}> | null;
/** The words of the approval DSH shows the member, in English and Chinese, with the full text that would be sent. */
export declare function loopApprovalText(ask: NonNullable<ReturnType<typeof loopNeedsApproval>>, title: string): {
    en: string;
    'zh-CN': string;
};
/** Where a member opens a loop in the console. */
export declare function loopUrl(server: string, teamId: string, loopId: string): string;
/** A list as the agent reads it: one line a loop, with what the member is in it and what it waits for. */
export declare function loopListText(loops: Summary[], box: string): string;
/** A loop as the agent reads it: who is in it, and every step in order with its full text. */
export declare function loopText(l: Detail, url: string): string;
export interface LoopToolOptions {
    client: TeamworkClient;
    preset: (agent: Agent) => PresetContext | undefined;
}
export declare function registerLoopTool(ctx: Context, options: LoopToolOptions): void;
export {};
//# sourceMappingURL=loop-tool.d.ts.map