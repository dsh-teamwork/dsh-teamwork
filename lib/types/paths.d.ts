/** The configured cache name is a stable logical slot, NOT the relocated snapshot file. */
export declare function isStandardCache(cachePath: string): boolean;
/** Before the directory split, and still the layout for explicitly configured custom slots. */
export declare function legacyPaths(cachePath: string): {
    cache: string;
    token: string;
    server: string;
    sidebar: string;
    web: string;
    pins: string;
    phoneKeys: string;
    host: string;
    sessions: string;
    localAccess: string;
    workspaces: string;
    knowledgeState: string;
    knowledge: string;
    recovery: string;
    packages: string;
    skills: string;
    skillService: string;
    exports: string;
    socket: string;
};
export declare function dataPaths(cachePath: string): ReturnType<typeof legacyPaths>;
export declare function recoveryDirectory(root: string): string;
/** Preserve existing workspace locations and token-file scope after moving a dev home.
 * The migration marker selects a fixed layout; its contents never supply a path. */
export declare function identityCachePath(cachePath: string): string;
//# sourceMappingURL=paths.d.ts.map