/** A remembered choice is not a grant: derive the effective binding from live Host state on every use. */
import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { PhoneSessionError } from './phone-session.js';

export interface SkillScope {
  accountId: string;
  sessionId: string;
  epoch: number;
  preset: string;
  fixedTeam?: string;
  teams: {id: string; name: string; icon?: string | null}[];
  provider: string;
  model: string;
}

const digest = (parts: unknown[]) => createHash('sha256').update(JSON.stringify(parts)).digest('hex');
const saved = z.object({ teamId: z.string().min(1), stamp: z.string(), nonce: z.string() }).strict();

export class SkillBindings {
  constructor(private readonly directory: string) {}

  private path(s: SkillScope) {
    return join(this.directory, digest([s.accountId, s.sessionId]) + '.json');
  }

  private stamp(s: SkillScope) {
    return digest([s.preset, s.fixedTeam, s.provider, s.model]);
  }

  context(s: SkillScope) {
    if (!s.accountId) throw new PhoneSessionError('not_authenticated');
    if (!s.model || !s.provider) throw new PhoneSessionError('model_unavailable');
    const teams = s.teams.filter(t => !s.fixedTeam || s.fixedTeam === t.id);
    if (!teams.length) throw new PhoneSessionError('preset_unavailable');
    let previous: z.infer<typeof saved> | undefined;
    try {
      previous = saved.parse(JSON.parse(readFileSync(this.path(s), 'utf8')));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw new PhoneSessionError('unavailable');
    }
    const stamp = this.stamp(s);
    const known = previous?.stamp === stamp && teams.some(t => t.id === previous?.teamId);
    const teamId = s.fixedTeam ?? (known ? previous?.teamId : teams.length === 1 ? teams[0]!.id : undefined);
    // Separate from selectable bindings: these destinations never enter the Agent tool grant.
    const crossTeams = s.fixedTeam ? s.teams.filter(t => t.id !== s.fixedTeam) : [];
    const revision = digest([s.accountId, s.epoch, s.sessionId, stamp, previous?.nonce, s.teams.map(t => JSON.stringify([t.id,t.name])).sort()]);
    return { teams, ...(crossTeams.length ? {crossTeams} : {}), teamId, revision, fixed: !!s.fixedTeam, modelLabel: `${s.provider}/${s.model}`,
      requiresDisclosure: !s.fixedTeam && !known };
  }

  /** Synchronous compare + replace within the single DSH Host; never await between checking and replacing. */
  select(s: SkillScope, teamId: string, expectedRevision: string) {
    const now = this.context(s);
    if (now.revision !== expectedRevision) throw new PhoneSessionError('preset_changed');
    if (now.fixed || !now.teams.some(t => t.id === teamId)) throw new PhoneSessionError('invalid_request');
    mkdirSync(this.directory, { recursive: true, mode: 0o700 });
    const target = this.path(s), temporary = target + '.' + randomUUID();
    try {
      writeFileSync(temporary, JSON.stringify({ teamId, stamp: this.stamp(s), nonce: randomUUID() }), { flag: 'wx', mode: 0o600 });
      renameSync(temporary, target);
    } finally { rmSync(temporary, { force: true }); }
    return this.context(s);
  }

  accepts(s: SkillScope, teamId: string, revision: string) {
    const current = this.context(s);
    return !current.requiresDisclosure && current.teamId === teamId && current.revision === revision;
  }
}
