import type { Snapshot } from './client.js';
import { isTeamProvider, teamIdOf } from './platform-models.js';

/** The mounted host preset, never a client-supplied team or a display name. */
export function validTeamPreset<T extends { teamId: string; id: string; version: number }>(snapshot: Snapshot | undefined, preset: T | undefined | null): T | undefined {
  if (!preset) return;
  const team = snapshot?.teams.find(t => t.teamId === preset.teamId);
  return team?.configs.some(c => c.kind === 'preset' && c.id === preset.id && c.version === preset.version) ? preset : undefined;
}

export function visibleProvider(provider: string, preset?: { teamId: string }): boolean {
  return !isTeamProvider(provider) || preset?.teamId === teamIdOf(provider);
}
