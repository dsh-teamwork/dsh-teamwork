/**
 * The Teamwork sidebar panel's wire: what the browser half (`src/web/`) asks
 * the host half for, and the routes that answer it. The routes run the same
 * functions as the `/teamwork` command, in the host process, so the platform
 * token stays here and never reaches the browser. DSH admits only its owner
 * peer to an exact route.
 *
 * This file is imported by both halves, so it imports nothing from the host:
 * `panelRoutes` is handed the host's words (`src/messages.ts`) by its caller.
 */
import type { PluginState } from './plugin-status.js';
import { type Locale } from './locale.js';
export type { PluginState };
export type ToolState = 'available' | 'conditional' | 'missing' | 'unknown';
export interface PanelPlugin {
    id: string;
    teamId?: string;
    teamName?: string;
    name: string;
    package?: string;
    version: string;
    description: string;
    /** The version installed locally, if any. */
    localVersion?: string;
    state: PluginState;
}
/** A readable profile-installed bundle; its package name, never its directory, crosses to the browser. */
export interface PanelLocalPlugin {
    name: string;
    title: string;
    version: string;
    description: string;
    shareable: boolean;
    /** Installed from Teamwork's own verified archive cache; do not offer publication back to it. */
    fromTeamwork: boolean;
}
export interface PanelShareTarget {
    id: string;
    name: string;
    version: number;
    description: string;
    package: string;
    packageVersion: string;
}
/** Exact packed bytes' metadata and the assets the member may update. */
export interface PanelSharePreview {
    previewId: string;
    teamId: string;
    package: string;
    version: string;
    name: string;
    description: string;
    sha256: string;
    size: number;
    files: string[];
    targetId: string;
    targets: PanelShareTarget[];
}
export interface PanelShareInput {
    previewId: string;
    teamId: string;
    name: string;
    description: string;
    configId?: string;
    baseVersion: number;
}
export interface PanelShareResult {
    configId: string;
    configVersion: number;
    selected: boolean;
    synced: boolean;
}
export interface PanelLocalPreset {
    id: string;
    name: string;
    description: string;
    shareable: boolean;
    problem?: string;
}
export interface PanelPresetTarget {
    id: string;
    name: string;
    version: number;
    description: string;
}
export interface PanelPresetPreview {
    previewId: string;
    teamId: string;
    localId: string;
    config: {
        kind: 'preset';
        name: string;
        data: Record<string, unknown>;
    };
    targetId: string;
    targets: PanelPresetTarget[];
}
export interface PanelPresetShareInput {
    previewId: string;
    teamId: string;
    name: string;
    description: string;
    configId?: string;
    baseVersion: number;
}
/** A team preset or plugin that does not sync to this computer, for the panel to offer installing here. */
export interface PanelCatalogItem {
    id: string;
    kind: 'preset' | 'plugin';
    name: string;
    description: string;
    avatar?: string;
    /** Who shares it; empty for the team's own. */
    author: string;
    /** Members it reaches. */
    users: number;
    /** The team's own, or recommended by its admin. */
    recommended: boolean;
}
export interface PanelPreset {
    id: string;
    /** The team that publishes it; a member in several teams sees each team's presets. */
    teamId: string;
    teamName: string;
    name: string;
    version: number;
    /** Its avatar's id in the platform's shared library, which the console and the phone draw; none when the admin chose none. */
    avatar?: string;
    description: string;
    /** The team model the preset calls, or its own provider/model; null when it runs on the session's own model. */
    model: string | null;
    /** The assistant every team is given (`builtin: team-assistant`), shown first. */
    assistant: boolean;
    /** False when the model it references is gone from the team, or cannot run here (`contextWindowMissing`, `modelOffline`). */
    modelAvailable: boolean;
    /** The model it calls has no context window configured, so it is not offered (`unsizedModel`, `src/client.ts`). */
    contextWindowMissing: boolean;
    /** The hosted model it calls is taken out of service, so it is not offered (`offlineModel`, `src/client.ts`). */
    modelOffline: boolean;
    /** Checked against the current session; `unknown` without one. */
    tools: Array<{
        name: string;
        required: boolean;
        state: ToolState;
    }>;
    plugins: PanelPlugin[];
}
/**
 * The outbound link to the hosted mobile relay (`src/relay.ts`). `off`: not
 * signed in, or the server runs no relay. `connecting`: discovering or dialling.
 * `connected`: the relay welcomed this computer. `refused`: the relay refused
 * the sign-in (expired, or the account is in no team), or another connection
 * from this computer replaced this one; it waits for the member to sign in
 * again, or, refused for want of a team, for a sync that finds one.
 */
