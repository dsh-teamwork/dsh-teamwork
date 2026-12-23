import { describe, expect, it } from 'vitest';
import { artifactTeam } from '../src/artifact-tool.js';
import type { Snapshot } from '../src/client.js';
import { speaking } from '../src/messages.js';
const snapshot = {teams: [{teamId:'a'}, {teamId:'b'}]} as Snapshot;
describe('team session authority', () => {
  it('distinguishes a bound session from a personal session without echoing an unknown team', () => {
    const teams: Snapshot = { teams: ['Demo', 'MAGA'].map(teamName => ({ teamId: teamName.toLowerCase(), teamName, role: 'admin', configs: [] })) };
    speaking('zh-CN', () => {
      expect(() => artifactTeam(teams, 'demo', 'maga')).toThrow('当前会话属于「Demo」，无法访问「MAGA」的团队数据。请在「MAGA」工作区新建会话。');
      expect(() => artifactTeam(teams, 'demo', 'unknown')).toThrow('当前会话属于「Demo」，无法访问其他团队的数据。请在目标团队的工作区新建会话。');
      expect(() => artifactTeam(teams, undefined, 'maga')).toThrow(/尚未属于任何团队.*\/teamwork/);
    });
  });
  it('never takes a requested team as authority', () => { expect(() => artifactTeam(snapshot, undefined, 'a')).toThrow(); });
  it('rejects stale teams and cross-team requests', () => { expect(() => artifactTeam(snapshot, 'gone', undefined)).toThrow(); expect(() => artifactTeam(snapshot, 'a', 'b')).toThrow(); });
  it('accepts only the bound team', () => { expect(artifactTeam(snapshot, 'a', undefined)).toBe('a'); });
});
