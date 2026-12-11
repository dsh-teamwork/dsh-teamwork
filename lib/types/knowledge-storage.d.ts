export declare const safeKnowledgePath: (path: string) => boolean;
/** Resolve only plain directory components; never follow a linked tree or leaf, including during cleanup. */
export declare function localKnowledgeFile(root: string, path: string, create?: boolean): Promise<string | undefined>;
/** The synchronous attachment lookup feeds both native session tools and the panel. */
export declare function readableKnowledgeFile(root: string, path: string): string | undefined;
export declare function pruneKnowledgeRoot(root: string): Promise<void>;
export declare function hasHeldKnowledge(state: string): Promise<boolean>;
/** Sequester known files outside the served directory, keeping personal siblings and unknown directories intact. */
export declare function holdKnowledge(root: string, state: string, paths: Iterable<string>): Promise<void>;
export declare function clearHeldKnowledge(state: string): Promise<void>;
/** A durable record precedes each temporary. A hard link retains the exact installed file identity until commit. */
export declare class KnowledgeWrites {
    private root;
    private dir;
    constructor(root: string, state: string);
    stage(path: string): Promise<string>;
    place(data: string, path: string): Promise<void>;
    records(): Promise<string[]>;
    finish(rollback: boolean, committed?: readonly string[]): Promise<void>;
}
export declare function beginKnowledgeTransfer(state: string, controller: AbortController): () => void;
export declare function cancelKnowledgeTransfer(state: string): void;
export declare function serializeKnowledge<T>(state: string, run: () => Promise<T>): Promise<T>;
//# sourceMappingURL=knowledge-storage.d.ts.map