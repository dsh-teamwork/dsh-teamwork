import { ROUTE_PREFIX, type PanelCatalogItem, type PanelKeep, type PanelLocalPlugin, type PanelLocalPreset, type PanelPairingOffer, type PanelPresetPreview, type PanelPresetShareInput, type PanelShareInput, type PanelSharePreview, type PanelShareResult, type PanelSignOutPreview, type PanelLocalMcp, type PanelLocalSkill, type PanelSkillPreview, type PanelSkillShareInput, type PanelMcpTarget, type PanelMcpShareInput, type PanelState, type PanelProfile, type PanelSummary, type PanelTeamUsage, type KnowledgeHit, type PanelArtifactList, type PanelArtifactListName, type PanelArtifactView, type PanelKnowledgeCopy, type PanelKnowledgeAttached, type PanelKnowledgeFiles, type PanelTeamApiAnswer } from '../panel.js';
import type { PanelAccess, PanelAccessChange } from '../panel.js';
import type { Locale } from '../locale.js';

/** A request that never reached the host's answer; the panel words it in its own language. */
export class HostUnreachable extends Error {
  constructor(readonly reason: 'offline' | 'not-loaded' | 'status', readonly status?: number) { super(reason); }
}

// Relative to the page, like the host's own calls, so a DSH served under a path still reaches it.
const base = ROUTE_PREFIX.slice(1) + '/';
let requestLocale: Locale | undefined;

/** The panel's resolved language, so host responses follow the same account-or-DSH choice as the visible UI. */
export function setRequestLocale(locale: Locale) { requestLocale = locale; }

async function call<T>(route: string, payload: Record<string, unknown> = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(base + route, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(requestLocale ? { 'x-teamwork-locale': requestLocale } : {}) },
      body: JSON.stringify(payload),
      credentials: 'same-origin',
    });
  } catch {
    throw new HostUnreachable('offline');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 404 && !data) throw new HostUnreachable('not-loaded');
    // The host words its own errors in the member's language (src/messages.ts).
    if (data?.error) throw new Error(data.error);
    throw new HostUnreachable('status', response.status);
  }
  return data as T;
}

/** The platform refused a `team-api` request: its status and code (`artifact_not_found`, `artifact_sharing_widened`, …). */
export class TeamApiError extends Error {
  constructor(readonly status: number, readonly code: string) { super(code || `HTTP ${status}`); }
}

/** A request of the platform as the member, through this DSH, which holds the token (src/team-api.ts says which pass). */
async function team<T>(method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, options: { query?: Record<string, string>; body?: unknown } = {}): Promise<T> {
  const answer = await call<PanelTeamApiAnswer>('team-api', {
    method, path, query: options.query ? new URLSearchParams(options.query).toString() : '', ...(options.body === undefined ? {} : { body: options.body }),
  });
  if (answer.status >= 400) {
    const code = answer.body && typeof answer.body === 'object' && typeof (answer.body as { error?: unknown }).error === 'string' ? (answer.body as { error: string }).error : '';
    throw new TeamApiError(answer.status, code);
  }
  return answer.body as T;
}

/** Uploads a file as an attachment of a document, as the member; a refusal is a `TeamApiError` with the platform's code. */
async function attachKnowledge(teamId: string, documentId: string, file: File): Promise<PanelKnowledgeAttached> {
  let response: Response;
  try {
    response = await fetch(`${base}knowledge-attach?${new URLSearchParams({ team: teamId, document: documentId, name: file.name })}`, {
      method: 'POST',
      headers: { 'content-type': 'application/octet-stream', ...(requestLocale ? { 'x-teamwork-locale': requestLocale } : {}) },
      body: file,
      credentials: 'same-origin',
    });
  } catch {
    throw new HostUnreachable('offline');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 404 && !data) throw new HostUnreachable('not-loaded');
    if (typeof data?.code === 'string') throw new TeamApiError(response.status, data.code);
    if (data?.error) throw new Error(data.error);
    throw new HostUnreachable('status', response.status);
  }
  return data as PanelKnowledgeAttached;
}

