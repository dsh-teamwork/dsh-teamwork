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
    dueAt: z.ZodOptional<z.ZodString>;
    draftId: z.ZodOptional<z.ZodString>;
    teamId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"reply">;
    loopId: z.ZodString;
    body: z.ZodString;
    refs: z.ZodOptional<z.ZodArray<z.ZodString>>;
    draftId: z.ZodOptional<z.ZodString>;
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
    dueAt: string | null;
    brief: string | null;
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
type Draft = {
    id: string;
    loop: Summary | null;
    title: string;
    to: Person[];
    everyone: boolean;
    unreadable: {
        ref: string;
        people: Person[];
    }[];
};
/** Where a member opens a loop in the console. */
export declare function loopUrl(server: string, teamId: string, loopId: string): string;
/** Where a member reads and sends a draft in the console. */
export declare function loopDraftUrl(server: string, teamId: string, draftId: string): string;
/** What the agent is told once a draft is kept: that nothing was sent, and where the member sends it. */
export declare function loopDraftText(d: Draft, url: string): string;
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