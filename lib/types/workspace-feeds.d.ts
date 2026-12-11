import { type RemoteWorkspacePolicy } from './remote-workspaces.js';
export type StreamGrant = {
    kind: 'session';
    id: string;
} | {
    kind: 'workspace';
    seen: Set<string>;
} | {
    kind: 'events';
    client?: string;
    events: Map<string, string>;
};
export declare function streamGrant(endpoint: unknown, payload: unknown, policy: RemoteWorkspacePolicy): StreamGrant | undefined;
/** Host-generated messages only. A correlation is minted only when the allowed interaction was actually forwarded. */
export declare function visibleFrame(p: RemoteWorkspacePolicy, g: StreamGrant, input: unknown, delegate: (client: string, event: string) => void): unknown;
export declare function takeInteraction(streams: Iterable<StreamGrant>, p: RemoteWorkspacePolicy, body: unknown): boolean;
//# sourceMappingURL=workspace-feeds.d.ts.map