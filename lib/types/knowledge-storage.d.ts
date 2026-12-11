export declare const safeKnowledgePath: (path: string) => boolean;
/** Resolve only plain directory components; never follow a linked tree or leaf, including during cleanup. */
export declare function localKnowledgeFile(root: string, path: string, create?: boolean): Promise<string | undefined>;
/** The synchronous attachment lookup feeds both native session tools and the panel. */
export declare function readableKnowledgeFile(root: string, path: string): string | undefined;
export declare function pruneKnowledgeRoot(root: string): Promise<void>;
export declare function hasHeldKnowledge(state: string): Promise<boolean>;
export declare function ownedKnowledgeFile(root: string, path: string, proof: string): Promise<boolean>;
export declare function holdKnowledge(root: string, state: string, paths: Iterable<string>, isOwned: (path: string, repeated: boolean) => Promise<boolean>): Promise<void>;
/** A verified manifest may reuse an archived file only if the saved index identifies these exact bytes/inode.
 * A quarantine path or a matching document header by itself is not proof of account or file ownership. */
export declare function heldKnowledgeFiles(state: string, stamps: Record<string, string>): Promise<Map<string, string>>;
export declare function clearHeldKnowledge(state: string): Promise<void>;
/** Without a trustworthy index none of the leaves can be identified as ours. Move the whole tree without traversing it. */
export declare function recoverKnowledgeTree(root: string, state: string, invalidIndex: boolean): Promise<KnowledgeRecovery | undefined>;
/** A new panel session can still tell the owner where recovery copies went after an offline clear. */
export type KnowledgeRecovery = {
    id: string;
    directory: string;
};
export declare const currentKnowledgeRecovery: (root: string) => KnowledgeRecovery | undefined;
export declare function previousKnowledgeRecovery(root: string): Promise<KnowledgeRecovery | undefined>;
export declare function acknowledgeKnowledgeRecovery(root: string, id: string): Promise<void>;
/** A durable record precedes each temporary. A hard link retains the exact installed file identity until commit. */
export declare class KnowledgeWrites {
    private root;
    private dir;
    constructor(root: string, state: string);
    stage(path: string): Promise<string>;
    /** Prepare links off the public tree. Only the returned, synchronous commit can change a visible file. */
    prepare(path: string, data: string | undefined, mayReplace: boolean): Promise<{
        path: string;
        proof: string | undefined;
        apply: () => void;
    }>;
    records(): Promise<string[]>;
    finish(rollback: boolean, committed?: readonly string[]): Promise<void>;
}
export declare function beginKnowledgeTransfer(state: string, controller: AbortController): () => void;
export declare function cancelKnowledgeTransfer(state: string): void;
export declare function serializeKnowledge<T>(state: string, run: () => Promise<T>): Promise<T>;
//# sourceMappingURL=knowledge-storage.d.ts.map