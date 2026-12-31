/**
 * The owner's switch for native Web (platform ADR 0064), set in the Teamwork panel: on, the platform may proxy this
 * DSH's whole Web interface to the account signed in here. Off by default, and turned off again by signing out or
 * changing server, so it never carries over to another account or another platform. The file
 * (`<cache>.web.json`, mode 0600) holds nothing; its presence is the switch.
 */
export declare class NativeWebSwitch {
    readonly path: string;
    private value?;
    constructor(path: string);
    static beside(cachePath: string): NativeWebSwitch;
    on(): Promise<boolean>;
    set(on: boolean): Promise<void>;
}
/**
 * The native Web tunnels this computer serves, for the panel and `teamwork dsh status` to show use, and for
 * "Disconnect all" to end every one at once (the server's ADR 0065).
 */
export declare class WebTunnels {
    private open;
    private last?;
    private ended;
    get state(): {
        tunnels: number;
        lastActivity?: string;
    };
    private current?;
    /** The signal a new tunnel lives under: the control connection's, ended early by endAll. */
    signal(lifetime: AbortSignal): AbortSignal;
    opened(): void;
    closed(): void;
    moved(): void;
    endAll(): void;
}
export declare function loopbackWebURL(url: URL): boolean;
export declare function pageCookie(launch: URL, lifetime: AbortSignal): Promise<string>;
export declare function rewriteWebRequest(header: Buffer, launch: URL, cookie: string): Buffer;
/**
 * Exactly one request per tunnel. Only the first request's head is rewritten (the remote marker, Host and Cookie
 * above), so a second request on the same connection would reach DSH as the remote sent it. After the first
 * request's body every later byte is dropped; an upgrade's bytes flow only once DSH has answered 101.
 */
export declare class TunnelRequest {
    private launch;
    private cookie;
    private head;
    private state;
    private remaining;
    private line;
    private held;
    private answer;
    constructor(launch: URL, cookie: string);
    /** Whether the request's head has arrived and been rewritten. */
    get started(): boolean;
    /** The remote's bytes to send on to DSH. Throws on a request it refuses to forward. */
    request(chunk: Buffer): Buffer;
    /** DSH's answer to an upgrade: a 101 opens the tunnel both ways, anything else ends what the remote may send. */
    response(chunk: Buffer): void;
    /** Bytes the remote sent ahead of a 101, once it has arrived. */
    release(): Buffer;
    private body;
}
/** One HTTP connection, or one upgraded WebSocket, to the current DSH instance. */
export declare function connectWebRelay(launchURL: string, dataURL: URL, id: string, lifetime: AbortSignal, tunnels?: WebTunnels, trace?: (stage: string, ms: number) => void): Promise<void>;
//# sourceMappingURL=web-relay.d.ts.map