/** The paired phone's session configuration, with no credentials or desktop-default mutation. */
import type { PreviewOfficeKit, WorkspaceChanges } from './phone-files.js';
import type { PanelCatalogItem, PanelKeep, PanelState } from './panel.js';

export type PhoneFailure = 'preview_unavailable' | 'document_too_large' | 'document_empty' | 'not_text' | 'busy' | 'not_found' | 'not_authenticated' | 'missing_tools' | 'missing_plugins' | 'preset_changed' | 'model_unavailable' | 'invalid_request' | 'unavailable' | 'file_name' | 'file_type' | 'file_too_large' | 'invalid_upload' | 'upload_expired' | 'upload_failed' | 'image_model_unsupported' | 'install_refused';
export class PhoneSessionError extends Error {
  constructor(readonly code: PhoneFailure, message: string = code) { super(message); }
}
export interface PhoneModel { provider: string; model: string; reasoningEffort?: string }
export interface PhoneSessionOps {
  configuration(sessionId?: string): Promise<unknown>;
  selectModel(request: PhoneModel & { sessionId: string }): Promise<unknown>;
  /** Switches a session's permission preset as DSH's `/permission` does (src/phone-permission.ts). */
  selectPermission(request: { sessionId: string; preset: string }): Promise<unknown>;
  /** The working directory a session's files are browsed under (src/phone-files.ts). */
  fileRoot(sessionId: string): Promise<string>;
  officeKit?(): PreviewOfficeKit | undefined;
  /** DSH's per-turn record of what a session changed, where this DSH keeps one. */
  workspaceChanges?(): WorkspaceChanges | undefined;
  check(sessionId: string): Promise<void>;
  checkImages?(sessionId: string): Promise<void>;
  accepted(sessionId: string, requestId: string): boolean;
  /** A team's presets and plugins, each with how this computer has it (the server's ADR 0098). */
  catalogue?(teamId: string): Promise<PanelCatalogItem[]>;
  /** Installs one on this computer, or takes it off with null, as the panel does, then syncs. */
  place?(teamId: string, configId: string, keep: PanelKeep | null): Promise<void>;
  /** Stores one credential of a team MCP server installed here, or deletes it with an empty value (src/team-mcp.ts). */
  credential?(teamId: string, configId: string, ref: string, value: string): Promise<void>;
  /** Accepts where a held version of a team MCP server sends its credentials. */
  confirmMcp?(teamId: string, configId: string): Promise<void>;
}

/** Native preset ids remain the create API's ids; team metadata only enriches their presentation. */
export function phonePresets(state: PanelState, roster: { id: string; name?: string; description?: string; broken?: string; isDefault: boolean }[]) {
  return roster.map(row => {
    const team = state.presets.find(preset => `team:${preset.teamId}:${preset.id}` === row.id);
    return {
      id: row.id, name: team?.name ?? row.name ?? row.id, description: row.description ?? '', isDefault: row.isDefault,
      ...(team ? { teamId: team.teamId, teamName: team.teamName, version: team.version, ...(team.avatar ? { avatar: team.avatar } : {}) } : {}),
      blocked: row.broken ? 'preset_unavailable' : team?.plugins.some(plugin => plugin.state !== 'ready') ? 'missing_plugins' : team?.tools.some(tool => tool.required && tool.state === 'missing') ? 'missing_tools' : null,
      tools: team?.tools ?? [], dependencies: team?.plugins.map(plugin => ({ name: plugin.name, version: plugin.version, state: plugin.state })) ?? [],
    };
  });
}
