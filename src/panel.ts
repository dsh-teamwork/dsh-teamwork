/**
 * The Teamwork sidebar panel's wire: what the browser half (`src/web/`) asks
 * the host half for, and the routes that answer it. The routes run the same
 * functions as the `/teamwork-cli` command, in the host process, so the platform
 * token stays here and never reaches the browser. DSH admits only its owner
 * peer to an exact route.
 *
 * This file is imported by both halves, so it imports nothing from the host:
 * `panelRoutes` is handed the host's words (`src/messages.ts`) by its caller.
 */

import type { PluginState } from './plugin-status.js';
import { pickLocale, type Locale } from './locale.js';
export type { PluginState };

/** Only a loopback HTTP(S) origin can identify a local settings page. */
export function localPanelOrigin(url: URL): boolean {
  return (url.protocol === 'http:' || url.protocol === 'https:') && ['localhost','127.0.0.1','[::1]'].includes(url.hostname);
}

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
  /** Its icon as an image data URL: the platform's read of the package, else what DSH read from the installed one. */
  icon?: string;
}

/** A team skill installed on this computer (src/team-skills.ts): every session here can use it. */
export interface PanelSkill {
  id: string;
  teamId: string;
  teamName: string;
  name: string;
  /** Its name in DSH, as its SKILL.md gives it. */
  skill: string;
  description: string;
  version: number;
  /** The icon its folder declares, as the platform read it: an image data URL. */
  icon?: string;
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
  /** Enabled in DSH, so its contributions load. */
  enabled: boolean;
  /** Its icon as DSH reads it from the package, an image data URL. */
  icon?: string;
}

