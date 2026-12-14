import { Bridge, type BridgeOptions, type Forwarded } from './bridge.js';
import { type RemoteWorkspacePolicy } from './remote-workspaces.js';
type GateOptions = BridgeOptions & {
    remoteWorkspaces: () => RemoteWorkspacePolicy | undefined;
    allowedModel?: (provider: string, model?: string) => boolean;
    teamVerificationPending?: () => boolean;
    awaitTeamVerification?: (signal?: AbortSignal) => Promise<boolean>;
};
/** The relay and the cloud unary route both dispatch through answer(). Sessionless global APIs are not workspace-authorized. */
export declare class WorkspaceBridge extends Bridge {
    private readonly gate;
    private readonly grants;
    private readonly policy;
    private epoch;
    private readonly relaySend;
    private hold?;
    private waits;
    constructor(gate: GateOptions);
    private verified;
    protected composerAllowed(sessionId: string): boolean;
    private signalEnd;
    private cancelHost;
    private publish;
    private forwardMux;
    private drain;
    answer(pairing: string, id: string, method: string, body: unknown, signal?: AbortSignal): Promise<{
        status: number;
        body: unknown;
    }>;
    private authorizedAnswer;
    handle(frame: Forwarded): void;
    dropAll(): void;
}
export {};
//# sourceMappingURL=workspace-bridge.d.ts.map