/** The server's limits: 5 MiB packed, 200 files, 20 MiB unpacked. */
export declare const SKILL_LIMITS: {
    packed: number;
    files: number;
    unpacked: number;
};
/** Packs a skill's folder: every regular file under it, `SKILL.md` required at its root; a link is refused. */
export declare function packSkill(dir: string): Promise<Buffer>;
/** The entries of an archive, read without writing anything: path, and the bytes of a file or none for a folder. */
export declare function readSkillArchive(archive: Uint8Array): {
    path: string;
    bytes?: Buffer;
}[];
/**
 * Unpacks an archive into `dest` once its SHA-256 is `sha256`: whole or not at all, through a temporary folder
 * beside it, its files read-only. `dest` is replaced when it exists.
 */
export declare function unpackSkill(archive: Uint8Array, sha256: string, dest: string): Promise<void>;
//# sourceMappingURL=skill-archive.d.ts.map