/** What signing out removes and keeps here (src/package-archives.ts); `archives` is null when the plugin list is unreadable. */
export interface PanelSignOutPreview {
  teams: string[];
  knowledgeDocuments: number;
  archives: { removed: number; removedBytes: number; kept: number } | null;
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
  config: { kind: 'preset'; name: string; data: Record<string, unknown> };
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

/** A skill of this computer's DSH: a folder in the shared agents root's `skills/`, named by that folder, never by a path. */
/**
 * A server configured in DSH's own MCP settings on this computer (src/team-mcp.ts), as the MCP page lists it. A remote
 * one carries its address and headers as DSH holds them, a secret included: the page takes every secret out before
 * anything is shared, as it does for a pasted configuration, and keeps it for this DSH's own credential alone.
 */
export interface PanelLocalMcp {
  name: string;
  transport: 'stdio' | 'streamable-http';
  url: string;
  headers: Record<string, string>;
  /** A local (stdio) server's command and arguments; a team server is remote, so this one is never shared. */
  command: string;
  state: 'connected' | 'connecting' | 'waiting-credentials' | 'disabled' | 'failed' | 'closed';
  /** The team a server installed here from a team came from: it is the team's already, so it is not shared again. */
  team?: string;
}

export interface PanelLocalSkill {
  id: string;
  name: string;
  description: string;
  shareable: boolean;
  problem?: string;
  /** The team a skill installed here from a team came from: it is the team's already, so it is not shared again. */
  team?: string;
}

/** A local skill packed (src/skill-archive.ts) and checked here before anything is uploaded. */
export interface PanelSkillPreview {
  previewId: string;
  teamId: string;
  /** From `SKILL.md`'s front matter, as the server reads it again. */
  skillName: string;
  description: string;
  sha256: string;
  size: number;
  files: string[];
  /** The member's own skill of that name in the team, which this would update; empty for a new one. */
  targetId: string;
  targets: PanelPresetTarget[];
}

export interface PanelSkillShareInput {
  previewId: string;
  teamId: string;
  name: string;
  configId?: string;
  baseVersion: number;
}

/** A remote MCP server as a team template (platform ADR 0100): headers hold `${credential:REF}`, never a secret. */
export interface PanelMcpTemplate {
  serverName: string;
  transport: 'streamable-http';
  url: string;
  headers: Record<string, string>;
  credentials: { ref: string; label: string; help?: string }[];
  description: string;
}

/** One of the member's own MCP servers in a team, which sharing again publishes a new version of. */
export interface PanelMcpTarget extends PanelPresetTarget {
  data: PanelMcpTemplate;
}

export interface PanelMcpShareInput {
  teamId: string;
  name: string;
  data: PanelMcpTemplate;
  configId?: string;
  baseVersion: number;
}

/** A team MCP server's state on this computer (src/team-mcp.ts), for the panel and the settings page. */
export interface McpState {
  /**
   * Each credential the server names, and `use`: the headers that carry it as they are sent, the value itself written
   * `{value}` and any other reference `<REF>`, so the member sees what the template adds around it (`Bearer `).
   */
  credentials: Array<{ ref: string; label: string; help: string; configured: boolean; use: string[] }>;
  /** A version that sends the credentials somewhere new waits for the member: where they went, and where it would. */
  held?: { from: string; to: string };
  /** Registered with DSH, so its tools are in every session here. */
  registered: boolean;
}

/** How this computer keeps a team preset or plugin (the server's ADR 0098): following its latest version, or pinned to one. */
export type PanelKeep = { mode: 'latest' } | { mode: 'pinned'; version: number };

/** A team preset or plugin, and how this computer has it, for the panel and a paired device to install, update or remove. */
export interface PanelCatalogItem {
  id: string;
  kind: 'preset' | 'plugin' | 'skill' | 'mcp';
  name: string;
  description: string;
  version: number;
  updatedAt?: string;
  avatar?: string;
  /** A plugin's, skill's or MCP server's own icon, as the platform read it (platform ADR 0104): an image data URL. */
  icon?: string;
  /** Who shares it; empty for the team's own. */
  author: string;
  /** Their identity and picture when they are still a member. */
  authorPerson?: PanelPerson;
  /** Members who have it on a computer. */
  users: number;
  /** The version the team's admin recommends; 0 for none. A label: it installs nothing. */
  recommended: number;
  /** How this computer has it; absent while it is not installed here. */
  installed?: PanelKeep;
  /** Shared by the signed-in member. */
  mine: boolean;
  /** A plugin's npm package and the version the team pins. */
  package?: string;
  packageVersion?: string;
  /** A skill's name in DSH, as its SKILL.md gives it: what a local skill of the member's matches it by. */
  skillName?: string;
  /** An MCP server's name in DSH, its tools' namespace: what a server in the member's own DSH settings matches it by. */
  serverName?: string;
  /** Withdrawn by its author or an admin: it stays where it is installed and installs nowhere new. */
  withdrawn: boolean;
  /** A team MCP server installed here: its credentials, whether a version waits for the member, and whether DSH has it (src/team-mcp.ts). */
  mcp?: McpState;
  /** The version this DSH still runs while it syncs the one it is installed at (`installed`), when they differ. */
  running?: number;
}

export interface PanelPreset {
  id: string;
  /** The team that publishes it; a member in several teams sees each team's presets. */
  teamId: string;
  teamName: string;
  name: string;
  version: number;
  updatedAt?: string;
  /** Its avatar's id in the platform's shared library, which the console and the phone draw; none when the admin chose none. */
  avatar?: string;
  description: string;
  /** The assistant every team is given (`builtin: team-assistant`), shown first. */
  assistant: boolean;
  /** Checked against the current session; `unknown` without one. */
  tools: Array<{ name: string; required: boolean; state: ToolState }>;
}

/**
 * The outbound link to the hosted mobile relay (`src/relay.ts`). `off`: not
 * signed in, or the server runs no relay. `connecting`: discovering or dialling.
 * `connected`: the relay welcomed this computer. `refused`: the relay refused
 * the sign-in (expired, or the account is in no team), or another connection
 * from this computer replaced this one. Refused for want of a team, it waits for
 * a sync that finds one or a new sign-in; replaced, it asks on standby every
 * half minute and connects again once that other connection has left.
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
  sidebar?: import('./sidebar-types.js').SidebarPreferences;
  /** The language the panel speaks: the Teamwork account's once read, the system's before (`src/messages.ts`). */
  locale: Locale;
  authRevision: number;
  authenticated: boolean;
  /**
   * Every team the member is in (platform ADR 0013), each with its web console. Teams cached from an earlier
   * sign-in are shown, but not usable, until the member signs in again.
   */
  teams: Array<{
    id: string; name: string; role: 'admin' | 'member'; consoleUrl: string;
    /**
     * The team's icon as the web console draws it (platform ADR 0086): `tw:{id}`, one of the shared backgrounds under
     * its initials; an uploaded picture's full address on this server; or null (or absent), the background its id picks.
     */
    icon?: string | null;
    /** Where a session started for this team from a phone or the web console lands (src/team-workspaces.ts). */
    workspace: string | null;
  }>;
  /** The server this DSH signs in to and syncs from, and the one it uses unless the member picks another. */
  server: string;
  defaultServer: string;
  sync: { auto: boolean; running: boolean; lastSuccess?: string; lastError?: string };
  /** The read-only knowledge copy (src/knowledge-sync.ts): its documents, its last sync, and the spaces it may hold. */
  knowledge: KnowledgeStatus;
  /** The phone's way in through the hosted relay (`src/relay.ts`); `off` where the server runs none. */
  relay: RelayStatus;
  /** Phones paired with this computer; empty while the relay is not connected. */
  phones: PanelPhone[];
  ownerPinEnabled?: boolean;
  /**
   * The owner's native Web switch (`src/web-relay.ts`), on a personal computer only. `blocked` says what keeps it
   * from working: a device PIN is set, or DSH serves no Web here.
   */
  nativeWeb?: { enabled: boolean; blocked?: 'pin' | 'web' | 'workspace'; active: { tunnels: number; lastActivity?: string } };
  /** The session the member has open, when the host has it loaded. */
  session: {
    id: string;
    /** The model the session runs on: a team model id when `team` is true. */
    model: {
      provider: string; model: string; team: boolean;
      /** A team model that cannot run: its service took it offline, or it has no context window. `name` is the team's. */
      problem?: { kind: 'offline' | 'noContextWindow'; name: string };
    } | null;
    preset: { id: string; teamId: string; name: string; version: number } | null;
    /** A preset can be chosen only before the first turn. */
    started: boolean;
    /** What this session published: artifacts (each counted once) and knowledge changes sent. */
    produced: { artifacts: number; proposals: number };
  } | null;
  presets: PanelPreset[];
  /** `contextWindowMissing`: the model has no context window configured; `modelOffline`: its service took it out of service. Either way it cannot be selected. */
  models: Array<{
    id: string; teamId: string; teamName: string; name: string; version: number;
    /** The model the configuration calls, shown under the name where it differs: the console's and the phone's rule (relay-client's modelDetail), with no provider. */
    model: string;
    contextWindow?: number; maxTokens?: number; vision?: boolean; reasoningEfforts?: string[];
    contextWindowMissing: boolean; modelOffline: boolean;
  }>;
  plugins: PanelPlugin[];
  skills: PanelSkill[];
}

