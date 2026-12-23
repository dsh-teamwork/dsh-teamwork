/** A mistake in the command or a refusal, said as it is, without a stack. */
export declare class CommandError extends Error {
}
/** How one caller reaches the server. */
export interface TeamCalls {
    /** The signed-in server's address for web links in results. */
    server: string;
    /** One request: its JSON answer, or a CommandError that says the refusal. A FormData body goes as multipart. */
    call(method: string, path: string, body?: unknown): Promise<unknown>;
    /** Every team this grant can reach, for a search or a loop list across them. */
    teamIds(): Promise<string[]>;
    /** The team a command given no `--team` means, when one is plain; otherwise `--team` is required. */
    defaultTeam(): Promise<string | undefined>;
    /** Where `--file` and `--directory` start when they are relative. */
    cwd: string;
}
export declare const TEAM_COMMANDS: readonly ["members", "knowledge", "artifact", "loop"];
export declare const TEAM_USAGE: string;
export declare function stateHelp(): string;
/** Arguments: the words, and every --flag with its value (a flag with no value is "true"). */
export declare function parse(argv: string[]): {
    words: string[];
    flags: Record<string, string>;
};
export declare const need: (flags: Record<string, string>, name: string) => string;
export declare const path: (...parts: string[]) => string;
/** Every file in a folder, by its path inside it; the server holds the rules on names, types and sizes. */
export declare function folderFiles(dir: string, cwd?: string): Promise<{
    path: string;
    bytes: Uint8Array;
}[]>;
/**
 * Runs `members`, `knowledge`, `artifact` or `loop`: its result, for `--json`, and the lines it prints. `words` start with the
 * command's name.
 */
export declare function runTeamCommand(api: TeamCalls, words: string[], flags: Record<string, string>): Promise<{
    result: unknown;
    lines: string[];
}>;
//# sourceMappingURL=team-commands.d.ts.map