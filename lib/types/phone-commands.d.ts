import { z } from 'zod';
declare const names: readonly ["compact", "plan", "goal"];
type Name = typeof names[number];
export declare const commandCatalog: z.ZodObject<{
    sessionId: z.ZodString;
}, z.core.$strict>;
export declare const executeCommand: z.ZodObject<{
    sessionId: z.ZodString;
    ticket: z.ZodUUID;
    name: z.ZodEnum<{
        compact: "compact";
        plan: "plan";
        goal: "goal";
    }>;
    rawInput: z.ZodString;
}, z.core.$strict>;
type Request = z.infer<typeof executeCommand>;
type Outcome = {
    name: Name;
    kind: 'success' | 'error';
    noHistory?: true;
};
type AgentState = {
    status: string;
    inbox: {
        nextStep: readonly unknown[];
        nextTurn: readonly unknown[];
    };
};
interface Registry<A> {
    list(agent: A): readonly {
        name: string;
        definitionId?: string;
    }[];
    execute(agent: A, line: string, attachments: readonly never[], signal: AbortSignal): Promise<{
        result: {
            kind: 'success' | 'error';
            text?: string;
        };
    } | undefined>;
}
/** Keep only a bounded set of server-issued single-use tickets, never command
 * arguments or native output (which can include objectives or host failures).
 * Unknown tickets, including after restart or eviction, NEVER start work. */
export declare function phoneCommands<A extends AgentState>(registry: () => Registry<A> | undefined, lookup: (id: string) => A | undefined): {
    catalog: (pairing: string, id: string) => {
        version: 1;
        commands: ("compact" | "plan" | "goal")[];
        ticket: `${string}-${string}-${string}-${string}-${string}`;
    };
    execute: (pairing: string, request: Request, check: () => Promise<void>, admitted: () => boolean, signal?: AbortSignal) => Promise<Outcome>;
};
export {};
//# sourceMappingURL=phone-commands.d.ts.map