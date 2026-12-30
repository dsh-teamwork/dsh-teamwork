import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, readFile, rm, writeFile, mkdir, rename, cp, symlink } from 'node:fs/promises';
import { createHash } from 'node:crypto';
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
  it('uses only current enabled team folders in every scope, without old dedicated fallback', async()=>{
    const {access,client,login}=setup('one','token'); await login();
    const s=client.rawCurrent()!;
    const owned={a:join(dir,'workspaces','MAGA-SBWLfv2u'),b:join(dir,'Demo')};
    const ws=Object.entries({...owned,old:access.workspacePath(s,'a')!,extra:join(dir,'ordinary'),other:join(dir,'other')}).map(([id,path])=>({id,path,title:id,sessionIds:[]}));
    for (const w of ws) await mkdir(w.path,{recursive:true});
    const allowed=()=>[...access.policy(s,ws,owned)!.allowed].sort();
    expect(allowed()).toEqual(['a','b']);
    expect(access.read(s,ws,owned).remote?.workspaces.map(w=>w.id)).toEqual(['extra','other']);
    await access.set(s,ws,{teamId:'b',enabled:false},owned);
    expect(allowed()).toEqual(['a']);
    await access.set(s,ws,{mode:'selected',workspaceIds:['extra']},owned);
    expect(allowed()).toEqual(['a','extra']);
    await access.set(s,ws,{mode:'all',workspaceIds:[]},owned);
    expect(allowed()).toEqual(['a','extra','other']);
    await access.set(s,ws,{mode:'team',workspaceIds:[]},owned);
    expect(access.policy(s,ws,{...owned,a:join(dir,'other')})!.allowed).toEqual(new Set(['other']));
    const fresh=new LocalAccess(path); await fresh.load(); fresh.bind(s,server,'member:another');
    expect(fresh.policy(s,ws,owned)?.allowed.has('a')).toBe(false);
    await rename(owned.a,owned.a+'-old'); await mkdir(owned.a); expect(allowed()).toEqual([]);
  });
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
    await expect(access.set(client.rawCurrent(),ws,{mode:'all',workspaceIds:[]})).rejects.toThrow('verified');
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
    await client.useToken('initial'); await client.sync(); const owner=client.accountScope(), revision=client.sessionRevision();
    expect(owner).toMatch(/^[a-f0-9]{64}$/); const signal=access.signal(client.rawCurrent()!,'a');
    await client.useToken('renewed'); failed=true; await expect(client.sync()).rejects.toThrow('503');
    expect(client.teamVerificationPending()).toBe(true); expect(client.accountScope()).toBeUndefined(); expect(signal.aborted).toBe(false);
    const canceled=new AbortController(), stopped=client.awaitTeamVerification(canceled.signal), live=client.awaitTeamVerification(); canceled.abort(); expect(await stopped).toBe(false);
    failed=false; await client.sync(); expect(await live).toBe(true); expect(client.sessionRevision()).toBe(revision); expect(client.accountScope()).toBe(owner);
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
    await client.useToken('first'); await client.sync(); const owner=client.accountScope(),rev=client.sessionRevision();
    await client.useToken('intermediate'); const waiting=client.awaitTeamVerification(); const old=client.sync().then(()=>false,()=>true);
    await began; await client.useToken('newest'); expect(await old).toBe(true); expect(client.teamVerificationPending()).toBe(true);
    await client.sync(); expect(await waiting).toBe(true); expect(client.accountScope()).toBe(owner); expect(client.sessionRevision()).toBe(rev);
  });
  it('retries a 503 on first boot with no cache and no scheduled sync without reporting success', async()=>{
    vi.useFakeTimers(); const access=new LocalAccess(path); let attempts=0;
    const client=new TeamworkClient(server,path,async()=>++attempts===1?new Response(null,{status:503}):Response.json({teams:[snap.teams[0]!]}),access);
    let done!:()=>void; const settled=new Promise<void>(r=>{done=r;}); const overlay={apply:vi.fn(async()=>{})};
    const job=new ConfigSync(client,overlay as unknown as TeamOverlay,false,10000,()=>{});
    try {
      await client.useToken('cold'); await job.verifyComputer(done);
      expect(job.status().lastSuccess).toBeUndefined(); expect(overlay.apply).not.toHaveBeenCalled(); expect(client.accountScope()).toBeUndefined();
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
    await client.useToken('secret'); await client.sync(); const initial=client.accountScope(), old=JSON.parse(await readFile(path,'utf8'));
    old.identity.account='unverified:'+old.identity.credential; await writeFile(path,JSON.stringify(old));
    const restart=new TeamworkClient(server,path,async()=>Response.json({teams:[snap.teams[0]!]}),new LocalAccess(path));
    await restart.useToken('secret'); await restart.restore(true);
    expect(restart.accountScope()).toBeUndefined(); const revision=restart.sessionRevision(); await restart.sync();
    expect(restart.accountScope()).toBe(initial); expect(restart.sessionRevision()).toBe(revision);
    const member=setup('alice','alice-token'); await member.login(); const alice=member.client.accountScope();
    const retained=setup('alice','alice-token'); await retained.client.restore(); expect(retained.client.accountScope()).toBe(alice);
    const computer=setup('alice','alice-token'); await computer.client.restore(true); expect(computer.client.accountScope()).toBeUndefined();
  });
  it('allocates readable team names without adopting colliding directories and retains the legacy path', async () => {
    const access = new LocalAccess(join(dir,'cache.json'));
    const s = {teams:['abcdefgh1','abcdefgh2','legacy'].map(teamId=>({...snap.teams[0]!,teamId,teamName:'鲸/Studio'}))};
    access.bind(s,server,'member:one');
    const legacy = access.workspacePath(s,'legacy')!; await mkdir(legacy,{recursive:true});
    expect(access.prepareWorkspace(s,'legacy',[{path:legacy,title:'my title'}])).toMatchObject({path:legacy,title:null});
    const first = access.prepareWorkspace(s,'abcdefgh1',[])!.path!;
    expect(first).toBe(join(dir,'workspaces','鲸_Studio'));
    expect(access.prepareWorkspace(s,'abcdefgh2',[])!.path).toBe(first+' - abcdefgh');
    const fresh = new LocalAccess(join(dir,'cache.json')); await fresh.load();
    const renamed={teams:s.teams.map(t=>({...t,teamName:'Renamed'}))}; fresh.bind(renamed,server,'member:one');
    expect(fresh.prepareWorkspace(renamed,'abcdefgh1',[])?.path).toBe(first);
    expect(fresh.prepareWorkspace(renamed,'legacy',[])?.path).toBe(legacy);
    const other={teams:s.teams}; fresh.bind(other,server,'member:other');
    expect(fresh.prepareWorkspace(other,'abcdefgh1',[])?.path).not.toBe(first);
  });
  it('reserves legacy, occupied and Windows device paths and trims truncated names', async () => {
    const access = new LocalAccess(path);
    const names = ['Demo','CON.txt','teams','..','x'.repeat(71)+'.more','_con.TXT','Registered'];
    const s = {teams:names.map((teamName,i)=>({...snap.teams[0]!,teamId:`id${i}`,teamName}))};
    access.bind(s,server,'member:one');
    const root = join(dir,'workspaces');
    await mkdir(join(root,'Demo'),{recursive:true});
    const registered = [{path:join(root,'Registered')}];
    const paths = s.teams.map(t=>access.prepareWorkspace(s,t.teamId,registered)?.path);
    expect(paths).toEqual(['Demo - id0','_CON.txt','teams - id2','Team','x'.repeat(71),'_con.TXT - id5','Registered - id6'].map(n=>join(root,n)));
  });
  it('ignores missing registered folders and repairs incomplete 0.32.4 bindings across restarts', async () => {
    const access = new LocalAccess(path); access.bind(snap,server,'member:one');
    const registered = snap.teams.map(t => ({path:access.workspacePath(snap,t.teamId)!}));
    const key = registered[1]!.path.slice(-64);
    await writeFile(join(dir,'cache.local-access.json'),JSON.stringify({version:1,teams:{},owners:{},pending:{},directories:{[key]:{leaf:key,title:null}}}));
    const upgraded = new LocalAccess(path); await upgraded.load(); upgraded.bind(snap,server,'member:one');
    for (const id of ['a','b']) {
      const folder = join(dir,'workspaces',id);
      expect(upgraded.prepareWorkspace(snap,id,registered)?.path).toBe(folder);
      const restarted = new LocalAccess(path); await restarted.load(); restarted.bind(snap,server,'member:one');
      expect(restarted.prepareWorkspace(snap,id,registered)?.path).toBe(folder);
      await rm(folder,{recursive:true});
      expect(restarted.prepareWorkspace(snap,id,registered)).toBeUndefined();
      await mkdir(folder);
      expect(restarted.workspacePath(snap,id)).toBeUndefined();
    }
  });
  it('requires local confirmation for a cross-volume copy and rejects it while the original exists', async () => {
    const access=new LocalAccess(join(dir,'cache.json')); access.bind(snap,server,'member:one');
    const old=access.prepareWorkspace(snap,'a',[])!.path!, to=join(dir,'migrated');
    await cp(old,to,{recursive:true}); const ws=[{id:'copy',path:to,title:'copy',sessionIds:[]}];
    await expect(access.set(snap,ws,{teamId:'a',relocatedId:'copy'})).rejects.toThrow();
    await rm(old,{recursive:true}); await access.set(snap,ws,{mode:'all',workspaceIds:[]});
    expect(access.policy(snap,ws)?.allowed.size).toBe(0);
    await access.set(snap,ws,{teamId:'a',relocatedId:'copy'}); expect(access.workspacePath(snap,'a')).toBe(to);
  });
  it('requires local reselection of the moved original, never recreates it or grants the replacement', async () => {
    const access = new LocalAccess(join(dir,'cache.json')); access.bind(snap,server,'member:one');
    const old = access.prepareWorkspace(snap,'a',[])!.path!, moved = join(dir,'new location');
    await rename(old,moved); await mkdir(old); const ws = [{id:'m',title:'Moved',path:moved,sessionIds:[]},{id:'x',title:'Replacement',path:old,sessionIds:[]}];
    expect(access.prepareWorkspace(snap,'a',ws)).toBeUndefined();
    expect(access.read(snap,ws).teams[0]?.relocated?.candidates).toEqual([{id:'m',path:moved}]);
    await access.set(snap,ws,{mode:'all',workspaceIds:[]}); expect(access.policy(snap,ws)?.allowed.size).toBe(0);
    await expect(access.set(snap,ws,{teamId:'a',relocatedId:'x'})).rejects.toThrow();
    await access.set(snap,ws,{teamId:'a',relocatedId:'m'}); expect(access.workspacePath(snap,'a')).toBe(moved);
    await access.set(snap,ws,{teamId:'a',enabled:false}); expect(access.policy(snap,ws)?.allowed.size).toBe(0);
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
  it('excludes all team roots from extra grants; disabled teams never grant their directories and missing snapshots deny remote workspaces', async () => {
    const { access, client, login } = setup('one', 'one');
    await login();
    const s = client.rawCurrent();
    const ws = ['a', 'b', 'extra'].map(id => ({ id, title: id, path: id === 'extra' ? join(dir, id) : access.workspacePath(s, id), sessionIds: [] }));
    expect(access.policy(undefined, ws)?.allowed.size).toBe(0);
    expect([...access.policy(s, ws)!.allowed]).toEqual(['a', 'b']);
    await expect(access.set(s, ws, { mode: 'selected', workspaceIds: ['b'] })).rejects.toThrow();
    await access.set(s, ws, { mode: 'all', workspaceIds: [] });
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
    expect(access.read(other, ws).remote?.workspaces.map(w => w.id)).toEqual(['extra']);
    expect(access.read(s, ws).remote?.workspaces.map(w => w.id)).toEqual(['extra']);
    await access.set(s, ws, { teamId: 'a', enabled: false });
    expect([...access.policy(s, ws)!.allowed]).toEqual(['extra']);
    expect(await readFile(path.replace('.json', '.local-access.json'), 'utf8')).not.toContain('one');
  });
  it('denies every remote workspace for a member with no teams until the owner chooses a scope', async()=>{
    const access=new LocalAccess(path), zero={teams:[]}, other={teams:[]}, remote={teams:[]};
    access.bind(zero,server,'member:one'); access.bind(other,server,'member:two'); access.bind(remote,'https://other.example','member:one');
    const ws=['p','q'].map(id=>({id,path:join(dir,id),title:id,sessionIds:[]}));
    expect([...access.policy(zero,ws)!.allowed]).toEqual([]);
    await access.set(zero,ws,{mode:'selected',workspaceIds:['q','q']});
    expect([...access.policy(zero,ws)!.allowed]).toEqual(['q']);
    expect(access.read(other,ws).remote!.mode).toBe('team'); expect(access.read(remote,ws).remote!.mode).toBe('team');
    await access.set(zero,ws,{mode:'all',workspaceIds:[]}); expect(access.policy(zero,ws)).toBeUndefined();
    expect([...access.policy(zero,[...ws,{...ws[0]!,id:'hidden',path:join(dir,'workspaces','hidden')}])!.allowed]).toEqual(['p','q']);
    expect(access.read({teams:[]},ws).remote).toBeNull();
    await expect(access.set({teams:[]},ws,{mode:'all',workspaceIds:[]})).rejects.toThrow('verified');
  });
  const oldKey = (account:string,id:string) => createHash('sha256').update(JSON.stringify([JSON.stringify([server,'member:'+account]),id])).digest('hex');
  const oldRow = (enabled:boolean,mode:string,workspaceIds:string[]=[]) => ({enabled,mode,workspaceIds});
  it.each([['all','all',[]],['selected','selected',['x','y']],['team','selected',['x']]] as const)('migrates actual 0.31.0 rows on first verified use, persists and rereads %s',async(mode,want,selected)=>{
    const file=path.replace('.json','.local-access.json');
    const old={ [oldKey('one','a')]:oldRow(true,'selected',['x','protected','absent']), [oldKey('one','b')]:oldRow(true,mode,['y']), [oldKey('one','off')]:oldRow(false,'all'), [oldKey('two','a')]:oldRow(true,'all') };
    await writeFile(file,JSON.stringify(old)); const store=new LocalAccess(path); await store.load();
    const s={teams:[...snap.teams,{...snap.teams[0]!,teamId:'off'}]};store.bind(s,server,'member:one');
    const ws=['x','y','protected'].map(id=>({id,title:id,path:join(dir,...(id==='protected'?['workspaces',id]:[id])),sessionIds:[]}));
    expect(store.read(s,ws).remote).toMatchObject({mode:want,workspaceIds:selected});
    expect(store.filter(s).teams).toEqual(snap.teams); const saved=await readFile(file,'utf8');expect(saved).not.toBe(JSON.stringify(old));
    const restart=new LocalAccess(path);await restart.load();restart.bind(s,server,'member:one');expect(restart.read(s,ws)).toEqual(store.read(s,ws));expect(await readFile(file,'utf8')).toBe(saved);
    const others={teams:snap.teams};restart.bind(others,server,'member:two');expect(restart.read(others,ws).remote!.mode).toBe('all');expect(restart.read(s,ws).remote!.mode).toBe(want);
    if(mode==='all'){const zero={teams:[]};restart.bind(zero,server,'member:one');expect([...restart.policy(zero,ws.slice(0,2))!.allowed]).toEqual(['x','y']);}
  });
  it('preserves selected IDs through an empty startup registry, never opening managed directories',async()=>{
    const file=path.replace('.json','.local-access.json');await writeFile(file,JSON.stringify({[oldKey('one','a')]:oldRow(true,'selected',['late','protected'])}));
    const store=new LocalAccess(path);await store.load();store.bind(snap,server,'member:one');expect([...store.policy(snap,[])!.allowed]).toEqual([]);
    const restart=new LocalAccess(path);await restart.load();restart.bind(snap,server,'member:one');
    const ws=['late','protected'].map(id=>({id,path:join(dir,...(id==='protected'?['workspaces',id]:[id])),title:id,sessionIds:[]}));
    expect([...restart.policy(snap,ws)!.allowed]).toEqual(['late']);expect(restart.read(snap,ws).remote).toMatchObject({mode:'selected',workspaceIds:['late']});
  });
  it('upgrades an empty old file immediately without guessing an owner',async()=>{
    const file=path.replace('.json','.local-access.json');await writeFile(file,'{}');await new LocalAccess(path).load();
    expect(JSON.parse(await readFile(file,'utf8'))).toEqual({version:1,owners:{},teams:{},pending:{}});
  });
  it.each([true,false])('claims late memberships, but never expands an explicit owner decision (%s)',async(explicit)=>{
    const file=path.replace('.json','.local-access.json');await writeFile(file,JSON.stringify({[oldKey('one','a')]:oldRow(true,'selected',['obsolete']),[oldKey('one','b')]:oldRow(true,'all')}));
    const a=new LocalAccess(path);await a.load();const first={teams:[snap.teams[0]!]};a.bind(first,server,'member:one');
    expect(a.read(first,[]).remote!.mode).toBe('selected');if(explicit)await a.set(first,[],{mode:'team',workspaceIds:[]});
    const second=new LocalAccess(path);await second.load();second.bind(snap,server,'member:one');expect(second.read(snap,[]).remote!.mode).toBe(explicit?'team':'all');
  });
  it.each(['{',JSON.stringify({bad:oldRow(true,'all')}),JSON.stringify({version:1,teams:{},owners:{}})])('never replaces malformed persisted access on a subsequent request',async(raw)=>{
    const file=path.replace('.json','.local-access.json');await writeFile(file,raw);const a=new LocalAccess(path);await expect(a.load()).rejects.toThrow();
    a.bind(snap,server,'member:one');await expect(a.set(snap,[],{mode:'all',workspaceIds:[]})).rejects.toThrow();expect(a.policy(snap,[])?.allowed.size).toBe(0);expect(await readFile(file,'utf8')).toBe(raw);
  });

});

it('routes private notes only to enabled owned roots or the current explicitly authorized task', async()=>{
  const {client,access,login}=setup('one','first');
  await login();
  const s=client.rawCurrent()!;
  const a=access.workspacePath(s,'a')!, b=access.workspacePath(s,'b')!, personal=join(dir,'personal');
  const ws=[a,b,personal].map((path,i)=>({id:String(i),path,title:'same',sessionIds:[]}));
  for(const w of ws) await mkdir(w.path,{recursive:true});
  const route=(cwd:string,task?:string)=>access.notesTeam(s,ws,cwd,task);
  expect(route(a)).toBeUndefined();
  await access.set(s,ws,{teamId:'a',notes:true});
  await access.set(s,ws,{teamId:'b',notes:true});
  expect(route(a)).toBe('a');
  expect(route(b,'b')).toBe('b');
  expect(route(a,'b')).toBeUndefined();
  expect(route(personal)).toBeUndefined();
  expect(route(personal,'a')).toBe('a');
  expect(route(personal)).toBeUndefined();
  expect(route(join(dir,'unregistered'),'b')).toBeUndefined();
  expect(access.notesTeam(s,[...ws,{...ws[0]!,id:'duplicate'}],a)).toBeUndefined();
  await access.set(s,ws,{teamId:'b',enabled:false});
  expect(route(b,'a')).toBeUndefined();
  expect(route(b)).toBeUndefined();
  expect(route(personal,'b')).toBeUndefined();
  const other=setup('two','second');
  await other.login();
  expect(other.access.notesTeam(other.client.rawCurrent(),ws,personal,'a')).toBeUndefined();
  const signal=access.noteSignal(s,'a');
  await access.set(s,ws,{teamId:'a',notes:false});
  expect(signal.aborted).toBe(true);
  expect(route(a)).toBeUndefined();
});

it('a session fence survives restart but never grants access or follows another account',async()=>{
  const a=setup('one','first'); await a.login();
  a.access.checkNoteSession(a.client.rawCurrent(),'s','a',true);
  const again=setup('one','second'); await again.login();
  expect(()=>again.access.checkNoteSession(again.client.rawCurrent(),'s','a')).not.toThrow();
  expect(()=>again.access.checkNoteSession(again.client.rawCurrent(),'s','b')).toThrow('new session');
  expect(()=>again.access.checkNoteSession(again.client.rawCurrent(),'other','b')).not.toThrow();
  const other=setup('two','third');await other.login();
  expect(()=>other.access.checkNoteSession(other.client.rawCurrent(),'s','a')).toThrow('new session');
});

it('cloud notes require live membership, a matching session team and its owned workspace',async()=>{
  const access=new LocalAccess(path);
  const preset='a';
  const team={...snap.teams[0]!,computerMembership:'member-a',cloudNotes:false,configs:[]};
  const client=new TeamworkClient(server,path,async()=>Response.json({teams:[team]}),access);
  await client.useToken('machine'); await client.sync();
  const own=access.workspacePath(client.rawCurrent(),'a')!,other=join(dir,'personal');
  const ws=[own,other].map((path,i)=>({id:String(i),title:'',path,sessionIds:[]}));
  for(const w of ws)await mkdir(w.path,{recursive:true});
  const resolve=()=>access.notesTeam(client.rawCurrent(),ws,own,undefined,preset);
  expect(resolve()).toBeUndefined();
  team.cloudNotes=true; await client.sync();
  const s=client.rawCurrent()!;
  expect(resolve()).toBe('a');
  expect(access.notesTeam(s,ws,own)).toBeUndefined();
  expect(access.notesTeam(s,ws,own,undefined,'other')).toBeUndefined();
  expect(access.notesTeam(s,ws,other,'a',preset)).toBeUndefined();
  expect(access.notesTeam(s,ws,own,'b',preset)).toBeUndefined();
  expect(access.noteSignal(s,'a').aborted).toBe(false);
  access.checkNoteSession(s,'pinned','a',true);
  await client.restore();expect(resolve()).toBeUndefined();
  await client.useToken('renewed');await client.sync();
  expect(resolve()).toBe('a');
  expect(()=>access.checkNoteSession(client.rawCurrent(),'pinned','a')).not.toThrow();
  team.cloudNotes=false; await client.sync();
  expect(resolve()).toBeUndefined();
  team.computerMembership='member-b';team.cloudNotes=true;
  await client.useToken('different');await client.sync();
  expect(()=>access.checkNoteSession(client.rawCurrent(),'pinned','a')).toThrow('new session');
});
