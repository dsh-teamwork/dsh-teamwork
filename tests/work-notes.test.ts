import {expect,it,vi} from 'vitest';
import type {TeamworkClient} from '../src/client.js';
import type {Agent} from '@deepseek-ai/dsh-agent';
import {workNotes} from '../src/work-notes.js';

const agent={id:'session'} as Agent;
function setup(){
  const teamApi=vi.fn(async()=>({status:200,body:{id:'one',version:2,title:'Decision',text:'body'}}));
  const client={teamApi,accountScope:()=>'me',sessionRevision:()=>1,current:()=>({teams:[{teamId:'a',teamName:'A'}]})} as unknown as TeamworkClient;
  let active=true;
  const notes=workNotes(client,()=>active?'a':undefined);
  return {teamApi,off:()=>{active=false;},run:(args:unknown)=>notes.run(agent,args,new AbortController().signal)};
}
it('refuses scope overrides, archive and unversioned edits before calling the service',async()=>{
  const {run,teamApi}=setup();
  for(const args of [{action:'read',teamId:'b',documentId:'one'},{action:'archive',documentId:'one'},{action:'update',documentId:'one',content:'x',note:'n'}]){
    await expect(run(args)).rejects.toThrow();
  }
  expect(teamApi).not.toHaveBeenCalled();
});
it('records the host session and version and reports a conflict without replaying',async()=>{
  const {run,teamApi}=setup();
  const input={action:'update',documentId:'one',baseVersion:1,content:'body',note:'correction'};
  expect(JSON.parse(await run(input))).toMatchObject({team:'A',version:2,saved:true});
  expect(teamApi).toHaveBeenCalledWith('POST','teams/a/knowledge/my-notes','',expect.objectContaining({text:'body',baseVersion:1}),expect.objectContaining({actor:'agent',sessionId:'session'}),expect.any(AbortSignal));
  teamApi.mockResolvedValueOnce({status:409,body:{} as never});
  await expect(run(input)).rejects.toThrow('conflict');
  expect(teamApi).toHaveBeenCalledTimes(2);
});
it('drops a result when access was revoked in flight and refuses subsequent requests',async()=>{
  const {run,off,teamApi}=setup();
  const args={action:'read',documentId:'one'};
  const pending=run(args);off();
  await expect(pending).rejects.toThrow('changed');
  await expect(run(args)).rejects.toThrow('unavailable');
  expect(teamApi).toHaveBeenCalledTimes(1);
});

it('lists only the private hierarchy and carries the location through read, search and create',async()=>{
  const {run,teamApi}=setup();
  const place={folderId:'sub',folderPath:['Projects','Specs']};
  const doc={id:'one',version:2,title:'Decision',text:'body',...place};
  const folders=[{id:'top',name:'Projects',parentId:''},{id:'sub',name:'Specs',parentId:'top'}];
  const respond=(body:unknown)=>teamApi.mockResolvedValueOnce({status:200,body:body as never});
  respond({spaces:[]});
  expect(JSON.parse(await run({action:'tree'}))).toEqual({team:'A',folders:[],documents:[]});
  respond({spaces:[{name:'opaque',folders,documents:[{...doc,currentVersion:2}]}]});
  expect(JSON.parse(await run({action:'tree'}))).toEqual({team:'A',folders,documents:[{id:'one',title:'Decision',folderId:'sub',currentVersion:2}]});
  respond(folders[1]);
  expect(JSON.parse(await run({action:'create_folder',folderId:'top',title:'Specs'}))).toMatchObject({kind:'folder',id:'sub',parentId:'top'});
  expect(teamApi).toHaveBeenLastCalledWith('POST','teams/a/knowledge/my-notes','',{action:'new_folder',folderId:'top',title:'Specs'},expect.anything(),expect.anything());
  respond(doc);
  await run({action:'create',folderId:'sub',title:'Decision',content:'body',note:'Agreed'});
  expect(teamApi).toHaveBeenLastCalledWith('POST','teams/a/knowledge/my-notes','',{action:'create',folderId:'sub',title:'Decision',text:'body',note:'Agreed'},expect.anything(),expect.anything());
  respond(doc);
  expect(JSON.parse(await run({action:'read',documentId:'one'}))).toMatchObject(place);
  respond([{...doc,snippet:'body'}]);
  expect(JSON.parse(await run({action:'search',query:'body'})).notes[0]).toMatchObject(place);
  for(const raw of [{action:'create_folder',title:'Secret',teamId:'other'},{action:'move',documentId:'one'},
    {action:'move',documentId:'one',folderId:'sub',approved:true},{action:'delete_folder',folderId:'sub'},
    {action:'update',documentId:'one',baseVersion:1,folderId:'sub',content:'x',note:'n'}]) await expect(run(raw)).rejects.toThrow();
  expect(teamApi).toHaveBeenCalledTimes(6);
});