/** A space the member may read: its actual folder in this computer's copy, and whether that copy holds it. */
export interface KnowledgeSpace { teamId: string; id: string; name: string; documents: number; synced: boolean; /** Absolute local path; empty until the first sync that lays out the copy. */ path?: string }
/** A document of the copy that matches a search: where it is, and the words around the first match. */
export interface KnowledgeHit {
  documentId: string; version: number; title: string;
  /** The space and the folders inside it, as the copy names them. */
  place: string[];
  /** Up to about 160 characters of its text around the first match, or its opening when only the title matches. */
  snippet: string;
  /** Found by the server in a space this computer does not sync: it has no copy to cite, only the console to open. */
  online?: true;
}

/**
 * Who did something, as the platform names a member: their picture's full address on this server, or null (or absent)
 * for one they have none of, drawn as the face their id picks.
 */
export interface PanelPerson { id: string; name: string | null; handle?: string | null; image?: string | null }
/**
 * What waits for the member in one team's knowledge: documents that mention them, proposals they review, their own
 * proposals (pending, or decided in the last 14 days), and other members' recent changes. Each list holds at most 10.
 */
export interface PanelInbox {
  mentions: { documentId: string; title: string; version: number; heading: string; snippet: string; updatedAt: string }[];
  proposals: { id: string; documentId: string; title: string; state: 'pending' | 'accepted' | 'declined' | 'withdrawn'; stale: boolean; reason: string; createdAt: string; decidedAt: string | null }[];
  /** Others' pending proposals to spaces the member edits: theirs to accept or decline in the console. */
  toReview: { id: string; documentId: string; title: string; author: PanelPerson; source: string; note: string; stale: boolean; createdAt: string }[];
  changes: { documentId: string; title: string; version: number; author: PanelPerson; source: string; note: string; createdAt: string }[];
}
export type PanelArtifactListName = 'mine' | 'shared';
/** One page of a team's artifacts, newest change first; `next` continues it. */
export interface PanelArtifactList {
  artifacts: { id: string; title: string; kind: string; sharing: string; owner: PanelPerson; currentVersion: number; updatedAt: string; updatedBy?: PanelPerson; via: 'you' | 'team' | null }[];
  next: string | null;
  counts: { mine: number; shared: number };
}

/** An attachment the platform now holds, as it answers an upload. */
export interface PanelKnowledgeAttached { name: string; contentType: string; size: number }

/** The largest attachment the platform stores, 20 MiB, and so the largest upload `knowledge-attach` reads. */
export const MAX_PANEL_ATTACHMENT = 20 << 20;

/** The platform's answer to a `team-api` request: its status, and its JSON (`{}` for none). */
export interface PanelTeamApiAnswer { status: number; body: unknown }
/** A version served by this DSH: `path` on its own web server, `origin` that server when the panel is not one of its pages. */
export interface PanelArtifactView { path: string; origin: string | null; expiresAt: string }
/** A document's attachments as this DSH serves them: each at `path` + its encoded name, on `origin` as above. */
export interface PanelKnowledgeFiles { path: string; origin: string | null; expiresAt: string }
/** A document as the knowledge copy on this computer holds it: the version it holds and its text, front matter and all. */
export interface PanelKnowledgeCopy { version: number; text: string }

/** How the copy stands, for the panel and `teamwork dsh status`: `lastError` carries no credentials. */
export interface KnowledgeStatus { recovery?: { directory: string; id: string }; documents: number; lastSuccess?: string; lastError?: string; spaces: KnowledgeSpace[] }

/** The knowledge copy's lines in `teamwork dsh status`. */
export function knowledgeLines(k: KnowledgeStatus) {
  const skipped = k.spaces.filter(space => !space.synced);
  return [
    `Knowledge: ${k.documents} document${k.documents === 1 ? '' : 's'}${k.lastSuccess ? `, last synced ${k.lastSuccess}` : ''}${skipped.length ? `; not syncing ${skipped.map(space => space.name).join(', ')}` : ''}`,
    ...(k.recovery ? [`Recovered knowledge files: ${k.recovery.directory}`] : []),
    ...(k.lastError ? [k.lastError] : []),
  ];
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
  /** The caller's own points in the summary period, paired with the remaining budget for its meter. */
  points: string;
  budget: PanelQuota;
}

/**
 * The member's own selected period in one team: current quota, totals, daily points/calls,
 * DSH attribution, and models/meters. Both reads are in the caller's own scope; DSH rows
 * are absent when an older server cannot provide them.
 */
export interface PanelTeamUsage {
  since: string;
  until?: string;
  timezone?: string;
  computers?: Array<{ id: string; name: string; calls: number; points: string; input: number; output: number }>;
  /** Points are decimal strings; calls without a price yet are counted in `unpriced` instead. Input includes cache
   * reads, and output includes reasoning. */
  totals: { calls: number; points: string; unpriced: number; input: number; cacheRead: number; output: number; reasoning: number };
  /** Every calendar day of the period on this computer, oldest first, spent on or not. */
  days: Array<{ day: string; calls: number; points: string }>;
  /** Most points first; a meter's `labels` name it in each language its edition registered. */
  sources: Array<{ kind: 'model' | 'meter'; name: string; labels: Record<string, string>; calls: number; points: string; input?: number; output?: number }>;
  budget: PanelQuota;
  nearLimit: Array<{ scope: 'team' | 'member' | 'provider'; period: 'day' | 'month'; threshold: number }>;
}