export type RelayStatus = 'off' | 'connecting' | 'connected' | 'refused';
/** A phone paired with this computer through the relay; `pending` until the member confirms it here. */
export interface PanelPhone {
    id: string;
    deviceName: string;
    status: 'pending' | 'confirmed';
    createdAt: string;
    lastUsedAt: string | null;
    safetyCode?: string;
    phoneConfirmed?: boolean;
    verified?: boolean;
    /** What the device said it is when it paired (src/phone-security.ts); absent for one paired before devices said. */
    deviceKind?: 'ios' | 'android' | 'web';
}
/** A single-use pairing code, and the link the app's QR scanner reads. */
export interface PanelPairingOffer {
    code: string;
    expiresAt: string;
    /** `dshteamwork://pair?server=…&code=…`, drawn as a QR code. */
    link: string;
}
export interface PanelState {
    /** The language the panel speaks: the Teamwork account's once read, the system's before (`src/messages.ts`). */
    locale: Locale;
    authRevision: number;
    authenticated: boolean;
    /**
     * Every team the member is in (platform ADR 0013), each with its web console. Teams cached from an earlier
     * sign-in are shown, but not usable, until the member signs in again.
     */
    teams: Array<{
        id: string;
        name: string;
        role: 'admin' | 'member';
        consoleUrl: string;
        /** Where a session started for this team from a phone or the web console lands (src/team-workspaces.ts). */
        workspace: string | null;
    }>;
    /** The server this DSH signs in to and syncs from, and the one it uses unless the member picks another. */
    server: string;
    defaultServer: string;
    sync: {
        auto: boolean;
        running: boolean;
        lastSuccess?: string;
        lastError?: string;
    };
    /** The phone's way in through the hosted relay (`src/relay.ts`); `off` where the server runs none. */
    relay: RelayStatus;
    /** Phones paired with this computer; empty while the relay is not connected. */
    phones: PanelPhone[];
    ownerPinEnabled?: boolean;
    /**
     * The owner's native Web switch (`src/web-relay.ts`), on a personal computer only. `blocked` says what keeps it
     * from working: a device PIN is set, or DSH serves no Web here.
     */
    nativeWeb?: {
        enabled: boolean;
        blocked?: 'pin' | 'web';
        active: {
            tunnels: number;
            lastActivity?: string;
        };
    };
    /** The session the member has open, when the host has it loaded. */
    session: {
        id: string;
        /** The model the session runs on: a team model id when `team` is true. */
        model: {
            provider: string;
            model: string;
            team: boolean;
        } | null;
        preset: {
            id: string;
            name: string;
            version: number;
        } | null;
        /** A preset can be chosen only before the first turn. */
        started: boolean;
    } | null;
    presets: PanelPreset[];
    /** `contextWindowMissing`: the model has no context window configured; `modelOffline`: its service took it out of service. Either way it cannot be selected. */
    models: Array<{
        id: string;
        teamId: string;
        teamName: string;
        name: string;
        version: number;
        /** The model the configuration calls, shown under the name where it differs: the console's and the phone's rule (relay-client's modelDetail), with no provider. */
        model: string;
        contextWindow?: number;
        maxTokens?: number;
        vision?: boolean;
        contextWindowMissing: boolean;
        modelOffline: boolean;
    }>;
    plugins: PanelPlugin[];
}
/** Advisory own-member availability. The gateway remains the admission authority. */
export interface PanelQuota {
    remaining: string | null;
    state: 'known' | 'unlimited' | 'unconfirmed';
    resetAt: string | null;
    tokenLimited: boolean;
    exhausted: boolean;
}
/** One team's `GET /api/teams/{teamId}/summary`, reduced to what the panel shows: the member's budget. */
export interface PanelSummary {
    budget: PanelQuota;
}
/**
 * The member's own last 30 days in one team, for its settings page, laid out as the web console's My usage: what
 * they called, spent and sent (the team's `summary` and `usage/stats`, both in the caller's own scope), each day's
 * points, which models and meters it went to, their budget, and the limits near their end.
 */
