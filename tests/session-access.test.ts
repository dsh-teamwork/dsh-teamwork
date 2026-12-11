import { expect, it } from 'vitest';
import { validTeamPreset, visibleProvider } from '../src/session-access.js';
import type { Snapshot } from '../src/client.js';
const mounted = {teamId:'alpha', id:'assistant', version:2};
const all = {teams:['alpha','bravo'].map(teamId => ({teamId, configs:[{kind:'preset', id:'assistant', version:2}]}))} as Snapshot;
it('uses the current enabled team, stable preset id across normal updates for model access', () => {
  expect(validTeamPreset(all, mounted)).toBe(mounted);
  const older = {...mounted,version:1};
  expect(validTeamPreset(all,older)).toBe(older);
  expect(validTeamPreset({teams:[{...all.teams[0]!,configs:[]},all.teams[1]!]},older)).toBeUndefined();
  for (const p of [undefined, {...mounted, id:'Team assistant'}]) expect(validTeamPreset(all,p)).toBeUndefined();
  const revoked=validTeamPreset({teams:all.teams.slice(1)},mounted);
  expect(revoked).toBeUndefined();
  expect(visibleProvider('teamwork-platform-alpha',revoked)).toBe(false);
  expect(visibleProvider('teamwork-platform-alpha',mounted)).toBe(true);
  expect(visibleProvider('teamwork-platform-bravo',mounted)).toBe(false);
  expect(visibleProvider('local',revoked)).toBe(true);
});