export interface PanelProfile {
  id: string;
  handle?: string | null;
  email: string | null;
  name: string | null;
  image: string | null;
  locale: Locale | null;
}

/** What the host half implements for the routes. Each throws an `Error` whose message is shown to the member. */
export type PanelAccessMode = 'team' | 'selected' | 'all';
export interface PanelAccess {
  teams: { id: string; name: string; enabled: boolean; workspace?:string; relocated?: {previous:string;candidates:{id:string;path:string}[]} }[];
  /** Only a verified personal account can configure remote workspaces on this computer. */
  remote: { mode: PanelAccessMode; workspaceIds: string[]; workspaces: { id: string; title: string; path: string }[] } | null;
}
export type PanelAccessChange = {teamId:string;relocatedId:string} | { teamId: string; enabled: boolean } | { mode: PanelAccessMode; workspaceIds: string[] };
export type UpdateState = { current: string; target?: string; status: 'current' | 'available' | 'unsupported' | 'incompatible' | 'failed' | 'upgradeFailed' | 'restart' | 'applied' | 'unknown' };
export interface PanelOps {
  readAccess(): Promise<PanelAccess>;
  setAccess(change: PanelAccessChange): Promise<PanelAccess>;
  saveSidebar?(value: unknown): Promise<void>;
  summary(teamId: string): Promise<PanelSummary>;
  teamUsage(teamId: string, days?: number): Promise<PanelTeamUsage>;
  profile(): Promise<PanelProfile>;
  updateProfile(input: { name?: string | null; locale: Locale }): Promise<PanelProfile>;
  state(sessionId: string | undefined): Promise<PanelState>;
  /** The sign-in page; `automatic` when the code comes back to this DSH by itself (src/login-callback.ts). */
  login(manual?: boolean): Promise<{ url: string; automatic: boolean }>;
  authorize(code: string): Promise<void>;
  sync(): Promise<void>;
  /** Incrementally refreshes only the platform-to-local knowledge copy, not team configuration. */
  syncKnowledge(): Promise<void>;
  acknowledgeKnowledgeRecovery(id: string): Promise<void>;
  logout(): Promise<void>;
  /** What signing out would remove from and keep on this computer, for the confirmation. */
  signOutPreview(): Promise<PanelSignOutPreview>;
  /** Chooses whether the knowledge copy holds a space, then syncs. */
  chooseKnowledgeSpace(spaceId: string, synced: boolean): Promise<void>;
  /** Searches team `teamId`'s documents in the copy on this computer. */
  searchKnowledge(teamId: string, query: string): Promise<KnowledgeHit[]>;
  /** One page of team `teamId`'s artifacts, read from the server. */
  artifacts(teamId: string, list: PanelArtifactListName, before?: string): Promise<PanelArtifactList>;
  /** A request of the platform as the member themself, which `teamApiAllowed` (src/team-api.ts) admits: its status and JSON. */
  teamApi(method: string, path: string, query: string, body: unknown): Promise<PanelTeamApiAnswer>;
  /** Where this DSH serves a version of an artifact for the panel's frame, and until when; `parent` is the panel's origin. */
  artifactView(teamId: string, artifactId: string, version: number, parent?: string): Promise<PanelArtifactView>;
  /** Where this DSH serves document `documentId`'s attachments, from the copy when it holds them, else the platform. */
  knowledgeFiles(teamId: string, documentId: string): Promise<PanelKnowledgeFiles>;
  /** Document `documentId` as the copy on this computer holds it, or null when it holds none. */
  knowledgeCopy(teamId: string, documentId: string): Promise<PanelKnowledgeCopy | null>;
  /** Uploads a file as an attachment of a document, as the member themself; the platform says whether they may. */
  knowledgeAttach(teamId: string, documentId: string, name: string, bytes: Uint8Array): Promise<PanelKnowledgeAttached>;
  /** Sets a team's default workspace: where DSH started, or one of DSH's workspaces (the panel picks from DSH's own menu). */
  setWorkspace(teamId: string, path: string): Promise<void>;
  /** Points the plugin at another server, or back to the default with `null`; signs out of the current one. */
  setServer(server: string | null): Promise<void>;
  /** Selects a team model or preset for the session; returns what changed. */
  use(sessionId: string, id: string): Promise<string>;
  /** Installs a pinned plugin at exactly the version the member confirmed. */
  install(id: string, version: string): Promise<string>;
  /** Installs a pinned plugin as `install` does, first uninstalling the bundle of the same package this profile has. */
  replacePlugin(id: string, version: string): Promise<string>;
  selfUpdate(target?: string, refresh?: boolean): Promise<UpdateState>;
  /**
   * Removes a third-party bundle from this DSH profile (`name`, never Teamwork itself) and, for a team plugin
   * (`teamId` and `id`), its install record; with no such bundle it only drops the record.
   */
  uninstallPlugin(teamId: string | null, id: string | null, name: string): Promise<string>;
  /** Withdraws a preset, plugin, skill or MCP server the member shared; anyone's install of it stays. Someone else's is refused. */
  withdraw(teamId: string, id: string): Promise<string>;
  /** Turns a third-party bundle of this DSH profile (never Teamwork itself) on or off. */
  setPluginEnabled(name: string, enabled: boolean): Promise<string>;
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
  /** The skills DSH reads from this computer's shared agents root; team skills live elsewhere and never appear. */
  localSkills(): Promise<PanelLocalSkill[]>;
  /** Packs and checks one local skill, by its folder's name; nothing leaves this computer until `shareSkill`. */
  prepareSkillShare(teamId: string, localId: string): Promise<PanelSkillPreview>;
  /** Uploads a prepared skill and publishes it in the member's name, then syncs. It installs nowhere. */
  shareSkill(input: PanelSkillShareInput): Promise<PanelShareResult>;
  discardSkillShare(previewId: string): Promise<void>;
  /** The servers configured in DSH's own MCP settings on this computer. */
  localMcp(): Promise<PanelLocalMcp[]>;
  /** The member's own MCP servers in a team, to publish a new version of one. */
  mcpTargets(teamId: string): Promise<PanelMcpTarget[]>;
  /** Publishes an MCP template in the member's name, then syncs; the server refuses one that holds a secret. */
  shareMcp(input: PanelMcpShareInput): Promise<PanelShareResult>;
  /** The team's presets and plugins, each with how this computer has it. */
  catalog(teamId: string): Promise<PanelCatalogItem[]>;
  /** Installs a team preset or plugin on this computer alone, or takes it off this computer with null, then syncs. */
  here(teamId: string, id: string, keep: PanelKeep | null): Promise<void>;
  /** Stores one credential of a team MCP server installed here in DSH's store, or deletes it with an empty value; the value is never returned. */
  setCredential(teamId: string, id: string, ref: string, value: string): Promise<void>;
  /** Accepts where a held version of a team MCP server sends its credentials. */
  confirmMcp(teamId: string, id: string): Promise<void>;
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

export const ROUTE_PREFIX = '/api/teamwork';
// The native Web tunnel sets it on the one request each tunnel carries, replacing any inbound value (src/web-relay.ts).
// Presence can only deny; it never grants access.
export const REMOTE_PANEL_HEADER = 'x-teamwork-remote-web';
// What only this computer's owner may change: access, the PIN, native Web and phones. A browser must send a loopback
// Origin on the listener's own protocol and port; a request with no Origin needs its carrier's word (`localCaller`).
const localManagement = new Set(['self-update', 'access', 'set-access', 'owner-pin', 'native-web', 'native-web-disconnect', 'pair-phone', 'decide-phone', 'revoke-phone']);


/** The shape `connection.fetch.register` takes (`@deepseek-ai/dsh-client-connection`). */
export interface FetchRoute {
  path: string;
  methods: Array<'GET' | 'HEAD' | 'POST'>;
  requestBody: 'buffered' | 'streaming';
  fetch(request: Request): Promise<Response>;
}

/** A request's body, read until it passes `most` bytes: then null, the rest left unread. */
async function readCapped(request: Request, most: number): Promise<Uint8Array | null> {
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.length;
      if (size > most) return null;
      chunks.push(part.value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) { out.set(chunk, at); at += chunk.length; }
  return out;
}

const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value ?? null), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