export interface PanelTeamUsage {
    since: string;
    /** Points are decimal strings; calls without a price yet are counted in `unpriced` instead. Input includes cache
     * reads, and output includes reasoning. */
    totals: {
        calls: number;
        points: string;
        unpriced: number;
        input: number;
        cacheRead: number;
        output: number;
        reasoning: number;
    };
    /** Every calendar day of the period on this computer, oldest first, spent on or not. */
    days: Array<{
        day: string;
        calls: number;
        points: string;
    }>;
    /** Most points first; a meter's `labels` name it in each language its edition registered. */
    sources: Array<{
        kind: 'model' | 'meter';
        name: string;
        labels: Record<string, string>;
        calls: number;
        points: string;
    }>;
    budget: PanelQuota;
    nearLimit: Array<{
        scope: 'team' | 'member' | 'provider';
        period: 'day' | 'month';
        threshold: number;
    }>;
}
export interface PanelProfile {
    id: string;
    email: string | null;
    name: string | null;
    image: string | null;
    locale: Locale | null;
}
/** What the host half implements for the routes. Each throws an `Error` whose message is shown to the member. */
export interface PanelOps {
    summary(teamId: string): Promise<PanelSummary>;
    teamUsage(teamId: string): Promise<PanelTeamUsage>;
    profile(): Promise<PanelProfile>;
    updateProfile(input: {
        name?: string | null;
        locale: Locale;
    }): Promise<PanelProfile>;
    state(sessionId: string | undefined): Promise<PanelState>;
    /** The sign-in page; `automatic` when the code comes back to this DSH by itself (src/login-callback.ts). */
    login(manual?: boolean): Promise<{
        url: string;
        automatic: boolean;
    }>;
    authorize(code: string): Promise<void>;
    sync(): Promise<void>;
    logout(): Promise<void>;
    /** Sets a team's default workspace: where DSH started, or one of DSH's workspaces (the panel picks from DSH's own menu). */
    setWorkspace(teamId: string, path: string): Promise<void>;
    /** Points the plugin at another server, or back to the default with `null`; signs out of the current one. */
    setServer(server: string | null): Promise<void>;
    /** Selects a team model or preset for the session; returns what changed. */
    use(sessionId: string, id: string): Promise<string>;
    /** Installs a pinned plugin at exactly the version the member confirmed. */
    install(id: string, version: string): Promise<string>;
    /** Readable plugins installed in this profile, without local paths. */
    localPlugins(): Promise<PanelLocalPlugin[]>;
    /** Pack and inspect one installed version; no bytes leave this computer. */
    preparePluginShare(teamId: string, name: string, version: string): Promise<PanelSharePreview>;
    /** Publish a prepared preview after the panel's explicit confirmation, then try to sync. */
    sharePlugin(input: PanelShareInput): Promise<PanelShareResult>;
    /** Discard a preview that the member cancelled. */
    discardPluginShare(previewId: string): Promise<void>;
    /** User-authored native presets; DSH built-ins and synchronized team presets are excluded. */
    localPresets(): Promise<PanelLocalPreset[]>;
    preparePresetShare(teamId: string, localId: string): Promise<PanelPresetPreview>;
    sharePreset(input: PanelPresetShareInput): Promise<PanelShareResult>;
    discardPresetShare(previewId: string): Promise<void>;
    /** The team's presets and plugins that do not sync to this computer. */
    catalog(teamId: string): Promise<PanelCatalogItem[]>;
    /** Puts a team preset or plugin on this computer alone, or takes it off this computer, then syncs. */
    here(teamId: string, id: string, on: boolean): Promise<void>;
    /** A fresh pairing code from the relay; earlier unused codes stop working. */
    setOwnerPin(pin: string | null): Promise<void>;
    /** Turns native Web on or off for the account signed in here; on is refused while it is blocked. */
    setNativeWeb(on: boolean): Promise<void>;
    /** Ends every native Web session the server holds for this computer, and every tunnel open here. */
    disconnectNativeWeb(): Promise<void>;
    pairPhone(): Promise<PanelPairingOffer>;
    /** Confirms or refuses a phone that redeemed a code. */
    decidePhone(id: string, accept: boolean, safetyCode?: string): Promise<void>;
    /** Cuts a paired phone off. */
    revokePhone(id: string): Promise<void>;
}
export declare const ROUTE_PREFIX = "/api/teamwork";
/** The shape `connection.fetch.register` takes (`@deepseek-ai/dsh-client-connection`). */
export interface FetchRoute {
    path: string;
    methods: Array<'GET' | 'HEAD' | 'POST'>;
    requestBody: 'buffered' | 'streaming';
    fetch(request: Request): Promise<Response>;
}
/** The host's words the routes themselves use, and the request scope that sets their language. */
export interface RouteVoice {
    say(key: 'request.invalid' | 'request.failed' | 'request.missing' | 'profile.nameTooLong' | 'profile.badLocale' | RouteField, values?: Record<string, string>): string;
    /** Runs one request in the panel's language, using the browser's resolved locale when supplied. */
    speak<T>(answer: () => T, locale?: Locale): T;
}
type RouteField = 'field.team' | 'field.code' | 'field.server' | 'field.session' | 'field.config' | 'field.plugin' | 'field.version' | 'field.device' | 'field.key' | 'field.email' | 'field.workspace';
export declare function panelRoutes(ops: PanelOps, voice: RouteVoice): FetchRoute[];
//# sourceMappingURL=panel.d.ts.map