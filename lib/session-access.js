import { isTeamProvider, teamIdOf } from './platform-models.js';
/** The mounted host preset, never a client-supplied team or a display name. */
export function validTeamPreset(snapshot, preset) {
    if (!preset)
        return;
    const team = snapshot?.teams.find(t => t.teamId === preset.teamId);
    return team?.configs.some(c => c.kind === 'preset' && c.id === preset.id && c.version === preset.version) ? preset : undefined;
}
export function visibleProvider(provider, preset) {
    return !isTeamProvider(provider) || preset?.teamId === teamIdOf(provider);
}
//# sourceMappingURL=session-access.js.map