/** The host's words the routes themselves use, and the request scope that sets their language. */
export interface RouteVoice {
  say(key: 'request.localSettings' | 'request.invalid' | 'request.failed' | 'request.missing' | 'profile.nameTooLong' | 'profile.badLocale' | RouteField, values?: Record<string, string>): string;
  /** Runs one request in the panel's language, using the browser's resolved locale when supplied. */
  speak<T>(answer: () => T, locale?: Locale): T;
}
type RouteField = 'field.team' | 'field.code' | 'field.server' | 'field.session' | 'field.config' | 'field.plugin' | 'field.version' | 'field.device' | 'field.key' | 'field.email' | 'field.workspace' | 'field.space' | 'field.artifact' | 'field.document';


/**
 * Whether a request with no Origin is DSH Desktop's own window: a Desktop profile whose listener is on loopback and
 * trusts no remote authority, reached under that listener's own Host. Connection has admitted it as the owner; native
 * Web, the one remote path onto such a listener, marks what it forwards and is refused before this is asked.
 */
export function desktopWindowRequest(request: Request, listener: URL | null, host: { desktop: boolean; remoteAuthorities: boolean | undefined }) {
  return host.desktop && host.remoteAuthorities === false && !!listener && localPanelOrigin(listener) && request.headers.get('host') === listener.host;
}

