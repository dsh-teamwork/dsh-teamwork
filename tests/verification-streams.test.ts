import { expect,it,vi } from 'vitest';
import { VERIFY_WAIT_MS } from '../src/verification-waits.js';
import { WorkspaceBridge } from '../src/workspace-bridge.js';

const tick=()=>new Promise<void>(resolve=>setImmediate(resolve));
async function setup(callReply?:()=>Promise<Response>) {
  const sent:any[]=[],host:any[]=[], calls:string[]=[];
  let socket:Socket|undefined, allowed=true, pending=false, personal=false, current:Promise<boolean>|undefined;
  class Socket extends EventTarget {
    readyState=1; constructor(){super();socket=this;queueMicrotask(()=>this.dispatchEvent(new Event('open')));}
    send(text:string){host.push(JSON.parse(text));} close(){}
    item(value:unknown){this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({type:'item',streamId:'old',value})}));}
  }
  const b=new WorkspaceBridge({remoteWorkspaces:()=>personal?undefined:({allowed:new Set(allowed&&!pending?['a']:[]),workspaces:[{id:'a',sessionIds:['s']}] }),
    teamVerificationPending:()=>pending,awaitTeamVerification:async()=>current!,launchUrl:()=> 'http://localhost:3080/?token=t',
    WebSocket:Socket as unknown as typeof WebSocket,send:f=>sent.push(f),request:async(url)=>{calls.push(String(url));return String(url).includes('/connect?')?new Response(null,{headers:{'set-cookie':'dsh=test'}}):callReply?callReply():Response.json({result:{ok:true,value:{}}});}});
  const open=(streamId:string,req:object)=>b.handle({t:'mux',pairingId:'p',body:{type:'open',streamId,endpoint:'session/follow',payload:{args:{request:req}}}});
  const req={address:{kind:'session',sessionId:'s'},activate:true,assistantStream:true};
  open('old',req);await tick();expect(host[0]).toMatchObject({type:'open',streamId:'old'});
  const rotate=()=>{pending=true;let resolve!:(ok:boolean)=>void;const gate=new Promise<boolean>(r=>{resolve=r;});current=gate;
    return(ok:boolean)=>{if(current===gate)pending=false;resolve(ok);};};
  return {b,sent,host,req,open,rotate,calls,personal:()=>{personal=true;},item:(v:unknown)=>socket!.item(v),revoke:()=>{allowed=false;}};
}
it('keeps the original follow in order across consecutive credential checks, without admitting new work',async()=>{
  const x=await setup();x.item('before');const old=x.rotate();x.item('one');x.item('two');
  x.open('new',x.req);expect(x.host).toHaveLength(1);
  const next=x.rotate();old(true);await tick();x.item('three');expect(x.sent.filter(f=>f.body.type==='item').map(f=>f.body.value)).toEqual(['before']);
  next(true);await tick();x.item('after');expect(x.sent.filter(f=>f.body.type==='item').map(f=>f.body.value)).toEqual(['before','one','two','three','after']);
  expect(x.host.map(f=>f.streamId)).toEqual(['old','new']);
});
it.each(['different','failed','cancel','reconnected'])('never releases old frames after %s',async reason=>{
  const x=await setup(), done=x.rotate();x.item('private');
  if(reason==='different')x.revoke();
  if(reason==='cancel')x.b.handle({t:'mux',pairingId:'p',body:{type:'cancel',streamId:'old'}});
  if(reason==='reconnected'){x.b.handle({t:'detach',pairingId:'p'});}
  done(reason!=='failed');await tick();expect(x.sent.some(f=>f.body.type==='item')).toBe(false);
  if(reason==='failed'||reason==='different')expect(x.sent.at(-1).body.type).toBe('error');
});
it('an older verifier cannot flush a replacement stream that reused the same client stream id',async()=>{
  const x=await setup(), first=x.rotate();x.item('old private');
  x.b.dropAll();first(true);x.open('old',x.req);await tick();
  const second=x.rotate();x.item('new private');await tick();expect(x.sent.filter(f=>f.body.type==='item')).toEqual([]);
  second(true);await tick();expect(x.sent.filter(f=>f.body.type==='item').map(f=>f.body.value)).toEqual(['new private']);
});
it.each([true,false])('holds an already admitted unary response until verification finishes (%s)',async same=>{
  let respond!:(value:Response)=>void;const reply=new Promise<Response>(r=>{respond=r;});const x=await setup(async()=>(await reply).clone());
  const page=x.b.answer('p','inflight','session/page',{args:{request:x.req}});
  const done=x.rotate();const fresh=x.b.answer('p','fresh','session/page',{args:{request:x.req}});
  let delivered=false;void page.then(()=>{delivered=true;});respond(Response.json({result:{ok:true,value:{message:'private'}}}));
  await tick();expect(delivered).toBe(false);done(same);expect((await page).status).toBe(same?200:403);expect((await fresh).status).toBe(same?200:403);
});
it('explicitly requests a fresh snapshot after overflow instead of dropping an event on a live stream',async()=>{
  const x=await setup(),done=x.rotate();for(let n=0;n<1026;n++)x.item(n);
  expect(x.sent).toEqual([]);expect(x.host.at(-1)).toEqual({type:'cancel',streamId:'old'});
  done(true);await tick();expect(x.sent.map(f=>f.body)).toEqual([{type:'end',streamId:'old'}]);
});
it('accepts an exact native page address but rejects conflicting or nested targets',async()=>{
  const x=await setup();const page=(req:object)=>x.b.answer('p','page','session/page',{args:{request:req}});
  expect((await page(x.req)).status).toBe(200);
  for(const req of [{...x.req,sessionId:'s'},{address:{kind:'subagent',sessionId:'s'}},{address:{...x.req.address,agent:'sub'}}]) {
    expect((await page(req)).status).toBe(403);x.open('bad',req);expect(x.sent.at(-1).body.type).toBe('error');
  }
});

