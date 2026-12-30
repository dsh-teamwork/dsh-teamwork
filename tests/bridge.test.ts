import { describe, expect, it, vi } from 'vitest';
import { ALLOWED_CALLS, ALLOWED_STREAMS, Bridge, bridgeRoute, fitFrame, SNAPSHOT_BYTES, sizeBound } from '../src/bridge';
import { readDocument, type AttachmentStoreReader } from '../src/phone-files';
import { MAX_MESSAGE } from '../src/secure-channel';
import { PhoneSessionError, type PhoneSessionOps } from '../src/phone-session';
import { phoneCommands } from '../src/phone-commands';

/** A loopback mux the test drives by hand. */
class FakeSocket {
  static made: FakeSocket[] = [];
  readyState = 0;
  sent: unknown[] = [];
  closed = false;
  private listeners: Record<string, Array<(event: any) => void>> = {};
  constructor(readonly url: string, readonly init: { headers: Record<string, string> }) { FakeSocket.made.push(this); }
  addEventListener(type: string, listener: (event: any) => void) { (this.listeners[type] ??= []).push(listener); }
  send(data: string) { this.sent.push(JSON.parse(data)); }
  close() { this.closed = true; this.readyState = 3; this.emit('close'); }
  emit(type: string, event: any = {}) { if (type === 'open') this.readyState = 1; for (const l of this.listeners[type] ?? []) l(event); }
}

const tick = () => new Promise(resolve => setTimeout(resolve, 0));

function bridge(options: { web?: boolean; failRequest?: () => boolean; expire?: boolean; session?: PhoneSessionOps; denied?: boolean; waitPrompt?: Promise<void>; upload?: boolean; workspaceAt?: (path: string) => string | undefined; attachments?: AttachmentStoreReader; sessionEvents?: (id:string) => readonly {type:string; data:unknown}[] } = {}) {
  FakeSocket.made = [];
  const sent: any[] = [];
  const asked: Array<{ url: string; init?: RequestInit }> = [];
  let minted = 0;
  const pageStatuses: number[] = [];
  let expireNext = options.expire ?? false;
  const request = (async (url: string, init?: RequestInit) => {
    asked.push({ url, init });
    if (url.includes('/connect?')) return new Response(null, { status: 302, headers: { 'set-cookie': `dsh=peer-${++minted}; Path=/; HttpOnly` } });
    if(options.failRequest?.()) throw new Error('socket unavailable');
    if (url.includes('/session/uploadFileBinary') && options.upload) {
      let bytes = 0; for await (const chunk of init!.body as unknown as AsyncIterable<Uint8Array>) bytes += chunk.length;
      return new Response(JSON.stringify({ ok: true, value: { receiptId: 'receipt', file: { attachmentId: 'hash', name: 'file.txt', bytes } } }));
    }
    if (url.endsWith('/session/prompt') && options.waitPrompt) await options.waitPrompt;
    if (options.denied) return new Response(JSON.stringify({ result: { ok: false, error: { code: 'session/not-found' } } }));
    if (expireNext) { expireNext = false; return new Response('', { status: 401 }); }
    if ((url.endsWith('/session/events') || url.endsWith('/session/search')) && pageStatuses.length) return new Response('', { status: pageStatuses.shift() });
    return new Response(JSON.stringify({ type: 'client-response', result: { ok: true, value: 'v' } }), { status: 200 });
  }) as typeof fetch;
  const b = new Bridge({
    launchUrl: () => options.web === false ? undefined : 'http://127.0.0.1:3080/?token=launch-token',
    send: (frame) => sent.push(frame),
    request,
    WebSocket: FakeSocket as unknown as typeof WebSocket,
    session: options.session,
    attachments: options.attachments,
    sessionHistory: () => ({ observeSession: async id => ({header:{id},events:options.sessionEvents?.(id) ?? [],[Symbol.dispose]() {}}) }),
    workspaceAt: options.workspaceAt,
  });
  return { b, sent, asked, pageStatuses };
}

