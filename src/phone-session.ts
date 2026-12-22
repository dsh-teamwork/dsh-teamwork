/** The paired phone's session configuration, with no credentials or desktop-default mutation. */
import type { PreviewOfficeKit, WorkspaceChanges } from './phone-files.js';
import type { PanelCatalogItem } from './panel.js';
import type { phoneCommands } from './phone-commands.js';

export type PhoneFailure = 'preview_unavailable' | 'document_too_large' | 'document_empty' | 'not_text' | 'busy' | 'not_found' | 'outside_workspace' | 'not_authenticated' | 'preset_changed' | 'preset_unavailable' | 'model_unavailable' | 'invalid_request' | 'unavailable' | 'file_name' | 'file_type' | 'file_too_large' | 'invalid_upload' | 'upload_expired' | 'upload_failed' | 'image_model_unsupported';
export class PhoneSessionError extends Error {
  constructor(readonly code: PhoneFailure, message: string = code, readonly reason?: 'access.modelTeam') { super(message); }
}
/** Only explicit, localized access refusals carry detail; never serialize underlying provider or host exceptions. */
export const phoneFailure = (error: PhoneSessionError) => ({result:{ok:false,error:{code:`teamwork/${error.code}`,
  ...(error.reason ? {message:error.message,details:{code:error.reason}} : {})}}});
export interface PhoneModel { provider: string; model: string; reasoningEffort?: string }
export interface PhoneSessionOps {
  commands?: ReturnType<typeof phoneCommands>;
  skillRequest?(method: string, request: unknown, admitted: () => boolean, pairingId: string, signal?: AbortSignal): Promise<unknown>;
  configuration(sessionId?: string): Promise<unknown>;
  selectModel(request: PhoneModel & { sessionId: string }): Promise<unknown>;
  /** Switches a session's permission preset as DSH's `/permission` does (src/phone-permission.ts). */
  selectPermission(request: { sessionId: string; preset: string; offerId?: string }): Promise<unknown>;
  /** The working directory a session's files are browsed under (src/phone-files.ts). */
  fileRoot(sessionId: string): Promise<string>;
  officeKit?(): PreviewOfficeKit | undefined;
  /** DSH's per-turn record of what a session changed, where this DSH keeps one. */
  workspaceChanges?(): WorkspaceChanges | undefined;
  check(sessionId: string): Promise<void>;
  checkImages?(sessionId: string): Promise<void>;
  accepted(sessionId: string, requestId: string): boolean | Promise<boolean>;
  /** A team's plugins and skills, each with how this computer has it (the server's ADR 0098). */
  catalogue?(teamId: string): Promise<PanelCatalogItem[]>;
}

/** DSH's own presets, by the ids the create API takes; one that fails to load is offered but blocked. */
export function phonePresets(roster: { id: string; name?: string; description?: string; broken?: string; isDefault: boolean }[]) {
  return roster.map(row => ({
    id: row.id, name: row.name ?? row.id, description: row.description ?? '', isDefault: row.isDefault,
    blocked: row.broken ? 'preset_unavailable' : null,
  }));
}
