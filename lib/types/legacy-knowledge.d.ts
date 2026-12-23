/** Retire the previous plugin's copies only. No index or no file identity means no deletion. */
export declare function removeLegacyKnowledge(root: string, statePath: string): Promise<{
    removed: number;
    remaining: string[];
}>;
//# sourceMappingURL=legacy-knowledge.d.ts.map