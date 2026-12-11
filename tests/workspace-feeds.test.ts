import { describe,it,expect } from 'vitest';
import { visibleFrame,takeInteraction,streamGrant } from '../src/workspace-feeds.js';
import {taskVisible,visibleModelCatalog} from '../src/workspace-catalogs.js';
const p={allowed:new Set(['w']),workspaces:[{id:'w',path:'/w',sessionIds:['s']},{id:'hidden',path:'/hidden',sessionIds:['secret']}]};
const item=(value:unknown)=>({type:'item',streamId:'feed',value});
describe('remote feeds filtered at delivery',()=>{
 it('only offers and accepts the host-correlated question for the authorized session and matching stream generation',()=>{
  const g=streamGrant('$events',{args:{}},p)!;const delegated:string[]=[];const show=(v:unknown)=>visibleFrame(p,g,item(v),(c,e)=>delegated.push(`${c}:${e}`));
  expect(show({type:'ready',clientId:'c',host:{home:'personal'}})).toEqual(item({type:'ready',clientId:'c',host:{home:''}}));
  expect(show({type:'waterfall',event:'approval/request',eventId:'bad',agentId:'secret',request:{}})).toBeUndefined();
  expect(delegated).toEqual(['c:bad']);expect(show({type:'waterfall',event:'user-questions/request',eventId:'ok',agentId:'s',request:{}})).toBeTruthy();
  expect(takeInteraction([g],p,{args:{eventId:'ok',clientId:'other'}})).toBe(false);
  expect(takeInteraction([],p,{args:{eventId:'ok',clientId:'c'}})).toBe(false);
  expect(takeInteraction([g],{...p,allowed:new Set()}, {args:{eventId:'ok',clientId:'c'}})).toBe(false);
  expect(takeInteraction([g],p,{args:{eventId:'ok',clientId:'c'}})).toBe(true);
  expect(takeInteraction([g],p,{args:{eventId:'ok',clientId:'c'}})).toBe(false);
 });
 it('filters workspace baseline, order and pin updates without leaking distinct hidden workspace or session IDs',()=>{
  const g=streamGrant('workspace/follow',{args:{}},p)!;const show=(v:unknown)=>visibleFrame(p,g,item(v),()=>{});
  const output=show({type:'baseline',value:{items:p.workspaces.map(w=>({workspaceId:w.id,path:w.path,sessionIds:w.sessionIds})),archivedSessionIds:['secret'],pinnedSessionIds:['s','secret']}});
  expect(JSON.stringify(output)).not.toMatch(/hidden|secret/);expect(show({type:'pinned',pinnedSessionIds:['s','secret']})).toEqual(item({type:'pinned',pinnedSessionIds:['s']}));
  expect(show({type:'upsert',workspace:{workspaceId:'hidden'}})).toBeUndefined();expect(show({type:'order',workspaceIds:['w','hidden']})).toEqual(item({type:'order',workspaceIds:['w']}));
 });
 it('keeps only current team or non-team models and only tasks whose target and previous sessions are authorized',()=>{
  const own={id:'teamwork-platform-a',models:[{id:'a'}]},other={id:'teamwork-platform-b',models:[{id:'b'}]},local={id:'local',models:[{id:'l'}]};
  const src={groups:[local,own,other],routableProviders:[local.id,own.id,other.id],failures:[{id:other.id}],default:{provider:other.id,model:'b'}};
  expect(visibleModelCatalog(src,id=>id===local.id||id===own.id)?.groups).toEqual([local,own]);expect(visibleModelCatalog(src,undefined)?.groups).toEqual([local]);
  const task={target:{kind:'session',sessionId:'s'},involvedSessionIds:['s']};expect(taskVisible(p,task)).toBe(true);expect(taskVisible(p,{...task,involvedSessionIds:['secret']})).toBe(false);
 });
});
