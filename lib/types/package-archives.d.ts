export declare function archiveDirectory(cachePath: string): string;
/**
 * Every DSH profile (Desktop, `web`, a custom one) shares this folder, since the cache sits in DSH's home, but each
 * installs its own copy of this plugin. That copy's location names the profile in `.profiles/{key}.json`, which
 * records the archives it downloaded and those its installed bundles name, so one profile's sign-out never removes
 * an archive another still installs from.
 */
export declare const PROFILE_KEY: string;
/** Records that this profile downloaded archive `name`. */
export declare function recordDownload(cachePath: string, name: string, key?: string): Promise<void>;
/** Records the archives this profile's installed bundles name now. */
export declare function recordInstalled(cachePath: string, installed: ReadonlySet<string>, key?: string): Promise<void>;
/** The archive's file name when a bundle's source is one of Teamwork's archives, otherwise undefined. */
export declare function archiveOf(source: string | undefined, cachePath: string): string | undefined;
/**
 * Removes the archives this profile downloaded that no profile's installed bundle names (`installed` is this
 * profile's, read now), and temporary downloads a crash left, then records `installed`. An archive another profile
 * downloaded, or one from before profiles kept records, stays; so does anything touched in the last ten minutes, which
 * may be a download or an install still running. Files under any other name are not Teamwork's and are left alone.
 * Returns the names it removed.
 */
export declare function pruneArchives(cachePath: string, installed: ReadonlySet<string>, key?: string, now?: number): Promise<string[]>;
/** What `pruneArchives` with the same arguments would remove and leave, with the bytes it would free, for a confirmation. */
export declare function archiveUsage(cachePath: string, installed: ReadonlySet<string>, key?: string, now?: number): Promise<{
    removed: number;
    removedBytes: number;
    kept: number;
}>;
//# sourceMappingURL=package-archives.d.ts.map