export const api = {
  selfUpdate: (target?: string, refresh = false) => call<import('../panel.js').UpdateState>('self-update', { target, refresh }),
  readAccess: () => call<PanelAccess>('access'),
  setAccess: (change: PanelAccessChange) => call<PanelAccess>('set-access', { ...change }),
  saveSidebar: (preferences: import('../sidebar-types.js').SidebarPreferences) => call<void>('sidebar', { preferences }),
  summary: (teamId: string) => call<PanelSummary>('summary', { teamId }),
  teamUsage: (teamId: string, days = 30) => call<PanelTeamUsage>('team-usage', { teamId, days }),
  profile: () => call<PanelProfile>('profile'),
  state: (sessionId: string | undefined) => call<PanelState>('state', { sessionId }),
  /** `manual`: no loopback return, so the page shows the code to paste, for a browser on another computer. */
  login: (manual = false) => call<{ url: string; automatic: boolean }>('login', manual ? { manual: true } : {}),
  authorize: (code: string) => call('authorize', { code }),
  sync: () => call('sync'),
  syncKnowledge: () => call<void>('knowledge-sync'),
  acknowledgeKnowledgeRecovery: (id: string) => call<void>('knowledge-recovery-ack', { id }),
  logout: () => call('logout'),
  signOutPreview: () => call<PanelSignOutPreview>('sign-out-preview'),
  chooseKnowledgeSpace: (spaceId: string, synced: boolean) => call<void>('knowledge-space', { spaceId, synced }),
  searchKnowledge: (teamId: string, query: string) => call<KnowledgeHit[]>('knowledge-search', { teamId, query }),
  team,
  /** Where this DSH serves a version for the panel's frame; the page's address names the frame's one parent. */
  artifactView: (teamId: string, artifactId: string, version: number) => call<PanelArtifactView>('artifact-view', { teamId, artifactId, version, parent: location.href }),
  knowledgeFiles: (teamId: string, documentId: string) => call<PanelKnowledgeFiles>('knowledge-files', { teamId, documentId }),
  knowledgeCopy: (teamId: string, documentId: string) => call<PanelKnowledgeCopy | null>('knowledge-copy', { teamId, documentId }),
  attachKnowledge,
  artifacts: (teamId: string, list: PanelArtifactListName, before?: string) => call<PanelArtifactList>('team-artifacts', { teamId, list, ...(before ? { before } : {}) }),
  setWorkspace: (teamId: string, path: string) => call<void>('workspace', { teamId, path }),
  setServer: (server: string | null) => call('server', { server }),
  use: (sessionId: string, id: string) => call<{ message: string }>('use', { sessionId, id }),
  install: (id: string, version: string) => call<{ message: string }>('install', { id, version }),
  replacePlugin: (id: string, version: string) => call<{ message: string }>('replace-plugin', { id, version }),
  localPlugins: () => call<PanelLocalPlugin[]>('local-plugins'),
  uninstallPlugin: (teamId: string | null, id: string | null, name: string) => call<{ message: string }>('uninstall-plugin', { teamId, id, name }),
  setPluginEnabled: (name: string, enabled: boolean) => call<{ message: string }>('plugin-enabled', { name, enabled }),
  withdraw: (teamId: string, id: string) => call<{ message: string }>('withdraw', { teamId, id }),
  prepareShare: (teamId: string, name: string, version: string) => call<PanelSharePreview>('prepare-share', { teamId, name, version }),
  sharePlugin: (input: PanelShareInput) => call<PanelShareResult>('share-plugin', { ...input }),
  discardShare: (previewId: string) => call<void>('discard-share', { previewId }),
  localPresets: () => call<PanelLocalPreset[]>('local-presets'),
  preparePresetShare: (teamId: string, localId: string) => call<PanelPresetPreview>('prepare-preset-share', { teamId, localId }),
  sharePreset: (input: PanelPresetShareInput) => call<PanelShareResult>('share-preset', { ...input }),
  discardPresetShare: (previewId: string) => call<void>('discard-preset-share', { previewId }),
  localSkills: () => call<PanelLocalSkill[]>('local-skills'),
  localMcp: () => call<PanelLocalMcp[]>('local-mcp'),
  prepareSkillShare: (teamId: string, localId: string) => call<PanelSkillPreview>('prepare-skill-share', { teamId, localId }),
  shareSkill: (input: PanelSkillShareInput) => call<PanelShareResult>('share-skill', { ...input }),
  discardSkillShare: (previewId: string) => call<void>('discard-skill-share', { previewId }),
  mcpTargets: (teamId: string) => call<PanelMcpTarget[]>('mcp-targets', { teamId }),
  shareMcp: (input: PanelMcpShareInput) => call<PanelShareResult>('share-mcp', { ...input }),
  catalog: (teamId: string) => call<PanelCatalogItem[]>('catalog', { teamId }),
  here: (teamId: string, id: string, keep: PanelKeep | null) => call<void>('here', { teamId, id, keep }),
  credential: (teamId: string, id: string, ref: string, value: string) => call<void>('credential', { teamId, id, ref, value }),
  confirmMcp: (teamId: string, id: string) => call<void>('confirm-mcp', { teamId, id }),
  setOwnerPin: (pin: string | null) => call<void>('owner-pin', { pin }),
  setNativeWeb: (enabled: boolean) => call<void>('native-web', { enabled }),
  disconnectNativeWeb: () => call<void>('native-web-disconnect'),
  pairPhone: () => call<PanelPairingOffer>('pair-phone', {}),
  decidePhone: (id: string, accept: boolean) => call<void>('decide-phone', { id, accept }),
  revokePhone: (id: string) => call<void>('revoke-phone', { id }),
};
