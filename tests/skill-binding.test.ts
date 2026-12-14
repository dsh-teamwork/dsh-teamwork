import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, it } from 'vitest';
import { SkillBindings, type SkillScope } from '../src/skill-binding.js';

const scope: SkillScope = { accountId: 'alice', sessionId: '../session', epoch: 1, preset: 'personal',
  teams: [{id:'A',name:'Team A'},{id:'B',name:'Team B'}], provider:'provider', model:'model' };
const directory = mkdtempSync(join(tmpdir(), 'team-skill-'));
const bindings = new SkillBindings(directory);
afterEach(() => rmSync(directory, { force:true, recursive:true }));

it('persists a choice across devices, but rejects another device’s stale selection', () => {
  const before = bindings.context(scope);
  expect(before.teamId).toBeUndefined();
  const after = bindings.select(scope, 'A', before.revision);
  expect(new SkillBindings(directory).accepts(scope, 'A', after.revision)).toBe(true);
  expect(() => bindings.select(scope, 'B', before.revision)).toThrow('preset_changed');
  expect(bindings.accepts(scope, 'B', after.revision)).toBe(false);
  for (const changed of [{epoch:2},{accountId:'bob'},{sessionId:'other'},{preset:'other'}, {model:'other'}, {teams:scope.teams.slice(1)}]) {
    expect(bindings.accepts({...scope,...changed}, 'A', after.revision)).toBe(false);
  }
});

it('preselects a sole team without treating preselection as user consent', () => {
  const single = {...scope, teams: scope.teams.slice(0,1)};
  const initial = bindings.context(single);
  expect(initial).toMatchObject({teamId:'A', requiresDisclosure:true});
  expect(bindings.accepts(single, 'A', initial.revision)).toBe(false);
  expect(() => bindings.select(single, 'B', initial.revision)).toThrow('invalid_request');
});

it('never falls back from an unavailable fixed preset or lists other teams', () => {
  const fixed = {...scope, fixedTeam:'A'};
  const initial = bindings.context(fixed);
  expect(initial.teams).toEqual([scope.teams[0]]);
  expect(bindings.accepts(fixed,'A',initial.revision)).toBe(true);
  expect(() => bindings.select(fixed,'B',initial.revision)).toThrow('invalid_request');
  expect(() => bindings.context({...fixed,teams:scope.teams.slice(1)})).toThrow('preset_unavailable');
});
