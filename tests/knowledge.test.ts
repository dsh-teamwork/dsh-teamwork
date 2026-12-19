import { describe, it, test, expect, vi } from 'vitest';
import { mkdtemp, mkdir, readFile, readdir, stat, writeFile, rm, symlink } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { attachmentDigest, KnowledgeError, TeamworkClient, type KnowledgeManifest } from '../src/client.js';
import { KnowledgeWrites } from '../src/knowledge-storage.js';
import * as knowledgeStorage from '../src/knowledge-storage.js';
import { KnowledgeSync, attachmentSegment, knowledgeLayout, knowledgePaths, knowledgePlan, segment, stripFrontMatter, withFrontMatter } from '../src/knowledge-sync.js';
import { folderByNames, knowledgeAccessApprovalText, knowledgeApprovalText, knowledgeNeedsApproval, newDocumentText, proposalAttachments, proposalText, registerKnowledgeTool, spaceFor } from '../src/knowledge-tool.js';
import { LocalAccess } from '../src/local-access.js';
import { knowledgeGuide } from '../src/session-team.js';

test('a path segment is safe on every file system and never hidden', () => {
  expect(segment('Runbook')).toBe('Runbook');
  expect(segment('a/b\\c:d*e?f"g<h>i|j')).toBe('a_b_c_d_e_f_g_h_i_j');
  expect(segment('../etc')).toBe('_._etc');
  expect(segment('.env')).toBe('_env');
  expect(segment('..')).toBe('_');
  expect(segment('Notes. ')).toBe('Notes');
  expect(segment('CON')).toBe('_CON');
  expect(segment('nul.txt')).toBe('_nul.txt');
  expect(segment('tab\there\nnewline')).toBe('tab here newline');
  expect(segment('   ')).toBe('_');
  expect(segment('产品规则')).toBe('产品规则');
  const long = segment('文'.repeat(200));
  expect(Buffer.byteLength(long)).toBeLessThanOrEqual(160);
  expect(long).toBe('文'.repeat(53));
});

type Listed = { name: string; size: number; digest: string };
const manifest = (documents: { id: string; folders?: string[]; title: string; version: number; reviewBy?: string; attachments?: Listed[] }[], extra: KnowledgeManifest['teams'] = []): KnowledgeManifest => ({
  teams: [{ teamId: 't1', teamName: 'Core', spaces: [{ id: 's1', name: 'Handbook', documents: documents.map(d => ({ folders: [], reviewBy: '', attachments: [], ...d })) }] }, ...extra],
});
/** An attachment as the manifest lists it, for these bytes. */
const listed = (name: string, bytes: string): Listed => ({ name, size: Buffer.byteLength(bytes), digest: attachmentDigest(Buffer.from(bytes)) });

test('the layout is team, space, folders and title, telling apart names that collide', () => {
  const layout = knowledgeLayout(manifest([
    { id: 'd1', title: 'Glossary', version: 1 },
    { id: 'd2', folders: ['Ops', 'On call'], title: 'Runbook', version: 3 },
    { id: 'd3', title: 'glossary', version: 1 },
    { id: 'd4', folders: ['Glossary.md'], title: 'x', version: 1 },
  ], [{ teamId: 't2', teamName: 'core', spaces: [] }]));
  expect(Object.fromEntries([...layout].map(([id, e]) => [id, e.path]))).toEqual({
    d1: 'Core/Handbook/Glossary.md',
    d2: 'Core/Handbook/Ops/On call/Runbook.md',
    d3: 'Core/Handbook/glossary (d3).md',
    d4: 'Core/Handbook/Glossary.md_/x.md',
  });
  expect(layout.get('d2')).toEqual({ teamId: 't1', version: 3, reviewBy: '', path: 'Core/Handbook/Ops/On call/Runbook.md', attachments: {} });
});

test('space paths use the same collision-safe layout, including empty spaces', () => {
  const paths = knowledgePaths({ teams: [
    { teamId: 't1', teamName: 'Core', spaces: [{ id: 's1', name: 'Handbook', documents: [] }, { id: 's2', name: 'handbook', documents: [] }] },
    { teamId: 't2', teamName: 'core', spaces: [{ id: 's3', name: 'Handbook', documents: [] }] },
  ] });
  expect(Object.fromEntries(paths.spaces)).toEqual({ s1: 'Core/Handbook', s2: 'Core/handbook (s2)', s3: 'core (t2)/Handbook' });
});

test('attachments go in {title}.files beside their document, keeping the extension and telling apart names that collide', () => {
  expect(attachmentSegment('diagram.png')).toEqual({ stem: 'diagram', extension: '.png' });
  expect(attachmentSegment('a:b.PDF')).toEqual({ stem: 'a_b', extension: '.PDF' });
  expect(attachmentSegment('con.png')).toEqual({ stem: '_con', extension: '.png' });
  expect(attachmentSegment('.png')).toEqual({ stem: '_', extension: '.png' });
  const long = attachmentSegment(`${'图'.repeat(120)}.png`);
  expect(long.extension).toBe('.png');
  expect(Buffer.byteLength(long.stem)).toBeLessThanOrEqual(160);

  const a = listed('Chart.png', 'one'), b = listed('chart.png', 'two'), c = listed('CHART.png', 'one'), d = listed('cHART.png', 'one'), huge = { name: 'big.zip', size: (20 << 20) + 1, digest: 'x' };
  const layout = knowledgeLayout(manifest([
    { id: 'd1', folders: ['Ops'], title: 'Runbook', version: 1, attachments: [a, b, c, d, huge] },
    { id: 'd2', title: 'glossary', version: 1, attachments: [listed('spec.pdf', 'p')] },
    { id: 'd3', title: 'Glossary', version: 1, attachments: [listed('spec.pdf', 'q')] },
    { id: 'd4', folders: ['Runbook.files'], title: 'x', version: 1 },
  ]));
  expect(layout.get('d1')!.attachments).toEqual({
    'Chart.png': { digest: a.digest, path: 'Core/Handbook/Ops/Runbook.files/Chart.png' },
    'chart.png': { digest: b.digest, path: `Core/Handbook/Ops/Runbook.files/chart (${b.digest.slice(0, 8)}).png` },
    'CHART.png': { digest: c.digest, path: `Core/Handbook/Ops/Runbook.files/CHART (${c.digest.slice(0, 8)}).png` },
    // The same bytes again under a name that collides: its digest's suffix is taken too, so it is counted on.
    'cHART.png': { digest: d.digest, path: `Core/Handbook/Ops/Runbook.files/cHART (${d.digest.slice(0, 8)} 2).png` },
  });
  expect(layout.get('d2')!.attachments['spec.pdf']!.path).toBe('Core/Handbook/glossary.files/spec.pdf');
  expect(layout.get('d3')!.path).toBe('Core/Handbook/Glossary (d3).md');
  expect(layout.get('d3')!.attachments['spec.pdf']!.path).toBe('Core/Handbook/Glossary (d3).files/spec.pdf');
  // A folder never ends in .files, so it is never taken for a document's attachments.
  expect(layout.get('d4')!.path).toBe('Core/Handbook/Runbook.files_/x.md');
});

test('the plan keeps what is current, moves what was renamed and fetches only what changed or is new', () => {
  const attachments = {};
  const state = {
    same: { teamId: 't', version: 2, path: 'a.md', attachments },
    renamed: { teamId: 't', version: 1, path: 'old.md', attachments },
    newer: { teamId: 't', version: 1, path: 'n.md', attachments },
    missing: { teamId: 't', version: 1, path: 'gone.md', attachments },
    removed: { teamId: 't', version: 1, path: 'r.md', attachments },
  };
  const wanted = new Map(Object.entries({
    same: { teamId: 't', version: 2, path: 'a.md', attachments },
    renamed: { teamId: 't', version: 1, path: 'new.md', attachments },
    newer: { teamId: 't', version: 2, path: 'n.md', attachments },
    missing: { teamId: 't', version: 1, path: 'gone.md', attachments },
    fresh: { teamId: 't', version: 1, path: 'f.md', attachments },
  }));
  const plan = knowledgePlan(state, wanted, new Set(['a.md', 'old.md', 'n.md', 'r.md']));
  expect(plan.keep.map(([id]) => id)).toEqual(['same']);
  expect(plan.move).toEqual([{ id: 'renamed', from: 'old.md', to: wanted.get('renamed') }]);
  expect(plan.fetch.map(([id]) => id)).toEqual(['newer', 'missing', 'fresh']);
});

test('the plan fetches an attachment that is new or changed its digest, moves one whose document moved, and keeps the rest', () => {
  const file = (digest: string, path: string) => ({ digest, path });
  const state = {
    d1: { teamId: 't', version: 1, path: 'A.md', attachments: { 'same.png': file('s', 'A.files/same.png'), 'changed.png': file('c1', 'A.files/changed.png'), 'gone.png': file('g', 'A.files/gone.png'), 'lost.png': file('l', 'A.files/lost.png') } },
    d2: { teamId: 't', version: 1, path: 'B.md', attachments: { 'x.pdf': file('x', 'B.files/x.pdf') } },
  };
  const wanted = new Map(Object.entries({
    d1: { teamId: 't', version: 2, path: 'A.md', attachments: { 'same.png': file('s', 'A.files/same.png'), 'changed.png': file('c2', 'A.files/changed.png'), 'lost.png': file('l', 'A.files/lost.png'), 'new.png': file('n', 'A.files/new.png') } },
    // d2 was renamed: its text and its attachment move, though neither changed.
    d2: { teamId: 't', version: 1, path: 'Ops/C.md', attachments: { 'x.pdf': file('x', 'Ops/C.files/x.pdf') } },
  }));
  const plan = knowledgePlan(state, wanted, new Set(['A.md', 'A.files/same.png', 'A.files/changed.png', 'A.files/gone.png', 'B.md', 'B.files/x.pdf']));
  expect(plan.fetch.map(([id]) => id)).toEqual(['d1']);
  expect(plan.move.map(({ id, from, to }) => [id, from, to.path])).toEqual([['d2', 'B.md', 'Ops/C.md']]);
  expect(plan.files.keep.map(item => item.name)).toEqual(['same.png']);
  expect(plan.files.fetch.map(item => [item.id, item.name, item.file.digest])).toEqual([['d1', 'changed.png', 'c2'], ['d1', 'lost.png', 'l'], ['d1', 'new.png', 'n']]);
  expect(plan.files.move.map(({ item, from }) => [item.name, from, item.file.path])).toEqual([['x.pdf', 'B.files/x.pdf', 'Ops/C.files/x.pdf']]);
});

test('front matter is added on sync and removed exactly on propose', () => {
  const texts = ['# Title\n\nBody', '', '---\nowner: ana\n---\n# T', '---\n---\nBody', '---\nunclosed', 'x\r\n---\r\n'];
  for (const text of texts) {
    const copy = withFrontMatter('doc_1', 4, text);
    expect(copy.startsWith('---\nknowledge: doc_1@4\n')).toBe(true);
    expect(stripFrontMatter(copy)).toEqual({ text, documentId: 'doc_1', version: 4 });
  }
  expect(withFrontMatter('d', 1, '# T')).toBe('---\nknowledge: d@1\n---\n# T');
  expect(withFrontMatter('d', 1, '---\nowner: ana\n---\n# T')).toBe('---\nknowledge: d@1\nowner: ana\n---\n# T');
  expect(stripFrontMatter('# no front matter')).toEqual({ text: '# no front matter' });
});

test('a review date is the second line of the header, and goes with the first', () => {
  for (const text of ['# T', '---\nowner: ana\n---\n# T', '']) {
    const copy = withFrontMatter('d', 3, text, '2027-03-02T10:00:00.000Z');
    expect(copy.startsWith('---\nknowledge: d@3\nknowledge-review-by: 2027-03-02\n')).toBe(true);
    expect(stripFrontMatter(copy)).toEqual({ text, documentId: 'd', version: 3 });
  }
  expect(withFrontMatter('d', 3, '---\r\nowner: ana\r\n---\r\n# T', '2027-03-02T10:00:00.000Z')).toBe('---\r\nknowledge: d@3\r\nknowledge-review-by: 2027-03-02\r\nowner: ana\r\n---\r\n# T');
  expect(withFrontMatter('d', 3, '# T', '')).toBe('---\nknowledge: d@3\n---\n# T');
});

test('the plan fetches a document again when its review date changes, so its header does', () => {
  const entry = (reviewBy: string) => ({ teamId: 't', version: 2, reviewBy, path: 'a.md', attachments: {} });
  const present = new Set(['a.md']);
  expect(knowledgePlan({ a: entry('') }, new Map([['a', entry('')]]), present).keep.map(([id]) => id)).toEqual(['a']);
  expect(knowledgePlan({ a: entry('') }, new Map([['a', entry('2027-03-02T00:00:00.000Z')]]), present).fetch.map(([id]) => id)).toEqual(['a']);
  expect(knowledgePlan({ a: entry('2027-03-02T00:00:00.000Z') }, new Map([['a', entry('')]]), present).fetch.map(([id]) => id)).toEqual(['a']);
});

