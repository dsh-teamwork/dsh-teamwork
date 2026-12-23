import { z } from 'zod/v4';
declare const taskSchema: z.ZodObject<{
    task: z.ZodString;
    outcome: z.ZodString;
    failureCode: z.ZodNullable<z.ZodString>;
    turn: z.ZodNumber;
}, z.core.$strip>;
export type TaskState = z.infer<typeof taskSchema>;
declare module '@deepseek-ai/dsh-session-projection/types' {
    interface SessionProjectionMap {
        teamworkTask: TaskState;
        teamworkStep: StepState;
    }
}
export declare const taskProjection: {
    key: "teamworkTask";
    stateSchema: z.ZodObject<{
        task: z.ZodString;
        outcome: z.ZodString;
        failureCode: z.ZodNullable<z.ZodString>;
        turn: z.ZodNumber;
    }, z.core.$strip>;
    init: () => {
        task: string;
        outcome: string;
        failureCode: null;
        turn: number;
    };
    apply: (state: NoInfer<{
        task: string;
        outcome: string;
        failureCode: string | null;
        turn: number;
    }>, event: import("@deepseek-ai/dsh-session").SessionEvent) => {
        task: string;
        outcome: string;
        failureCode: string | null;
        turn: number;
    };
    wire: {
        viewSchema: z.ZodObject<{
            task: z.ZodString;
            outcome: z.ZodString;
            failureCode: z.ZodNullable<z.ZodString>;
            turn: z.ZodNumber;
        }, z.core.$strip>;
        view: (state: NoInfer<{
            task: string;
            outcome: string;
            failureCode: string | null;
            turn: number;
        }>) => {
            task: string;
            outcome: string;
            failureCode: string | null;
            turn: number;
        };
    };
    stateVersion: number;
};
declare const stepSchema: z.ZodObject<{
    turn: z.ZodNumber;
    count: z.ZodNumber;
    tool: z.ZodString;
    target: z.ZodString;
}, z.core.$strip>;
export type StepState = z.infer<typeof stepSchema>;
/** What a tool call works on, as the phone's session view names it; '' when its arguments name nothing. */
export declare function stepTarget(args: string): string;
/**
 * The running turn's progress for the phone's session list: how many tool calls
 * it has made and what the latest works on. A new turn starts at zero and an
 * ended one clears, so an idle session says nothing.
 */
export declare const stepProjection: {
    key: "teamworkStep";
    stateSchema: z.ZodObject<{
        turn: z.ZodNumber;
        count: z.ZodNumber;
        tool: z.ZodString;
        target: z.ZodString;
    }, z.core.$strip>;
    init: () => {
        turn: number;
        count: number;
        tool: string;
        target: string;
    };
    apply: (state: NoInfer<{
        turn: number;
        count: number;
        tool: string;
        target: string;
    }>, event: import("@deepseek-ai/dsh-session").SessionEvent) => {
        turn: number;
        count: number;
        tool: string;
        target: string;
    };
    wire: {
        viewSchema: z.ZodObject<{
            turn: z.ZodNumber;
            count: z.ZodNumber;
            tool: z.ZodString;
            target: z.ZodString;
        }, z.core.$strip>;
        view: (state: NoInfer<{
            turn: number;
            count: number;
            tool: string;
            target: string;
        }>) => {
            turn: number;
            count: number;
            tool: string;
            target: string;
        };
    };
    stateVersion: number;
};
export {};
//# sourceMappingURL=task-session.d.ts.map