import { creationWorkspace, sessionAllowed, type RemoteWorkspacePolicy as Policy } from './remote-workspaces.js';
import { isTeamProvider } from './platform-models.js';
const obj=(v:unknown):Record<string,unknown>=>v && typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:{};
export function scheduleLocation(p:Policy,target:unknown) {
  const t=obj(target), c=obj(t.create);
  if(t.kind==='session')return sessionAllowed(p,t.sessionId);
  return (t.kind==='new'||t.kind==='new_once') && typeof c.cwd==='string' && !!creationWorkspace(p,{cwd:c.cwd});
}
export function taskVisible(p:Policy,input:unknown) {
  const row=obj(input), t=obj(row.target), involved=row.involvedSessionIds, delivery=obj(row.lastDelivery);
  if(!scheduleLocation(p,t)||!Array.isArray(involved))return false;
  return involved.every(s=>sessionAllowed(p,s)||(t.kind==='new_once'&&s===t.sessionId&&!p.workspaces.some(w=>w.sessionIds.includes(String(s))))) && (!row.lastDelivery||sessionAllowed(p,delivery.targetSessionId));
}
export function visibleModelCatalog(input:unknown, permitted:(provider:string,model?:string)=>boolean = id=>!isTeamProvider(id)) {
  const v=obj(input), ok=(id:unknown,model?:string)=>typeof id==='string' && permitted(id,model);
  if(!Array.isArray(v.groups)||!Array.isArray(v.routableProviders)||!Array.isArray(v.failures)) return undefined;
  const groups=v.groups.flatMap(item=>{
    const group=obj(item);if(!ok(group.id)||!Array.isArray(group.models))return [];
    const models=group.models.filter(m=>typeof obj(m).id==='string'&&ok(group.id,obj(m).id as string));
    return models.length ? [{...group,models}] : [];
  });
  const first=obj(groups[0]), models=first.models, def=obj(v.default);
  const fallback=Array.isArray(models)&&models.length?{provider:first.id,model:obj(models[0]).id}:null;
  return {groups,routableProviders:v.routableProviders.filter(id=>ok(id)),failures:v.failures.filter(f=>ok(obj(f).id)),default:typeof def.model==='string'&&ok(def.provider,def.model)?v.default:fallback};
}
