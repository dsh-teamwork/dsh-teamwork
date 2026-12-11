import { modelLimitProblem } from './client.js';
import { isTeamProvider, teamIdOf } from './platform-models.js';
/** The mounted host preset, never a client-supplied team or a display name. */
export function validTeamPreset(snapshot, preset) {
    if (!preset)
        return;
    const team = snapshot?.teams.find(t => t.teamId === preset.teamId);
    return team?.configs.some(c => c.kind === 'preset' && c.id === preset.id) ? preset : undefined;
}
/** Models belong to this verified account on this DSH, not to the preset running a session. */
export function visibleModel(snapshot, provider, model) {
    if (!isTeamProvider(provider))
        return true;
    return !!snapshot?.teams.find(team => team.teamId === teamIdOf(provider))?.configs.some(c => c.kind === 'model' && (model === undefined || model === c.modelId) && !modelLimitProblem(c));
}
//# sourceMappingURL=session-access.js.map