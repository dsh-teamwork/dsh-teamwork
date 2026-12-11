import { describe, expect, it } from 'vitest';
import { WorkspaceBridge } from '../src/workspace-bridge.js';
import { nativeWebAvailable, remoteWorkspacePolicy } from '../src/workspace-access.js';
import { creationWorkspace, sessionAllowed } from '../src/remote-workspaces.js';

const workspaces = ['a','b','personal'].map(id => ({ id, path: `/${id}`, sessionIds: [`s-${id}`] }));
const teams = [{ enabled: true, workspaceId: 'a' }, { enabled: false, workspaceId: 'b' }];
const base = () => remoteWorkspacePolicy(workspaces, teams);
const call = (request: object) => ({ args: { request } });
describe('local workspace grants', () => {
  it('defaults to team workspaces and never grants a disabled team through all or selection', () => {
    expect([...base().allowed]).toEqual(['a']);
    for (const choice of [{ mode:'all' } as const, { mode:'selected', workspaceIds:['b','personal'] } as const]) {
      expect([...remoteWorkspacePolicy(workspaces,[{...teams[0]!,choice},teams[1]!]).allowed]).toEqual(['a','personal']);
    }
    expect([...remoteWorkspacePolicy(workspaces,[]).allowed]).toEqual([]);
    expect(nativeWebAvailable(true,true)).toBe(false);
    expect(sessionAllowed(base(),'unknown')).toBe(false);
    expect(creationWorkspace(base(),{cwd:'/a',workspaceId:'b'})).toBeUndefined();
  });
  it('denies unchecked targets without connecting to DSH, including an old session and global subscriptions', async () => {
    const sent: unknown[] = [];
    const bridge = new WorkspaceBridge({ launchUrl:()=>{throw Error('unexpected host access');},send:v=>sent.push(v),remoteWorkspaces:base });
    for (const [method,body] of [['session/state',call({sessionId:'s-b'})],['session/create',call({cwd:'/unknown'})],['schedule/run',{}],['session/page',call({sessionId:'s-personal'})],['teamwork/uploadStart',call({sessionId:'s-b'})]] as const) {
      expect((await bridge.answer('p','one',method,body)).status).toBe(403);
    }
    for (const endpoint of ['workspace/follow','$events','session/follow']) bridge.handle({t:'mux',pairingId:'p',body:{type:'open',streamId:endpoint,endpoint,payload:call({sessionId:'s-b'})}});
    expect(sent).toHaveLength(3);
  });
  it('keeps global remote operations for an explicitly personal host', async () => {
    const forwarded: string[] = [];
    const bridge = new WorkspaceBridge({ remoteWorkspaces:()=>undefined, send:()=>{}, launchUrl:()=> 'http://127.0.0.1:3080/?token=test',
      request: async url => {
        if (String(url).includes('/connect?')) return new Response(null,{headers:{'set-cookie':'dsh=test'}});
        forwarded.push(String(url)); return Response.json({result:{ok:true,value:{}}});
      } });
    expect((await bridge.answer('p','one','schedule/catalog',{})).status).toBe(200);
    expect(forwarded).toEqual(['http://127.0.0.1:3080/api/schedule/catalog']);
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
