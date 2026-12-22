import { modelLimitProblem, type Snapshot } from './client.js';
import { isTeamProvider, teamIdOf } from './platform-models.js';

/** Models belong to this verified account on this DSH: a team model while its team still offers it, and can run it. */
export function visibleModel(snapshot: Snapshot | undefined, provider: string, model?: string): boolean {
  if (!isTeamProvider(provider)) return true;
  return !!snapshot?.teams.find(team => team.teamId === teamIdOf(provider))?.configs.some(c => c.kind === 'model' && (model === undefined || model === c.modelId) && !modelLimitProblem(c));
}