const promptBody={args:{request:{sessionId:'s',requestId:'r',content:[{type:'text',text:'test'}]}}};
it('times out explicitly and never forwards a timed-out prompt or opens a timed-out stream later',async()=>{
  const x=await setup(),done=x.rotate();vi.useFakeTimers();
  try {
    const p=x.b.answer('p','p','session/prompt',promptBody);x.open('late',x.req);
    await vi.advanceTimersByTimeAsync(VERIFY_WAIT_MS);
    expect(await p).toEqual({status:503,body:{error:'team_verification_pending',retryable:true}});
    expect(x.sent.at(-1).body).toMatchObject({type:'error',error:{code:'dsh_unreachable',details:{retryable:true}}});
    done(true);await Promise.resolve();expect(x.host.map(f=>f.streamId)).toEqual(['old']);expect(x.calls.some(u=>u.endsWith('/prompt'))).toBe(false);
  } finally {vi.useRealTimers();}
});
it.each(['stream cancel','detach','revoke','abort HTTP','session cancel','drop all','different team'])('discards undispatched work after %s',async action=>{
  const x=await setup(),done=x.rotate(),controller=new AbortController();
  const p=x.b.answer('p','p','session/prompt',promptBody,controller.signal);x.open('new',x.req);
  let cancel:Promise<unknown>|undefined;
  if(action==='stream cancel'){x.b.handle({t:'mux',pairingId:'p',body:{type:'cancel',streamId:'new'}});controller.abort();}
  if(action==='detach'||action==='revoke')x.b.handle({t:action==='detach'?'detach':'revoked',pairingId:'p'});
  if(action==='abort HTTP')controller.abort();
  if(action==='session cancel')cancel=x.b.answer('p','cancel','session/cancel',{args:{request:{sessionId:'s'}}});
  if(action==='drop all')x.b.dropAll();
  done(action!=='different team');expect([403,499]).toContain((await p).status);await cancel;await tick();
  expect(x.calls.some(u=>u.endsWith('/prompt'))).toBe(false);
  if(!['abort HTTP','session cancel'].includes(action))expect(x.host.some(f=>f.streamId==='new')).toBe(false);
});
it.each(['restricted','denied','personal'])('re-evaluates the final %s authorization mode',async mode=>{
  const x=await setup(),done=x.rotate();const p=x.b.answer('p','s','session/state',{args:{request:{sessionId:'s'}}});x.open('new',x.req);
  if(mode==='denied')x.revoke();if(mode==='personal')x.personal();done(true);
  expect((await p).status).toBe(mode==='denied'?403:200);await tick();expect(x.host.some(f=>f.streamId==='new')).toBe(mode!=='denied');
});
it('bounds waiting work, removes aborted slots and ignores duplicate pending stream opens',async()=>{
  const x=await setup(),done=x.rotate(),c=new AbortController();x.open('new',x.req);x.open('new',x.req);
  const waits=Array.from({length:31},(_,i)=>x.b.answer('p',String(i),'session/state',{args:{request:{sessionId:'s'}}},c.signal));
  expect((await x.b.answer('p','over','session/state',{})).status).toBe(503);
  c.abort();expect((await Promise.all(waits)).every(v=>v.status===499)).toBe(true);
  const fresh=x.b.answer('p','fresh','session/state',{args:{request:{sessionId:'s'}}});done(true);expect((await fresh).status).toBe(200);
  expect(x.host.filter(f=>f.streamId==='new')).toHaveLength(1);
});
