import assert from 'node:assert/strict';
import { WorkspaceBridge } from '../../lib/workspace-bridge.js';
import { launchUrl } from './launch.mjs';

/** Use the real persistence, history/HTTP admission, and attachment store without ever constructing a live Agent. */
export async function coldAttachment(ctx, header) {
  const owner = `cold-owner-${process.pid}`, other = `cold-other-${process.pid}`;
  const payload = Buffer.from('cold session attachment');
  const ref = await ctx.attachments.saveFile({data:payload,name:'cold.txt'});
  for (const id of [owner,other]) {
    const h = await ctx.sessionPersistence.create({...header,id,isSeeded:false});
    try {
      await h.append([{type:'user/message',surfaceOp:'append',seq:0,time:Date.now(),data:{role:'user',id:`message-${id}`,
        source:{kind:'user'},content:id===owner?[{type:'file',attachment:ref}]:[{type:'text',text:'No attachment here.'}]}}]);
      await h.flush();
    } finally {await h.close();}
  }
  assert.ok(!ctx.agents.get(owner) && !ctx.agents.get(other));
  const bridge = new WorkspaceBridge({launchUrl:()=>launchUrl(ctx,ctx.webServer),send:()=>{},
    session:{}, attachments:ctx.attachments, sessionHistory:()=>ctx.sessionQuery,
    remoteWorkspaces:()=>({allowed:new Set(['w']),workspaces:[{id:'w',sessionIds:[owner,other]}]})});
  const read = sessionId => bridge.answer('pair','test','teamwork/readAttachment',{args:{request:{sessionId,attachment:{kind:'file',...ref},offset:0}}});
  const ok=await read(owner);assert.equal(ok.body?.result?.value?.data,payload.toString('base64'),JSON.stringify(ok));
  const no=await read(other);assert.equal(no.body?.result?.ok,false,JSON.stringify(no));
  assert.ok(!ctx.agents.get(owner) && !ctx.agents.get(other),'previewing attachments must not activate cold sessions');
}
