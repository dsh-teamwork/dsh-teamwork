/**
 * The slice of DSH's browser services the panel uses, typed loosely on purpose:
 * they come from other packages' client bundles at runtime (`dsh.client.inject`
 * in package.json), and this repository does not build against their sources.
 */
export interface SessionSummary {
  id: string;
  /** The session's title, once DSH has one; `displayTitle` falls back to its folder, then its id. */
  title?: string;
  displayTitle?: string;
  retainedBy?: Record<string, number | undefined>;
  /** No turn yet: DSH keeps its start screen, which shows no command's result. */
  blank?: boolean;
}

export interface Observable<T> {
  getSnapshot(): T;
  subscribe(listener: () => void): () => void;
}

export interface Host {
  /** DSH's active interface language (`ctx.locale`), independent of the machine and Teamwork account locales. */
  locale?: Observable<{ active: string }>;
  /** Tracked for the entire client plugin lifetime, including while the panel is closed. */
  currentSession?(): string | undefined;
  /** `ctx.layout` (`@deepseek-ai/dsh-client-ui-layout`): opens a main panel without replacing the current session. */
  layout?: { selectPanel(panelId: string | null): void };
  /** `ctx.sessions` (`@deepseek-ai/dsh-api-session-controller`). */
  sessions: { list: Observable<{ byId: Record<string, SessionSummary> }> };
  /** `ctx.uiWorkspace` (`@deepseek-ai/dsh-client-ui-workspace`). */
  uiWorkspace: {
    listDirectory(path?:string,signal?:AbortSignal):Promise<DirectoryListing>;
    pickDirectory():Promise<string|null>;
    /** `prompt` fills the new session's input without sending it; `whenDraftExists` decides what happens to text already there. */
    startSession(workspaceId?: string, options?: { agentPreset?: string; prompt?: string; whenDraftExists?: 'replace' | 'append' | 'keep' }): void;
    /** Reuses the workspace's first unsent blank session, or creates one, without opening it. */
    connectWorkspace(workspaceId: string): Promise<string>;
    /** Shows a session in the conversation view and closes any panel over it. */
    openSession(sessionId: string): void;
  };
  /** `ctx.workspaces` (`@deepseek-ai/dsh-api-workspace-controller`): DSH's own workspaces, by id and folder. */
  workspaces: { create(input:{path:string}):Promise<Workspace>; list: Observable<{ items: readonly Workspace[] }> };
}

interface DirectoryEntry {name:string;path:string;hidden:boolean}
export interface DirectoryListing {path:string;crumbs:DirectoryEntry[];entries:DirectoryEntry[];truncated:boolean}

export interface Workspace { workspaceId: string; path: string; title: string; sessionIds?: readonly string[] }

/** The DSH workspace at exactly this folder, if the folder is one. */
export const workspaceAt = (dsh: Pick<Host, 'workspaces'>, path: string | null | undefined) =>
  path ? dsh.workspaces.list.getSnapshot().items.find(workspace => workspace.path === path) : undefined;

export const PANEL_ID = 'dsh-teamwork';

/**
 * The session the conversation view holds: the one the member is working in.
 * When this panel replaces the conversation the view may let go of it, so the
 * last one seen stays current until another is opened.
 */
export function currentSessionTracker(list: Host['sessions']['list']) {
  let last: string | undefined;
  return (): string | undefined => {
    const open = Object.values(list.getSnapshot().byId).find((s) => (s.retainedBy?.mainView ?? 0) > 0);
    if (open) last = open.id;
    return last;
  };
}

/** A team question never inherits the current or most recent workspace. */
export function openTeamDraft(dsh: Pick<Host, 'workspaces' | 'uiWorkspace'>, path?: string | null, prompt?: string) {
  const workspace = workspaceAt(dsh, path);
  if (!workspace?.workspaceId) return false;
  dsh.uiWorkspace.startSession(workspace.workspaceId, prompt ? { prompt, whenDraftExists: 'append' } : {});
  return true;
}
