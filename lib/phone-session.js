import { z } from 'zod';
const contextId = z.string().min(1).max(256);
export const modelContext = z.object({ sessionId: contextId.optional(), agentPreset: contextId.optional() }).strict()
    .refine(value => !value.sessionId || !value.agentPreset);
export class PhoneSessionError extends Error {
    code;
    reason;
    constructor(code, message = code, reason) {
        super(message);
        this.code = code;
        this.reason = reason;
    }
}
/** Only explicit, localized access refusals carry detail; never serialize underlying provider or host exceptions. */
export const phoneFailure = (error) => ({ result: { ok: false, error: { code: `teamwork/${error.code}`,
            ...(error.reason ? { message: error.message, details: { code: error.reason } } : {}) } } });
/** Native preset ids remain the create API's ids; team metadata only enriches their presentation. */
export function phonePresets(state, roster) {
    return roster.map(row => {
        const team = state.presets.find(preset => `team:${preset.teamId}:${preset.id}` === row.id);
        return {
            id: row.id, name: team?.name ?? row.name ?? row.id, description: row.description ?? '', isDefault: row.isDefault,
            ...(team ? { teamId: team.teamId, teamName: team.teamName, version: team.version, ...(team.avatar ? { avatar: team.avatar } : {}) } : {}),
            blocked: row.broken ? 'preset_unavailable' : team?.tools.some(tool => tool.required && tool.state === 'missing') ? 'missing_tools' : null,
            tools: team?.tools ?? [],
        };
    });
}
//# sourceMappingURL=phone-session.js.map