/**
 * How a team's loops read as text (docs/tech/loops.md in the platform repository): the answers the server gives for a
 * loop, a list and a draft, and the words an agent reads them in. `teamwork_loop` and the Teamwork CLI share them.
 */
export declare const loopBoxes: readonly ["waiting", "mine", "done", "archived"];
export type Person = {
    id: string;
    name: string | null;
    handle: string;
};
export type Subject = {
    type: 'document' | 'artifact';
    id: string;
    version?: number;
    quote?: string;
    anchor?: string;
};
export type Summary = {
    subject?: Subject | null;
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
export type Detail = Summary & {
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
export type Draft = {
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
export declare const who: (p: Person) => string;
/** Where a member opens a loop in the console. */
export declare function loopUrl(server: string, teamId: string, loopId: string): string;
/** Where a member reads and sends a draft in the console. */
export declare function loopDraftUrl(server: string, teamId: string, draftId: string): string;
/** What a draft is: a reply to a loop, or a new loop and whom it asks. */
export declare function draftWhat(d: Draft): string;
/** What the agent is told once a draft is kept: that nothing was sent, and where the member sends it. */
export declare function loopDraftText(d: Draft, url: string): string;
/** A list as the agent reads it: one line a loop, with what the member is in it and what it waits for. */
export declare function loopListText(loops: (Summary & {
    url?: string;
})[], box: string): string;
/** A loop as the agent reads it: who is in it, and every step in order with its full text. */
export declare function loopText(l: Detail, url: string): string;
export declare function unreadableText(list: Draft['unreadable'] | null): string;
//# sourceMappingURL=loop-text.d.ts.map