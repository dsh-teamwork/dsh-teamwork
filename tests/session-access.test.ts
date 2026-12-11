import { expect, it } from 'vitest';
import { validTeamPreset, visibleModel } from '../src/session-access.js';
import type { Snapshot } from '../src/client.js';
const mounted = {teamId:'alpha', id:'assistant', version:2};
const all = {teams:['alpha','bravo'].map(teamId => ({teamId, configs:[{kind:'preset', id:'assistant', version:2}]}))} as Snapshot;
it('uses the current enabled team, stable preset id across normal updates for team data', () => {
  expect(validTeamPreset(all, mounted)).toBe(mounted);
  const older = {...mounted,version:1};
  expect(validTeamPreset(all,older)).toBe(older);
  expect(validTeamPreset({teams:[{...all.teams[0]!,configs:[]},all.teams[1]!]},older)).toBeUndefined();
  for (const p of [undefined, {...mounted, id:'Team assistant'}]) expect(validTeamPreset(all,p)).toBeUndefined();
  const revoked=validTeamPreset({teams:all.teams.slice(1)},mounted);
  expect(revoked).toBeUndefined();
  expect(visibleModel(undefined,'local','l')).toBe(true);
});
it('checks a model against the verified and enabled team configuration, not the mounted preset',()=>{
  const snap={teams:all.teams.map(t=>({...t,configs:[{id:t.teamId,name:'M',kind:'model',modelId:'m',version:1,data:{contextWindow:4096}}]}))} as Snapshot;
  expect(visibleModel(snap,'teamwork-platform-alpha','m')).toBe(true);expect(visibleModel(snap,'teamwork-platform-bravo','m')).toBe(true);
  expect(visibleModel(snap,'teamwork-platform-alpha','removed')).toBe(false);expect(visibleModel(undefined,'teamwork-platform-alpha','m')).toBe(false);
});
