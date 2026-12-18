export interface PreparedPlugin {
    path: string;
    directory: string;
    package: string;
    version: string;
    sha256: string;
    size: number;
    files: string[];
}
/** Pack a trusted package directory in this process, using npm's file-selection rules. */
export declare function preparePackage(directory: string, signal: AbortSignal): Promise<PreparedPlugin>;
/** Prepare an agent-selected directory, which must stay inside its session workspace. */
export declare function preparePlugin(cwd: string, input: string, signal: AbortSignal): Promise<PreparedPlugin>;
//# sourceMappingURL=local-share.d.ts.map