/** A mistake in the command or a refusal, said as it is, without a stack. */
export declare class CommandError extends Error {
}
/** How one caller reaches the server. */
export interface TeamCalls {
    /** The command's own name in what it prints: `teamwork` in a shell, `/teamwork-cli` in DSH. */
    name: string;
    /** The server's address, for the console links a loop's answer carries. */
    server: string;
    /** One request: its JSON answer, or a CommandError that says the refusal. A FormData body goes as multipart. */
    call(method: string, path: string, body?: unknown): Promise<unknown>;
    /** Every team the member is in, for a search or a loop list across them. */
    teamIds(): Promise<string[]>;
    /** The team a command given no `--team` means, when one is plain; otherwise `--team` is required. */
    defaultTeam(): Promise<string | undefined>;
    /** Where `--file` and `--directory` start when they are relative. */
    cwd: string;
}
export declare const TEAM_COMMANDS: readonly ["members", "knowledge", "artifact", "loop"];
export declare const TEAM_USAGE = "  members [--team <id>]           The team's members, and how a document mentions each\n  knowledge spaces [--team <id>]  List readable spaces and documents without fetching their contents\n  knowledge search <query> [--team <id>]\n  knowledge read <document> [--team <id>] [--at <version>]\n  knowledge propose <document> [--team <id>] --base-version <n> --file <path> --note <why>\n  knowledge add [--team <id>] --space <id> --title <title> --file <path> --note <why> [--folder <id>]\n  artifact create [--team <id>] --title <title> --directory <dir> [--kind html|svg] [--note <text>]\n  artifact update <artifact> [--team <id>] --base-version <n> --directory <dir> [--note <text>]\n  artifact state get <artifact> [--team <id>] [--path <record>]\n            Read the page version and field rules, or one record and its rev with --path orders/1.\n  artifact state query <artifact> [--team <id>] --file <query.json>\n            Filter readable records. Example file: {\"collection\":\"orders\",\"limit\":10}\n  artifact state put <artifact> [--team <id>] --path <record> --base-version <n> --rev <n> --file <record.json>\n            Save a complete JSON object without publishing. Use the page version and latest record rev (0 to create).\n            Add --help to artifact state for examples of reads, filters and writes.\n  loop list [--team <id>] [--box waiting|mine|done]\n  loop read <loop> [--team <id>]\n  loop drafts [--team <id>]       Your drafts, which you send in the console or DSH's Teamwork panel\n  loop open [--team <id>] --kind ask|do|review|handoff --title <title> --file <path> (--to <@handle,\u2026> | --everyone)\n            [--subject document:<id>|artifact:<id>] [--refs <ref,\u2026>] [--due <ISO 8601 with offset>] [--draft <id>]\n  loop reply <loop> [--team <id>] --file <path> [--refs <ref,\u2026>] [--draft <id>]\n\n--team may be left out when you are in one team, or in DSH when the session works for a team.";
export declare function stateHelp(name: 'teamwork' | '/teamwork-cli'): string;
/** Arguments: the words, and every --flag with its value (a flag with no value is "true"). */
export declare function parse(argv: string[]): {
    words: string[];
    flags: Record<string, string>;
};
/**
 * A command line split into words as a shell would for these commands: spaces separate them, and single or double
 * quotes keep a phrase together (`"refund window"`); inside double quotes a backslash keeps the next character.
 */
export declare function splitWords(line: string): string[];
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