it('binds a move to the owner confirmation, live access and revision from the read',async()=>{
  const user={id:'session',session:{header:{},snapshotEvents:()=>[]}} as unknown as Agent;
  const doc={id:'doc',title:'Decision',version:2,text:'private text',folderPath:[],revision:'exact'};
  const teamApi=vi.fn(async(_m:string,_p:string,_q:string,body:{action:string})=>({status:200,body:body.action==='tree'
    ?{spaces:[{documents:[],folders:[{id:'target',name:'Plans',parentId:''}]}]}:doc}));
  const client={teamApi,current:()=>({teams:[{teamId:'a',teamName:'Alpha'}]}),accountScope:()=>'acct',sessionRevision:()=>1} as unknown as TeamworkClient;
  let allow=false;
  const ask=vi.fn(async({questions:[q]})=>({answers:[{id:q.id,selected:[allow?q.intent.approve:q.intent.reject]}]}));
  const ctx={agents:{get:()=>user},get:(name:string)=>name==='approval'?{overrideOf:()=>'ask'}:{ask}};
  const access=new AbortController();
  const notes=workNotes(client,()=> 'a',()=>access.signal,ctx as never);
  const move=()=>notes.run(user,{action:'move',documentId:'doc',folderId:'target'},new AbortController().signal);
  await expect(move()).rejects.toThrow('not approved');
  expect(teamApi).toHaveBeenCalledTimes(2);
  allow=true;
  await move();
  expect(ask.mock.calls[1][0].questions[0].detail).toContain('Plans');
  expect(ask.mock.calls[1][0].questions[0].detail).not.toContain(doc.text);
  expect(teamApi.mock.calls[4][3]).toEqual({action:'move',documentId:'doc',folderId:'target',revision:'exact'});
  ask.mockImplementationOnce(async({questions:[q]})=>{access.abort();return {answers:[{id:q.id,selected:[q.intent.approve]}]};});
  await expect(move()).rejects.toThrow();
  expect(teamApi.mock.calls.filter(c=>c[3].action==='move')).toHaveLength(1);
});

it('requires a matching scope, session, admitted tool and unmixed team history for guidance',()=>{
  const api=vi.fn();
  const notes=workNotes({accountScope:()=> 'owner',teamApi:api} as unknown as TeamworkClient,()=> 'a');
  let section:any, registry:any;
  const ctx:any={
    tools:{register(){},include(value:any){registry=value;}},
    effect:(fn:any)=>fn(),inject:(_:unknown,fn:any)=>fn(ctx),
    systemPrompt:{section(value:any){section=value;}},
  };
  notes.install(ctx);
  const events:any[]=[];
  const session={snapshotEvents:()=>events};
  const scope={session};
  const tool=registry.getAll(scope)[0];
  const toolStep={agent:scope,declarations:[tool],declares:(entry:unknown)=>entry===tool};
  const context={agent:scope,scope,session,toolStep};
  expect(section.text(context)).toContain('Default to no lookup');
  expect(section.text(context)).toContain('On a miss do not try variants');
  for(const change of [{scope:{}},{agent:{}},{session:{}},{session:undefined},{signal:AbortSignal.abort()},
    {toolStep:{...toolStep,agent:{}}},{toolStep:{...toolStep,declares:()=>false}},
    {toolStep:{...toolStep,declarations:[{name:'teamwork_task'}]}},{toolStep:undefined}])
    expect(section.text({...context,...change})).toBe('');
  const legacy={agent:scope,scope,toolSet:{view:()=>new Map([[tool.name,tool]])}};
  expect(section.text(legacy)).toContain('Use teamwork_notes');
  events.push({type:'user/message',data:{teamwork:{id:'b'}}});
  expect(section.text(context)).toBe('');
  expect(section.text(legacy)).toBe('');
  expect(registry.getAll(scope)).toEqual([]);
  expect(api).not.toHaveBeenCalled();
});

it('skips repeated searches only within the same turn and invalidates on write',async()=>{
  const events=[{type:'user/message',data:{},seq:1}];
  const scope={id:'test',session:{snapshotEvents:()=>events}} as unknown as Agent;
  const teamApi=vi.fn(async (_m,_p,_q,body)=>({status:200,body:body.action==='search'?[]:{id:'one',version:1,title:'X',text:'x'}}));
  const notes=workNotes({teamApi,accountScope:()=>'me',sessionRevision:()=>1,current:()=>({teams:[]})} as unknown as TeamworkClient,()=> 'a');
  const run=(args:object)=>notes.run(scope,args,new AbortController().signal);
  const search=()=>run({action:'search',query:'project'});
  await search();
  expect(await search()).toContain('alreadySearched');
  expect(teamApi).toHaveBeenCalledTimes(1);
  events.push({type:'user/message',data:{},seq:2});
  await search();
  await run({action:'create',title:'X',content:'x',note:'new'});
  await search();
  expect(teamApi).toHaveBeenCalledTimes(4);
});
