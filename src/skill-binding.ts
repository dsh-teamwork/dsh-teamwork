/**
 * `/teamwork`'s team is the session's team (src/session-team.ts, platform ADR 0113). A session with one is bound
 * without asking; one without is offered the member's teams, and the member's answer binds the session, once.
 * Derived from live Host state on every use.
 */
import { createHash } from 'node:crypto';
import { PhoneSessionError } from './phone-session.js';

export interface SkillScope {
  accountId: string;
  sessionId: string;
  epoch: number;
  /** The session's team, when it has one. */
  team?: string;
  teams: {id: string; name: string; icon?: string | null}[];
  modelTeamId?: string;
  provider: string;
  model: string;
}

const digest = (parts: unknown[]) => createHash('sha256').update(JSON.stringify(parts)).digest('hex');

export class SkillBindings {
  /** `bind` records the session's team (src/session-team.ts) and attaches it; it throws when another team holds it. */
  constructor(private readonly bind: (sessionId: string, teamId: string) => void) {}

  context(s: SkillScope) {
    if (!s.accountId) throw new PhoneSessionError('not_authenticated');
    if (!s.model || !s.provider) throw new PhoneSessionError('model_unavailable');
    const teams = s.teams.filter(t => !s.team || s.team === t.id);
    // A team the member no longer reads (removed, disabled, signed out of) refuses the session's team operations.
    if (!teams.length) throw new PhoneSessionError('preset_unavailable');
    // Separate from the session's own team: these destinations never enter the Agent tool grant.
    const crossTeams = s.team ? s.teams.filter(t => t.id !== s.team) : [];
    const revision = digest([s.accountId, s.epoch, s.sessionId, s.team, s.teams.map(t => JSON.stringify([t.id,t.name])).sort()]);
    return { teams, ...(crossTeams.length ? {crossTeams} : {}), teamId: s.team, revision, fixed: !!s.team,
      modelLabel: `${s.provider}/${s.model}`, requiresDisclosure: !s.team };
  }

  /** Binds an unbound session to `teamId`; synchronous within the single DSH Host, so no await between check and bind. */
  select(s: SkillScope, teamId: string, expectedRevision: string) {
    const now = this.context(s);
    if (now.revision !== expectedRevision) throw new PhoneSessionError('preset_changed');
    if (!now.teams.some(t => t.id === teamId)) throw new PhoneSessionError('invalid_request');
    if (now.fixed) return now;
    this.bind(s.sessionId, teamId);
    return this.context({ ...s, team: teamId });
  }

  accepts(s: SkillScope, teamId: string, revision: string) {
    const current = this.context(s);
    return current.fixed && current.teamId === teamId && current.revision === revision;
  }
}