test('a proposal reads content or a file inside the workspace, without the copy\'s front matter', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'knowledge-tool-'));
  const outside = await mkdtemp(join(tmpdir(), 'knowledge-outside-'));
  try {
    await writeFile(join(cwd, 'Runbook.md'), withFrontMatter('d1', 2, '# Runbook\n\nNew step'));
    expect(await proposalText(cwd, 'd1', 2, undefined, 'Runbook.md')).toBe('# Runbook\n\nNew step');
    expect(await proposalText(undefined, 'd1', 2, '# Plain', undefined)).toBe('# Plain');
    await expect(proposalText(cwd, 'd2', 2, undefined, 'Runbook.md')).rejects.toThrow(/copy of document d1, not d2/);
    await expect(proposalText(cwd, 'd1', 3, undefined, 'Runbook.md')).rejects.toThrow(/starts from version 2/);
    await writeFile(join(outside, 'x.md'), '# x');
    await expect(proposalText(cwd, 'd1', 2, undefined, join(outside, 'x.md'))).rejects.toThrow(/inside this session's workspace/);
    await symlink(join(outside, 'x.md'), join(cwd, 'link.md'));
    await expect(proposalText(cwd, 'd1', 2, undefined, 'link.md')).rejects.toThrow(/inside this session's workspace/);
    await expect(proposalText(cwd, 'd1', 2, 'x'.repeat((1 << 20) + 1), undefined)).rejects.toThrow(/at most 1 MiB/);
  } finally {
    await rm(cwd, { recursive: true, force: true });
    await rm(outside, { recursive: true, force: true });
  }
});

/** A server holding documents by id, each a list of versions' texts; it counts what the plugin fetches. */
function server(teams: () => KnowledgeManifest) {
  const texts = new Map<string, string[]>();
  /** Each document's attachments, by `{documentId}/{name}`, as the server holds them. */
  const files = new Map<string, string>();
  const fetched: string[] = [];
  const proposals: unknown[] = [];
  /** Whether the space takes the member's agent's changes directly, as the server decides (platform ADR 0081). */
  const space = { direct: false };
  const request = vi.fn(async (url: string | URL, init?: RequestInit) => {
    const { pathname, searchParams } = new URL(String(url));
    const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    if (pathname === '/api/knowledge') return json(200, teams());
    const attachment = /^\/api\/teams\/[^/]+\/knowledge\/documents\/([^/]+)\/attachments(?:\/([^/]+))?$/.exec(pathname);
    if (attachment) {
      if (init?.method === 'POST') {
        const file = (init.body as FormData).get('file') as File;
        const key = `${attachment[1]}/${file.name}`, bytes = await file.text();
        if (files.has(key) && files.get(key) !== bytes) return json(409, { error: 'knowledge_name_taken' });
        const created = !files.has(key);
        files.set(key, bytes);
        return json(created ? 201 : 200, { name: file.name, contentType: 'image/png', size: Buffer.byteLength(bytes) });
      }
      const key = `${attachment[1]}/${decodeURIComponent(attachment[2]!)}`;
      if (!files.has(key)) return json(404, { error: 'knowledge_not_found' });
      fetched.push(key);
      return new Response(files.get(key));
    }
    const document = /^\/api\/teams\/[^/]+\/knowledge\/documents\/([^/]+)(\/proposals)?$/.exec(pathname);
    if (document) {
      const versions = texts.get(document[1]!)!;
      if (document[2]) {
        const body = JSON.parse(String(init!.body));
        if (body.baseVersion !== versions.length) return json(409, { error: 'knowledge_stale' });
        const headers = new Headers(init!.headers);
        proposals.push({ ...body, actor: headers.get('Teamwork-Actor'), sessionId: headers.get('Teamwork-Session') });
        if (space.direct) versions.push(body.text);
        return json(201, { id: 'p1', documentId: document[1], documentTitle: 'T', baseVersion: body.baseVersion, state: space.direct ? 'accepted' : 'pending', version: space.direct ? versions.length : 0 });
      }
      const n = Number(searchParams.get('version') || versions.length);
      fetched.push(`${document[1]}@${n}`);
      return json(200, { id: document[1], title: 'T', version: n, text: versions[n - 1] });
    }
    return json(404, { error: 'not_found' });
  });
  return { texts, files, fetched, proposals, space, request };
}

async function signedIn(request: typeof fetch, teams?: string[]) {
  const dir = await mkdtemp(join(tmpdir(), 'knowledge-sync-'));
  const cache = join(dir, 'cache.json');
  const access = teams && new LocalAccess(cache);
  const client = new TeamworkClient('https://teamwork.example', cache, request, access);
  if (teams) await writeFile(cache, JSON.stringify({
    identity: { server: client.endpoint, account: 'member:test', credential: createHash('sha256').update('token').digest('hex') },
    teams: teams.map(teamId => ({ teamId, teamName: teamId, role: 'member', configs: [] })),
  }));
  await writeFile(client.tokenPath, JSON.stringify({ server: 'https://teamwork.example', token: 'token' }));
  await client.restore();
  return { dir, client };
}

test('local team closure stops downloads and revokes restored knowledge offline without sweeping personal files', async () => {
  let version = 1;
  const other = { teamId: 't2', teamName: 'Other', spaces: [{ id: 's2', name: 'News', documents: [{ id: 'd2', title: 'News', version: 1, reviewBy: '', folders: [], attachments: [] }] }] };
  const s = server(() => manifest([{ id: 'd1', title: 'Plan', version, attachments: [listed('a.png', 'bytes')] }], [other]));
  s.texts.set('d1', ['plan', 'next']).set('d2', ['other']); s.files.set('d1/a.png', 'bytes');
  let started!: () => void; const began = new Promise<void>(done => { started = done; });
  const transport: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith('/documents/d1') && url.searchParams.get('version') === '2') {
      started(); return new Promise<Response>((_, reject) => init!.signal!.addEventListener('abort', () => reject(Error('cancelled')), {once:true}));
    }
    return s.request(url, init);
  };
  const { dir, client } = await signedIn(transport, ['t1','t2']);
  const close = (teamId: string) => client.localAccess!.set(client.rawCurrent(), [], {teamId, enabled:false});
  try {
    const knowledge = new KnowledgeSync(client); await knowledge.restore(); await knowledge.sync();
    const personal = join(knowledge.root, 'Core', 'Handbook', 'personal.txt'); await writeFile(personal, 'mine');
    expect(knowledge.attachment('d1', 'a.png', 't2')).toBeUndefined();
    version++;
    const flight = knowledge.sync().catch(() => {}); await began; await close('t1');
    const removal = knowledge.restrictAccess();
    expect(knowledge.find('d1')).toBeUndefined(); expect(knowledge.attachment('d1','a.png')).toBeUndefined();
    expect(await knowledge.read('t1','d1')).toBeUndefined(); expect(await knowledge.search('t1','plan')).toEqual([]);
    expect(knowledge.teams().map(t=>t.teamId)).toEqual(['t2']); expect(knowledge.status().spaces.map(s=>s.id)).toEqual(['s2']);
    await Promise.all([removal, flight]);
    expect(await readdir(join(knowledge.root,'Core','Handbook'))).toEqual(['personal.txt']);
    s.fetched.length = 0; await knowledge.sync(); expect(s.fetched).toEqual([]);
    const calls = s.request.mock.calls.length; await close('t2'); const restart = new KnowledgeSync(client); await restart.restore();
    expect(restart.count()).toBe(0); expect(restart.status().spaces).toEqual([]); expect(s.request.mock.calls.length).toBe(calls);
    await expect(stat(join(knowledge.root,'Other'))).rejects.toMatchObject({code:'ENOENT'}); expect(await readFile(personal,'utf8')).toBe('mine');
  } finally { await rm(dir, {recursive: true, force: true}); }
});

test('unbound upgrade holds documents and attachments outside the previously shared path until their current manifest is verified', async () => {
  const s = server(() => manifest([{id:'d1',title:'Notes',version:1, attachments:[listed('a.txt','abc')]}]));
  s.texts.set('d1',['old copy']); s.files.set('d1/a.txt','abc');
  const {dir,client}=await signedIn(s.request,['t1']);
  try {
    const knowledge=new KnowledgeSync(client); await knowledge.restore(); await knowledge.sync();
    const entry=knowledge.find('d1')!, doc=join(knowledge.root,entry.path), attachment=knowledge.attachment('d1','a.txt')!.path;
    const personal=join(knowledge.root,'personal.md');await writeFile(personal,'mine');
    const cache=join(dir,'cache.json'), verified=await readFile(cache,'utf8');
    const legacy=JSON.parse(await readFile(client.knowledgeStatePath,'utf8'));delete legacy.owner;await writeFile(client.knowledgeStatePath,JSON.stringify(legacy));
    await writeFile(cache, JSON.stringify({teams:JSON.parse(verified).teams}));
    const offline=new TeamworkClient(client.endpoint,cache,s.request,new LocalAccess(cache));await offline.restore();
    const pending=new KnowledgeSync(offline);const calls=s.request.mock.calls.length;await pending.restore();await pending.sync();
    expect(s.request.mock.calls.length).toBe(calls);expect(pending.status()).toEqual({documents:0,spaces:[]});
    expect(pending.find('d1')).toBeUndefined();expect(pending.teams()).toEqual([]);expect(pending.attachment('d1','a.txt')).toBeUndefined();
    expect(await pending.read('t1','d1')).toBeUndefined();expect(await pending.search('t1','old')).toEqual([]);
    for(const path of [doc,attachment])await expect(stat(path)).rejects.toMatchObject({code:'ENOENT'});
    const held=offline.knowledgeStatePath+'.unverified'; const contents=await Promise.all((await readdir(held)).map(name=>readFile(join(held,name),'utf8')));
    expect(contents).toContain('abc'); expect(contents.some(x=>x.includes('old copy'))).toBe(true);expect(await readFile(personal,'utf8')).toBe('mine');
    await writeFile(cache,verified); const online=new TeamworkClient(client.endpoint,cache,s.request,new LocalAccess(cache)); await online.restore();
    const restored=new KnowledgeSync(online); await restored.restore(); expect(restored.teams()).toEqual([]);expect(restored.status().spaces).toEqual([]);
    s.texts.set('d1',['authorized copy']); await restored.sync(); expect((await restored.read('t1','d1'))?.text).toBe('authorized copy');
    await expect(stat(held)).rejects.toMatchObject({code:'ENOENT'});await online.logout();expect(await readFile(personal,'utf8')).toBe('mine');
  } finally {await rm(dir,{recursive:true,force:true});}
});

