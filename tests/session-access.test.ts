import { expect, it } from 'vitest';
import { visibleModel } from '../src/session-access.js';
import type { Snapshot } from '../src/client.js';
it('checks a model against the verified and enabled team configuration', () => {
  const snap = {teams:['alpha','bravo'].map(teamId => ({teamId,configs:[{id:teamId,name:'M',kind:'model',modelId:'m',version:1,data:{contextWindow:4096}}]}))} as Snapshot;
  expect(visibleModel(undefined,'local','l')).toBe(true);
  expect(visibleModel(snap,'teamwork-platform-alpha','m')).toBe(true);expect(visibleModel(snap,'teamwork-platform-bravo','m')).toBe(true);
  expect(visibleModel(snap,'teamwork-platform-alpha','removed')).toBe(false);expect(visibleModel(undefined,'teamwork-platform-alpha','m')).toBe(false);
});
