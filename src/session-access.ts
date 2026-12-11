import { modelLimitProblem, type Snapshot } from './client.js';
import { isTeamProvider, teamIdOf } from './platform-models.js';

/** The mounted host preset, never a client-supplied team or a display name. */
export function validTeamPreset<T extends { teamId: string; id: string; version: number }>(snapshot: Snapshot | undefined, preset: T | undefined | null): T | undefined {
  if (!preset) return;
  const team = snapshot?.teams.find(t => t.teamId === preset.teamId);
  return team?.configs.some(c => c.kind === 'preset' && c.id === preset.id) ? preset : undefined;
}

/** Models belong to this verified account on this DSH, not to the preset running a session. */
export function visibleModel(snapshot: Snapshot | undefined, provider: string, model?: string): boolean {
  if (!isTeamProvider(provider)) return true;
  return !!snapshot?.teams.find(team => team.teamId === teamIdOf(provider))?.configs.some(c => c.kind === 'model' && (model === undefined || model === c.modelId) && !modelLimitProblem(c));
}
