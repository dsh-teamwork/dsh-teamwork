import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, readFile, rm, writeFile, mkdir, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { TeamworkClient, type Snapshot } from '../src/client.js';
import { LocalAccess } from '../src/local-access.js';
import { ConfigSync } from '../src/config-sync.js';
import type { TeamOverlay } from '../src/client.js';
let dir: string, path: string;
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'access-')); path = join(dir, 'cache.json'); });
afterEach(async () => { await rm(dir, { recursive: true, force: true }); });
const snap: Snapshot = { teams: ['a', 'b'].map(id => ({ teamId: id, teamName: id, role: 'member', configs: [] })) };
const server = 'https://example.com';
function setup(account: string, token: string, url = server) {
  const access = new LocalAccess(path);
  const request: typeof fetch = async (input) => {
    const end = String(input).split('/').pop();
    return Response.json(end === 'configs' ? snap : end === 'profile' ? { id: account } : end === 'token' ? { token } : []);
  };
  const client = new TeamworkClient(url, path, request, access);
  return { access, client, async login() { await access.load(); client.beginLogin(); await client.completeLogin('code'); await client.sync(); } };
}
describe('local team access', () => {
  it('retains raw membership, revokes local use without another sync and restores restrictions offline', async () => {
    const { client, access, login } = setup('one', 'first');
    await login();
    const before = client.current();
    expect(client.current()).toBe(before);
    const signal = access.signal(client.rawCurrent()!, 'a');
    await access.set(client.rawCurrent(), [], { teamId: 'a', enabled: false });
    expect(client.current()?.teams.map(t => t.teamId)).toEqual(['b']);
    expect(client.rawCurrent()).toEqual(snap);
    expect(signal.aborted).toBe(true);
    await expect(client.readKnowledge('a', 'doc', undefined)).rejects.toThrow();
    const restart = setup('one', 'first');
    await restart.access.load();
    expect(await restart.client.restore()).toEqual(client.current());
    await client.logout();
    const again = setup('one', 'rotated');
    await again.login();
    expect(again.client.current()?.teams.map(t => t.teamId)).toEqual(['b']);
    const other = setup('two', 'second');
    await other.login();
    expect(other.client.current()).toEqual(snap);
    const elsewhere = setup('one', 'third', 'https://other.example');
    await elsewhere.login();
    expect(elsewhere.client.current()).toEqual(snap);
  });
  it('rejects a cache bound to another credential, server or no credential, including an unbound old cache', async () => {
    const first = setup('one', 'one');
    await first.login();
    const other = setup('two', 'two');
    await writeFile(other.client.tokenPath, JSON.stringify({ server, token: 'two' }));
    await other.access.load();
    expect(await other.client.restore()).toBeUndefined();
    await rm(first.client.tokenPath);
    expect(await setup('one', 'one').client.restore()).toBeUndefined();
    await writeFile(path, JSON.stringify(snap));
    await writeFile(first.client.tokenPath, JSON.stringify({ server, token: 'one' }));
    expect(await setup('one', 'one').client.restore()).toBeUndefined();
  });
  it('keeps an offline verified snapshot restricted, and never accepts corruption as default permissions', async () => {
    const first = setup('one', 'one');
    await first.login();
    await first.access.set(first.client.rawCurrent(), [], { teamId: 'a', enabled: false });
    const store = new LocalAccess(path);
    await store.load();
    const offline = new TeamworkClient(server, path, async () => { throw Error('offline'); }, store);
    expect((await offline.restore())?.teams.map(t => t.teamId)).toEqual(['b']);
    await expect(offline.sync()).rejects.toThrow('offline');
    expect(offline.current()?.teams.map(t => t.teamId)).toEqual(['b']);
    await writeFile(path.replace('.json', '.local-access.json'), 'invalid');
    await expect(new LocalAccess(path).load()).rejects.toThrow();
  });
  it('does not assign old cloud credentials an identity or inherit another member’s grants', async () => {
    const access = new LocalAccess(path);
    await access.load();
    const client = new TeamworkClient(server, path, async () => Response.json(snap), access);
    await client.useToken('cloud-one');
    await client.sync();
    const first = client.rawCurrent();
    expect(client.current()).toEqual(snap);
    await expect(access.set(first, [], { teamId: 'a', enabled: false })).rejects.toThrow('verified');
    expect(access.policy(first, [])?.allowed.size).toBe(0);
    await client.useToken('cloud-two');
    expect(client.rawCurrent()).toBeUndefined();
    await client.sync();
    expect(access.workspacePath(client.rawCurrent(), 'a')).toBeUndefined();
  });
  it('grants a managed computer only the workspace of its live single-team reply, never the member or an offline cache', async () => {
    const access = new LocalAccess(path);
    let reply = { teams: [snap.teams[0]!] };
    const client = new TeamworkClient(server, path, async () => Response.json(reply), access);
    await client.useToken('machine-one'); await client.sync();
    const own = access.workspacePath(client.rawCurrent(), 'a')!;
    const ws = [own, join(dir,'personal')].map((path,i) => ({id:String(i),title:'',path,sessionIds:[]}));
    expect([...access.policy(client.rawCurrent(), ws)!.allowed]).toEqual(['0']);
    await expect(access.set(client.rawCurrent(),ws,{teamId:'a',mode:'all',workspaceIds:[]})).rejects.toThrow('verified');
    await client.restore(); expect([...access.policy(client.rawCurrent(), ws)!.allowed]).toEqual([]);
    reply = snap; await client.sync(); expect([...access.policy(client.rawCurrent(),ws)!.allowed]).toEqual([]);
    reply = {teams:[]}; await client.sync(); expect([...access.policy(client.rawCurrent(),ws)!.allowed]).toEqual([]);
    reply = {teams:[snap.teams[0]!]}; const renewed = client.useToken('machine-two');
    expect(client.rawCurrent()).toBeUndefined(); await renewed; await client.sync();
    expect([...access.policy(client.rawCurrent(),ws)!.allowed]).toEqual(['0']);
    await client.useToken('another-instance',join(dir,'another-token-file')); await client.sync();
    expect(access.policy(client.rawCurrent(),ws)!.allowed.size).toBe(0);
    const elsewhere = new TeamworkClient('https://other.example',path,async()=>Response.json(reply),access);
    await elsewhere.useToken('machine-one'); await elsewhere.sync();
    expect(access.policy(elsewhere.rawCurrent(),ws)!.allowed.size).toBe(0);
  });
  it.each(['same','other','401','403'] as const)('holds previously admitted work until a replacement verifies: %s',async outcome=>{
    const access = new LocalAccess(path); let token='t1'; let signal:AbortSignal|undefined;
    let begin!:()=>void, release!:()=>void; const begun=new Promise<void>(r=>{begin=r;}), held=new Promise<void>(r=>{release=r;});
    const request:typeof fetch=async (url,opt)=>{
      if(String(url).endsWith('/configs')) {
        if(token==='t2' && /^\d/.test(outcome)) return new Response(null,{status:Number(outcome)});
        return Response.json({teams:[snap.teams[token==='t2'&&outcome==='other'?1:0]!]});
      }
      signal=opt?.signal??undefined; begin(); await held; return Response.json({id:'doc',title:'Title',version:1,text:'private'});
    };
    const client=new TeamworkClient(server,path,request,access); await client.useToken(token); await client.sync();
    const epoch=client.sessionRevision(); let finished=false;
    const result=client.readKnowledge('a','doc',1).then(()=>true,()=>false).finally(()=>{finished=true;}); await begun;
    token='t2'; await client.useToken(token); const verification=client.awaitTeamVerification(); release();
    await expect(client.readKnowledge('a','new',1)).rejects.toThrow();
    await new Promise<void>(r=>setImmediate(r)); expect(finished).toBe(false); expect(signal?.aborted).toBe(false);
    if (/^\d/.test(outcome)) await expect(client.sync()).rejects.toThrow(); else await client.sync();
    expect(await verification).toBe(outcome==='same'); expect(await result).toBe(outcome==='same');
    expect(client.sessionRevision()===epoch).toBe(outcome==='same'); expect(signal?.aborted).toBe(outcome!=='same');
  });
  it('seals rather than revokes a known computer on transient verification errors and releases only live waiters',async()=>{
    const access=new LocalAccess(path); let failed=false;
    const client=new TeamworkClient(server,path,async()=>failed?new Response(null,{status:503}):Response.json({teams:[snap.teams[0]!]}),access);
    await client.useToken('initial'); await client.sync(); const owner=client.knowledgeOwner(), revision=client.sessionRevision();
    expect(owner).toMatch(/^[a-f0-9]{64}$/); const signal=access.signal(client.rawCurrent()!,'a');
    await client.useToken('renewed'); failed=true; await expect(client.sync()).rejects.toThrow('503');
    expect(client.teamVerificationPending()).toBe(true); expect(client.knowledgeOwner()).toBeUndefined(); expect(signal.aborted).toBe(false);
    const canceled=new AbortController(), stopped=client.awaitTeamVerification(canceled.signal), live=client.awaitTeamVerification(); canceled.abort(); expect(await stopped).toBe(false);
    failed=false; await client.sync(); expect(await live).toBe(true); expect(client.sessionRevision()).toBe(revision); expect(client.knowledgeOwner()).toBe(owner);
  });
  it('cancels an obsolete network verification without revoking the pending owner of the replacement',async()=>{
    const access=new LocalAccess(path); let enter!:()=>void;
    const began=new Promise<void>(done=>{enter=done;});
    const client=new TeamworkClient(server,path,async(_url,init)=>{
      if(new Headers(init?.headers).get('authorization')==='Bearer intermediate') {
        enter(); await new Promise<void>((_resolve,reject)=>init!.signal!.addEventListener('abort',()=>reject(Error('superseded')),{once:true}));
      }
      return Response.json({teams:[snap.teams[0]!]});
    },access);
    await client.useToken('first'); await client.sync(); const owner=client.knowledgeOwner(),rev=client.sessionRevision();
    await client.useToken('intermediate'); const waiting=client.awaitTeamVerification(); const old=client.sync().then(()=>false,()=>true);
    await began; await client.useToken('newest'); expect(await old).toBe(true); expect(client.teamVerificationPending()).toBe(true);
    await client.sync(); expect(await waiting).toBe(true); expect(client.knowledgeOwner()).toBe(owner); expect(client.sessionRevision()).toBe(rev);
  });
  it('retries a 503 on first boot with no cache and no scheduled sync without reporting success', async()=>{
    vi.useFakeTimers(); const access=new LocalAccess(path); let attempts=0;
    const client=new TeamworkClient(server,path,async()=>++attempts===1?new Response(null,{status:503}):Response.json({teams:[snap.teams[0]!]}),access);
    let done!:()=>void; const settled=new Promise<void>(r=>{done=r;}); const overlay={apply:vi.fn(async()=>{})};
    const job=new ConfigSync(client,overlay as unknown as TeamOverlay,false,10000,()=>{},async()=>{});
    try {
      await client.useToken('cold'); await job.verifyComputer(done);
      expect(job.status().lastSuccess).toBeUndefined(); expect(overlay.apply).not.toHaveBeenCalled(); expect(client.knowledgeOwner()).toBeUndefined();
      expect(client.teamVerificationPending()).toBe(true); await vi.advanceTimersByTimeAsync(1000); await settled;
      expect(attempts).toBe(2); expect(client.teamVerificationPending()).toBe(false); expect(job.status().lastSuccess).toBeDefined();
    } finally { await job.stop(); vi.useRealTimers(); }
  });
  it('never writes an obsolete response to the durable cache even if the transport ignores cancellation',async()=>{
    const access=new LocalAccess(path); let entered!:()=>void,release!:()=>void;
    const begun=new Promise<void>(r=>{entered=r;}), late=new Promise<void>(r=>{release=r;});
    const client=new TeamworkClient(server,path,async(_url,init)=>{
      if(new Headers(init?.headers).get('authorization')==='Bearer old'){entered();await late;return Response.json({teams:[snap.teams[1]!]});}
      return Response.json({teams:[snap.teams[0]!]});
    },access);
    await client.useToken('confirmed');await client.sync();const original=await readFile(path,'utf8');
    await client.useToken('old');const stale=client.sync().then(()=>false,()=>true);await begun;
    const changed=client.useToken('new');release();expect(await stale).toBe(true);await changed;
    expect(await readFile(path,'utf8')).toBe(original);await client.sync();expect(client.current()?.teams[0]?.teamId).toBe('a');
  });
  it('requires live supervisor proof before upgrading a credential-bound legacy computer cache',async()=>{
    const access=new LocalAccess(path); const client=new TeamworkClient(server,path,async()=>Response.json({teams:[snap.teams[0]!]}),access);
    await client.useToken('secret'); await client.sync(); const initial=client.knowledgeOwner(), old=JSON.parse(await readFile(path,'utf8'));
    old.identity.account='unverified:'+old.identity.credential; await writeFile(path,JSON.stringify(old));
    const restart=new TeamworkClient(server,path,async()=>Response.json({teams:[snap.teams[0]!]}),new LocalAccess(path));
    await restart.useToken('secret'); await restart.restore(true);
    expect(restart.knowledgeOwner()).toBeUndefined(); const revision=restart.sessionRevision(); await restart.sync();
    expect(restart.knowledgeOwner()).toBe(initial); expect(restart.sessionRevision()).toBe(revision);
    const member=setup('alice','alice-token'); await member.login(); const alice=member.client.knowledgeOwner();
    const retained=setup('alice','alice-token'); await retained.client.restore(); expect(retained.client.knowledgeOwner()).toBe(alice);
    const computer=setup('alice','alice-token'); await computer.client.restore(true); expect(computer.client.knowledgeOwner()).toBeUndefined();
  });
  it('allows a cache root alias but rejects redirects below that root', async () => {
    const home = join(dir,'actual'), alias = join(dir,'alias'), outside = join(dir,'elsewhere');
    await mkdir(home); await mkdir(outside); await symlink(home,alias,'junction');
    const access = new LocalAccess(join(alias,'cache.json')); access.bind(snap,server,'member:one');
    const own = access.workspacePath(snap,'a')!; await mkdir(own,{recursive:true});
    const ws = [{id:'a',title:'',path:own.replace(home,alias),sessionIds:[]}];
    expect([...access.policy(snap,ws)!.allowed]).toEqual(['a']);
    await rm(own,{recursive:true}); await symlink(outside,own,'junction');
    expect(access.workspacePath(snap,'a')).toBeUndefined(); expect(access.policy(snap,ws)!.allowed.size).toBe(0);
    const teams = join(home,'workspaces','teams'); await rm(teams,{recursive:true}); await symlink(outside,teams,'junction');
    expect(access.workspacePath(snap,'a')).toBeUndefined();
  });
  it('excludes all team roots from extra grants; all disabled and missing snapshots deny remote workspaces', async () => {
    const { access, client, login } = setup('one', 'one');
    await login();
    const s = client.rawCurrent();
    const ws = ['a', 'b', 'extra'].map(id => ({ id, title: id, path: id === 'extra' ? join(dir, id) : access.workspacePath(s, id), sessionIds: [] }));
    expect(access.policy(undefined, ws)?.allowed.size).toBe(0);
    expect([...access.policy(s, ws)!.allowed]).toEqual(['a', 'b']);
    await expect(access.set(s, ws, { teamId: 'a', mode: 'selected', workspaceIds: ['b'] })).rejects.toThrow();
    await access.set(s, ws, { teamId: 'a', mode: 'all', workspaceIds: [] });
    await access.set(s, ws, { teamId: 'b', enabled: false });
    expect([...access.policy(s, ws)!.allowed]).toEqual(['a', 'extra']);
    const obsolete = { id: 'old', path: join(dir, 'workspaces', 'old-name'), title: 'old', sessionIds: [] };
    expect(access.policy(s, [...ws, obsolete])?.allowed.has('old')).toBe(false);
    await mkdir(obsolete.path, { recursive: true });
    const alias = join(dir, 'alias');
    await symlink(obsolete.path, alias, 'junction');
    expect(access.policy(s, [...ws, { ...obsolete, id: 'alias', path: alias }])?.allowed.has('alias')).toBe(false);
    const renamed = { teams: s!.teams.map(t => ({ ...t, teamName: 'renamed' })) };
    access.bind(renamed, server, 'member:one');
    expect(access.workspacePath(renamed, 'a')).toBe(access.workspacePath(s, 'a'));
    const other = { teams: [...s!.teams] };
    access.bind(other, server, 'member:two');
    expect(access.workspacePath(other, 'a')).not.toBe(access.workspacePath(s, 'a'));
    expect(access.read(other, ws).teams[0]?.workspaces.map(w => w.id)).toEqual(['extra']);
    expect(access.read(s, ws).teams[0]?.workspaces.map(w => w.id)).toEqual(['extra']);
    await access.set(s, ws, { teamId: 'a', enabled: false });
    expect(access.policy(s, ws)?.allowed.size).toBe(0);
    expect(await readFile(path.replace('.json', '.local-access.json'), 'utf8')).not.toContain('one');
  });
});
