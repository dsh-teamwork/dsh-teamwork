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
/** DSH's own presets, by the ids the create API takes; one that fails to load is offered but blocked. */
export function phonePresets(roster) {
    return roster.map(row => ({
        id: row.id, name: row.name ?? row.id, description: row.description ?? '', isDefault: row.isDefault,
        blocked: row.broken ? 'preset_unavailable' : null,
    }));
}
//# sourceMappingURL=phone-session.js.map