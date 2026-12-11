/** The relay client gives ordinary calls 20 seconds; leave most of that for the real host call. */
export declare const VERIFY_WAIT_MS = 3000;
export type WaitStop = 'retry' | 'denied' | 'cancelled';
type Target = {
    pair: string;
    stream?: string;
    promptSession?: string;
};
export declare class VerificationWaits {
    private pending;
    private verify;
    private entries;
    private bytes;
    constructor(pending: () => boolean, verify: (signal: AbortSignal) => Promise<boolean>);
    cancel(test: (entry: Target) => boolean, why?: WaitStop): void;
    hasStream(pair: string, stream: string): boolean;
    /** Exactly one of dispatch/stop can win. Removing the slot and aborting the verifier happen before either callback. */
    wait<T>(target: Target, body: unknown, signal: AbortSignal | undefined, dispatch: () => T | Promise<T>, stopped: (why: WaitStop) => T): Promise<T>;
}
export {};
//# sourceMappingURL=verification-waits.d.ts.map