export function panelRoutes(ops: PanelOps, voice: RouteVoice, hostOrigin?: () => string | null, localCaller?: (request: Request, listener: URL | null) => boolean): FetchRoute[] {
  const { say } = voice;
  const text = (value: unknown, field: RouteField) => {
    if (typeof value !== 'string' || !value.trim()) throw new Error(say('request.missing', { field: say(field) }));
    return value.trim();
  };
  /** What a request asks this computer to keep of an item; null takes it off. */
  const keepOf = (value: unknown): PanelKeep | null => {
    if (value === null) return null;
    const keep = value as { mode?: unknown; version?: unknown } | undefined;
    if (keep?.mode === 'latest' && keep.version === undefined) return { mode: 'latest' };
    if (keep?.mode === 'pinned' && Number.isSafeInteger(keep.version) && (keep.version as number) >= 1) return { mode: 'pinned', version: keep.version as number };
    throw new Error(say('request.invalid'));
  };
  /** An MCP template as the panel sends it; its rules (an address, no literal secret) are the server's to check. */
  const mcpTemplate = (value: unknown): PanelMcpTemplate => {
    const data = value as Partial<PanelMcpTemplate> | undefined;
    const strings = (record: unknown) => !!record && typeof record === 'object' && Object.values(record).every(v => typeof v === 'string');
    if (!data || typeof data.serverName !== 'string' || data.transport !== 'streamable-http' || typeof data.url !== 'string' || typeof data.description !== 'string'
      || !strings(data.headers) || !Array.isArray(data.credentials)
      || !data.credentials.every(c => !!c && typeof c.ref === 'string' && typeof c.label === 'string' && (c.help === undefined || typeof c.help === 'string')))
      throw new Error(say('request.invalid'));
    return { serverName: data.serverName, transport: 'streamable-http', url: data.url, headers: data.headers as Record<string, string>,
      credentials: data.credentials.map(c => ({ ref: c.ref, label: c.label, ...(c.help ? { help: c.help } : {}) })), description: data.description };
  };
  const post = (name: string, handle: (body: Record<string, unknown>) => unknown): FetchRoute => ({
    path: `${ROUTE_PREFIX}/${name}`,
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: (request) => {
      const locale = request.headers.get('x-teamwork-locale');
      return voice.speak(async () => {
        const origin = request.headers.get('origin');
        const site = request.headers.get('sec-fetch-site');
        if (localManagement.has(name) && request.headers.has(REMOTE_PANEL_HEADER)) return json({ error: say('request.localSettings') }, 403);
        const settings = localManagement.has(name);
        if (settings) {
          // The Host's fetch dispatcher may normalize request.url. Trust its listening origin, not a forwarded header.
          let local = false;
          try {
            const listener = hostOrigin?.();
            const expected = new URL(listener ?? request.url);
            if (origin === null) {
              local = !site && localCaller?.(request, listener ? expected : null) === true;
            } else {
              const actual = new URL(origin);
              local = localPanelOrigin(actual) && localPanelOrigin(expected) && actual.origin === origin &&
                (listener ? actual.protocol === expected.protocol && actual.port === expected.port : actual.origin === expected.origin);
            }
          } catch { /* missing or malformed origins are never local authority */ }
          if (!local) return json({ error: say('request.localSettings') }, 403);
        }
        if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json'
          || (site && site !== 'same-origin')
          || (!settings && origin && site !== 'same-origin' && origin !== new URL(request.url).origin)) {
          return json({ error: say('request.invalid') }, 403);
        }
        let body: Record<string, unknown> = {};
        try {
          const raw = await request.text();
          if (raw) body = JSON.parse(raw);
        } catch {
          return json({ error: say('request.invalid') }, 400);
        }
        try {
          return json((await handle(body)) ?? {});
        } catch (error) {
          return json({ error: (error as Error).message || say('request.failed') }, 400);
        }
      }, locale ? pickLocale(locale) : undefined);
    },
  });
  // A file to attach goes as its bytes, not as JSON: the team, document and name are the query. Its type is not one a
  // form may send, so another site's page cannot post one without the browser asking this DSH first.
  const attach: FetchRoute = {
    path: `${ROUTE_PREFIX}/knowledge-attach`,
    methods: ['POST'],
    // Streamed, so a body past the limit is refused as it arrives rather than held whole first.
    requestBody: 'streaming',
    fetch: (request) => {
      const locale = request.headers.get('x-teamwork-locale');
      return voice.speak(async () => {
        const site = request.headers.get('sec-fetch-site');
        const origin = request.headers.get('origin');
        if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/octet-stream'
          || (site && site !== 'same-origin')
          || (origin && site !== 'same-origin' && origin !== new URL(request.url).origin)) {
          return json({ error: say('request.invalid') }, 403);
        }
        try {
          const query = new URL(request.url).searchParams;
          const name = query.get('name') ?? '';
          if (!name || name.length > 255 || /[/\\\u0000-\u001f]/.test(name)) throw new Error(say('request.invalid'));
          const declared = Number(request.headers.get('content-length') ?? '0');
          if (declared > MAX_PANEL_ATTACHMENT) throw new Error(say('request.invalid'));
          const bytes = await readCapped(request, MAX_PANEL_ATTACHMENT);
          if (!bytes?.length) throw new Error(say('request.invalid'));
          return json(await ops.knowledgeAttach(text(query.get('team'), 'field.team'), text(query.get('document'), 'field.document'), name, bytes));
        } catch (error) {
          // The platform's refusal code (`knowledge_name_taken`, `knowledge_team_full`, …), so the panel words it.
          const code = typeof (error as { code?: unknown }).code === 'string' ? (error as { code: string }).code : '';
          return json({ error: (error as Error).message || say('request.failed'), ...(code ? { code } : {}) }, 400);
        }
      }, locale ? pickLocale(locale) : undefined);
    },
  };
  const session = (body: Record<string, unknown>) => (typeof body.sessionId === 'string' && body.sessionId ? body.sessionId : undefined);
  return [
    attach,
    post('state', (body) => ops.state(session(body))),
    post('access', () => ops.readAccess()),
    post('set-access', body => {
      if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 2) throw new Error(say('request.invalid'));
      if (typeof body.enabled === 'boolean' && 'teamId' in body) return ops.setAccess({ teamId: text(body.teamId, 'field.team'), enabled: body.enabled });
      if (typeof body.relocatedId === 'string' && 'teamId' in body) return ops.setAccess({teamId:text(body.teamId,'field.team'),relocatedId:body.relocatedId});
      const { mode, workspaceIds } = body;
      if ((mode !== 'team' && mode !== 'selected' && mode !== 'all') || !Array.isArray(workspaceIds)
        || workspaceIds.some(id => typeof id !== 'string' || !id.trim() || id.length > 256) || new Set(workspaceIds).size !== workspaceIds.length
        || (mode !== 'selected' && workspaceIds.length)) throw new Error(say('request.invalid'));
      return ops.setAccess({ mode, workspaceIds });
    }),
    post('sidebar', body => { if (!ops.saveSidebar) throw new Error(say('request.failed')); return ops.saveSidebar(body.preferences); }),
    post('profile', () => ops.profile()),
    post('summary', (body) => ops.summary(text(body.teamId, 'field.team'))),
    post('team-usage', (body) => {
      if (body.days !== undefined && ![7, 30, 90].includes(Number(body.days))) throw new Error('Invalid usage period');
      return ops.teamUsage(text(body.teamId, 'field.team'), body.days === undefined ? undefined : Number(body.days));
    }),
    post('update-profile', (body) => {
      if (body.name !== undefined && body.name !== null && (typeof body.name !== 'string' || body.name.length > 80)) throw new Error(say('profile.nameTooLong'));
      if (body.locale !== 'en' && body.locale !== 'zh-CN') throw new Error(say('profile.badLocale'));
      return ops.updateProfile(body.name === undefined ? { locale: body.locale } : { name: body.name as string | null, locale: body.locale });
    }),
    post('login', (body) => ops.login(body.manual === true)),
    post('authorize', (body) => ops.authorize(text(body.code, 'field.code'))),
    post('sync', () => ops.sync()),
    post('knowledge-recovery-ack', body => {
      if (typeof body.id !== 'string' || !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(body.id)) throw new Error(say('request.invalid'));
      return ops.acknowledgeKnowledgeRecovery(body.id);
    }),
    post('knowledge-sync', () => ops.syncKnowledge()),
    post('logout', () => ops.logout()),
    post('sign-out-preview', () => ops.signOutPreview()),
    post('knowledge-search', (body) => {
      if (typeof body.query !== 'string' || body.query.length > 200) throw new Error(say('request.invalid'));
      return ops.searchKnowledge(text(body.teamId, 'field.team'), body.query);
    }),
    post('team-artifacts', (body) => {
      if (body.list !== 'mine' && body.list !== 'shared') throw new Error(say('request.invalid'));
      if (body.before !== undefined && (typeof body.before !== 'string' || body.before.length > 100)) throw new Error(say('request.invalid'));
      return ops.artifacts(text(body.teamId, 'field.team'), body.list, body.before as string | undefined);
    }),
    post('team-api', (body) => {
      const query = body.query ?? '';
      if (typeof body.method !== 'string' || typeof body.path !== 'string' || body.path.length > 400 || typeof query !== 'string' || query.length > 1000)
        throw new Error(say('request.invalid'));
      return ops.teamApi(body.method, body.path, query, body.body);
    }),
    post('artifact-view', (body) => {
      if (typeof body.version !== 'number' || !Number.isInteger(body.version) || body.version < 1) throw new Error(say('request.invalid'));
      return ops.artifactView(text(body.teamId, 'field.team'), text(body.artifactId, 'field.artifact'), body.version, typeof body.parent === 'string' ? body.parent : undefined);
    }),
    post('knowledge-files', (body) => ops.knowledgeFiles(text(body.teamId, 'field.team'), text(body.documentId, 'field.document'))),
    post('knowledge-copy', (body) => ops.knowledgeCopy(text(body.teamId, 'field.team'), text(body.documentId, 'field.document'))),
    post('knowledge-space', (body) => {
      if (typeof body.synced !== 'boolean') throw new Error(say('request.invalid'));
      return ops.chooseKnowledgeSpace(text(body.spaceId, 'field.space'), body.synced);
    }),
    // A path is taken as given, never trimmed: a folder's name may end in a space.
    post('workspace', (body) => {
      if (typeof body.path !== 'string' || !body.path) throw new Error(say('request.missing', { field: say('field.workspace') }));
      return ops.setWorkspace(text(body.teamId, 'field.team'), body.path);
    }),
    post('server', (body) => ops.setServer(body.server === null ? null : text(body.server, 'field.server'))),
    post('use', async (body) => ({ message: await ops.use(text(body.sessionId, 'field.session'), text(body.id, 'field.config')) })),
    post('install', async (body) => ({ message: await ops.install(text(body.id, 'field.plugin'), text(body.version, 'field.version')) })),
    post('replace-plugin', async (body) => ({ message: await ops.replacePlugin(text(body.id, 'field.plugin'), text(body.version, 'field.version')) })),
    post('self-update', body => ops.selfUpdate(body.target === undefined ? undefined : text(body.target, 'field.version'), body.refresh === true)),
    post('local-plugins', () => ops.localPlugins()),
    post('uninstall-plugin', async (body) => ({ message: await ops.uninstallPlugin(
      body.teamId === null || body.teamId === undefined ? null : text(body.teamId, 'field.team'),
      body.id === null || body.id === undefined ? null : text(body.id, 'field.plugin'),
      text(body.name, 'field.plugin'),
    ) })),
    post('plugin-enabled', async (body) => {
      if (typeof body.enabled !== 'boolean') throw new Error(say('request.invalid'));
      return { message: await ops.setPluginEnabled(text(body.name, 'field.plugin'), body.enabled) };
    }),
    post('withdraw', async (body) => ({ message: await ops.withdraw(text(body.teamId, 'field.team'), text(body.id, 'field.config')) })),
    post('prepare-share', (body) => ops.preparePluginShare(text(body.teamId, 'field.team'), text(body.name, 'field.plugin'), text(body.version, 'field.version'))),
    post('share-plugin', (body) => {
      if (typeof body.description !== 'string' || [...body.description].length > 1000 || typeof body.baseVersion !== 'number' || !Number.isInteger(body.baseVersion) || body.baseVersion < 0)
        throw new Error(say('request.invalid'));
      const input: PanelShareInput = {
        previewId: text(body.previewId, 'field.plugin'), teamId: text(body.teamId, 'field.team'),
        name: text(body.name, 'field.config'), description: body.description, baseVersion: body.baseVersion as number,
      };
      if ([...input.name].length > 120) throw new Error(say('request.invalid'));
      if (body.configId !== undefined) input.configId = text(body.configId, 'field.config');
      return ops.sharePlugin(input);
    }),
    post('discard-share', (body) => ops.discardPluginShare(text(body.previewId, 'field.plugin'))),
    post('local-presets', () => ops.localPresets()),
    post('prepare-preset-share', (body) => ops.preparePresetShare(text(body.teamId, 'field.team'), text(body.localId, 'field.config'))),
    post('share-preset', (body) => {
      if (typeof body.description !== 'string' || [...body.description].length > 1000 || typeof body.baseVersion !== 'number' || !Number.isInteger(body.baseVersion) || body.baseVersion < 0)
        throw new Error(say('request.invalid'));
      const input: PanelPresetShareInput = {
        previewId: text(body.previewId, 'field.config'), teamId: text(body.teamId, 'field.team'),
        name: text(body.name, 'field.config'), description: body.description, baseVersion: body.baseVersion,
      };
      if ([...input.name].length > 120) throw new Error(say('request.invalid'));
      if (body.configId !== undefined) input.configId = text(body.configId, 'field.config');
      return ops.sharePreset(input);
    }),
    post('discard-preset-share', (body) => ops.discardPresetShare(text(body.previewId, 'field.config'))),
    post('local-skills', () => ops.localSkills()),
    post('local-mcp', () => ops.localMcp()),
    post('prepare-skill-share', (body) => ops.prepareSkillShare(text(body.teamId, 'field.team'), text(body.localId, 'field.config'))),
    post('share-skill', (body) => {
      if (typeof body.baseVersion !== 'number' || !Number.isInteger(body.baseVersion) || body.baseVersion < 0) throw new Error(say('request.invalid'));
      const input: PanelSkillShareInput = { previewId: text(body.previewId, 'field.config'), teamId: text(body.teamId, 'field.team'), name: text(body.name, 'field.config'), baseVersion: body.baseVersion };
      if ([...input.name].length > 120) throw new Error(say('request.invalid'));
      if (body.configId !== undefined) input.configId = text(body.configId, 'field.config');
      return ops.shareSkill(input);
    }),
    post('discard-skill-share', (body) => ops.discardSkillShare(text(body.previewId, 'field.config'))),
    post('mcp-targets', (body) => ops.mcpTargets(text(body.teamId, 'field.team'))),
    post('share-mcp', (body) => {
      if (typeof body.baseVersion !== 'number' || !Number.isInteger(body.baseVersion) || body.baseVersion < 0) throw new Error(say('request.invalid'));
      const input: PanelMcpShareInput = { teamId: text(body.teamId, 'field.team'), name: text(body.name, 'field.config'), data: mcpTemplate(body.data), baseVersion: body.baseVersion };
      if ([...input.name].length > 120) throw new Error(say('request.invalid'));
      if (body.configId !== undefined) input.configId = text(body.configId, 'field.config');
      return ops.shareMcp(input);
    }),
    post('catalog', (body) => ops.catalog(text(body.teamId, 'field.team'))),
    post('here', (body) => ops.here(text(body.teamId, 'field.team'), text(body.id, 'field.config'), keepOf(body.keep))),
    post('credential', (body) => ops.setCredential(text(body.teamId, 'field.team'), text(body.id, 'field.config'), text(body.ref, 'field.config'), typeof body.value === 'string' ? body.value : '')),
    post('confirm-mcp', (body) => ops.confirmMcp(text(body.teamId, 'field.team'), text(body.id, 'field.config'))),
    post('owner-pin', body => {
      if (body.pin !== null && typeof body.pin !== 'string') throw new Error(say('request.invalid'));
      return ops.setOwnerPin(body.pin);
    }),
    post('native-web', body => {
      if (typeof body.enabled !== 'boolean') throw new Error(say('request.invalid'));
      return ops.setNativeWeb(body.enabled);
    }),
    post('native-web-disconnect', () => ops.disconnectNativeWeb()),
    post('pair-phone', () => ops.pairPhone()),
    post('decide-phone', (body) => ops.decidePhone(text(body.id, 'field.device'), body.accept === true, typeof body.safetyCode === 'string' ? body.safetyCode : undefined)),
    post('revoke-phone', (body) => ops.revokePhone(text(body.id, 'field.device'))),
  ];
}
