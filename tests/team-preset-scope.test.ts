import { describe, expect, it } from 'vitest';
import { artifactTeam } from '../src/artifact-tool.js';
import type { Snapshot } from '../src/client.js';
import { knowledgeGuide } from '../src/preset-context.js';
const snapshot = {teams: [{teamId:'a'}, {teamId:'b'}]} as Snapshot;
describe('team session authority', () => {
  it('never takes a requested team as authority', () => { expect(() => artifactTeam(snapshot, undefined, 'a')).toThrow(); });
  it('rejects stale teams and cross-team requests', () => { expect(() => artifactTeam(snapshot, 'gone', undefined)).toThrow(); expect(() => artifactTeam(snapshot, 'a', 'b')).toThrow(); });
  it('accepts only the bound team', () => { expect(artifactTeam(snapshot, 'a', undefined)).toBe('a'); });
  it('does not announce knowledge to personal sessions', () => { expect(knowledgeGuide({root:'/cache',teams:['A']})).toBe(''); });
});
