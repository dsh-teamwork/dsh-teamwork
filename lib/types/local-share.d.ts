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
export interface NativePresetDefinition {
    id: string;
    name?: string;
    description?: string;
    plugins: unknown[];
}
/** A local preset is convertible only when its sole behavioral change from the host default is the persona prefix. */
export declare function nativePresetDraft(local: NativePresetDefinition, host: NativePresetDefinition): {
    kind: "preset";
    name: string;
    data: {
        description: string;
        systemPrompt: string;
        outputDescription: string;
        instructions: string;
        requiredTools: never[];
        optionalTools: never[];
    };
};
//# sourceMappingURL=local-share.d.ts.map