/** The paired phone's session configuration, with no credentials or desktop-default mutation. */
import type { PreviewOfficeKit, WorkspaceChanges } from './phone-files.js';
import type { PanelCatalogItem, PanelState } from './panel.js';
import type { phoneCommands } from './phone-commands.js';
export type PhoneFailure = 'preview_unavailable' | 'document_too_large' | 'document_empty' | 'not_text' | 'busy' | 'not_found' | 'not_authenticated' | 'missing_tools' | 'preset_changed' | 'preset_unavailable' | 'model_unavailable' | 'invalid_request' | 'unavailable' | 'file_name' | 'file_type' | 'file_too_large' | 'invalid_upload' | 'upload_expired' | 'upload_failed' | 'image_model_unsupported';
export declare class PhoneSessionError extends Error {
    readonly code: PhoneFailure;
    readonly reason?: "access.modelTeam" | "access.presetUnavailable" | undefined;
    constructor(code: PhoneFailure, message?: string, reason?: "access.modelTeam" | "access.presetUnavailable" | undefined);
}
/** Only explicit, localized access refusals carry detail; never serialize underlying provider or host exceptions. */
export declare const phoneFailure: (error: PhoneSessionError) => {
    result: {
        ok: boolean;
        error: {
            message?: string | undefined;
            details?: {
                code: "access.presetUnavailable" | "access.modelTeam";
            } | undefined;
            code: string;
        };
    };
};
export interface PhoneModel {
    provider: string;
    model: string;
    reasoningEffort?: string;
}
export interface PhoneSessionOps {
    commands?: ReturnType<typeof phoneCommands>;
    skillRequest?(method: string, request: unknown, admitted: () => boolean, pairingId: string, signal?: AbortSignal): Promise<unknown>;
    configuration(sessionId?: string): Promise<unknown>;
    selectModel(request: PhoneModel & {
        sessionId: string;
    }): Promise<unknown>;
    /** Switches a session's permission preset as DSH's `/permission` does (src/phone-permission.ts). */
    selectPermission(request: {
        sessionId: string;
        preset: string;
        offerId?: string;
    }): Promise<unknown>;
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
}
/** Native preset ids remain the create API's ids; team metadata only enriches their presentation. */
export declare function phonePresets(state: PanelState, roster: {
    id: string;
    name?: string;
    description?: string;
    broken?: string;
    isDefault: boolean;
}[]): {
    blocked: string | null;
    tools: {
        name: string;
        required: boolean;
        state: import("./panel.js").ToolState;
    }[];
    avatar?: string | undefined;
    teamId?: string | undefined;
    teamName?: string | undefined;
    version?: number | undefined;
    id: string;
    name: string;
    description: string;
    isDefault: boolean;
}[];
//# sourceMappingURL=phone-session.d.ts.map