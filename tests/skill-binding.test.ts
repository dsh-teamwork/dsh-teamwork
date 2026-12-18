import { expect, it, vi } from 'vitest';
import { SkillBindings, type SkillScope } from '../src/skill-binding.js';

const scope: SkillScope = { accountId: 'alice', sessionId: 'session', epoch: 1,
  teams: [{id:'A',name:'Team A'},{id:'B',name:'Team B'}], provider:'provider', model:'model' };

it('asks an unbound session, and the answer binds it once', () => {
  const bind = vi.fn();
  const bindings = new SkillBindings(bind);
  const before = bindings.context(scope);
  expect(before).toMatchObject({ teamId: undefined, fixed: false, requiresDisclosure: true });
  expect(bindings.accepts(scope, 'A', before.revision)).toBe(false);
  const after = bindings.select(scope, 'A', before.revision);
  expect(bind).toHaveBeenCalledTimes(1); expect(bind).toHaveBeenCalledWith('session', 'A');
  expect(after).toMatchObject({ teamId: 'A', fixed: true, requiresDisclosure: false, teams: [scope.teams[0]] });
  expect(() => bindings.select(scope, 'B', after.revision)).toThrow('preset_changed');
});

it('preselects nothing for a sole team: binding is the member’s action', () => {
  const single = { ...scope, teams: scope.teams.slice(0, 1) };
  const initial = new SkillBindings(() => {}).context(single);
  expect(initial).toMatchObject({ teamId: undefined, requiresDisclosure: true });
});

it('a bound session is never rebound, offers no other team, and refuses when its team is gone', () => {
  const bind = vi.fn();
  const bindings = new SkillBindings(bind);
  const bound = { ...scope, team: 'A' };
  const initial = bindings.context(bound);
  expect(initial.teams).toEqual([scope.teams[0]]);
  expect(initial.crossTeams).toEqual([scope.teams[1]]);
  expect(bindings.accepts(bound, 'A', initial.revision)).toBe(true);
  expect(() => bindings.select(bound, 'B', initial.revision)).toThrow('invalid_request');
  expect(bindings.select(bound, 'A', initial.revision).teamId).toBe('A');
  expect(bind).not.toHaveBeenCalled();
  for (const changed of [{ epoch: 2 }, { accountId: 'bob' }, { sessionId: 'other' }, { teams: [scope.teams[0]!, { id: 'B', name: 'Renamed' }] }]) {
    expect(bindings.accepts({ ...bound, ...changed }, 'A', initial.revision)).toBe(false);
  }
  expect(() => bindings.context({ ...bound, teams: scope.teams.slice(1) })).toThrow('preset_unavailable');
});
