import { Bridge, type BridgeOptions, type Forwarded } from './bridge.js';
import { type RemoteWorkspacePolicy } from './remote-workspaces.js';
/** The relay and the cloud unary route both dispatch through answer(). Sessionless global APIs are not workspace-authorized. */
export declare class WorkspaceBridge extends Bridge {
    private readonly grants;
    private readonly modelTeam?;
    private readonly policy;
    private epoch;
    private readonly relaySend;
    constructor(options: BridgeOptions & {
        remoteWorkspaces: () => RemoteWorkspacePolicy | undefined;
        modelTeam?: (id: string) => string | undefined;
    });
    answer(pairing: string, id: string, method: string, body: unknown): Promise<{
        status: number;
        body: unknown;
    }>;
    handle(frame: Forwarded): void;
    dropAll(): void;
}
//# sourceMappingURL=workspace-bridge.d.ts.map