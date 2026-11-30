/** DSH separates a stable failure code from its diagnostic; show both when the host supplied the latter. */
export declare function installFailureMessage(result: {
    application: string;
    error?: {
        code: string;
        diagnostic?: string;
    };
}): string;
//# sourceMappingURL=install-error.d.ts.map