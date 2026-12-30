import { describe, expect, it } from 'vitest';
import { WorkspaceBridge } from '../src/workspace-bridge.js';
import { streamGrant, visibleFrame } from '../src/workspace-feeds.js';
import { nativeWebAvailable, remoteWorkspacePolicy } from '../src/workspace-access.js';
import { creationWorkspace, sessionAllowed } from '../src/remote-workspaces.js';

const workspaces = ['a','b','personal'].map(id => ({ id, path: `/${id}`, sessionIds: [`s-${id}`] }));
const teams = [{ enabled: true, workspaceId: 'a' }, { enabled: false, workspaceId: 'b' }];
const base = () => remoteWorkspacePolicy(workspaces, teams);
const call = (request: object) => ({ args: { request } });
describe('local workspace grants', () => {
  it('checks every search batch against current grants and suppresses hidden matches and counts', () => {
    const grant = streamGrant('session/searchStream',call({query:'word'}),base())!;
    const show = (value:unknown, policy=base()) => visibleFrame(policy,grant,{type:'item',streamId:'q',value},()=>{});
    const items=[{sessionId:'s-a',snippet:'ok'},{sessionId:'s-b',snippet:'private'}];
    expect(show({type:'matches',items})).toEqual({type:'item',streamId:'q',value:{type:'matches',items:[items[0]]}});
    expect(show({type:'matches',items},{...base(),allowed:new Set()})).toBeUndefined();
    expect(show({type:'done',hasMore:true,available:true,complete:false,progress:{state:'indexing',count:50}})).toEqual({type:'item',streamId:'q',value:{type:'done',hasMore:false,available:true,complete:false,progress:{state:'indexing'}}});
  });
  it('limits discovery and pasted session snapshots to authorized workspaces', async () => {
    const bridge = new WorkspaceBridge({ remoteWorkspaces: base, send: () => {}, launchUrl: () => 'http://localhost:3080/?token=test',
      request: async url => String(url).includes('/connect?') ? new Response(null, { headers: { 'set-cookie': 'dsh=test' } })
        : Response.json({ result: { ok: true, value: [{ sessionId: 's-a' }, { sessionId: 's-b' }] } }) });
    const method = 'sessionReferenceResolver/candidates';
    for (const name of [method, 'fileReferences/list']) expect((await bridge.answer('p', 'x', name, { args: { agentId: 's-b', query: '' } })).status).toBe(403);
    expect((await bridge.answer('p', 'x', method, { args: { agentId: 's-a', query: '' } })).body).toEqual({ result: { ok: true, value: [{ sessionId: 's-a' }] } });
    const uri = (id: string) => `dsh-session:${Buffer.from(JSON.stringify(id)).toString('base64url')}`;
    for (const text of [uri('s-b'), `@[Other](${uri('s-b')})`, 'dsh-session:bad']) {
      const content = [{ type: 'text', text }];
      expect((await bridge.answer('p','x','teamwork/invokeSkill',call({sessionId:'s-a',prompt:text}))).status).toBe(403);
      expect((await bridge.answer('p','x','teamwork/executeCommand',call({sessionId:'s-a',rawInput:text}))).status).toBe(403);
      expect((await bridge.answer('p','x','session/prompt',call({sessionId:'s-a',content}))).status).toBe(403);
      expect((await bridge.answer('p','x','session/updateQueue',call({sessionId:'s-a',itemId:'one',action:{kind:'edit',content}}))).status).toBe(403);
    }
    expect((await bridge.answer('p','x','session/prompt',call({sessionId:'s-a',content:[{type:'text',text:uri('s-a')}]}))).status).toBe(200);
  });
  it('defaults to team workspaces and never grants a disabled team through all or selection', () => {
    expect([...base().allowed]).toEqual(['a']);
    for (const choice of [{ mode:'all' } as const, { mode:'selected', workspaceIds:['b','personal'] } as const]) {
      expect([...remoteWorkspacePolicy(workspaces,teams,choice).allowed]).toEqual(['a','personal']);
    }
    expect([...remoteWorkspacePolicy(workspaces,[]).allowed]).toEqual([]);
    expect(nativeWebAvailable(true,true)).toBe(false);
    expect(sessionAllowed(base(),'unknown')).toBe(false);
    expect(creationWorkspace(base(),{cwd:'/a',workspaceId:'b'})).toBeUndefined();
  });
  it('denies unchecked targets without connecting to DSH, including an old session and global subscriptions', async () => {
    const sent: unknown[] = [];
    const bridge = new WorkspaceBridge({ launchUrl:()=>{throw Error('unexpected host access');},send:v=>sent.push(v),remoteWorkspaces:base });
    for (const [method,body] of [['teamwork/turnIndex',call({sessionId:'s-b',startTurn:0,limit:20})],['teamwork/sessionWindow',call({sessionId:'s-b',anchorSeq:1,before:1,after:1})],
      ['session/events',call({address:{kind:'session',sessionId:'s-b'}})],
      ['session/state',call({sessionId:'s-b'})],['session/create',call({cwd:'/unknown'})],['schedule/run',{}],['session/page',call({sessionId:'s-personal'})],['teamwork/uploadStart',call({sessionId:'s-b'})]] as const) {
      expect((await bridge.answer('p','one',method,body)).status).toBe(403);
    }
    for (const endpoint of ['workspace/follow','$events','session/follow']) bridge.handle({t:'mux',pairingId:'p',body:{type:'open',streamId:endpoint,endpoint,payload:call({sessionId:'s-b'})}});
    expect(sent).toHaveLength(3);
  });
  it('scopes command and skill requests to one authorized root session before connecting', async () => {
    const bridge = new WorkspaceBridge({remoteWorkspaces:base,send:()=>{},launchUrl:()=>undefined});
    for (const method of ['teamwork/commandCatalog','teamwork/executeCommand','teamwork/skillContext','teamwork/selectSkillTeam','teamwork/invokeSkill','teamwork/skillStatus','teamwork/crossTeamTask']) {
      for (const req of [{sessionId:'s-b'}, {}, {sessionId:'s-a',target:'s-b'}, {sessionId:'s-a',subagent:'x'}]) {
        expect((await bridge.answer('p','x',method,call(req))).status).toBe(403);
      }
      expect((await bridge.answer('p','x',method,call({sessionId:'s-a'}))).status).toBe(503);
    }
  });
  it('reads only a matching durable attachment in the admitted session, including on a cache hit', async () => {
    const file = {kind:'file', attachmentId:'sha256:one', name:'one.txt', bytes:1};
    const img = {kind:'image', attachmentId:'sha256:img', name:'', bytes:1, width:1,height:1,mediaType:'image/png'};
    const {kind, ...ref}=file, {kind:imageKind,name:_name,...imageRef}=img;
    const reads: string[]=[];
    const extra: {type:string;attachment:Record<string,unknown>}[]=[];
    const bridge = new WorkspaceBridge({remoteWorkspaces:base,send:()=>{},launchUrl:()=> 'http://localhost:3080/?token=test',
      sessionHistory:()=>({observeSession:async (id,opts)=>{expect(opts.projectionMode).toBe('none');return {header:{id},events:id==='s-a'?[{type:'user/message',data:{source:{kind:'user'},content:[{type:kind,attachment:ref},{type:imageKind,attachment:{...imageRef,originalDimensions:undefined,extension:'host-only'}},...extra]}}]:[],[Symbol.dispose]() {}};}}),
      session:{fileRoot:async()=>'/a', selectPermission:async()=>({}), accepted:()=>false, configuration:async()=>({}), selectModel:async()=>({}), check:async()=>{}},
      attachments:{readFileStream:async function*(r){reads.push(r.attachmentId);yield new Uint8Array([65]);},readImage:async r=>{reads.push(r.attachmentId);expect(r.width).toBe(1);expect(r.bytes).toBe(1);expect(r).not.toHaveProperty('extension');return {ref:r,data:new Uint8Array([42])};}},
      request:async url=>String(url).includes('/connect?')?new Response(null,{headers:{'set-cookie':'dsh=test'}}):Response.json({result:{ok:true,value:{}}})});
    const read=(sessionId:string,attachment:unknown)=>bridge.answer('p','read','teamwork/readAttachment',call({sessionId,attachment,offset:0}));
    expect((await read('s-a',file)).body).toMatchObject({result:{ok:true,value:{data:'QQ=='}}});
    expect((await read('s-b',file)).status).toBe(403);
    expect((await read('s-a',{...file,attachmentId:'other'})).body).toMatchObject({result:{ok:false}});
    expect((await read('s-a',{...file,name:'different'})).body).toMatchObject({result:{ok:true}});
    expect((await read('s-a',{kind:file.kind,attachmentId:file.attachmentId,bytes:file.bytes})).body).toMatchObject({result:{ok:true}});
    expect((await read('s-a',{...file,bytes:10})).body).toMatchObject({result:{ok:false}});
    expect((await read('s-a',{...img,mediaType:'image/jpeg'})).body).toMatchObject({result:{ok:false}});
    expect((await read('s-a',{...img,width:4})).body).toMatchObject({result:{ok:true,value:{data:'Kg=='}}});
    extra.push({type:kind,attachment:{...ref,name:'another-stored-name.txt'}});
    expect((await read('s-a',file)).body).toMatchObject({result:{ok:false}});
    expect((await read('s-a',{...file,name:'another-stored-name.txt'})).body).toMatchObject({result:{ok:false}});
    expect(reads).toEqual([file.attachmentId,img.attachmentId]);
  });
  it('bounds attachment authority to a connection, session and active range; checks admission on every chunk', async () => {
    const size=400000, ref={attachmentId:'sha256:big',name:'big.txt',bytes:size};
    let opens=0,admissions=0,allowed=true;
    const bridge=new WorkspaceBridge({remoteWorkspaces:()=>({...base(),allowed:new Set(allowed?['a','b']:[])}),send:()=>{},launchUrl:()=> 'http://localhost:3080/?token=test',
      sessionHistory:()=>({observeSession:async id=>{opens++;return {header:{id},events:id==='s-a'?[{type:'user/message',data:{source:{kind:'user'},content:[{type:'file',attachment:ref}]}}]:[],[Symbol.dispose](){}};}}),
      session:{fileRoot:async()=>'/a',selectPermission:async()=>({}),accepted:()=>false,configuration:async()=>({}),selectModel:async()=>({}),check:async()=>{}},
      attachments:{readImage:async()=>{throw Error();},readFileStream:async function*(){yield new Uint8Array(size);}},
      request:async url=>{if(String(url).includes('/connect?'))return new Response(null,{headers:{'set-cookie':'dsh=test'}});admissions++;return Response.json({result:{ok:true,value:{}}});}});
    const read=(p:string,id:string,offset:number)=>bridge.answer(p,'read','teamwork/readAttachment',call({sessionId:id,attachment:{kind:'file',...ref},offset}));
    const good=async(p:string,id:string,offset:number)=>expect((await read(p,id,offset)).body).toMatchObject({result:{ok:true,value:{size,offset}}});
    await good('p','s-a',1024);await good('p','s-a',140000);expect(opens).toBe(1);expect(admissions).toBe(2);
    expect((await read('p','s-b',140000)).body).toMatchObject({result:{ok:false}});expect(opens).toBe(2);
    await good('q','s-a',140000);expect(opens).toBe(3);
    allowed=false;expect((await read('p','s-a',150000)).status).toBe(403);
    allowed=true;await good('p','s-a',150000);expect(opens).toBe(4);
    bridge.handle({t:'detach',pairingId:'p'});await good('p','s-a',150000);expect(opens).toBe(5);
    bridge.dropAll();await good('p','s-a',size-1);await good('p','s-a',size-1);expect(opens).toBe(7);
  });
  it('never dispatches an ID-only run under a workspace grant, even with a claimed revision or allowed target', async () => {
    const bridge = new WorkspaceBridge({remoteWorkspaces:base,send:()=>{},launchUrl:()=>{throw Error('must not dispatch');}});
    for(const req of [{id:'visible'},{id:'visible',expectedUpdatedAt:'today',target:{kind:'session',sessionId:'s-a'}}]) {
      expect((await bridge.answer('p','run','schedule/run',call(req))).status).toBe(403);
    }
  });
  it.each([true,false])('scopes every model catalogue independently of workspace restrictions (restricted=%s)', async restricted => {
    const groups=['a','b'].map(x=>({id:`teamwork-platform-${x}`,models:[{id:x}]}));
    const native={groups,default:{provider:groups[1]!.id,model:'b'},routableProviders:groups.map(x=>x.id),failures:[{id:groups[1]!.id}]};
    const forwarded:unknown[]=[];
    const bridge=new WorkspaceBridge({remoteWorkspaces:()=>restricted?base():undefined,send:()=>{},launchUrl:()=> 'http://localhost:3080/?token=test',
      allowedModel:(id,model)=>id===groups[0]!.id && (model===undefined || model==='a'),
      request:async(url,init)=>{if(String(url).includes('/connect?'))return new Response(null,{headers:{'set-cookie':'dsh=test'}});
        forwarded.push(JSON.parse(String(init?.body)).payload);return Response.json({result:{ok:true,value:native}});}});
    const catalog=(req:object)=>bridge.answer('p','read','session/modelCatalog',call(req));
    for(const req of [{},{sessionId:'s-a'},{agentPreset:'unused'},{teamId:'b'}]) {
      const answer=await catalog(req);
      expect(answer.body).toEqual({result:{ok:true,value:{groups:[groups[0]],default:{provider:groups[0]!.id,model:'a'},routableProviders:[groups[0]!.id],failures:[]}}});
    }
    expect((await catalog({sessionId:'s-b'})).status).toBe(200);
    expect(forwarded).toEqual(Array(5).fill({args:{}}));
  });
  it('reads the renamed alpha host catalogue only on a missing legacy route and never exposes the raw route',async()=>{
    const methods:string[]=[];
    const bridge=new WorkspaceBridge({remoteWorkspaces:()=>undefined,send:()=>{},launchUrl:()=> 'http://localhost:3080/?token=test',request:async(url,init)=>{
      if(String(url).includes('/connect?'))return new Response(null,{headers:{'set-cookie':'dsh=test'}});
      const {method,payload}=JSON.parse(String(init?.body));methods.push(method);expect(String(url)).toMatch(`/api/${method}`);expect(payload).toEqual({args:{}});
      if(method==='session/modelCatalog')return new Response(null,{status:404});
      return Response.json({result:{ok:true,value:{groups:[{id:'teamwork-platform-secret',models:[{id:'hidden'}]}],routableProviders:['teamwork-platform-secret'],failures:[],default:{provider:'teamwork-platform-secret',model:'hidden'}}}});
    }});
    expect((await bridge.answer('p','read','session/modelCatalog',call({}))).body).toEqual({result:{ok:true,value:{groups:[],routableProviders:[],failures:[],default:null}}});
    expect((await bridge.answer('p','raw','models/catalog',call({}))).status).toBe(403);
    expect(methods).toEqual(['session/modelCatalog','models/catalog']);
  });
  it('keeps global remote operations for an explicitly personal host', async () => {
    const forwarded: string[] = [];
    const bridge = new WorkspaceBridge({ remoteWorkspaces:()=>undefined, send:()=>{}, launchUrl:()=> 'http://127.0.0.1:3080/?token=test',
      request: async url => {
        if (String(url).includes('/connect?')) return new Response(null,{headers:{'set-cookie':'dsh=test'}});
        forwarded.push(String(url)); return Response.json({result:{ok:true,value:{}}});
      } });
    expect((await bridge.answer('p','one','schedule/catalog',{})).status).toBe(200);
    expect((await bridge.answer('p','run','schedule/run',call({id:'task'}))).status).toBe(200);
    expect(forwarded).toEqual(['http://127.0.0.1:3080/api/schedule/catalog','http://127.0.0.1:3080/api/schedule/run']);
  });
  it('filters session lists returned through cloud and relay and normalizes creation to the admitted ID', async () => {
    const forwarded: unknown[] = [];
    const bridge = new WorkspaceBridge({ remoteWorkspaces:base, send:()=>{}, launchUrl:()=> 'http://127.0.0.1:3080/?token=test',
      request: async (url,init) => {
        if (String(url).includes('/connect?')) return new Response(null,{headers:{'set-cookie':'dsh=test'}});
        forwarded.push(JSON.parse(String(init?.body)).payload);
        return Response.json({result:{ok:true,value:{items:workspaces.map(w=>({sessionId:w.sessionIds[0]}))}}});
      } });
    expect((await bridge.answer('cloud','one','session/list',{})).body).toEqual({result:{ok:true,value:{items:[{sessionId:'s-a'}]}}});
    await bridge.answer('p','two','session/create',call({cwd:'/a',reuseBlankSessionId:'s-b'}));
    expect(forwarded.at(-1)).toEqual(call({workspaceId:'a'}));
  });
});
