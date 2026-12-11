import { creationWorkspace, sessionAllowed } from './remote-workspaces.js';
import { isTeamProvider, teamIdOf } from './platform-models.js';
const obj = (v) => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
export function scheduleLocation(p, target) {
    const t = obj(target), c = obj(t.create);
    if (t.kind === 'session')
        return sessionAllowed(p, t.sessionId);
    return (t.kind === 'new' || t.kind === 'new_once') && typeof c.cwd === 'string' && !!creationWorkspace(p, { cwd: c.cwd });
}
export function taskVisible(p, input) {
    const row = obj(input), t = obj(row.target), involved = row.involvedSessionIds, delivery = obj(row.lastDelivery);
    if (!scheduleLocation(p, t) || !Array.isArray(involved))
        return false;
    return involved.every(s => sessionAllowed(p, s) || (t.kind === 'new_once' && s === t.sessionId && !p.workspaces.some(w => w.sessionIds.includes(String(s))))) && (!row.lastDelivery || sessionAllowed(p, delivery.targetSessionId));
}
export function visibleModelCatalog(input, team) {
    const v = obj(input), ok = (id) => typeof id === 'string' && (!isTeamProvider(id) || teamIdOf(id) === team);
    if (!Array.isArray(v.groups) || !Array.isArray(v.routableProviders) || !Array.isArray(v.failures))
        return undefined;
    const groups = v.groups.filter(g => ok(obj(g).id)), first = obj(groups[0]), models = first.models;
    const fallback = Array.isArray(models) && models.length ? { provider: first.id, model: obj(models[0]).id } : undefined;
    // An empty catalogue has no selectable default; never disclose the hidden former default.
    return { groups, routableProviders: v.routableProviders.filter(ok), failures: v.failures.filter(f => ok(obj(f).id)), default: ok(obj(v.default).provider) ? v.default : fallback ?? null };
}
//# sourceMappingURL=workspace-catalogs.js.map