test('restarts after placement without state: cleans only the original staged inode, never a personal replacement or an unrelated temporary', async()=>{
  const s=server(()=>manifest([{id:'d1',title:'Notes',version:1}]));s.texts.set('d1',['complete']);
  const {dir,client}=await signedIn(s.request);
  try{
    const root=client.knowledgePath, writes=new KnowledgeWrites(root,client.knowledgeStatePath), target='Core/Handbook/Notes.md';
    await writeFile(client.knowledgeStatePath,JSON.stringify({documents:{}}));
    const stage=await writes.stage(target);await writeFile(stage,'partial');(await writes.prepare(target,stage,false)).apply();
    const other=await writes.stage('replaced.txt');await writeFile(other,'owned');(await writes.prepare('replaced.txt',other,false)).apply();
    await rm(join(root,'replaced.txt'));await writeFile(join(root,'replaced.txt'),'personal replacement');
    await writeFile(join(root,'.write-personal'),'personal temp');
    const restart=new KnowledgeSync(client);await restart.restore();await restart.sync();expect((await restart.read('t1','d1'))?.text).toBe('complete');
    await expect(stat(stage)).rejects.toMatchObject({code:'ENOENT'});await client.logout();
    expect(await readFile(join(root,'replaced.txt'),'utf8')).toBe('personal replacement');expect(await readFile(join(root,'.write-personal'),'utf8')).toBe('personal temp');
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('a committed offline document survives interruption between the index commit and temporary cleanup',async()=>{
  const s=server(()=>manifest([{id:'d1',title:'Offline',version:1}]));s.texts.set('d1',['committed']);
  const {dir,client}=await signedIn(s.request,['t1']);
  try{const k=new KnowledgeSync(client);await k.restore(); const finish=KnowledgeWrites.prototype.finish;
    const interrupted=vi.spyOn(KnowledgeWrites.prototype,'finish').mockImplementation(async function(this:KnowledgeWrites, rollback, ids){
      if(rollback)await finish.call(this,rollback,ids);
    });
    try{await k.sync();}finally{interrupted.mockRestore();}
    const calls=s.request.mock.calls.length;const offline=new KnowledgeSync(client);await offline.restore();
    expect(await offline.read('t1','d1')).toEqual({version:1,text:'committed'});expect(s.request.mock.calls.length).toBe(calls);
    await expect(stat(client.knowledgeStatePath+'.writes')).rejects.toMatchObject({code:'ENOENT'});
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('knowledge listings use committed metadata, not individual filesystem probes',async()=>{
  const docs=Array.from({length:18},(_,i)=>({id:`d${i}`,title:`Note ${i}`,version:1}));
  const s=server(()=>manifest(docs));for(const d of docs)s.texts.set(d.id,['body']);
  const {dir,client}=await signedIn(s.request,['t1']);
  try{const k=new KnowledgeSync(client);await k.restore();await k.sync();
    const probe=vi.spyOn(knowledgeStorage,'readableKnowledgeFile');
    try{for(let i=0;i<3;i++){
      expect(k.teams()[0]?.documents).toBe(docs.length);expect(k.count()).toBe(docs.length);
      for(const d of docs)expect(k.find(d.id)?.version).toBe(1);
    }expect(probe).not.toHaveBeenCalled();}finally{probe.mockRestore();}
    await client.localAccess!.set(client.rawCurrent(),[],{teamId:'t1',enabled:false});
    expect(k.teams()).toEqual([]);expect(k.count()).toBe(0);expect(k.find('d0')).toBeUndefined();
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('a staging failure is isolated, and only the missing document is retried',async()=>{
  const s=server(()=>manifest([{id:'bad',title:'Bad',version:1},{id:'good',title:'Good',version:1}]));
  s.texts.set('bad',['recovered']);s.texts.set('good',['available']);
  const {dir,client}=await signedIn(s.request);const stage=KnowledgeWrites.prototype.stage;
  const failing=vi.spyOn(KnowledgeWrites.prototype,'stage').mockImplementation(function(this:KnowledgeWrites,path){
    return path.endsWith('/Bad.md')?Promise.reject(Error('cannot allocate write record')):stage.call(this,path);
  });
  try{const k=new KnowledgeSync(client);await k.restore();await expect(k.sync()).rejects.toThrow(/1 of 2/);
    expect(await k.read('t1','good')).toEqual({version:1,text:'available'});expect(k.find('bad')).toBeUndefined();
    failing.mockRestore();await k.sync();expect(await k.read('t1','bad')).toEqual({version:1,text:'recovered'});
    expect(s.fetched.filter(x=>x==='good@1')).toHaveLength(1);
  }finally{failing.mockRestore();await rm(dir,{recursive:true,force:true});}
});

test('a symlink replacing an indexed document or attachment never exposes the target through the copy',async()=>{
  const s=server(()=>manifest([{id:'d1',title:'Notes',version:1, attachments:[listed('a.txt','abc')]}]));s.texts.set('d1',['hello']);s.files.set('d1/a.txt','abc');
  const {dir,client}=await signedIn(s.request);
  try{const k=new KnowledgeSync(client);await k.restore();await k.sync();const outside=join(dir,'outside');await writeFile(outside,withFrontMatter('d1',1,'private'));
    const doc=join(k.root,k.find('d1')!.path),att=k.attachment('d1','a.txt')!.path;
    await rm(att);await symlink(outside,att);expect(k.attachment('d1','a.txt')).toBeUndefined();
    await rm(doc);await symlink(outside,doc);expect(k.find('d1')?.teamId).toBe('t1');expect(k.teams()[0]?.documents).toBe(1);expect(await k.search('t1','private')).toEqual([]);expect(await k.read('t1','d1')).toBeUndefined();
    await client.logout();expect(await readFile(outside,'utf8')).toContain('private');
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('signing out during a fetch aborts it and removes only the recorded copy',async()=>{
  let version=1;
  const s=server(()=>manifest([{id:'d1',title:'Logout',version}]));s.texts.set('d1',['one','two']);
  let start!:()=>void;const active=new Promise<void>(resolve=>{start=resolve;});
  const transport:typeof fetch=async(input,init)=>{
    const url=new URL(String(input));if(url.searchParams.get('version')==='2'){
      start();return new Promise<Response>((_,reject)=>init!.signal!.addEventListener('abort',()=>reject(new Error('cancelled')),{once:true}));
    }return s.request(url,init);
  };
  const {dir,client}=await signedIn(transport,['t1']);
  try{const k=new KnowledgeSync(client);await k.restore();await k.sync();const doc=join(k.root,k.find('d1')!.path);
    const personal=join(k.root,'personal-folder');await mkdir(personal);await writeFile(join(personal,'notes'),'mine');
    version=2;const running=k.sync().catch(()=>{});await active;await client.logout();await running;
    await expect(stat(doc)).rejects.toMatchObject({code:'ENOENT'});expect(await readFile(join(personal,'notes'),'utf8')).toBe('mine');
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('a manifest collision with a personal file never overwrites or deletes it', async () => {
  const s = server(() => manifest([{id:'d1', title:'Notes', version:1}]));
  s.texts.set('d1',['server copy']);
  const {dir, client} = await signedIn(s.request as unknown as typeof fetch);
  try {
    const knowledge = new KnowledgeSync(client); await knowledge.restore();
    const folder = join(knowledge.root, 'Core','Handbook'); await mkdir(folder, {recursive:true});
    const personal = join(folder,'Notes.md'); await writeFile(personal,'my notes');
    await expect(knowledge.sync()).rejects.toThrow('local file');
    expect(await readFile(personal,'utf8')).toBe('my notes'); expect(s.fetched).toEqual([]);
  } finally { await rm(dir, {recursive:true, force:true}); }
});

test('a sync writes read-only files, then fetches only what changed, moves renamed ones and deletes removed ones', async () => {
  let documents = [{ id: 'd1', title: 'Glossary', version: 1 }, { id: 'd2', folders: ['Ops'], title: 'Runbook', version: 1 }, { id: 'd3', folders: ['Old'], title: 'Gone', version: 1 }];
  const s = server(() => manifest(documents));
  s.texts.set('d1', ['# Glossary']).set('d2', ['# Runbook']).set('d3', ['# Gone']);
  const { dir, client } = await signedIn(s.request as unknown as typeof fetch);
  try {
    const knowledge = new KnowledgeSync(client);
    await knowledge.restore();
    await knowledge.sync();
    const root = join(dir, 'teamwork-knowledge');
    expect(knowledge.root).toBe(root);
    expect(await readFile(join(root, 'Core', 'Handbook', 'Ops', 'Runbook.md'), 'utf8')).toBe('---\nknowledge: d2@1\n---\n# Runbook');
    expect((await stat(join(root, 'Core', 'Handbook', 'Glossary.md'))).mode & 0o777).toBe(0o444);
    expect(s.fetched.sort()).toEqual(['d1@1', 'd2@1', 'd3@1']);
    expect(knowledge.count()).toBe(3);
    expect(knowledge.find('d2')).toEqual({ teamId: 't1', version: 1, reviewBy: '', path: 'Core/Handbook/Ops/Runbook.md', attachments: {} });

    // Unchanged: nothing is fetched.
    s.fetched.length = 0;
    await knowledge.sync();
    expect(s.fetched).toEqual([]);

    // Its space now reviews documents: the date goes into the header, then nothing more is fetched for it.
    documents = documents.map(d => d.id === 'd2' ? { ...d, reviewBy: '2027-03-02T09:30:00.000Z' } : d);
    await knowledge.sync();
    expect(s.fetched).toEqual(['d2@1']);
    expect(await readFile(join(root, 'Core', 'Handbook', 'Ops', 'Runbook.md'), 'utf8')).toBe('---\nknowledge: d2@1\nknowledge-review-by: 2027-03-02\n---\n# Runbook');
    s.fetched.length = 0;
    await knowledge.sync();
    expect(s.fetched).toEqual([]);
    // And no longer does: the date leaves the header.
    documents = documents.map(d => d.id === 'd2' ? { ...d, reviewBy: '' } : d);
    await knowledge.sync();
    expect(s.fetched).toEqual(['d2@1']);
    expect(await readFile(join(root, 'Core', 'Handbook', 'Ops', 'Runbook.md'), 'utf8')).toBe('---\nknowledge: d2@1\n---\n# Runbook');
    s.fetched.length = 0;

    // d1 has a new version, d2 is renamed into another folder, d3 is no longer readable.
    s.texts.set('d1', ['# Glossary', '# Glossary v2']);
    documents = [{ id: 'd1', title: 'Glossary', version: 2 }, { id: 'd2', folders: ['Ops', 'Night'], title: 'On call', version: 1 }];
    await knowledge.sync();
    expect(s.fetched).toEqual(['d1@2']);
    expect(await readFile(join(root, 'Core', 'Handbook', 'Glossary.md'), 'utf8')).toBe('---\nknowledge: d1@2\n---\n# Glossary v2');
    expect(await readFile(join(root, 'Core', 'Handbook', 'Ops', 'Night', 'On call.md'), 'utf8')).toBe('---\nknowledge: d2@1\n---\n# Runbook');
    expect((await readdir(join(root, 'Core', 'Handbook'))).sort()).toEqual(['Glossary.md', 'Ops']);
    expect(await readdir(join(root, 'Core', 'Handbook', 'Ops'))).toEqual(['Night']);
    expect(knowledge.find('d3')).toBeUndefined();

    // A state that survives a restart is read back, so the next sync still fetches nothing.
    const again = new KnowledgeSync(client);
    await again.restore();
    s.fetched.length = 0;
    await again.sync();
    expect(s.fetched).toEqual([]);

    // Signing out removes the copy and its state.
    await client.logout();
    await expect(stat(root)).rejects.toThrow();
    await expect(stat(client.knowledgeStatePath)).rejects.toThrow();
    expect(again.count()).toBe(0);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('a sync requested during a flight follows it with another incremental pass, never a concurrent writer', async () => {
  let documents = [{ id: 'd1', title: 'Glossary', version: 1 }];
  const s = server(() => manifest(documents));
  s.texts.set('d1', ['# v1', '# v2']);
  const respond = s.request.getMockImplementation()!;
  let release!: () => void, started!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const firstStarted = new Promise<void>(resolve => { started = resolve; });
  let manifests = 0, active = 0, maxActive = 0;
  s.request.mockImplementation(async (url, init) => {
    if (new URL(String(url)).pathname === '/api/knowledge') {
      const snapshot = manifest(documents);
      manifests++; active++; maxActive = Math.max(maxActive, active);
      if (manifests === 1) { started(); await gate; }
      active--;
      return new Response(JSON.stringify(snapshot), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return respond(url, init);
  });
  const { dir, client } = await signedIn(s.request as unknown as typeof fetch);
  try {
    const knowledge = new KnowledgeSync(client);
    await knowledge.restore();
    const first = knowledge.sync();
    await firstStarted;
    const second = knowledge.sync();
    documents = [{ id: 'd1', title: 'Glossary', version: 2 }];
    release();
    await Promise.all([first, second]);
    expect(manifests).toBe(2);
    expect(maxActive).toBe(1);
    expect(s.fetched).toEqual(['d1@1', 'd1@2']);
    expect(await knowledge.read('t1', 'd1')).toEqual({ version: 2, text: '# v2' });
  } finally { release(); await rm(dir, { recursive: true, force: true }); }
});

test('a document that cannot be fetched keeps its version and fails the sync without the transport detail', async () => {
  const s = server(() => manifest([{ id: 'd1', title: 'A', version: 2 }]));
  s.texts.set('d1', ['# v1', '# v2']);
  const { dir, client } = await signedIn(s.request as unknown as typeof fetch);
  try {
    const knowledge = new KnowledgeSync(client);
    await knowledge.restore();
    s.request.mockImplementationOnce(async () => new Response(JSON.stringify({ teams: manifest([{ id: 'd1', title: 'A', version: 1 }]).teams }), { status: 200 }));
    await knowledge.sync();
    s.request.mockImplementation(async (url: string | URL) => {
      if (new URL(String(url)).pathname === '/api/knowledge') return new Response(JSON.stringify(manifest([{ id: 'd1', title: 'A', version: 2 }])), { status: 200 });
      throw new Error('connect ECONNREFUSED token=secret');
    });
    await expect(knowledge.sync()).rejects.toThrow(/^Teamwork knowledge sync failed: 1 of 1 changed documents and attachments could not be fetched/);
    expect(knowledge.find('d1')?.version).toBe(1);
    expect(await readFile(join(dir, 'teamwork-knowledge', 'Core', 'Handbook', 'A.md'), 'utf8')).toBe('---\nknowledge: d1@1\n---\n# v1');
    s.request.mockImplementation(async () => { throw new Error('connect ECONNREFUSED token=secret'); });
    const failure = await knowledge.sync().catch((error: Error) => error.message);
    expect(failure).toBe('Teamwork knowledge sync failed: the server could not be reached');
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('a server without knowledge holds none, and a stale proposal is refused with its code', async () => {
  const s = server(() => manifest([{ id: 'd1', title: 'A', version: 1 }]));
  s.texts.set('d1', ['# v1', '# v2']);
  const { dir, client } = await signedIn(s.request as unknown as typeof fetch);
  try {
    const signal = new AbortController().signal;
    const input = { baseVersion: 1, text: '# mine', note: 'n', computer: 'c', sessionId: 's' };
    const refused = await client.proposeKnowledge('t1', 'd1', input, signal).catch((error: unknown) => error);
    expect(refused).toBeInstanceOf(KnowledgeError);
    expect((refused as KnowledgeError).code).toBe('knowledge_stale');
    expect(await client.readKnowledge('t1', 'd1', undefined, signal)).toEqual({ id: 'd1', title: 'T', version: 2, text: '# v2', reviewBy: '' });
    expect(await client.proposeKnowledge('t1', 'd1', { ...input, baseVersion: 2 }, signal)).toMatchObject({ id: 'p1', state: 'pending' });
    s.request.mockImplementationOnce(async () => new Response(JSON.stringify({ error: 'not_found' }), { status: 404 }));
    expect(await client.knowledgeManifest()).toEqual({ teams: [] });
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('the tool proposes to the synced document\'s team without front matter, and answers a stale base with the current text', async () => {
  const s = server(() => manifest([{ id: 'd1', title: 'A', version: 1 }]));
  s.texts.set('d1', ['# v1']);
  const { dir, client } = await signedIn(s.request as unknown as typeof fetch);
  try {
    const knowledge = new KnowledgeSync(client);
    await knowledge.restore();
    await knowledge.sync();
    let tool: any;
    vi.spyOn(client, 'current').mockReturnValue({teams:[{teamId:'t1',teamName:'Core',role:'member',configs:[]}]});
    registerKnowledgeTool({ on: () => () => {}, effect: (f: () => unknown) => f(), tools: { register: (t: unknown) => { tool = t; return () => {}; } } } as never, { client, knowledge, team: () => 't1' });
    expect(tool.name).toBe('teamwork_knowledge');
    const exec = { agent: { session: { header: { id: 'session-1', cwd: dir } } }, signal: new AbortController().signal };
    const copy = await readFile(join(dir, 'teamwork-knowledge', 'Core', 'Handbook', 'A.md'), 'utf8');
    const sent = await tool.execute({ action: 'propose', documentId: 'd1', baseVersion: 1, note: 'Add a step', content: copy.replace('# v1', '# v1\n\nA step') }, exec);
    expect(sent).toEqual({ teamId: 't1', documentId: 'd1', title: 'T', proposalId: 'p1', baseVersion: 1, url: `${client.endpoint}/teams/t1/knowledge/proposals/p1` });
    // The agent is handed where the member reads the proposal, to pass on.
    expect(tool.output.render({}, sent)[0].text).toContain(`Its link is ${client.endpoint}/teams/t1/knowledge/proposals/p1`);
    expect(s.proposals).toEqual([expect.objectContaining({ baseVersion: 1, text: '# v1\n\nA step', note: 'Add a step', actor: 'agent', sessionId: 'session-1' })]);
    expect(tool.output.presentationMeta({}, sent)).toEqual({ teamworkKnowledgeProposal: sent });
    expect(tool.output.render({}, sent)[0].text).toMatch(/an editor of its space reviews the difference/);

    // Someone else's change was accepted meanwhile: the answer is the current version and its text.
    s.texts.set('d1', ['# v1', '# v2']);
    const stale = await tool.execute({ action: 'propose', documentId: 'd1', baseVersion: 1, note: 'Again', content: '# mine' }, exec);
    expect(stale).toEqual({ teamId: 't1', documentId: 'd1', title: 'T', stale: true, version: 2, text: '# v2' });
    expect(tool.output.presentationMeta({}, stale)).toBeNull();
    expect(tool.output.render({}, stale)[0].text).toMatch(/at version 2 now[\s\S]*baseVersion 2\.\n\n# v2$/);
    await expect(tool.execute({ action: 'propose', documentId: 'nope', baseVersion: 1, note: 'x', content: '#' }, exec)).rejects.toThrow(/not in this member's synced knowledge/);
    await expect(tool.execute({ action: 'write', documentId: 'd1', baseVersion: 1, note: 'x', content: '#' }, exec)).rejects.toThrow();

    // In a space that takes the editor's agent's changes directly, the server saves the version at once, and the answer says so.
    s.space.direct = true;
    const saved = await tool.execute({ action: 'propose', documentId: 'd1', baseVersion: 2, note: 'Direct', content: '# v3' }, exec);
    expect(saved).toEqual({ teamId: 't1', documentId: 'd1', title: 'T', proposalId: 'p1', baseVersion: 2, url: `${client.endpoint}/teams/t1/knowledge/d1`, saved: true, version: 3 });
    expect(tool.output.render({}, saved)[0].text).toMatch(/as version 3[\s\S]*in the document now/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('each team\'s documents are a folder of their own, and a session with a team changes only its team\'s', async () => {
  const other = [{ teamId: 't2', teamName: 'Sales', spaces: [{ id: 's2', name: 'Playbook', documents: [{ id: 'd2', folders: [], title: 'Pricing', version: 1, attachments: [] }] }] }];
  const s = server(() => manifest([{ id: 'd1', title: 'A', version: 1 }], other));
  s.texts.set('d1', ['# v1']).set('d2', ['# price']);
  // The first team's document arrives last: the teams keep the manifest's order however the fetches finish.
  const serve = s.request.getMockImplementation()!;
  s.request.mockImplementation(async (url, init) => {
    if (new URL(String(url)).pathname.endsWith('/documents/d1')) await new Promise(resolve => setTimeout(resolve, 30));
    return serve(url, init);
  });
  const { dir, client } = await signedIn(s.request as unknown as typeof fetch);
  try {
    const knowledge = new KnowledgeSync(client);
    await knowledge.restore();
    await knowledge.sync();
    const root = join(dir, 'teamwork-knowledge');
    expect(knowledge.teams()).toEqual([
      { teamId: 't1', folder: join(root, 'Core'), documents: 1 },
      { teamId: 't2', folder: join(root, 'Sales'), documents: 1 },
    ]);
    let tool: any;
    vi.spyOn(client, 'current').mockReturnValue({teams:[{teamId:'t1',teamName:'Core',role:'member',configs:[]}]});
    const team = vi.fn((): string | undefined => 't1');
    registerKnowledgeTool({ on: () => () => {}, effect: (f: () => unknown) => f(), tools: { register: (t: unknown) => { tool = t; return () => {}; } } } as never, { client, knowledge, team });
    const exec = { agent: { session: { header: { id: 'session-1', cwd: dir } } }, signal: new AbortController().signal };
    await expect(tool.execute({ action: 'propose', documentId: 'd2', baseVersion: 1, note: 'x', content: '# mine' }, exec))
      .rejects.toThrow(/not available in this session/);
    expect(s.proposals).toEqual([]);
    await tool.execute({ action: 'propose', documentId: 'd1', baseVersion: 1, note: 'x', content: '# mine' }, exec);
    const read = vi.spyOn(client, 'readKnowledge');
    await expect(tool.execute({ action: 'read', documentId: 'd2', teamId: 't2' }, exec)).rejects.toThrow(/works for team t1/);
    expect(read).not.toHaveBeenCalled();
    // A personal session must not submit even a known document id.
    team.mockReturnValue(undefined);
    await expect(tool.execute({ action: 'propose', documentId: 'd2', baseVersion: 1, note: 'x', content: '# mine' }, exec)).rejects.toThrow(/works for no team/);
    expect(s.proposals).toHaveLength(1);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('the copy reports its last sync and failure, and holds only the spaces the member chose', async () => {
  const other = [{ teamId: 't2', teamName: 'Sales', spaces: [{ id: 's2', name: 'Playbook', documents: [{ id: 'd2', folders: [], title: 'Pricing', version: 1, attachments: [] }] }] }];
  const s = server(() => manifest([{ id: 'd1', title: 'A', version: 1 }], other));
  s.texts.set('d1', ['# v1']).set('d2', ['# price']);
  const { dir, client } = await signedIn(s.request as unknown as typeof fetch);
  try {
    const knowledge = new KnowledgeSync(client);
    await knowledge.restore();
    expect(knowledge.status()).toEqual({ documents: 0, spaces: [] });
    await knowledge.sync();
    const synced = knowledge.status();
    expect(synced.documents).toBe(2);
    expect(synced.lastError).toBeUndefined();
    expect(Date.parse(synced.lastSuccess!)).not.toBeNaN();
    expect(synced.spaces).toEqual([
      { teamId: 't1', id: 's1', name: 'Handbook', documents: 1, synced: true, path: join(dir, 'teamwork-knowledge', 'Core', 'Handbook') },
      { teamId: 't2', id: 's2', name: 'Playbook', documents: 1, synced: true, path: join(dir, 'teamwork-knowledge', 'Sales', 'Playbook') },
    ]);

    // Not syncing a space deletes its documents on the next sync; the choice survives a restart.
    await knowledge.chooseSpace('s2', false);
    await knowledge.sync();
    expect(knowledge.find('d2')).toBeUndefined();
    await expect(stat(join(dir, 'teamwork-knowledge', 'Sales'))).rejects.toThrow();
    const again = new KnowledgeSync(client);
    await again.restore();
    expect(again.status()).toMatchObject({ documents: 1, lastSuccess: knowledge.status().lastSuccess });
    expect(again.status().spaces.map(space => space.synced)).toEqual([true, false]);
    expect(again.status().spaces.map(space => space.path)).toEqual([
      join(dir, 'teamwork-knowledge', 'Core', 'Handbook'), join(dir, 'teamwork-knowledge', 'Sales', 'Playbook'),
    ]);
    await again.chooseSpace('s2', true);
    await again.sync();
    expect(again.find('d2')).toMatchObject({ teamId: 't2' });

    // A failure is reported without the transport's detail, and a later success clears it.
    s.request.mockImplementationOnce(async () => { throw new Error('connect ECONNREFUSED token=secret'); });
    await expect(again.sync()).rejects.toThrow();
    expect(again.status().lastError).toBe('Teamwork knowledge sync failed: the server could not be reached');
    await again.sync();
    expect(again.status().lastError).toBeUndefined();

    // Signed out: nothing to report.
    await client.logout();
    expect(again.status()).toEqual({ documents: 0, spaces: [] });
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('a search finds a team\'s documents by every word, title matches first, with the words around the match', async () => {
  const other = [{ teamId: 't2', teamName: 'Sales', spaces: [{ id: 's2', name: 'Playbook', documents: [{ id: 'd9', folders: [], title: 'Rollback', version: 1, attachments: [] }] }] }];
  const s = server(() => manifest([
    { id: 'd1', folders: ['Ops'], title: 'Release runbook', version: 3 },
    { id: 'd2', title: 'Postmortem', version: 1 },
    { id: 'd3', title: 'release', version: 1 },
  ], other));
  s.texts.set('d1', ['', '', '# Steps\n\nOn a spike of errors, roll back the release within ten minutes.'])
    .set('d2', [`${'x '.repeat(80)}The release rollback took 42 minutes; roll back sooner. Roll back again.`])
    .set('d3', ['Nothing here']).set('d9', ['roll back the release']);
  const { dir, client } = await signedIn(s.request as unknown as typeof fetch);
  try {
    const knowledge = new KnowledgeSync(client);
    await knowledge.restore();
    await knowledge.sync();
    const hits = await knowledge.search('t1', 'ROLL back  release');
    expect(hits.map(hit => hit.documentId)).toEqual(['d2', 'd1']);
    expect(hits[1]).toEqual({ documentId: 'd1', version: 3, title: 'Release runbook', place: ['Handbook', 'Ops'], snippet: '# Steps On a spike of errors, roll back the release within ten minutes.' });
    expect(hits[0].snippet).toMatch(/^…x x .*release rollback took 42 minutes/);
    // A title match leads; the other team's documents are not this team's.
    expect((await knowledge.search('t1', 'release')).map(hit => hit.documentId)).toEqual(['d1', 'd3', 'd2']);
    expect(await knowledge.search('t1', '   ')).toEqual([]);
    // Words that are regular-expression syntax are matched as they are.
    expect(await knowledge.search('t1', 'roll (back')).toEqual([]);
    expect((await knowledge.search('t2', 'roll')).map(hit => hit.title)).toEqual(['Rollback']);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('a session\'s knowledge guide names its team and discloses no cache path', () => {
  const guide = knowledgeGuide('Core');
  expect(guide).toContain('This session works only for Core');
  expect(guide).toContain('teamwork-knowledge:ID');
  expect(guide).toContain('teamwork-artifact:ID');
  expect(guide).toContain('teamwork_knowledge search and read');
  expect(guide).not.toMatch(/teamwork-cache|knowledge\//);
});

test('a sync keeps attachments read-only beside their document, fetching new and changed digests, moving and deleting them', async () => {
  let documents: Parameters<typeof manifest>[0] = [];
  const s = server(() => manifest(documents));
  s.texts.set('d1', ['# Runbook ![[chart.png]] [[spec.pdf]]']);
  s.files.set('d1/chart.png', 'png-1').set('d1/spec.pdf', 'pdf-1').set('d1/a b#.png', 'odd');
  documents = [{ id: 'd1', folders: ['Ops'], title: 'Runbook', version: 1, attachments: [listed('chart.png', 'png-1'), listed('spec.pdf', 'pdf-1'), listed('a b#.png', 'odd')] }];
  const { dir, client } = await signedIn(s.request as unknown as typeof fetch);
  try {
    const knowledge = new KnowledgeSync(client);
    await knowledge.restore();
    await knowledge.sync();
    const root = join(dir, 'teamwork-knowledge');
    const files = join(root, 'Core', 'Handbook', 'Ops', 'Runbook.files');
    expect(await readFile(join(files, 'chart.png'), 'utf8')).toBe('png-1');
    expect(await readFile(join(files, 'a b#.png'), 'utf8')).toBe('odd');
    expect((await stat(join(files, 'spec.pdf'))).mode & 0o777).toBe(0o444);
    expect(s.fetched.sort()).toEqual(['d1/a b#.png', 'd1/chart.png', 'd1/spec.pdf', 'd1@1']);
    expect(knowledge.find('d1')!.attachments['chart.png']).toEqual({ digest: listed('chart.png', 'png-1').digest, path: 'Core/Handbook/Ops/Runbook.files/chart.png' });
    // The panel reads the document and its files from the copy: only its team's, and only names it holds.
    expect(await knowledge.read('t1', 'd1')).toEqual({ version: 1, text: '# Runbook ![[chart.png]] [[spec.pdf]]' });
    expect(await knowledge.read('t2', 'd1')).toBeUndefined();
    expect(await knowledge.read('t1', 'nope')).toBeUndefined();
    expect(knowledge.attachment('d1', 'chart.png')).toEqual({ path: join(files, 'chart.png'), digest: listed('chart.png', 'png-1').digest });
    expect(knowledge.attachment('d1', 'toString')).toBeUndefined();
    expect(knowledge.attachment('d1', 'other.png')).toBeUndefined();

    // Unchanged: nothing is fetched, and the prune keeps the .files folder and what it holds.
    s.fetched.length = 0;
    await knowledge.sync();
    expect(s.fetched).toEqual([]);
    expect((await readdir(files)).sort()).toEqual(['a b#.png', 'chart.png', 'spec.pdf']);

    // chart.png's bytes changed, spec.pdf is gone, diagram.svg is new, and the document moved with its text unchanged.
    s.files.set('d1/chart.png', 'png-2').set('d1/diagram.svg', '<svg/>');
    documents = [{ id: 'd1', folders: ['Night'], title: 'On call', version: 1, attachments: [listed('chart.png', 'png-2'), listed('a b#.png', 'odd'), listed('diagram.svg', '<svg/>')] }];
    await knowledge.sync();
    expect(s.fetched.sort()).toEqual(['d1/chart.png', 'd1/diagram.svg']);
    const moved = join(root, 'Core', 'Handbook', 'Night', 'On call.files');
    expect((await readdir(moved)).sort()).toEqual(['a b#.png', 'chart.png', 'diagram.svg']);
    expect(await readFile(join(moved, 'chart.png'), 'utf8')).toBe('png-2');
    expect(await readFile(join(root, 'Core', 'Handbook', 'Night', 'On call.md'), 'utf8')).toBe('---\nknowledge: d1@1\n---\n# Runbook ![[chart.png]] [[spec.pdf]]');
    expect(await readdir(join(root, 'Core', 'Handbook'))).toEqual(['Night']);

    // The last attachment gone: so is the folder.
    documents = [{ id: 'd1', folders: ['Night'], title: 'On call', version: 1 }];
    await knowledge.sync();
    expect(await readdir(join(root, 'Core', 'Handbook', 'Night'))).toEqual(['On call.md']);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('an attachment that cannot be fetched, or holds other bytes than listed, fails the sync but loses no text', async () => {
  const s = server(() => manifest([{ id: 'd1', title: 'A', version: 1, attachments: [listed('ok.png', 'ok'), listed('bad.png', 'expected'), listed('missing.pdf', 'x')] }]));
  s.texts.set('d1', ['# A']);
  s.files.set('d1/ok.png', 'ok').set('d1/bad.png', 'cut');
  const { dir, client } = await signedIn(s.request as unknown as typeof fetch);
  try {
    const knowledge = new KnowledgeSync(client);
    await knowledge.restore();
    await expect(knowledge.sync()).rejects.toThrow(/^Teamwork knowledge sync failed: 2 of 4 changed documents and attachments could not be fetched/);
    const root = join(dir, 'teamwork-knowledge', 'Core', 'Handbook');
    expect(await readFile(join(root, 'A.md'), 'utf8')).toBe('---\nknowledge: d1@1\n---\n# A');
    expect(await readdir(join(root, 'A.files'))).toEqual(['ok.png']);
    expect(Object.keys(knowledge.find('d1')!.attachments)).toEqual(['ok.png']);
    // Fixed on the server: the next sync fetches only what failed.
    s.files.set('d1/bad.png', 'expected').set('d1/missing.pdf', 'x');
    s.fetched.length = 0;
    await knowledge.sync();
    expect(s.fetched.sort()).toEqual(['d1/bad.png', 'd1/missing.pdf']);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('the tool uploads attachments under their file names before proposing, and stops on a name the document holds with other bytes', async () => {
  const s = server(() => manifest([{ id: 'd1', title: 'A', version: 1 }]));
  s.texts.set('d1', ['# v1']);
  const { dir, client } = await signedIn(s.request as unknown as typeof fetch);
  const outside = await mkdtemp(join(tmpdir(), 'knowledge-outside-'));
  try {
    const knowledge = new KnowledgeSync(client);
    await knowledge.restore();
    await knowledge.sync();
    let tool: any;
    vi.spyOn(client, 'current').mockReturnValue({teams:[{teamId:'t1',teamName:'Core',role:'member',configs:[]}]});
    registerKnowledgeTool({ on: () => () => {}, effect: (f: () => unknown) => f(), tools: { register: (t: unknown) => { tool = t; return () => {}; } } } as never, { client, knowledge, team: () => 't1' });
    const exec = { agent: { session: { header: { id: 'session-1', cwd: dir } } }, signal: new AbortController().signal };
    await mkdir(join(dir, 'out'));
    await writeFile(join(dir, 'out', 'chart.png'), 'png');
    await writeFile(join(dir, 'spec.pdf'), 'pdf');
    const sent = await tool.execute({ action: 'propose', documentId: 'd1', baseVersion: 1, note: 'Add a chart', content: '# v1\n\n![[chart.png]] [[spec.pdf]]', attachments: ['out/chart.png', join(dir, 'spec.pdf')] }, exec);
    expect(sent).toEqual({ teamId: 't1', documentId: 'd1', title: 'T', proposalId: 'p1', baseVersion: 1, url: `${client.endpoint}/teams/t1/knowledge/proposals/p1`, attachments: ['chart.png', 'spec.pdf'] });
    expect([...s.files]).toEqual([['d1/chart.png', 'png'], ['d1/spec.pdf', 'pdf']]);
    // The text is sent as it was given: it is what names the attachments.
    expect(s.proposals).toEqual([expect.objectContaining({ text: '# v1\n\n![[chart.png]] [[spec.pdf]]' })]);
    expect(tool.output.render({}, sent)[0].text).toMatch(/Attached chart\.png, spec\.pdf\./);

    // The document holds chart.png with other bytes: nothing is proposed, and the agent is told to rename.
    await writeFile(join(dir, 'chart.png'), 'another png');
    s.proposals.length = 0;
    await expect(tool.execute({ action: 'propose', documentId: 'd1', baseVersion: 1, note: 'x', content: '![[chart.png]]', attachments: ['chart.png'] }, exec))
      .rejects.toThrow(/already has a different file named chart\.png[\s\S]*another name, refer to it by that name in the text/);
    expect(s.proposals).toEqual([]);

    // Files outside the workspace, too large, or two with one name are refused before anything is sent.
    await writeFile(join(outside, 'x.png'), 'x');
    await expect(proposalAttachments(dir, [join(outside, 'x.png')])).rejects.toThrow(/inside this session's workspace/);
    await expect(proposalAttachments(dir, ['chart.png', 'out/chart.png'])).rejects.toThrow(/Two attachments are named chart\.png/);
    await writeFile(join(dir, 'big.zip'), Buffer.alloc((20 << 20) + 1));
    await expect(proposalAttachments(dir, ['big.zip'])).rejects.toThrow(/larger than 20 MiB/);
  } finally {
    await rm(dir, { recursive: true, force: true });
    await rm(outside, { recursive: true, force: true });
  }
});

test('the inbox keeps the member’s own proposals that are open or recently decided, and others’ changes', async () => {
  const now = Date.parse('2026-12-01T00:00:00Z'), day = 86400_000, at = (days: number) => new Date(now - days * day).toISOString();
  const answers: Record<string, unknown> = {
    '/api/profile': { id: 'me' },
    '/api/teams/t1/knowledge/mentions': { documents: [{ id: 'd1', title: 'Onboarding', spaceId: 's1', version: 3, heading: 'Owners', snippet: '@[Me](me)', updatedAt: at(1) }] },
    '/api/teams/t1/knowledge/proposals': { proposals: [
      { id: 'p1', documentId: 'd2', documentTitle: 'Runbook', author: { id: 'me', name: 'Me' }, state: 'pending', stale: true, reason: '', createdAt: at(30), decidedAt: null },
      { id: 'p2', documentId: 'd2', documentTitle: 'Runbook', author: { id: 'me', name: 'Me' }, state: 'declined', stale: false, reason: 'No', createdAt: at(20), decidedAt: at(2) },
      { id: 'p3', documentId: 'd2', documentTitle: 'Runbook', author: { id: 'me', name: 'Me' }, state: 'accepted', stale: false, reason: '', createdAt: at(40), decidedAt: at(15) },
      { id: 'p4', documentId: 'd2', documentTitle: 'Runbook', author: { id: 'other', name: null, handle: 'other', image: '/api/avatars/other' }, source: 'agent', note: 'Fix', state: 'pending', stale: false, reason: '', createdAt: at(1), decidedAt: null },
      // The member's agent saved this directly: accepted as it was made, so a change rather than a decision.
      { id: 'p5', documentId: 'd2', documentTitle: 'Runbook', author: { id: 'me', name: 'Me' }, state: 'accepted', stale: false, reason: '', createdAt: at(1), decidedAt: new Date(now - day + 1000).toISOString() },
      { id: 'p6', documentId: 'd2', documentTitle: 'Runbook', author: { id: 'other', name: null }, state: 'declined', stale: false, reason: '', createdAt: at(3), decidedAt: at(2) },
    ] },
    '/api/teams/t1/knowledge/changes': { changes: [
      { documentId: 'd3', title: 'Pricing', spaceId: 's1', number: 7, author: { id: 'other', name: null, email: 'o@example.com', image: 'javascript:alert(1)' }, source: 'agent', computer: 'pc', sessionId: 'x', note: 'Tiers', createdAt: at(1) },
      { documentId: 'd4', title: 'Mine', spaceId: 's1', number: 2, author: { id: 'me', name: 'Me' }, source: 'web', computer: '', sessionId: '', note: '', createdAt: at(1) },
    ] },
  };
  const { dir, client } = await signedIn(async (url) => {
    const path = new URL(String(url)).pathname;
    return path in answers ? Response.json(answers[path]) : Response.json({ error: 'not_found' }, { status: 404 });
  });
  try {
    const inbox = await client.teamInbox('t1', undefined, now);
    expect(inbox.mentions).toEqual([{ documentId: 'd1', title: 'Onboarding', version: 3, heading: 'Owners', snippet: '@[Me](me)', updatedAt: at(1) }]);
    expect(inbox.proposals.map(p => [p.id, p.state, p.stale])).toEqual([['p1', 'pending', true], ['p2', 'declined', false]]);
    expect(inbox.toReview).toEqual([{ id: 'p4', documentId: 'd2', title: 'Runbook', author: { id: 'other', name: null, handle: 'other', image: `${client.endpoint}/api/avatars/other` }, source: 'agent', note: 'Fix', stale: false, createdAt: at(1) }]);
    expect(inbox.changes).toEqual([{ documentId: 'd3', title: 'Pricing', version: 7, author: { id: 'other', name: null, handle: null, image: null }, source: 'agent', note: 'Tiers', createdAt: at(1) }]);
  } finally { await rm(dir, { recursive: true, force: true }); }
  // A server without knowledge has nothing waiting.
  const bare = await signedIn(async (url) => new URL(String(url)).pathname === '/api/profile' ? Response.json({ id: 'me' }) : new Response('{}', { status: 404 }));
  try { expect(await bare.client.teamInbox('t1')).toEqual({ mentions: [], toReview: [], proposals: [], changes: [] }); }
  finally { await rm(bare.dir, { recursive: true, force: true }); }
});

test('the tool searches and reads on the server what the copy lacks, in the member’s team', async () => {
  const calls: unknown[][] = [];
  const client = {
    current: () => ({ teams: [{ teamId: 't1', teamName: 'One' }, { teamId: 't2', teamName: 'Two' }] }),
    searchKnowledgeOnline: async (...args: unknown[]) => { calls.push(['search', ...args.slice(0, 2)]); return [{ id: 'd9', title: 'Pricing', spaceId: 's2', version: 4, heading: 'Tiers', snippet: 'Gold costs…', updatedAt: '' }, { id: 'd1', title: 'Synced', spaceId: 's1', version: 1, heading: '', snippet: 'x', updatedAt: '' }]; },
    readKnowledge: async (...args: unknown[]) => { calls.push(['read', ...args.slice(0, 3)]); if (args[1] === 'gone') throw new KnowledgeError(404, 'knowledge_not_found', ''); return { id: 'd9', title: 'Pricing', version: 4, text: '# Pricing' }; },
  };
  const knowledge = { find: (id: string) => id === 'd1' ? { teamId: 't1' } : undefined, status: () => ({ documents: 1, spaces: [] }) };
  let tool: any;
  registerKnowledgeTool({ on: () => () => {}, effect: (f: () => unknown) => f(), tools: { register: (t: unknown) => { tool = t; return () => {}; } } } as never, { client: client as never, knowledge: knowledge as never, team: () => 't2' });
  const exec = { agent: { session: { header: { id: 's', cwd: '/tmp' } } }, signal: new AbortController().signal };
  const found = await tool.execute({ action: 'search', query: 'gold' }, exec);
  expect(calls[0]).toEqual(['search', 't2', 'gold']);
  expect(found.results).toEqual([expect.objectContaining({ documentId: 'd9', synced: false }), expect.objectContaining({ documentId: 'd1', synced: false })]);
  expect(tool.output.render({}, found)[0].text).toContain('- "Pricing" document d9, version 4 › Tiers: Gold costs…');
  expect(tool.output.presentationMeta({}, found)).toBeNull();
  const doc = await tool.execute({ action: 'read', documentId: 'd9' }, exec);
  expect(doc.text).toBe(withFrontMatter('d9', 4, '# Pricing'));
  expect(tool.output.render({}, doc)[0].text).toContain('knowledge: d9@4');
  // A session of team Two reads only team Two's documents.
  await expect(tool.execute({ action: 'read', documentId: 'd9', teamId: 't1' }, exec)).rejects.toThrow(/works for team t2/);
  await expect(tool.execute({ action: 'read', documentId: 'gone' }, exec)).rejects.toThrow(/not one this member may read/);
  await expect(tool.execute({ action: 'search', query: 'x'.repeat(101) }, exec)).rejects.toThrow();
});

test('a new document goes to the one space its name or id picks, in the session’s team, and never as a synced copy', async () => {
  const spaces = [{ teamId: 't1', id: 's1', name: 'Runbooks' }, { teamId: 't2', id: 's2', name: 'Runbooks' }, { teamId: 't2', id: 's3', name: 'Notes' }];
  const name = (id: string) => ({ t1: 'One', t2: 'Two' })[id] ?? id;
  expect(spaceFor(spaces, 'Notes', undefined, undefined, name).id).toBe('s3');
  expect(spaceFor(spaces, 's1', undefined, undefined, name).id).toBe('s1');
  expect(spaceFor(spaces, 'Runbooks', 't2', undefined, name).id).toBe('s2');
  expect(spaceFor(spaces, 'Runbooks', undefined, 't1', name).id).toBe('s1');
  expect(() => spaceFor(spaces, 'Runbooks', undefined, undefined, name)).toThrow(/Several spaces are named Runbooks/);
  expect(() => spaceFor(spaces, 'Notes', 't1', undefined, name)).toThrow(/No space Notes that this member reads in team One/);
  expect(() => spaceFor(spaces, 'Notes', 't1', 't2', name)).toThrow(/works for team One/);
  expect(await newDocumentText(undefined, '# New\n', undefined)).toBe('# New\n');
  await expect(newDocumentText(undefined, withFrontMatter('d1', 2, '# Old'), undefined)).rejects.toThrow(/copy of document d1; to change it, use propose/);
});

test('the tool proposes a new document, made at once where the space takes the change directly', async () => {
  const sent: unknown[] = [];
  let state = 'pending';
  const client = {
    current: () => ({ teams: [{ teamId: 't1', teamName: 'One' }] }),
    proposeNewKnowledge: async (teamId: string, input: unknown) => {
      sent.push([teamId, input]);
      if ((input as { title: string }).title === 'Taken') throw new KnowledgeError(409, 'knowledge_name_taken', '');
      return { id: 'p1', documentId: state === 'accepted' ? 'd9' : '', documentTitle: 'Rollbacks', state, version: state === 'accepted' ? 1 : 0 };
    },
  };
  const knowledge = { find: () => undefined, status: () => ({ documents: 0, spaces: [{ teamId: 't1', id: 's1', name: 'Runbooks', documents: 0, synced: true }] }) };
  let tool: any;
  registerKnowledgeTool({ on: () => () => {}, effect: (f: () => unknown) => f(), tools: { register: (t: unknown) => { tool = t; return () => {}; } } } as never, { client: client as never, knowledge: knowledge as never, team: () => 't1' });
  const exec = { agent: { session: { header: { id: 'session-7', cwd: '/tmp' } } }, signal: new AbortController().signal };
  const proposed = await tool.execute({ action: 'create', space: 'Runbooks', folders: ['Ops'], title: 'Rollbacks', note: 'From the incident', content: '# Rollbacks\n' }, exec);
  expect(sent[0]).toEqual(['t1', expect.objectContaining({ spaceId: 's1', folders: ['Ops'], title: 'Rollbacks', text: '# Rollbacks\n', note: 'From the incident', sessionId: 'session-7' })]);
  expect(proposed).toEqual({ teamId: 't1', documentId: '', title: 'Rollbacks', proposalId: 'p1', created: true, url: `${client.endpoint}/teams/t1/knowledge/proposals/p1` });
  expect(tool.output.render({}, proposed)[0].text).toMatch(/does not exist yet: an editor of its space accepts or declines it/);
  expect(tool.output.presentationMeta({}, proposed)).toEqual({ teamworkKnowledgeProposal: proposed });
  state = 'accepted';
  const made = await tool.execute({ action: 'create', space: 's1', title: 'Rollbacks', note: 'x', content: '#' }, exec);
  expect(made).toMatchObject({ documentId: 'd9', saved: true, version: 1 });
  expect(tool.output.render({}, made)[0].text).toMatch(/Made the document "Rollbacks" \(document d9, version 1\)/);
  await expect(tool.execute({ action: 'create', space: 'Runbooks', title: 'Taken', note: 'x', content: '#' }, exec)).rejects.toThrow(/already in that folder/);
  await expect(tool.execute({ action: 'create', space: 'Runbooks', title: 'a/b', note: 'x', content: '#' }, exec)).rejects.toThrow();
  await expect(tool.execute({ action: 'create', space: 'Runbooks', title: 'T', note: 'x', content: '#', attachments: ['a.png'] }, exec)).rejects.toThrow();
});

describe('the agent manages a document as its member', () => {
  /** The tool and its approval gate over a client whose platform answers `answer`, with document d1 in the copy of team a. */
  function managing(answer: (method: string, path: string, body: unknown) => { status: number; body: unknown }) {
    const asked: unknown[][] = [];
    const client = {
      endpoint: 'https://teamwork.example',
      current: () => ({ teams: [{ teamId: 'a', teamName: 'A' }, { teamId: 'b', teamName: 'B' }] }),
      teamApi: async (method: string, path: string, _query: string, body: unknown, acting: unknown) => { asked.push([method, path, body, acting]); return answer(method, path, body); },
    };
    const knowledge = { find: (id: string) => (id === 'd1' ? { teamId: 'a' } : undefined), status: () => ({ spaces: [{ teamId: 'a', id: 'sp', name: 'Handbook', synced: true }] }) };
    let tool: any, gate: any;
    registerKnowledgeTool({ on: (_: string, f: unknown) => { gate = f; return () => {}; }, effect: (f: () => unknown) => f(), tools: { register: (t: unknown) => { tool = t; return () => {}; } } } as never,
      { client: client as never, knowledge: knowledge as never, team: () => 'a' });
    const exec = { agent: { session: { header: { id: 's1', cwd: '/tmp' } } }, signal: new AbortController().signal };
    return { tool: () => tool, gate: () => gate, exec, asked };
  }
  const doc = { title: 'Runbook', spaceId: 'sp', version: 3 };
  const tree = { spaces: [{ id: 'sp', folders: [{ id: 'f1', parentId: '', name: 'Ops' }, { id: 'f2', parentId: 'f1', name: 'On call' }] }] };

  it('comments, renames, moves, restores and deletes, each recorded as the agent of this session', async () => {
    const { tool, exec, asked } = managing((method, path) =>
      method === 'GET' && path.endsWith('/documents/d1') ? { status: 200, body: doc }
      : method === 'GET' ? { status: 200, body: tree }
      : path.endsWith('/comments') ? { status: 201, body: { id: 'c9' } }
      : path.endsWith('/restore') ? { status: 201, body: { currentVersion: 4 } } : { status: 200, body: {} });
    const commented = await tool().execute({ action: 'comment', documentId: 'd1', body: 'Out of date?', quote: 'call Bo' }, exec);
    expect(commented).toMatchObject({ teamId: 'a', done: 'comment', commentId: 'c9', title: 'Runbook' });
    expect(tool().output.presentationMeta({}, commented)).toBeNull();
    expect(tool().output.render({}, commented)[0].text).toContain('comment c9');
    await tool().execute({ action: 'comment', documentId: 'd1', body: 'Agreed', replyTo: 'c1', quote: 'ignored' }, exec);
    expect(await tool().execute({ action: 'rename', documentId: 'd1', title: 'Runbook 2' }, exec)).toMatchObject({ done: 'rename', title: 'Runbook 2' });
    await tool().execute({ action: 'move', documentId: 'd1', folders: ['Ops', 'On call'] }, exec);
    await tool().execute({ action: 'move', documentId: 'd1', folders: [] }, exec);
    expect(await tool().execute({ action: 'restore', documentId: 'd1', version: 1 }, exec)).toMatchObject({ done: 'restore', version: 4 });
    expect(await tool().execute({ action: 'delete', documentId: 'd1' }, exec)).toMatchObject({ done: 'delete' });
    const writes = asked.filter(a => a[0] !== 'GET').map(a => a.slice(0, 3));
    expect(writes).toEqual([
      ['POST', 'teams/a/knowledge/documents/d1/comments', { parentId: '', version: 3, quote: 'call Bo', anchor: '', body: 'Out of date?' }],
      ['POST', 'teams/a/knowledge/documents/d1/comments', { parentId: 'c1', version: 3, quote: '', anchor: '', body: 'Agreed' }],
      ['PATCH', 'teams/a/knowledge/documents/d1', { title: 'Runbook 2' }],
      ['PATCH', 'teams/a/knowledge/documents/d1', { folderId: 'f2' }],
      ['PATCH', 'teams/a/knowledge/documents/d1', { folderId: '' }],
      ['POST', 'teams/a/knowledge/documents/d1/versions/1/restore', {}],
      ['DELETE', 'teams/a/knowledge/documents/d1', undefined],
    ]);
    expect(asked.every(a => (a[3] as { actor: string; sessionId: string }).actor === 'agent' && (a[3] as { sessionId: string }).sessionId === 's1')).toBe(true);
    await expect(tool().execute({ action: 'move', documentId: 'd1', folders: ['Nope'] }, exec)).rejects.toThrow(/No folder Nope at the space's root; the folders there: Ops/);
    await expect(tool().execute({ action: 'rename', documentId: 'd1', title: 'a/b' }, exec)).rejects.toThrow();
    await expect(tool().execute({ action: 'comment', documentId: 'd1', body: '' }, exec)).rejects.toThrow();
  });

  it('resolves a thread, brings a document back from the archive, and decides proposals', async () => {
    const { tool, exec, asked } = managing((method, path) =>
      method === 'GET' ? { status: 200, body: doc }
      : path.endsWith('/deleted/d1/restore') ? { status: 200, body: { title: 'Runbook' } }
      : path.endsWith('/p1/accept') ? { status: 200, body: { documentId: 'd1', documentTitle: 'Runbook', version: 5 } }
      : path.endsWith('/p2/decline') ? { status: 200, body: { documentId: 'd1', documentTitle: 'Runbook', version: 0 } }
      : path.endsWith('/p3/accept') ? { status: 409, body: { error: 'knowledge_stale' } }
      : { status: 200, body: {} });
    const resolved = await tool().execute({ action: 'resolve', documentId: 'd1', commentId: 'c1' }, exec);
    expect(resolved).toMatchObject({ done: 'resolve', commentId: 'c1' });
    expect(tool().output.render({}, resolved)[0].text).toContain('Resolved comment c1');
    expect(await tool().execute({ action: 'resolve', documentId: 'd1', commentId: 'c1', resolved: false }, exec)).toMatchObject({ done: 'reopen' });
    const back = await tool().execute({ action: 'undelete', documentId: 'd1' }, exec);
    expect(back).toEqual({ teamId: 'a', documentId: 'd1', title: 'Runbook', done: 'undelete', url: 'https://teamwork.example/teams/a/knowledge/d1' });
    expect(tool().output.render({}, back)[0].text).toContain('from the archive');
    const accepted = await tool().execute({ action: 'decide', proposalId: 'p1', decision: 'accept', teamId: 'a' }, exec);
    expect(accepted).toMatchObject({ done: 'accept', version: 5, title: 'Runbook', proposalId: 'p1' });
    expect(tool().output.render({}, accepted)[0].text).toContain('version 5');
    expect(await tool().execute({ action: 'decide', proposalId: 'p2', decision: 'decline', reason: 'Covered elsewhere', teamId: 'a' }, exec)).toMatchObject({ done: 'decline' });
    await expect(tool().execute({ action: 'decide', proposalId: 'p3', decision: 'accept', teamId: 'a' }, exec)).rejects.toThrow(/no longer current/);
    await expect(tool().execute({ action: 'decide', proposalId: 'p1', decision: 'accept', reason: 'x', teamId: 'a' }, exec)).rejects.toThrow();
    expect(asked.filter(a => a[0] !== 'GET').map(a => a.slice(0, 3))).toEqual([
      ['PATCH', 'teams/a/knowledge/comments/c1', { resolved: true }],
      ['PATCH', 'teams/a/knowledge/comments/c1', { resolved: false }],
      ['POST', 'teams/a/knowledge/deleted/d1/restore', {}],
      ['POST', 'teams/a/knowledge/proposals/p1/accept', {}],
      ['POST', 'teams/a/knowledge/proposals/p2/decline', { reason: 'Covered elsewhere' }],
      ['POST', 'teams/a/knowledge/proposals/p3/accept', {}],
    ]);
    expect(asked.every(a => (a[3] as { actor: string }).actor === 'agent')).toBe(true);
  });

  it('finds a document outside the copy in the named team, and words a refusal the agent can act on', async () => {
    const { tool, exec, asked } = managing((method) => (method === 'GET' ? { status: 200, body: doc } : { status: 403, body: { error: 'knowledge_space_reviews' } }));
    await expect(tool().execute({ action: 'rename', documentId: 'd2', title: 'X', teamId: 'b' }, exec)).rejects.toThrow(/works for team a/);
    expect(asked).toEqual([]);
    await expect(tool().execute({ action: 'rename', documentId: 'd2', title: 'X' }, exec)).rejects.toThrow(/reviews its agents' changes/);
    expect(asked[0][1]).toBe('teams/a/knowledge/documents/d2');
  });

  it('waits for the member before it deletes, naming the document; nothing else waits', async () => {
    expect(knowledgeNeedsApproval({ action: 'delete', documentId: 'd1' })).toEqual({ action: 'delete', documentId: 'd1' });
    expect(knowledgeNeedsApproval({ action: 'rename', documentId: 'd1', title: 'x' })).toBeNull();
    expect(knowledgeNeedsApproval({ action: 'propose', documentId: 'd1' })).toBeNull();
    expect(knowledgeApprovalText('Runbook').zh).toContain('“Runbook”');
    const { gate, exec } = managing(() => ({ status: 200, body: doc }));
    const allow = async () => ({ kind: 'allow' });
    const asked = await gate()({ name: 'teamwork_knowledge', arguments: { action: 'delete', documentId: 'd1' }, ...exec }, allow);
    expect(asked.kind).toBe('ask');
    expect(asked.displayReason.en).toContain('"Runbook"');
    expect(await gate()({ name: 'teamwork_knowledge', arguments: { action: 'comment', documentId: 'd1', body: 'x' }, ...exec }, allow)).toEqual({ kind: 'allow' });
    expect(await gate()({ name: 'teamwork_knowledge', arguments: { action: 'delete', documentId: 'd1' }, ...exec }, async () => ({ kind: 'deny', reason: 'no' }))).toEqual({ kind: 'deny', reason: 'no' });
    expect(await gate()({ name: 'other', arguments: {}, ...exec }, allow)).toEqual({ kind: 'allow' });
  });

  it('makes, renames and deletes a folder in a space named as the copy names it', async () => {
    const { tool, exec, asked } = managing((method, path) =>
      method === 'GET' ? { status: 200, body: tree }
      : method === 'DELETE' && path.endsWith('/folders/f1') ? { status: 409, body: { error: 'knowledge_folder_not_empty' } }
      : { status: method === 'POST' ? 201 : 200, body: { id: 'f9' } });
    const made = await tool().execute({ action: 'folder', space: 'Handbook', op: 'create', folders: ['Ops', 'Drills'] }, exec);
    expect(made).toMatchObject({ teamId: 'a', space: 'Handbook', folder: 'Ops / Drills', done: 'folder-create' });
    expect(tool().output.render({}, made)[0].text).toContain('Made the folder Ops / Drills in space Handbook');
    expect(await tool().execute({ action: 'folder', space: 'sp', op: 'rename', folders: ['Ops', 'On call'], name: 'Pager' }, exec)).toMatchObject({ folder: 'Ops / Pager' });
    await tool().execute({ action: 'folder', space: 'Handbook', op: 'delete', folders: ['Ops', 'On call'] }, exec);
    await expect(tool().execute({ action: 'folder', space: 'Handbook', op: 'delete', folders: ['Ops'] }, exec)).rejects.toThrow(/only an empty folder is deleted/);
    await expect(tool().execute({ action: 'folder', space: 'Handbook', op: 'rename', folders: ['Ops'] }, exec)).rejects.toThrow();
    await expect(tool().execute({ action: 'folder', space: 'Nowhere', op: 'create', folders: ['X'] }, exec)).rejects.toThrow(/No space Nowhere/);
    expect(asked.filter(a => a[0] !== 'GET').map(a => a.slice(0, 3))).toEqual([
      ['POST', 'teams/a/knowledge/folders', { spaceId: 'sp', parentId: 'f1', name: 'Drills' }],
      ['PATCH', 'teams/a/knowledge/folders/f2', { name: 'Pager' }],
      ['DELETE', 'teams/a/knowledge/folders/f2', undefined],
      ['DELETE', 'teams/a/knowledge/folders/f1', undefined],
    ]);
  });

  it('changes a space’s access from what it is, by handle, and waits for the member when it lets more people in', async () => {
    const members = { members: [{ userId: 'u1', handle: 'ada' }, { userId: 'u2', handle: 'bo' }, { userId: 'u3', handle: 'cy' }] };
    const { tool, gate, exec, asked } = managing((method, path, body) =>
      path === 'teams/a' ? { status: 200, body: members }
      : method === 'GET' ? { status: 200, body: { reading: 'members', readers: ['u1', 'u2'], editors: ['u3'] } }
      : { status: 200, body: body as object });
    const changed = await tool().execute({ action: 'access', space: 'Handbook', editors: ['@Bo'], remove: ['cy'] }, exec);
    expect(asked.at(-1)!.slice(0, 3)).toEqual(['PUT', 'teams/a/knowledge/spaces/sp/access', { reading: 'members', readers: ['u1'], editors: ['u2'] }]);
    expect(changed).toEqual({ teamId: 'a', space: 'Handbook', done: 'access', reading: 'members', readers: ['@ada'], editors: ['@bo'] });
    expect(tool().output.render({}, changed)[0].text).toContain('its members only, readers @ada; its editors: @bo');
    await tool().execute({ action: 'access', space: 'Handbook', reading: 'team' }, exec);
    expect(asked.at(-1)![2]).toEqual({ reading: 'team', readers: [], editors: ['u3'] });
    await expect(tool().execute({ action: 'access', space: 'Handbook', readers: ['zed'] }, exec)).rejects.toThrow(/No member @zed in the team; the members: @ada, @bo, @cy/);
    await expect(tool().execute({ action: 'access', space: 'Handbook' }, exec)).rejects.toThrow();
    const refused = managing(() => ({ status: 403, body: { error: 'knowledge_not_editor' } }));
    await expect(refused.tool().execute({ action: 'access', space: 'Handbook', remove: ['cy'] }, refused.exec)).rejects.toThrow('Not done: The member does not edit space Handbook, so their agent cannot change it; an editor of the space can');

    // Letting the whole team or anyone in waits; taking people out or narrowing does not.
    expect(knowledgeNeedsApproval({ action: 'access', space: 'Handbook', remove: ['cy'] })).toBeNull();
    expect(knowledgeNeedsApproval({ action: 'access', space: 'Handbook', reading: 'members' })).toBeNull();
    expect(knowledgeNeedsApproval({ action: 'access', space: 'Handbook', reading: 'team', editors: ['@bo'] })).toEqual({ action: 'access', space: 'Handbook', teamId: undefined, team: true, readers: [], editors: ['bo'] });
    const allow = async () => ({ kind: 'allow' });
    const asking = await gate()({ name: 'teamwork_knowledge', arguments: { action: 'access', space: 'sp', readers: ['ada'] }, ...exec }, allow);
    expect(asking.kind).toBe('ask');
    expect(asking.displayReason.en).toBe('Let the agent open the knowledge space "Handbook" to more people? After this, @ada will read it.');
    expect(knowledgeAccessApprovalText('Handbook', { team: true, readers: [], editors: ['bo'] }).zh).toBe('允许智能体扩大知识空间“Handbook”的访问范围？之后全队都能读；@bo 能编辑。');
    expect(await gate()({ name: 'teamwork_knowledge', arguments: { action: 'access', space: 'sp', remove: ['ada'] }, ...exec }, allow)).toEqual({ kind: 'allow' });
  });

  it('follows folder names from the space root', () => {
    const folders = tree.spaces[0].folders;
    expect(folderByNames(folders, [])).toBe('');
    expect(folderByNames(folders, ['Ops', 'On call'])).toBe('f2');
    expect(() => folderByNames(folders, ['Ops', 'Nope'])).toThrow(/in that folder; the folders there: On call/);
  });
});


test.each(['absent','corrupt'] as const)('an %s index moves the mixed knowledge tree intact and reports the recovery location',async(mode)=>{
  const platform=server(()=>manifest([{id:'d1',title:'Guide',version:1}]));platform.texts.set('d1',['managed bytes']);
  const {dir,client}=await signedIn(platform.request,['t1']);
  try{
    const old=new KnowledgeSync(client);await old.restore();await old.sync();
    const doc=old.find('d1')!.path, root=old.root, personal='Core/Handbook/personal.txt';await writeFile(join(root,personal),'personal bytes');
    if(mode==='absent')await rm(client.knowledgeStatePath);else await writeFile(client.knowledgeStatePath,'broken-index');
    // Exercise startup for the missing index and direct sign-out for the corrupt index, before any new sync.
    if(mode==='corrupt')await client.logout();
    const restart=new KnowledgeSync(client);await restart.restore();
    const base=root+'.recovery', names=await readdir(base);expect(names).toHaveLength(1);
    const saved=join(base,names[0]!);expect(restart.status().recovery?.directory).toBe(base);expect(restart.status().lastError).toBeUndefined();
    expect(await readFile(join(saved,'files',doc),'utf8')).toContain('managed bytes');
    expect(await readFile(join(saved,'files',personal),'utf8')).toBe('personal bytes');
    if(mode==='corrupt')expect(await readFile(join(saved,'index'),'utf8')).toBe('broken-index');
    await expect(stat(join(root,doc))).rejects.toMatchObject({code:'ENOENT'});
    expect(restart.find('d1')).toBeUndefined();expect(await restart.search('t1','managed')).toEqual([]);
    await restart.sync();await client.logout();expect(await readFile(join(saved,'files',personal),'utf8')).toBe('personal bytes');
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('quarantine after partial resync moves the new managed generation but not a same-path personal replacement',async()=>{
  let version=1;
  const platform=server(()=>manifest([{id:'d1',title:'Guide',version},{id:'d2',title:'Notes',version},...(version===2?[{id:'d3',title:'Failed',version}]:[])]));
  platform.texts.set('d1',['old guide','new guide']).set('d2',['old notes','new notes']);
  const {dir,client}=await signedIn(platform.request,['t1']);
  try{
    const k=new KnowledgeSync(client);await k.restore();await k.sync();
    const doc=join(k.root,k.find('d1')!.path), notes=join(k.root,k.find('d2')!.path);
    let offline=vi.spyOn(client,'current').mockReturnValue(undefined);await k.restrictAccess();offline.mockRestore();
    version=2;await expect(k.sync()).rejects.toThrow('could not be fetched');
    expect(await readFile(doc,'utf8')).toContain('new guide');expect(await readFile(notes,'utf8')).toContain('new notes');
    // Even a replacement with an otherwise matching document header is not that file.
    await rm(notes);const mine=withFrontMatter('d2',2,'personal replacement');await writeFile(notes,mine);
    offline=vi.spyOn(client,'current').mockReturnValue(undefined);
    const restart=new KnowledgeSync(client);await restart.restore();
    await expect(stat(doc)).rejects.toMatchObject({code:'ENOENT'});expect(await readFile(notes,'utf8')).toBe(mine);
    await restart.restrictAccess();expect(await readFile(notes,'utf8')).toBe(mine);
    const holding=client.knowledgeStatePath+'.unverified';const contents=await Promise.all((await readdir(holding)).map(f=>readFile(join(holding,f),'utf8')));
    for(const held of ['old guide','new guide','old notes'])expect(contents.some(c=>c.includes(held))).toBe(true);
    expect(contents.some(c=>c.includes('personal replacement'))).toBe(false);
    offline.mockRestore();await client.logout();expect(await readFile(notes,'utf8')).toBe(mine);
  }finally{vi.restoreAllMocks();await rm(dir,{recursive:true,force:true});}
});

test.each(['same','different'] as const)('a credential change at the final commit preserves the complete previous knowledge copy until verified: %s',async(identity)=>{
  let updating=false;
  const s=server(()=>manifest([{id:'d1',title:updating?'Renamed':'Old',version:1,attachments:[listed('a.txt',updating?'new':'old')]},
    {id:'d2',title:'In place',version:updating?2:1},...(!updating?[{id:'d3',title:'Gone',version:1}]:[])]));
  s.texts.set('d1',['guide']).set('d2',['before','after']).set('d3',['to remove']);s.files.set('d1/a.txt','old');
  const {dir,client}=await signedIn(s.request,['t1']);
  try{const k=new KnowledgeSync(client);await k.restore();await k.sync();
    const old=join(k.root,k.find('d1')!.path), att=k.attachment('d1','a.txt')!.path, update=join(k.root,k.find('d2')!.path), gone=join(k.root,k.find('d3')!.path);
    const known=await readFile(client.knowledgeStatePath,'utf8'); const scope=client.current()!;
    let pending=false,revoked=false;let ready!:()=>void,decide!:(same:boolean)=>void;
    const waiting=new Promise<void>(resolve=>{ready=resolve;}), verdict=new Promise<boolean>(resolve=>{decide=resolve;});
    vi.spyOn(client,'teamVerificationPending').mockImplementation(()=>pending);
    vi.spyOn(client,'awaitTeamVerification').mockImplementation(async()=>{if(!pending)return true;ready();return verdict;});
    vi.spyOn(client,'current').mockImplementation(()=>pending?undefined:revoked?{teams:[]}:scope);
    const prepare=KnowledgeWrites.prototype.prepare;
    vi.spyOn(KnowledgeWrites.prototype,'prepare').mockImplementation(async function(this:KnowledgeWrites,...args){const action=await prepare.apply(this,args);pending=true;return action;});
    updating=true;s.files.set('d1/a.txt','new');const done=k.sync().then(()=>true,()=>false);await waiting;
    await k.restrictAccess(); // A pending rotation is not evidence of revocation.
    expect(await readFile(client.knowledgeStatePath,'utf8')).toBe(known);
    expect(await readFile(old,'utf8')).toContain('guide');expect(await readFile(att,'utf8')).toBe('old');expect(await readFile(update,'utf8')).toContain('before');
    expect(await readFile(gone,'utf8')).toContain('to remove');await expect(stat(join(dirname(old),'Renamed.md'))).rejects.toMatchObject({code:'ENOENT'});
    pending=false;revoked=identity==='different';decide(!revoked);
    expect(await done).toBe(!revoked);await expect(stat(old)).rejects.toMatchObject({code:'ENOENT'});await expect(stat(att)).rejects.toMatchObject({code:'ENOENT'});
    if(!revoked){expect(await readFile(k.attachment('d1','a.txt')!.path,'utf8')).toBe('new');expect(await readFile(update,'utf8')).toContain('after');}
    else{for(const path of [update,gone,join(dirname(old),'Renamed.md')])await expect(stat(path)).rejects.toMatchObject({code:'ENOENT'});
      expect(JSON.parse(await readFile(client.knowledgeStatePath,'utf8')).lastSuccess).toBe(JSON.parse(known).lastSuccess);}
  }finally{vi.restoreAllMocks();await rm(dir,{recursive:true,force:true});}
});

// File systems stamp creation in coarse ticks (or not at all), so recoveries made back to back often share a birth
// time: the newest batch must still be the one reported, and acknowledging an older one must not hide it.
test('the newest recovery batch is the notice even when batches share a creation time', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'teamwork-recovery-order-'));
  const root = join(dir, 'knowledge'), state = join(dir, 'state.json');
  const ids: string[] = [];
  for (let i = 0; i < 40; i++) {
    await mkdir(root, { recursive: true }); await writeFile(join(root, 'note'), String(i));
    const made = await knowledgeStorage.recoverKnowledgeTree(root, state, false);
    ids.push(made!.id);
    expect((await knowledgeStorage.previousKnowledgeRecovery(root))?.id, `recovery ${i}`).toBe(made!.id);
  }
  await expect(knowledgeStorage.acknowledgeKnowledgeRecovery(root, ids[0]!)).rejects.toThrow(/changed/);
  await knowledgeStorage.acknowledgeKnowledgeRecovery(root, ids.at(-1)!);
  expect(await knowledgeStorage.previousKnowledgeRecovery(root)).toBeUndefined();
});

test('clean sign-out leaves personal files in place across restore; recovery notices persist independently until explicitly acknowledged',async()=>{
  const s=server(()=>manifest([{id:'d1',title:'Guide',version:1}]));s.texts.set('d1',['managed']);const {dir,client}=await signedIn(s.request,['t1']);
  try{let k=new KnowledgeSync(client);await k.restore();await k.sync();const mine=join(k.root,'personal.txt');await writeFile(mine,'private');await client.logout();
    k=new KnowledgeSync(client);await k.restore();await client.logout();await k.restore();expect(await readFile(mine,'utf8')).toBe('private');expect(k.status().recovery).toBeUndefined();
    // Simulate an actual later index loss. Clearing and restarting must not amount to acknowledging it.
    await rm(client.knowledgeStatePath);await k.restore();const first=k.status().recovery!;expect(first.id).toBeTruthy();expect(k.status().lastError).toBeUndefined();
    const saved=join(first.directory,first.id,'files','personal.txt');expect(await readFile(saved,'utf8')).toBe('private');
    k=new KnowledgeSync(client);await k.restore();expect(k.status().recovery).toEqual(first);
    await mkdir(k.root,{recursive:true});await writeFile(join(k.root,'second'),'second');await k.restore();const second=k.status().recovery!;expect(second.id).not.toBe(first.id);
    await expect(k.acknowledgeRecovery(first.id)).rejects.toThrow(/changed/);expect(k.status().recovery).toEqual(second);
    await k.acknowledgeRecovery(second.id);k=new KnowledgeSync(client);await k.restore();expect(k.status().recovery).toBeUndefined();expect(await readFile(saved,'utf8')).toBe('private');
  }finally{await rm(dir,{recursive:true,force:true});}
});


test('a failed final batch restores in-place content, attachments and removals and does not advance the index',async()=>{
  let version=1;const s=server(()=>manifest([{id:'d1',title:'Guide',version,attachments:[listed('a.txt',version===1?'old':'new')]},...(version===1?[{id:'d2',title:'Obsolete',version}]:[])]));
  s.texts.set('d1',['first','second']).set('d2',['retain after rollback']);s.files.set('d1/a.txt','old');
  const {dir,client}=await signedIn(s.request,['t1']);
  try{const k=new KnowledgeSync(client);await k.restore();await k.sync();const before=await readFile(client.knowledgeStatePath,'utf8');
    const at=k.attachment('d1','a.txt')!.path, doc=join(k.root,k.find('d1')!.path), removed=join(k.root,k.find('d2')!.path);
    const prepare=KnowledgeWrites.prototype.prepare;
    const failure=vi.spyOn(KnowledgeWrites.prototype,'prepare').mockImplementation(async function(this:KnowledgeWrites,...args){
      const change=await prepare.apply(this,args);if(args[1]!==undefined)return change;
      return {...change,apply:()=>{change.apply();throw Error('simulated write failure');}};
    });
    version++;s.files.set('d1/a.txt','new');await expect(k.sync()).rejects.toThrow();failure.mockRestore();
    expect(await readFile(doc,'utf8')).toContain('first');expect(await readFile(at,'utf8')).toBe('old');expect(await readFile(removed,'utf8')).toContain('retain after rollback');
    expect(await readFile(client.knowledgeStatePath,'utf8')).toBe(before);await k.sync();expect(await readFile(at,'utf8')).toBe('new');
  }finally{vi.restoreAllMocks();await rm(dir,{recursive:true,force:true});}
});


test('changing only the login generation does not quarantine or re-fetch a verified member copy',async()=>{
  const s=server(()=>manifest([{id:'d1',title:'Guide',version:1,attachments:[listed('handout','download')]}]));s.texts.set('d1',['trusted']);s.files.set('d1/handout','download');
  const {dir,client}=await signedIn(s.request,['t1']);
  try{const k=new KnowledgeSync(client);await k.restore();await k.sync();const epoch=client.sessionRevision(), owner=client.knowledgeOwner();
    expect(owner).toBeTruthy();expect(JSON.parse(await readFile(client.knowledgeStatePath,'utf8')).owner).toBe(owner);
    const file=k.attachment('d1','handout')!.path, text=join(k.root,k.find('d1')!.path), inode=(await stat(text)).ino;
    const start=s.fetched.length;client.beginLogin();expect(client.sessionRevision()).not.toBe(epoch);expect(client.knowledgeOwner()).toBe(owner);
    expect((await k.read('t1','d1'))?.text).toBe('trusted');await k.restrictAccess();await k.sync();
    expect(s.fetched.length).toBe(start);expect((await stat(text)).ino).toBe(inode);expect(await readFile(file,'utf8')).toBe('download');
    await expect(stat(client.knowledgeStatePath+'.unverified')).rejects.toMatchObject({code:'ENOENT'});
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('a migrated unbound index requires online document evidence once; a bound copy also needs the right service and computer, not matching team names or IDs',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'knowledge-identity-')), cache=join(dir,'cache.json');
  const s=server(()=>manifest([{id:'d1',title:'Guide',version:1}]));s.texts.set('d1',['original']);
  const request:typeof fetch=async(url,init)=>String(url).endsWith('/api/configs')?Response.json({teams:[{teamId:'t1',teamName:'Core',role:'member',configs:[]}]}):s.request(String(url),init);
  async function computer(endpoint:string,slot:string){const c=new TeamworkClient(endpoint,cache,request,new LocalAccess(cache));await c.useToken('computer-token',join(dir,slot));await c.sync();return c;}
  try{
    const source='https://first.example', c=await computer(source,'first-slot');const old=new KnowledgeSync(c);await old.restore();await old.sync();const path=join(old.root,old.find('d1')!.path);
    const legacy=JSON.parse(await readFile(c.knowledgeStatePath,'utf8'));delete legacy.owner;await writeFile(c.knowledgeStatePath,JSON.stringify(legacy));
    const migrating=new KnowledgeSync(c);const before=s.request.mock.calls.length;await migrating.restore();expect(s.request.mock.calls.length).toBe(before);
    expect(await migrating.read('t1','d1')).toBeUndefined();await expect(stat(path)).rejects.toMatchObject({code:'ENOENT'});
    s.texts.set('d1',['online confirms']);await migrating.sync();expect((await migrating.read('t1','d1'))?.text).toBe('online confirms');
    const verified=new KnowledgeSync(c), fetched=s.fetched.length;await verified.restore();await verified.sync();expect(s.fetched.length).toBe(fetched);
    let owner=c.knowledgeOwner();for(const [endpoint,slot] of [[source,'second-slot'],['https://other.example','second-slot']]){
      const next=await computer(endpoint!,slot!);expect(next.knowledgeOwner()).not.toBe(owner);owner=next.knowledgeOwner();const fresh=new KnowledgeSync(next);await fresh.restore();
      expect(await fresh.read('t1','d1')).toBeUndefined();await expect(stat(path)).rejects.toMatchObject({code:'ENOENT'});
      const holding=next.knowledgeStatePath+'.unverified';expect((await readdir(holding)).length).toBeGreaterThan(0);
      s.texts.set('d1',[endpoint+'/'+slot]);await fresh.sync();expect((await fresh.read('t1','d1'))?.text).toBe(endpoint+'/'+slot);
    }
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('restoring a trusted computer after offline verification reuses authorized matching data, never stale documents outside the manifest',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'knowledge-returning-host-')),cache=join(dir,'cache.json');let visible=true;
  const s=server(()=>manifest([{id:'d1',title:'Keep',version:1,attachments:[listed('a.txt','abc')]},...(visible?[{id:'d2',title:'Gone',version:1}]:[])]));s.texts.set('d1',['keep']).set('d2',['gone']);s.files.set('d1/a.txt','abc');
  const request:typeof fetch=async(url,init)=>String(url).endsWith('/api/configs')?Response.json({teams:[{teamId:'t1',teamName:'Core',role:'member',configs:[]}]}):s.request(String(url),init);
  try{const first=new TeamworkClient('https://host.example',cache,request,new LocalAccess(cache));await first.useToken('first',join(dir,'slot'));await first.sync();
    const k=new KnowledgeSync(first);await k.restore();await k.sync();const owner=first.knowledgeOwner(), fetched=s.fetched.length;
    const next=new TeamworkClient(first.endpoint,cache,request,new LocalAccess(cache));await next.restore(true);expect(next.knowledgeOwner()).toBeUndefined();
    const resumed=new KnowledgeSync(next);await resumed.restore();expect(resumed.find('d1')).toBeUndefined();visible=false;
    // The host starts its supervisor watcher only after restoring the knowledge copy.
    await next.useToken('replacement',join(dir,'slot'));await next.sync();expect(next.knowledgeOwner()).toBe(owner);await resumed.sync();expect(resumed.find('d2')).toBeUndefined();
    expect((await resumed.read('t1','d1'))?.text).toBe('keep');expect(await readFile(resumed.attachment('d1','a.txt')!.path,'utf8')).toBe('abc');expect(s.fetched.length).toBe(fetched);
  }finally{await rm(dir,{recursive:true,force:true});}
});


test('member accounts sharing the same team and IDs never inherit one another’s document access',async()=>{
  const s=server(()=>manifest([{id:'d1',title:'Private',version:1}]));s.texts.set('d1',['first-member']);const {dir,client}=await signedIn(s.request,['t1']);
  try{const first=new KnowledgeSync(client);await first.restore();await first.sync();const path=join(first.root,first.find('d1')!.path),cache=join(dir,'cache.json');
    const previous=JSON.parse(await readFile(cache,'utf8'));previous.identity.account='member:second';previous.identity.credential=createHash('sha256').update('other-token').digest('hex');
    await writeFile(cache,JSON.stringify(previous));await writeFile(client.tokenPath,JSON.stringify({server:client.endpoint,token:'other-token'}));
    const other=new TeamworkClient(client.endpoint,cache,s.request,new LocalAccess(cache));await other.restore();const copy=new KnowledgeSync(other);await copy.restore();
    expect(other.knowledgeOwner()).not.toBe(client.knowledgeOwner());expect(copy.status().documents).toBe(0);await expect(stat(path)).rejects.toMatchObject({code:'ENOENT'});
    s.texts.set('d1',['second-member']);await copy.sync();expect((await copy.read('t1','d1'))?.text).toBe('second-member');
  }finally{await rm(dir,{recursive:true,force:true});}
});