describe('the phone bridge', () => {
  it('keeps the page cursor and RPC identity on pre-events DSH after cookie renewal', async () => {
    const { b, asked, pageStatuses } = bridge({ expire: true });
    pageStatuses.push(404);
    const payload = { args: { request: { address: { kind: 'session', sessionId: 's' }, beforeSeq: 182, maxMessages: 50 } } };
    expect((await b.answer('p', 'older', 'session/page', payload)).status).toBe(200);
    const calls = asked.filter(x => x.url.includes('/api/session/'));
    expect(calls.map(x => new URL(x.url).pathname)).toEqual(['/api/session/events', '/api/session/events', '/api/session/page']);
    expect(JSON.parse(String(calls.at(-1)!.init!.body))).toMatchObject({ method: 'session/page', rpcId: 'older', payload });
    expect((await b.answer('p', 'direct', 'session/events', payload)).status).toBe(200);
    expect(JSON.parse(String(asked.at(-1)!.init!.body))).toMatchObject({ method: 'session/events', rpcId: 'direct', payload });
  });

  it.each([200, 403, 500])('does not retry an existing page route returning %i', async status => {
    const { b, asked, pageStatuses } = bridge();
    pageStatuses.push(status);
    expect((await b.answer('p', 'older', 'session/page', { args: { request: {} } })).status).toBe(status);
    expect(asked.some(x => x.url.endsWith('/session/page'))).toBe(false);
  });

  it('returns one bounded response to old search clients and keeps intermediate frames private', async () => {
    const { b, sent, pageStatuses } = bridge();
    pageStatuses.push(404);
    const result = b.answer('p', 'old', 'session/search', { args: { request: { query: 'word' } } });
    await tick();
    const mux = FakeSocket.made[0]!;
    mux.emit('open');
    expect(mux.sent[0]).toMatchObject({endpoint:'session/searchStream',payload:{args:{request:{query:'word',archived:'include'}}}});
    const item = (value: unknown) => mux.emit('message', {data:JSON.stringify({type:'item',streamId:'search',value})});
    for(const sessionId of ['a','b']) item({type:'matches',items:[{sessionId,snippet:'text',field:'content'}]});
    item({type:'done',available:true,complete:true,hasMore:true});
    expect((await result).body).toMatchObject({result:{ok:true,value:{items:[{sessionId:'a'},{sessionId:'b'}],hasMore:true}}});
    expect(mux.closed).toBe(true);
    expect(sent).toHaveLength(0);
  });

  it('cancels a legacy search on disconnect and rejects unbounded search options before opening a mux', async () => {
    const { b, sent, pageStatuses } = bridge();
    for(const request of [{query:' '},{query:'x',seen:['other']},{query:'x',archived:'bad'}]) {
      b.handle({t:'mux',pairingId:'p',body:{type:'open',streamId:'bad',endpoint:'session/searchStream',payload:{args:{request}}}});
    }
    expect(sent.map(frame=>frame.body.error.code)).toEqual(Array(3).fill('invalid_request'));
    expect(FakeSocket.made).toHaveLength(0);
    pageStatuses.push(404);
    const result=b.answer('p','search','session/search',{args:{request:{query:'word'}}});
    await tick();
    b.dropAll();
    expect((await result).body).toMatchObject({result:{ok:false}});
    expect(FakeSocket.made[0]!.closed).toBe(true);
  });

  it('shares only concurrent picker admission per connection and session, not cancellation or results', async () => {
    const { b, asked } = bridge({ session: { skillRequest: async () => 'context' } as unknown as PhoneSessionOps });
    const states = () => asked.filter(item => item.url.endsWith('/session/state')).length;
    const files = (pair: string, agentId: string, signal?: AbortSignal) => b.answer(pair, 'f', 'fileReferences/list', { args: { agentId, query: '' } }, signal);
    const cancel = new AbortController();
    const first = files('p', 's', cancel.signal);
    const others = [b.answer('p', 'r', 'sessionReferenceResolver/candidates', { args: { agentId: 's', query: '' } }),
      b.answer('p', 'c', 'teamwork/skillContext', { args: { request: { sessionId: 's' } } }), files('q', 's'), files('p', 't')];
    cancel.abort();
    expect((await first).status).toBe(499);
    expect((await Promise.all(others)).map(result => result.status)).toEqual([200, 200, 200, 200]);
    expect(states()).toBe(3);
    await files('p', 's');
    expect(states()).toBe(4);
    await Promise.all([files('cloud', 's'), files('cloud', 's')]);
    expect(states()).toBe(6);
    await Promise.all([files('p', 's'), b.answer('p', 'r2', 'sessionReferenceResolver/candidates', { args: { agentId: 's', query: 'next' } }),
      b.answer('p', 'c2', 'teamwork/skillContext', { args: { request: { sessionId: 's' } } })]);
    expect(states()).toBe(7);
  });
  it('does not continue any picker branch on a shared denial', async () => {
    const { b, asked } = bridge({ denied: true });
    const results = await Promise.all(['fileReferences/list', 'sessionReferenceResolver/candidates'].map(method =>
      b.answer('p', method, method, { args: { agentId: 's', query: '' } })));
    for (const result of results) expect(result.body).toMatchObject({ result: { ok: false } });
    expect(asked).toHaveLength(2);
  });
  it.each(['fileReferences/list', 'sessionReferenceResolver/candidates'])('admits %s by agentId, not a second session or an arbitrary folder', async method => {
    const body = { args: { agentId: 's1', query: '' } };
    const { b, asked } = bridge();
    for (const args of [{ request: body.args }, { args: body.args }, { ...body.args, cwd: '/elsewhere' }, { ...body.args, query: 'x'.repeat(4097) }]) {
      expect((await b.answer('p', 'bad', method, { args })).body).toMatchObject({ result: { ok: false } });
    }
    expect(asked).toHaveLength(0);
    expect((await b.answer('p', 'good', method, body)).status).toBe(200);
    expect(asked[1]!.url).toContain('/session/state');
    expect(JSON.parse(String(asked[1]!.init!.body)).payload).toEqual({ args: { request: { sessionId: 's1' } } });
    expect(JSON.parse(String(asked[2]!.init!.body)).payload).toEqual(body);
    const denied = bridge({ denied: true });
    expect((await denied.b.answer('p', 'denied', method, body)).body).toMatchObject({ result: { ok: false } });
    expect(denied.asked).toHaveLength(2);
  });
  it('reports only a missing discovery method as unsupported', async () => {
    const b = new Bridge({ launchUrl: () => 'http://localhost:3080/?token=test', send: () => {},
      request: async url => String(url).includes('/connect?') ? new Response(null, { headers: { 'set-cookie': 'dsh=test' } })
        : String(url).endsWith('/session/state') ? Response.json({ result: { ok: true } }) : new Response(null, { status: 404 }) });
    expect(await b.answer('p', 'x', 'fileReferences/list', { args: { agentId: 's', query: '' } })).toEqual({ status: 503, body: { error: 'configuration_unsupported' } });
  });
  it('keeps phone paging and indexed web reads on the same authorized session address', async () => {
    const events = [
      { type: 'user/message', seq: 0, data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'Start here' }] } },
      { type: 'turn/start', seq: 1, data: { turn: 1 } },
    ];
    const readEvents = vi.fn(async (from: number, to: number) => events.slice(from, to));
    let deny = true;
    const requests: unknown[] = [];
    const b = new Bridge({ launchUrl: () => 'http://localhost:3080/?token=test', send: () => {},
      session: { configuration: async()=>({}), fileRoot:async()=>'', selectModel:async()=>({}), selectPermission:async()=>({}), accepted:()=>false, check:async()=>{} },
      sessionHistory: () => ({ observeSession: async id => ({ header: { id }, data: { readEvents }, cursor: 1, events, [Symbol.dispose]() {} }) }),
      request: async (url, init) => {
        if (String(url).includes('/connect?')) return new Response(null, { headers: { 'set-cookie': 'dsh=test' } });
        if (String(url).endsWith('/session/state')) return Response.json({ result: { ok: true } });
        expect(String(url)).toMatch(/session\/events$/);
        const request = JSON.parse(String(init!.body)).payload.args.request;
        requests.push(request);
        if (deny) return Response.json({ result: { ok: false } });
        return Response.json({ result: { ok: true, value: { records: events.slice(0, request.beforeSeq).map(event => ({ type: 'event', event })), hasMore: false } } });
      },
    });
    const index = (limit: number) => b.answer('p', 'index', 'teamwork/turnIndex', { args: { request: { sessionId: 's', startTurn: 0, limit } } });
    expect((await index(51)).body).toMatchObject({ result: { ok: false } });
    expect((await index(1)).body).toMatchObject({ result: { ok: false } });
    expect(readEvents).not.toHaveBeenCalled();
    deny = false;
    expect((await index(1)).body).toMatchObject({ result: { ok: true, value: { totalTurns: 1, items: [{ prompt: 'Start here' }] } } });
    const window = await b.answer('p', 'w', 'teamwork/sessionWindow', { args: { request: { sessionId: 's', anchorSeq: 0, before: 0, after: 1 } } });
    expect(window.body).toMatchObject({ result: { ok: true, value: { firstSeq: 0, lastSeq: 1 } } });
    const phone = { address: { kind: 'session', sessionId: 's' }, beforeSeq: 1, maxMessages: 50 };
    expect((await b.answer('p', 'old', 'session/page', { args: { request: phone } })).status).toBe(200);
    expect(requests.at(-1)).toEqual(phone);
  });

  it('holds the allow-list', () => {
    expect([...ALLOWED_CALLS].sort()).toEqual([
      '$events/result', 'fileReferences/list', 'goals/clear', 'goals/edit', 'goals/get', 'goals/pause', 'goals/resume',
      'schedule/catalog', 'schedule/create', 'schedule/edit', 'schedule/history', 'schedule/run',
      'session/cancel', 'session/create', 'session/events', 'session/list', 'session/modelCatalog', 'session/page',
      'session/prompt', 'session/rename', 'session/search', 'session/state', 'session/updateQueue', 'sessionReferenceResolver/candidates', 'teamwork/catalogue', 'teamwork/changeDiff', 'teamwork/changes',
      'teamwork/commandCatalog', 'teamwork/configuration', 'teamwork/crossTeamTask', 'teamwork/executeCommand', 'teamwork/invokeSkill', 'teamwork/listFiles', 'teamwork/readAttachment', 'teamwork/readDocument', 'teamwork/readFile', 'teamwork/searchFiles', 'teamwork/selectModel', 'teamwork/selectPermission',
      'teamwork/selectSkillTeam', 'teamwork/sessionWindow', 'teamwork/skillContext', 'teamwork/skillStatus', 'teamwork/statFile', 'teamwork/turnIndex', 'teamwork/uploadCancel', 'teamwork/uploadChunk', 'teamwork/uploadFinish', 'teamwork/uploadStart', 'userQuestions/answer',
      'workspace/archiveSession', 'workspace/pinSession', 'workspace/unarchiveSession', 'workspace/unpinSession',
    ]);
    expect([...ALLOWED_STREAMS].sort()).toEqual(['$events', 'session/follow', 'session/searchStream', 'workspace/follow']);
  });

  it('admits every composer RPC locally, applies readiness only to execution and never forwards raw inputs', async () => {
    const events: unknown[] = [];
    const agent = { status:'idle', inbox: { nextTurn:[], nextStep:[] } };
    const session: PhoneSessionOps = {
      configuration: async()=>({}), fileRoot:async()=>'', selectModel:async()=>({}), selectPermission:async()=>({}), accepted:()=>false,
      check: async id => { events.push(id); },
      skillRequest: async (method, request) => { events.push([method,request]); return { done:true }; },
      commands: phoneCommands(() => ({
        list: () => [{ name:'plan', definitionId:'@deepseek-ai/dsh-plan-mode' }],
        execute: async (_,line) => { events.push(line); return { result:{ kind:'success', text:'private' } }; },
      }), () => agent),
    };
    const { b, asked } = bridge({session});
    const request = { sessionId:'s' };
    const catalog = await b.answer('p','one','teamwork/commandCatalog',{args:{request}});
    const { ticket } = (catalog.body as { result:{ value:{ ticket:string } } }).result.value;
    const execute = { ...request, ticket, name:'plan', rawInput:' secret' };
    for (const body of [{...execute,attachments:[]},{...execute,name:'permission'},{...execute,rawInput:'no separator'}]) {
      expect((await b.answer('p','bad','teamwork/executeCommand',{args:{request:body}})).body).toMatchObject({ result:{error:{code:'teamwork/invalid_request'}} });
    }
    const denied = bridge({session,denied:true});
    for (const method of ['teamwork/commandCatalog','teamwork/executeCommand','teamwork/invokeSkill','teamwork/skillContext','teamwork/skillStatus','teamwork/selectSkillTeam','teamwork/crossTeamTask']) {
      const data = method === 'teamwork/executeCommand' ? execute : request;
      expect((await denied.b.answer('p','deny',method,{args:{request:data}})).body).toMatchObject({result:{error:{code:'session/not-found'}}});
    }
    expect(events).toEqual([]);
    const task = { ...request, prompt:'secret' };
    expect((await b.answer('p','skill','teamwork/invokeSkill',{args:{request:task}})).body).toEqual({result:{ok:true,value:{done:true}}});
    for (const id of ['run','retry']) {
      expect((await b.answer('p',id,'teamwork/executeCommand',{args:{request:execute}})).body).toEqual({result:{ok:true,value:{name:'plan',kind:'success'}}});
    }
    expect(events).toEqual([['teamwork/invokeSkill',task],'s','/plan secret']);
    expect(asked.filter(q=>q.url.endsWith('/session/state'))).toHaveLength(4);
    expect(JSON.stringify(asked)).not.toContain('secret');
  });

  it('passes bounded native queue edits, withdrawals and steering but refuses attachments and unrelated actions', async () => {
    const own = bridge();
    for (const [id, action] of Object.entries({ edit: { kind: 'edit', content: [{ type: 'text', text: 'Follow up' }] }, remove: { kind: 'remove' }, file: { kind: 'edit', content: [{ type: 'file', receiptId: 'r' }] }, steer: { kind: 'steer' }, clear: { kind: 'clear' } })) {
      own.b.handle({ t: 'call', pairingId: 'p', id, method: 'session/updateQueue', body: { args: { request: { sessionId: 's', itemId: 'message', action } } } });
    }
    for (let i = 0; i < 8; i++) await tick();
    expect(own.asked.filter(call => call.url.endsWith('/api/session/updateQueue'))).toHaveLength(3);
    for (const id of ['file', 'clear']) expect(own.sent).toContainEqual(expect.objectContaining({ id, body: { result: { ok: false, error: { code: 'teamwork/invalid_request' } } } }));
  });

  it('never shortens editable inbox text to squeeze a transport frame', () => {
    const text = 'x'.repeat(10000);
    const inbox = { 'next-turn': [{ id: 'm', content: [{ type: 'text', text }] }], 'next-step': [] };
    const snapshot = { body: { value: { type: 'snapshot', projections: { values: { inbox } }, records: [] } } };
    expect(fitFrame(snapshot, 2000)).toBeUndefined();
    const event = { body: { value: { type: 'event', event: { type: 'agent/inbox/spliced', data: { target: 'next-turn', start: 0, inserted: inbox['next-turn'] } } } } };
    expect(fitFrame(event, 2000)).toBeUndefined();
  });

  it('passes native content searches on unchanged and refuses an invalid query', async () => {
    const own = bridge();
    own.b.handle({ t: 'call', pairingId: 'p', id: 'search', method: 'session/search', body: { args: { request: { query: 'release' } } } });
    own.b.handle({ t: 'call', pairingId: 'p', id: 'invalid', method: 'session/search', body: { args: { request: { query: '   ' } } } });
    for (let i = 0; i < 8; i++) await tick();
    const forwarded = own.asked.find(call => call.url.endsWith('/api/session/search'));
    expect(JSON.parse(String(forwarded?.init?.body))).toEqual({
      type: 'client-request', rpcId: 'search', method: 'session/search', payload: { args: { request: { query: 'release' } } },
    });
    expect(own.sent).toContainEqual(expect.objectContaining({ id: 'invalid', body: { result: { ok: false, error: { code: 'teamwork/invalid_request' } } } }));
  });

  it('passes automation tasks on unchanged', async () => {
    const request = { title: 'Deploy check', prompt: 'Check the deploy.', timing: { kind: 'cron', cron: { expression: '0 9 * * 1-5', time_zone: 'Asia/Shanghai' } }, target: { kind: 'new_once' } };
    const own = bridge();
    own.b.handle({ t: 'call', pairingId: 'p', id: 'create', method: 'schedule/create', body: { args: { request } } });
    for (let i = 0; i < 6; i++) await tick();
    const forwarded = own.asked.find(call => call.url.endsWith('/api/schedule/create'));
    expect(JSON.parse(String(forwarded?.init?.body))).toEqual({ type: 'client-request', rpcId: 'create', method: 'schedule/create', payload: { args: { request } } });
    expect(own.sent.at(-1)).toMatchObject({ id: 'create', status: 200, body: { result: { ok: true } } });
  });

  it('passes native goal reads and CAS mutations on unchanged', async () => {
    const own = bridge();
    const ref = { id: 'goal-1', revision: 3 };
    own.b.handle({ t: 'call', pairingId: 'p', id: 'read', method: 'goals/get', body: { args: { agentId: 's1' } } });
    own.b.handle({ t: 'call', pairingId: 'p', id: 'edit', method: 'goals/edit', body: { args: { agentId: 's1', ref, request: { objective: 'Ship and verify' } } } });
    for (let i = 0; i < 8; i++) await tick();
    const read = own.asked.find(call => call.url.endsWith('/api/goals/get'));
    const edit = own.asked.find(call => call.url.endsWith('/api/goals/edit'));
    expect(JSON.parse(String(read?.init?.body))).toEqual({ type: 'client-request', rpcId: 'read', method: 'goals/get', payload: { args: { agentId: 's1' } } });
    expect(JSON.parse(String(edit?.init?.body))).toEqual({ type: 'client-request', rpcId: 'edit', method: 'goals/edit', payload: { args: { agentId: 's1', ref, request: { objective: 'Ship and verify' } } } });
  });

  it('changes a model through the session-only handler, never the default-saving native endpoint', async () => {
    const selected: unknown[] = [];
    const session: PhoneSessionOps = { fileRoot: async () => process.cwd(), selectPermission: async () => ({}), accepted: () => false, configuration: async () => ({}), check: async () => {}, selectModel: async request => { selected.push(request); return { selected: request }; } };
    const { b, sent, asked } = bridge({ session });
    b.handle({ t: 'call', pairingId: 'p', id: 'c', method: 'teamwork/selectModel', body: { args: { request: { sessionId: 's1', provider: 'local', model: 'coder' } } } });
    for (let i=0;i<6;i++) await tick();
    expect(selected).toEqual([{ sessionId: 's1', provider: 'local', model: 'coder' }]);
    expect(asked.filter(call => call.url.includes('/api/')).map(call => call.url)).toEqual(['http://127.0.0.1:3080/api/session/state']);
    expect(sent.at(-1)).toMatchObject({ status: 200, body: { result: { ok: true } } });
    b.handle({ t: 'call', pairingId: 'p', id: 'raw', method: 'session/selectModel', body: {} });
    await tick();
    expect(sent.at(-1)).toMatchObject({ status: 403, body: { error: 'method_not_allowed' } });
  });

  it('switches a permission preset only by one plain preset name, after desktop admission', async () => {
    const picked: unknown[] = [];
    const session: PhoneSessionOps = { fileRoot: async () => process.cwd(), selectPermission: async (request) => { picked.push(request); return { current: request.preset }; }, accepted: () => false, configuration: async () => ({}), selectModel: async () => ({}), check: async () => {} };
    const { b, sent, asked } = bridge({ session });
    b.handle({ t: 'call', pairingId: 'p', id: 'ok', method: 'teamwork/selectPermission', body: { args: { request: { sessionId: 's1', preset: 'workspace-write' } } } });
    // Nothing more may ride on DSH's `/permission` command line.
    b.handle({ t: 'call', pairingId: 'p', id: 'line', method: 'teamwork/selectPermission', body: { args: { request: { sessionId: 's1', preset: 'read-only /teamwork logout' } } } });
    for (let i = 0; i < 8; i++) await tick();
    expect(picked).toEqual([{ sessionId: 's1', preset: 'workspace-write' }]);
    expect(asked.filter(call => call.url.includes('/api/')).map(call => call.url)).toEqual(['http://127.0.0.1:3080/api/session/state']);
    expect(sent).toContainEqual(expect.objectContaining({ id: 'ok', status: 200, body: { result: { ok: true, value: { current: 'workspace-write' } } } }));
    expect(sent).toContainEqual(expect.objectContaining({ id: 'line', body: { result: { ok: false, error: { code: 'teamwork/invalid_request' } } } }));
  });

  it('reads a session\'s files under its working directory, after desktop admission', async () => {
    const { mkdtemp, writeFile } = await import('node:fs/promises');
    const { join } = await import('node:path');
    const root = await mkdtemp(join((await import('node:os')).tmpdir(), 'bridge-files-'));
    await writeFile(join(root, 'notes.md'), 'hi');
    const session: PhoneSessionOps = { fileRoot: async () => root, selectPermission: async () => ({}), accepted: () => false, configuration: async () => ({}), selectModel: async () => ({}), check: async () => {} };
    const { b, sent } = bridge({ session });
    b.handle({ t: 'call', pairingId: 'p', id: 'list', method: 'teamwork/listFiles', body: { args: { request: { sessionId: 's1', path: '' } } } });
    b.handle({ t: 'call', pairingId: 'p', id: 'read', method: 'teamwork/readFile', body: { args: { request: { sessionId: 's1', path: 'notes.md' } } } });
    b.handle({ t: 'call', pairingId: 'p', id: 'out', method: 'teamwork/readFile', body: { args: { request: { sessionId: 's1', path: '/etc/hostname' } } } });
    for (let i = 0; i < 20; i++) await tick();
    expect(sent).toContainEqual(expect.objectContaining({ id: 'list', body: { result: { ok: true, value: { path: '', entries: [{ name: 'notes.md', kind: 'file', bytes: 2 }], truncated: false } } } }));
    expect(sent).toContainEqual(expect.objectContaining({ id: 'read', body: { result: { ok: true, value: expect.objectContaining({ path: 'notes.md', text: 'hi', bytes: 2, truncated: false }) } } }));
    expect(sent).toContainEqual(expect.objectContaining({ id: 'out', body: { result: { ok: false, error: { code: 'teamwork/outside_workspace' } } } }));
  });

  it('reads message attachments only after session admission', async () => {
    const attachment = { kind: 'file' as const, attachmentId: 'sha256:abc', name: 'notes.txt', bytes: 3 };
    const attachments: AttachmentStoreReader = {
      readImage: async (ref) => ({ ref, data: new Uint8Array([1, 2, 3]) }),
      readFileStream: async function* () { yield new Uint8Array([97, 98, 99]); },
    };
    const session: PhoneSessionOps = { fileRoot: async () => process.cwd(), selectPermission: async () => ({}), accepted: () => false, configuration: async () => ({}), selectModel: async () => ({}), check: async () => {} };
    const { kind, ...ref } = attachment;
    const { b, sent, asked } = bridge({ session, attachments, sessionEvents: id => id === 's1' ? [{type:'user/message', data:{source:{kind:'user'},content:[{type:kind, attachment:ref}]}}] : [] });
    const answer = await b.answer('p', 'a', 'teamwork/readAttachment', { args: { request: { sessionId: 's1', attachment, offset: 0 } } });
    expect(answer.body).toEqual({ result: { ok: true, value: { size: 3, offset: 0, data: 'YWJj' } } });
    expect(asked.filter(call => call.url.includes('/api/')).map(call => call.url)).toEqual(['http://127.0.0.1:3080/api/session/state']);
    expect(sent).toEqual([]);

    const denied = bridge({ session, attachments, denied: true });
    const refused = await denied.b.answer('p', 'a', 'teamwork/readAttachment', { args: { request: { sessionId: 'hidden', attachment, offset: 0 } } });
    expect(refused.body).toMatchObject({ result: { ok: false, error: { code: 'session/not-found' } } });
  });

  it('reads PDF ranges and converts Office through the Host while keeping the workspace boundary', async () => {
    const { mkdtemp, writeFile, symlink, rm } = await import('node:fs/promises');
    const { join } = await import('node:path');
    const dir = await mkdtemp(join((await import('node:os')).tmpdir(), 'pdf-preview-'));
    const root = join(dir, 'work');
    const { mkdir } = await import('node:fs/promises');
    await mkdir(root);
    try {
      const pdf = Buffer.alloc(128 * 1024 + 7, 33);
      await writeFile(join(root, 'report.pdf'), pdf);
      await writeFile(join(dir, 'outside.pdf'), 'outside');
      await symlink(join(dir, 'outside.pdf'), join(root, 'link.pdf'));
      await expect(readDocument(root, 'link.pdf', 0)).rejects.toMatchObject({ code: 'outside_workspace' });
      const head = await readDocument(root, 'report.pdf', 0);
      const tail = await readDocument(root, 'report.pdf', 128 * 1024, head.version);
      expect(Buffer.concat([Buffer.from(head.data, 'base64'), Buffer.from(tail.data, 'base64')])).toEqual(pdf);
      await writeFile(join(root, 'report.pdf'), 'changed');
      await expect(readDocument(root, 'report.pdf', 0, head.version)).rejects.toMatchObject({ code: 'invalid_request' });

      const office = { async convert(request: Parameters<import('../src/phone-files').PreviewOfficeKit['convert']>[0], signal: AbortSignal) {
        expect(request.extension).toBe('docx');
        const input = await request.source.read(signal, 32);
        expect(Buffer.from(input.bytes).toString()).toBe('office');
        return { pdf, generation: 'generation', cacheKey: 'converted' };
      } };
      await writeFile(join(root, 'report.docx'), 'office');
      await expect(readDocument(root, 'report.docx', 0)).rejects.toMatchObject({ code: 'preview_unavailable' });
      const rendered = await readDocument(root, 'report.docx', 0, undefined, office);
      expect(rendered).toMatchObject({ size: pdf.length, offset: 0, data: head.data });
      // The next range carries the first one's version; a changed source refuses it.
      expect(await readDocument(root, 'report.docx', 128 * 1024, rendered.version, office)).toMatchObject({ data: tail.data });
      await writeFile(join(root, 'report.docx'), 'office');
      await expect(readDocument(root, 'report.docx', 128 * 1024, rendered.version, office)).rejects.toMatchObject({ code: 'invalid_request' });

      await writeFile(join(root, 'empty.pdf'), '');
      await expect(readDocument(root, 'empty.pdf', 0)).rejects.toMatchObject({ code: 'document_empty' });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('lists a team\u2019s items as this computer has them, and installs or removes none', async () => {
    // A paired browser reads the catalogue; changing it stays in the panel (ADR 0103).
    const base: PhoneSessionOps = { fileRoot: async () => process.cwd(), selectPermission: async () => ({}), accepted: () => false, configuration: async () => ({}), selectModel: async () => ({}), check: async () => {} };
    const { b, sent } = bridge({ session: { ...base, catalogue: async teamId => [{ id: `${teamId}-item` } as never] } });
    const call = (id: string, method: string, request: unknown) => b.handle({ t: 'call', pairingId: 'p', id, method, body: { args: { request } } });
    call('list', 'teamwork/catalogue', { teamId: 't' });
    call('install', 'teamwork/install', { teamId: 't', configId: 'c', keep: { mode: 'latest' } });
    call('remove', 'teamwork/uninstall', { teamId: 't', configId: 'c' });
    for (let i = 0; i < 8; i++) await tick();
    expect(sent.find(f => f.id === 'list').body).toEqual({ result: { ok: true, value: [{ id: 't-item' }] } });
    for (const id of ['install', 'remove']) expect(sent.find(f => f.id === id).body).not.toMatchObject({ result: { ok: true } });
    const old = bridge({ session: base });
    old.b.handle({ t: 'call', pairingId: 'p', id: 'list', method: 'teamwork/catalogue', body: { args: { request: { teamId: 't' } } } });
    for (let i = 0; i < 8; i++) await tick();
    expect(old.sent.find(f => f.id === 'list').status).toBe(503);
  });

  it('checks desktop admission before invoking session configuration operations', async () => {
    let called=false;
    const session: PhoneSessionOps = { fileRoot: async () => process.cwd(), selectPermission: async () => ({}), accepted: () => false, configuration: async () => { called=true; return {}; }, selectModel: async () => { called=true; return {}; }, check: async () => { called=true; } };
    const { b, sent } = bridge({ session, denied: true });
    b.handle({ t: 'call', pairingId: 'p', id: 'c', method: 'teamwork/configuration', body: { args: { request: { sessionId: 'hidden' } } } });
    for (let i=0;i<6;i++) await tick();
    expect(called).toBe(false);
    expect(sent.at(-1)).toMatchObject({ body: { result: { ok: false, error: { code: 'session/not-found' } } } });
  });

  it('confirms an already accepted request even after its image or file receipts are retired', async () => {
    let checked = false;
    const session: PhoneSessionOps = { fileRoot: async () => process.cwd(), selectPermission: async () => ({}), accepted: (_id, requestId) => requestId === 'already-accepted', configuration: async () => ({}), selectModel: async () => ({}), check: async () => { checked = true; throw new PhoneSessionError('busy'); } };
    const { b, sent, asked } = bridge({ session });
    b.handle({ t: 'call', pairingId: 'p', id: 'retry', method: 'session/prompt', body: { args: { request: { sessionId: 's1', requestId: 'already-accepted', content: [{ type: 'file', receiptId: 'retired' }] } } } });
    for (let i = 0; i < 6; i++) await tick();
    expect(checked).toBe(false);
    expect(asked.some(call => call.url.endsWith('/session/prompt'))).toBe(false);
    expect(sent.at(-1)).toMatchObject({ status: 200, body: { result: { ok: true } } });
  });

  it('coalesces a still-in-flight prompt retry before native admission can race', async () => {
    let release!: () => void;
    const waitPrompt = new Promise<void>(resolve => { release = resolve; });
    const session: PhoneSessionOps = { fileRoot: async () => process.cwd(), selectPermission: async () => ({}), accepted: () => false, configuration: async () => ({}), selectModel: async () => ({}), check: async () => {} };
    const { b, sent, asked } = bridge({ session, waitPrompt });
    const body = { args: { request: { sessionId: 's1', requestId: 'one-task', content: [{ type: 'text', text: 'one task' }] } } };
    b.handle({ t: 'call', pairingId: 'p', id: 'first', method: 'session/prompt', body });
    b.handle({ t: 'call', pairingId: 'p', id: 'retry', method: 'session/prompt', body });
    for (let i = 0; i < 6; i++) await tick();
    expect(asked.filter(call => call.url.endsWith('/session/prompt'))).toHaveLength(1);
    release(); for (let i = 0; i < 6; i++) await tick();
    expect(sent.filter(frame => ['first', 'retry'].includes(frame.id))).toHaveLength(2);
  });

  it('stores attachments while an agent is busy but keeps readiness checks on Send', async () => {
    let checked = false;
    const session: PhoneSessionOps = { fileRoot: async () => process.cwd(), selectPermission: async () => ({}), accepted: () => false, configuration: async () => ({}), selectModel: async () => ({}), check: async () => { checked = true; throw new PhoneSessionError('busy'); } };
    const { b, sent, asked } = bridge({ session, upload: true });
    const call = async (id: string, method: string, request: unknown) => {
      b.handle({ t: 'call', pairingId: 'p', id, method, body: { args: { request } } });
      for (let i = 0; i < 100 && !sent.some(frame => frame.id === id); i++) await tick();
      return sent.find(frame => frame.id === id).body.result;
    };
    const started = await call('start', 'teamwork/uploadStart', { sessionId: 's1', name: 'file.txt', bytes: 3 });
    expect(started.ok).toBe(true); expect(checked).toBe(false);
    await call('chunk', 'teamwork/uploadChunk', { sessionId: 's1', uploadId: started.value.uploadId, offset: 0, data: 'YWJj' });
    expect((await call('finish', 'teamwork/uploadFinish', { sessionId: 's1', uploadId: started.value.uploadId })).value.receiptId).toBe('receipt');
    expect(checked).toBe(false);
    expect((await call('send', 'session/prompt', { sessionId: 's1', requestId: 'new', content: [{ type: 'file', receiptId: 'receipt' }] })).error.code).toBe('teamwork/busy');
    expect(checked).toBe(true);
    expect(asked.some(call => call.url.endsWith('/session/prompt'))).toBe(false);
    b.dropAll();
  });

  it('blocks image receipts for a text-only session and resolves them after a model switch', async () => {
    let vision = false;
    const session: PhoneSessionOps = {
      fileRoot: async () => process.cwd(), selectPermission: async () => ({}), accepted: () => false,
      configuration: async () => ({}), selectModel: async () => ({}), check: async () => {},
      checkImages: async () => { if (!vision) throw new PhoneSessionError('image_model_unsupported'); },
    };
    const { b, asked } = bridge({ session });
    const call = (id: string, method: string, request: unknown) => b.answer('p', id, method, { args: { request } });
    const start = await call('start', 'teamwork/uploadStart', { sessionId: 's1', name: 'picture.png', bytes: 3 });
    const uploadId = (start.body as any).result.value.uploadId;
    await call('chunk', 'teamwork/uploadChunk', { sessionId: 's1', uploadId, offset: 0, data: 'YWJj' });
    const finished = await call('finish', 'teamwork/uploadFinish', { sessionId: 's1', uploadId });
    const receiptId = (finished.body as any).result.value.receiptId;
    const prompt = { sessionId: 's1', requestId: 'send', content: [{ type: 'file', receiptId }] };
    expect((await call('blocked', 'session/prompt', prompt)).body).toMatchObject({
      result: { ok: false, error: { code: 'teamwork/image_model_unsupported' } },
    });
    expect(asked.some(call => call.url.endsWith('/session/prompt'))).toBe(false);
    vision = true;
    expect((await call('allowed', 'session/prompt', prompt)).body).toMatchObject({ result: { ok: true } });
    const forwarded = asked.find(call => call.url.endsWith('/session/prompt'));
    expect(JSON.parse(String(forwarded?.init?.body)).payload.args.request.content).toEqual([
      { type: 'image', mediaType: 'image/png', data: 'YWJj', name: 'picture.png' },
    ]);
    b.dropAll();
  });

  it('keeps a pairing on ordinary operation exceptions and refreshes it only after a transport failure',async()=>{
    let offline=false;
    const session:PhoneSessionOps={fileRoot:async()=>'',selectPermission:async()=>({}),accepted:()=>false,configuration:async()=>({}),selectModel:async()=>({}),check:async()=>{throw new Error('internal data must stay local');}};
    const {b,asked}=bridge({session,failRequest:()=>offline});
    const send=()=>b.answer('paired','test','session/prompt',{args:{request:{sessionId:'one'}}});
    const reads=()=>asked.filter(item=>item.url.includes('/connect?')).length;
    expect(await send()).toEqual({status:200,body:{result:{ok:false,error:{code:'teamwork/unavailable'}}}});
    expect((await send()).status).toBe(200);expect(reads()).toBe(1);
    offline=true;expect(await send()).toEqual({status:502,body:{error:'dsh_unreachable'}});
    offline=false;expect((await send()).status).toBe(200);expect(reads()).toBe(2);
    expect(asked.some(item=>item.url.endsWith('/session/prompt'))).toBe(false);
  });

  it('returns a preflight refusal without submitting the prompt', async () => {
    const session: PhoneSessionOps = { fileRoot: async () => process.cwd(), selectPermission: async () => ({}), accepted: () => false, configuration: async () => ({}), selectModel: async () => ({}), check: async () => { throw new PhoneSessionError('missing_tools'); } };
    const { b, sent, asked } = bridge({ session });
    b.handle({ t: 'call', pairingId: 'p', id: 'c', method: 'session/prompt', body: { args: { request: { sessionId: 's1' } } } });
    for (let i=0;i<6;i++) await tick();
    expect(asked.some(call => call.url.endsWith('/session/prompt'))).toBe(false);
    expect(sent.at(-1)).toMatchObject({ body: { result: { ok: false, error: { code: 'teamwork/missing_tools' } } } });
  });

  it('refuses a method off the list without touching DSH', async () => {
    const { b, sent, asked } = bridge();
    b.handle({ t: 'call', pairingId: 'p', id: '1', method: 'settings/update', body: { args: {} } });
    b.handle({ t: 'call', pairingId: 'p', id: '2', method: 'session/list/../../settings/update', body: {} });
    await tick();
    expect(asked).toEqual([]);
    expect(sent).toEqual([
      { t: 'result', pairingId: 'p', id: '1', status: 403, body: { error: 'method_not_allowed' } },
      { t: 'result', pairingId: 'p', id: '2', status: 403, body: { error: 'method_not_allowed' } },
    ]);
  });

  it('replays an allowed call as the method it checked, under an answering identity of that pairing', async () => {
    const { b, sent, asked } = bridge();
    b.handle({ t: 'call', pairingId: 'p', id: 'c1', method: 'session/list', body: { args: { request: {} } } });
    await tick(); await tick();
    b.handle({ t: 'call', pairingId: 'p', id: 'c2', method: 'session/state', body: { args: {} } });
    b.handle({ t: 'call', pairingId: 'q', id: 'c3', method: 'session/state', body: { args: {} } });
    for (let i = 0; i < 5; i++) await tick();

    const connects = asked.filter(a => a.url.includes('/connect?'));
    expect(connects.map(a => a.url)).toEqual(Array(2).fill('http://127.0.0.1:3080/connect?token=launch-token&interactions=answer'));
    const calls = asked.filter(a => a.url.includes('/api/'));
    expect(calls[0]!.url).toBe('http://127.0.0.1:3080/api/session/list');
    expect(JSON.parse(String(calls[0]!.init!.body))).toEqual({ type: 'client-request', rpcId: 'c1', method: 'session/list', payload: { args: { request: {} } } });
    // One identity per pairing, minted once and reused.
    const cookies = calls.map(c => (c.init!.headers as Record<string, string>).cookie);
    expect(cookies).toEqual(['dsh=peer-1', 'dsh=peer-1', 'dsh=peer-2']);
    expect(sent).toContainEqual({ t: 'result', pairingId: 'p', id: 'c1', status: 200, body: { type: 'client-response', result: { ok: true, value: 'v' } } });
  });

  it('passes a rename, pin or archive on with exactly its fields, and nothing else of the kind', async () => {
    const { b, sent, asked } = bridge();
    b.handle({ t: 'call', pairingId: 'p', id: 'ok', method: 'session/rename', body: { args: { request: { sessionId: 's1', title: 'Release notes' } } } });
    b.handle({ t: 'call', pairingId: 'p', id: 'pin', method: 'workspace/pinSession', body: { args: { request: { sessionId: 's1' } } } });
    // Archiving never stops a running session's work from a phone, and a title is never empty.
    b.handle({ t: 'call', pairingId: 'p', id: 'stop', method: 'workspace/archiveSession', body: { args: { request: { sessionId: 's1', stopActivity: true } } } });
    b.handle({ t: 'call', pairingId: 'p', id: 'empty', method: 'session/rename', body: { args: { request: { sessionId: 's1', title: '' } } } });
    b.handle({ t: 'call', pairingId: 'p', id: 'other', method: 'workspace/delete', body: { args: { request: { workspaceId: 'w' } } } });
    for (let i = 0; i < 6; i++) await tick();
    expect(asked.filter(a => a.url.includes('/api/')).map(a => a.url)).toEqual(['http://127.0.0.1:3080/api/session/rename', 'http://127.0.0.1:3080/api/workspace/pinSession']);
    expect(sent).toContainEqual({ t: 'result', pairingId: 'p', id: 'stop', status: 200, body: { result: { ok: false, error: { code: 'teamwork/invalid_request' } } } });
    expect(sent).toContainEqual({ t: 'result', pairingId: 'p', id: 'empty', status: 200, body: { result: { ok: false, error: { code: 'teamwork/invalid_request' } } } });
    expect(sent).toContainEqual({ t: 'result', pairingId: 'p', id: 'other', status: 403, body: { error: 'method_not_allowed' } });
  });

  it('marks each listed session with its place in the pin and archive sets and the workspace that lists it', async () => {
    const sent: any[] = [];
    const items = [{ sessionId: 'a', title: 'A' }, { sessionId: 'b' }, { sessionId: 'c' }, { sessionId: 'd' }];
    const workspaces = [{ id: 'w1', title: 'alpha', path: '/repo', sessionIds: ['c', 'b'] }, { id: 'w2', title: 'beta', path: '/repo/sub/pkg', sessionIds: ['d', 'b'] }];
    const request = (async (url: string) => url.includes('/connect?')
      ? new Response(null, { status: 302, headers: { 'set-cookie': 'dsh=peer; Path=/' } })
      : new Response(JSON.stringify({ type: 'client-response', result: { ok: true, value: { items } } }))) as typeof fetch;
    const b = new Bridge({ launchUrl: () => 'http://127.0.0.1:3080/?token=t', send: (frame) => sent.push(frame), request, marks: () => ({ pinned: ['b'], archived: ['c'], workspaces }) });
    b.handle({ t: 'call', pairingId: 'p', id: 'l', method: 'session/list', body: { args: { _request: {} } } });
    for (let i = 0; i < 4; i++) await tick();
    expect(sent[0].body.result.value.items).toEqual([
      { sessionId: 'a', title: 'A', teamwork: { pinned: false, archived: false, workspace: null } },
      { sessionId: 'b', teamwork: { pinned: true, archived: false, workspace: { id: 'w1', title: 'alpha', index: 0, position: 1 } } },
      { sessionId: 'c', teamwork: { pinned: false, archived: true, workspace: { id: 'w1', title: 'alpha', index: 0, position: 0 } } },
      { sessionId: 'd', teamwork: { pinned: false, archived: false, workspace: { id: 'w2', title: 'beta', index: 1, position: 0, ancestors: [{ id: 'w1', title: 'alpha', index: 0 }] } } },
    ]);
  });

  it('finds a Windows workspace under its parent whatever the separator and case', async () => {
    const sent: any[] = [];
    const items = [{ sessionId: 'a' }];
    const workspaces = [{ id: 'w1', title: 'repo', path: 'C:\\Code\\Repo\\', sessionIds: [] }, { id: 'w2', title: 'pkg', path: 'c:/code/repo/pkg', sessionIds: ['a'] }];
    const request = (async (url: string) => url.includes('/connect?')
      ? new Response(null, { status: 302, headers: { 'set-cookie': 'dsh=peer; Path=/' } })
      : new Response(JSON.stringify({ type: 'client-response', result: { ok: true, value: { items } } }))) as typeof fetch;
    const b = new Bridge({ launchUrl: () => 'http://127.0.0.1:3080/?token=t', send: (frame) => sent.push(frame), request, marks: () => ({ pinned: [], archived: [], workspaces }) });
    b.handle({ t: 'call', pairingId: 'p', id: 'l', method: 'session/list', body: { args: { _request: {} } } });
    for (let i = 0; i < 4; i++) await tick();
    expect(sent[0].body.result.value.items[0].teamwork.workspace.ancestors).toEqual([{ id: 'w1', title: 'repo', index: 0 }]);
  });

  it('starts a session in a folder that is a workspace as that workspace, so DSH lists it there', async () => {
    const { b, asked } = bridge({ workspaceAt: path => path === '/work/alpha' ? 'ws-alpha' : undefined });
    b.handle({ t: 'call', pairingId: 'p', id: 'c1', method: 'session/create', body: { args: { request: { cwd: '/work/alpha', agentPreset: 'team:t:p' } } } });
    b.handle({ t: 'call', pairingId: 'p', id: 'c2', method: 'session/create', body: { args: { request: { cwd: '/home/me/Desktop' } } } });
    for (let i = 0; i < 5; i++) await tick();
    const payloads = asked.filter(a => a.url.endsWith('/api/session/create')).map(a => JSON.parse(String(a.init!.body)).payload);
    expect(payloads).toEqual([
      { args: { request: { agentPreset: 'team:t:p', workspaceId: 'ws-alpha' } } },
      { args: { request: { cwd: '/home/me/Desktop' } } },
    ]);
  });

  it('mints a new identity once when DSH no longer knows the old one', async () => {
    const { b, sent, asked } = bridge({ expire: true });
    b.handle({ t: 'call', pairingId: 'p', id: 'c', method: 'session/list', body: {} });
    for (let i = 0; i < 6; i++) await tick();
    expect(asked.filter(a => a.url.includes('/connect?'))).toHaveLength(2);
    expect(sent).toEqual([expect.objectContaining({ id: 'c', status: 200 })]);
  });

  it('answers 503 where DSH serves no web', async () => {
    const { b, sent } = bridge({ web: false });
    b.handle({ t: 'call', pairingId: 'p', id: 'c', method: 'session/list', body: {} });
    await tick();
    expect(sent).toEqual([{ t: 'result', pairingId: 'p', id: 'c', status: 503, body: { error: 'no_web_server' } }]);
  });

  it('opens only allowed streams, and passes on frames only for streams the pairing opened', async () => {
    const { b, sent } = bridge();
    b.handle({ t: 'mux', pairingId: 'p', body: { type: 'open', streamId: 'x', endpoint: 'terminal/attach', payload: {} } });
    expect(sent).toEqual([{ t: 'mux', pairingId: 'p', body: { type: 'error', streamId: 'x', error: { code: 'stream_not_allowed', message: 'stream_not_allowed', details: {} } } }]);
    b.handle({ t: 'mux', pairingId: 'p', body: { type: 'item', streamId: 'x', value: 1 } });
    b.handle({ t: 'mux', pairingId: 'p', body: { type: 'cancel', streamId: 'someone-elses' } });
    await tick();
    expect(FakeSocket.made).toHaveLength(0);

    b.handle({ t: 'mux', pairingId: 'p', body: { type: 'open', streamId: 'e', endpoint: '$events', payload: { args: {} } } });
    for (let i = 0; i < 4; i++) await tick();
    const mux = FakeSocket.made[0]!;
    expect(mux.url).toBe('ws://127.0.0.1:3080/api/remote.mux');
    expect(mux.init.headers.cookie).toBe('dsh=peer-1');
    mux.emit('open');
    expect(mux.sent).toEqual([{ type: 'open', streamId: 'e', endpoint: '$events', payload: { args: {} } }]);

    // Another pairing's stream id reaches nothing through this pairing's mux.
    b.handle({ t: 'mux', pairingId: 'q', body: { type: 'cancel', streamId: 'e' } });
    expect(mux.sent).toHaveLength(1);

    mux.emit('message', { data: JSON.stringify({ type: 'item', streamId: 'e', value: { type: 'ready' } }) });
    expect(sent.at(-1)).toEqual({ t: 'mux', pairingId: 'p', body: { type: 'item', streamId: 'e', value: { type: 'ready' } } });
    // Once DSH ends a stream, the phone can no longer send on it.
    mux.emit('message', { data: JSON.stringify({ type: 'end', streamId: 'e' }) });
    b.handle({ t: 'mux', pairingId: 'p', body: { type: 'item', streamId: 'e', value: 2 } });
    expect(mux.sent).toHaveLength(1);
  });

  it('closes a pairing’s mux when its phone leaves, and ends its streams if DSH closes it', async () => {
    const { b, sent } = bridge();
    b.handle({ t: 'mux', pairingId: 'p', body: { type: 'open', streamId: 'f', endpoint: 'session/follow', payload: {} } });
    for (let i = 0; i < 4; i++) await tick();
    FakeSocket.made[0]!.emit('open');
    FakeSocket.made[0]!.close();
    expect(sent.at(-1)).toEqual({ t: 'mux', pairingId: 'p', body: { type: 'error', streamId: 'f', error: { code: 'dsh_closed', message: 'dsh_closed', details: {} } } });

    b.handle({ t: 'mux', pairingId: 'p', body: { type: 'open', streamId: 'g', endpoint: 'session/follow', payload: {} } });
    for (let i = 0; i < 4; i++) await tick();
    const second = FakeSocket.made[1]!;
    b.handle({ t: 'detach', pairingId: 'p' });
    expect(second.closed).toBe(true);
  });

  describe('keeps every frame within the encrypted channel’s message limit', () => {
    const bytes = (frame: unknown) => new TextEncoder().encode(JSON.stringify(frame)).length;
    const big = (n: number) => 'x'.repeat(n);
    async function follow() {
      const { b, sent } = bridge();
      b.handle({ t: 'mux', pairingId: 'p', body: { type: 'open', streamId: 'f', endpoint: 'session/follow', payload: {} } });
      for (let i = 0; i < 4; i++) await tick();
      const mux = FakeSocket.made[0]!;
      mux.emit('open');
      return { b, sent, mux };
    }
    const userMessage = (seq: number, text: string) => ({ seq, event: { type: 'user/message', seq, data: { source: { kind: 'user' }, content: [{ type: 'text', text }] } } });
    const toolResult = (seq: number, output: string) => ({ seq, event: { type: 'tool/result', seq, data: { message: { toolCallId: `call-${seq}`, content: [{ type: 'text', text: output }] } } } });

    it('shortens a snapshot of large tool output, keeping what the phone draws', async () => {
      const { sent, mux } = await follow();
      const records = Array.from({ length: 10 }, (_, i) => i % 2 ? toolResult(i, big(300_000)) : userMessage(i, `question ${i}`));
      mux.emit('message', { data: JSON.stringify({ type: 'item', streamId: 'f', value: { type: 'snapshot', cursor: 9, hasMore: false, records } }) });
      const frame = sent.at(-1);
      expect(bytes(frame)).toBeLessThanOrEqual(SNAPSHOT_BYTES);
      expect(frame.body.value.type).toBe('snapshot');
      expect(frame.body.value.records.map((r: { seq: number }) => r.seq)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
      expect(frame.body.value.records[8].event.data.content[0].text).toBe('question 8');
    });

    it('keeps a snapshot’s newest records when shortening is not enough, and says there is more', async () => {
      const { sent, mux } = await follow();
      const records = Array.from({ length: 3000 }, (_, i) => userMessage(i, `question ${i} ${big(900)}`));
      mux.emit('message', { data: JSON.stringify({ type: 'item', streamId: 'f', value: { type: 'snapshot', cursor: 2999, hasMore: false, records } }) });
      const frame = sent.at(-1);
      expect(bytes(frame)).toBeLessThanOrEqual(SNAPSHOT_BYTES);
      const kept = frame.body.value.records as Array<{ seq: number }>;
      expect(kept.at(-1)!.seq).toBe(2999);
      expect(kept[0]!.seq).toBeGreaterThan(0);
      expect(frame.body.value.hasMore).toBe(true);
    });

    it('bounds a frame\'s JSON from above without building it, and gives up past the limit', () => {
      const samples: unknown[] = [
        { t: 'mux', pairingId: 'p', body: { type: 'item', streamId: 's', value: { delta: 'hello "world"\n\u0001\\', seq: 12345678901234, done: false, gone: null } } },
        ['汉字', '😀', 1.5e-300, -0, true, [], {}],
        { text: '\u0000'.repeat(100), nested: [{ a: [{ b: 'é'.repeat(50) }] }] },
      ];
      for (const sample of samples) expect(sizeBound(sample, 1e9)).toBeGreaterThanOrEqual(bytes(sample));
      expect(sizeBound({ text: big(1000) }, 100)).toBe(Infinity);
      // Not plain data: its JSON is not its entries, so the bound gives way to the exact size.
      expect(sizeBound({ at: new Date(0) }, 1e9)).toBe(Infinity);
      expect(sizeBound({ bytes: Buffer.from('abc') }, 1e9)).toBe(Infinity);
      expect(sizeBound({ custom: { toJSON: () => 'x'.repeat(100) } }, 1e9)).toBe(Infinity);
    });

    it('keeps a snapshot\'s newest replies whole, dropping older records to fit its budget', async () => {
      const { sent, mux } = await follow();
      const reply = (seq: number) => ({ seq, event: { type: 'assistant/message', seq, data: { message: { content: [{ type: 'text', text: `answer ${seq} ${big(15_000)}` }] } } } });
      const records = Array.from({ length: 20 }, (_, i) => reply(i));
      mux.emit('message', { data: JSON.stringify({ type: 'item', streamId: 'f', value: { type: 'snapshot', cursor: 19, hasMore: false, records } }) });
      const frame = sent.at(-1);
      expect(bytes(frame)).toBeLessThanOrEqual(SNAPSHOT_BYTES);
      const kept = frame.body.value.records as typeof records;
      expect(kept.at(-1)!.seq).toBe(19);
      expect(kept.length).toBeLessThan(20);
      expect(kept).toEqual(records.slice(20 - kept.length));
      expect(frame.body.value.hasMore).toBe(true);
    });

    it('keeps the current todo projection whole while fitting a snapshot and passes live writes through', async () => {
      const { sent, mux } = await follow();
      const todos = [{ content: big(100_000), status: 'in_progress' }, { content: 'Submit the release', status: 'pending' }];
      const records = [userMessage(0, big(200_000))];
      mux.emit('message', { data: JSON.stringify({ type: 'item', streamId: 'f', value: { type: 'snapshot', cursor: 0, hasMore: false, records, projections: { asOfSeq: 0, values: { todos } } } }) });
      expect(bytes(sent.at(-1))).toBeLessThanOrEqual(SNAPSHOT_BYTES);
      expect(sent.at(-1).body.value.projections.values.todos).toEqual(todos);

      const update = { type: 'todo/write', seq: 1, data: { todos: [{ content: 'Verify the build', status: 'completed' }] } };
      mux.emit('message', { data: JSON.stringify({ type: 'item', streamId: 'f', value: { type: 'event', event: update } }) });
      expect(sent.at(-1).body.value).toEqual({ type: 'event', event: update });
    });

    it('sends a snapshot within its budget untouched', async () => {
      const { sent, mux } = await follow();
      const records = Array.from({ length: 20 }, (_, i) => userMessage(i, `question ${i} ${big(5_000)}`));
      mux.emit('message', { data: JSON.stringify({ type: 'item', streamId: 'f', value: { type: 'snapshot', cursor: 19, hasMore: false, records } }) });
      expect(sent.at(-1).body.value).toEqual({ type: 'snapshot', cursor: 19, hasMore: false, records });
    });

    it('shortens a live event and a call’s result', async () => {
      const { b, sent, mux } = await follow();
      mux.emit('message', { data: JSON.stringify({ type: 'item', streamId: 'f', value: { type: 'event', event: toolResult(5, big(2_000_000)).event } }) });
      expect(bytes(sent.at(-1))).toBeLessThanOrEqual(MAX_MESSAGE);
      expect(sent.at(-1).body.value.event.data.message.toolCallId).toBe('call-5');

      const request = (async () => new Response(JSON.stringify({ result: { ok: true, value: { records: [toolResult(1, big(3_000_000))], hasMore: false } } }))) as typeof fetch;
      const paged = new Bridge({ launchUrl: () => 'http://127.0.0.1:3080/?token=t', send: frame => sent.push(frame), request: (async (url: string, init?: RequestInit) => url.includes('/connect?') ? new Response(null, { status: 302, headers: { 'set-cookie': 'dsh=a' } }) : request(url, init)) as typeof fetch });
      paged.handle({ t: 'call', pairingId: 'p', id: 'page', method: 'session/page', body: { args: { request: {} } } });
      for (let i = 0; i < 6; i++) await tick();
      const result = sent.at(-1);
      expect(result).toMatchObject({ t: 'result', id: 'page', status: 200, body: { result: { ok: true } } });
      expect(bytes(result)).toBeLessThanOrEqual(MAX_MESSAGE);
      void b;
    });

    it('keeps a page’s newest records when shortening is not enough', async () => {
      const sent: any[] = [];
      const records = Array.from({ length: 3000 }, (_, i) => userMessage(i, `question ${i} ${big(900)}`));
      const request = (async (url: string) => url.includes('/connect?')
        ? new Response(null, { status: 302, headers: { 'set-cookie': 'dsh=a' } })
        : new Response(JSON.stringify({ result: { ok: true, value: { records, hasMore: false, cursor: 2999 } } }))) as typeof fetch;
      const paged = new Bridge({ launchUrl: () => 'http://127.0.0.1:3080/?token=t', send: frame => sent.push(frame), request });
      paged.handle({ t: 'call', pairingId: 'p', id: 'page', method: 'session/page', body: { args: { request: {} } } });
      for (let i = 0; i < 6; i++) await tick();
      const result = sent.at(-1);
      expect(bytes(result)).toBeLessThanOrEqual(MAX_MESSAGE);
      expect(result.body.result.value.hasMore).toBe(true);
      expect(result.body.result.value.records.at(-1).seq).toBe(2999);
    });
  });

  it('answers a cloud computer\'s server on DSH\'s own route, through the same allow-list', async () => {
    const selected: unknown[] = [];
    const session: PhoneSessionOps = { fileRoot: async () => process.cwd(), selectPermission: async () => ({}), accepted: () => false, configuration: async () => ({}), check: async () => {}, selectModel: async request => { selected.push(request); return { selected: request }; } };
    const { b, sent } = bridge({ session });
    const route = bridgeRoute(b);
    expect(route).toMatchObject({ path: '/api/teamwork/bridge', methods: ['POST'] });
    const post = async (body: unknown) => (await route.fetch(new Request('http://dsh/api/teamwork/bridge', { method: 'POST', body: JSON.stringify(body) }))).json();
    expect(await post({ id: 'c1', method: 'teamwork/selectModel', body: { args: { request: { sessionId: 's1', provider: 'local', model: 'coder' } } } }))
      .toMatchObject({ status: 200, body: { result: { ok: true } } });
    expect(selected).toEqual([{ sessionId: 's1', provider: 'local', model: 'coder' }]);
    expect(await post({ id: 'c2', method: 'session/selectModel', body: {} })).toEqual({ status: 403, body: { error: 'method_not_allowed' } });
    expect(await post({ id: 'c3', method: 'session/list', body: { args: { _request: {} } } })).toMatchObject({ status: 200, body: { result: { ok: true, value: 'v' } } });
    expect(await post({ method: 'session/list' })).toEqual({ status: 400, body: { error: 'invalid_request' } });
    // Nothing goes out to a relay: the server reads the answer.
    expect(sent).toEqual([]);
  });
});
