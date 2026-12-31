import { test, expect } from 'vitest';
import { mkdtemp, mkdir, readFile, writeFile, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { applyEdits, approvalText, artifactFiles, artifactNeedsApproval, artifactTeam, doneText, listText, registerArtifactTool, writeArtifact, LIMITS } from '../src/artifact-tool.js';
import { artifactUrl } from '../src/console-links.js';
import type { Snapshot } from '../src/client.js';

const team = (teamId: string) => ({ teamId, teamName: teamId.toUpperCase(), role: 'member' as const, configs: [] });

test('an artifact goes only to the team bound to this session', () => {
  const two: Snapshot = { teams: [team('a'), team('b')] };
  expect(artifactTeam(two, 'b', undefined)).toBe('b');
  expect(() => artifactTeam({ teams: [team('a')] }, undefined, undefined)).toThrow(/works for no team/);
  expect(() => artifactTeam(two, undefined, 'a')).toThrow(/works for no team/);
  expect(() => artifactTeam(two, 'gone', undefined)).toThrow(/works for no team/);
  expect(() => artifactTeam(two, 'a', 'b')).toThrow(/works for team A and cannot access B/);
  expect(() => artifactTeam({ teams: [] }, undefined, undefined)).toThrow(/works for no team/);
});

test('an artifact folder is read whole, inside the workspace, and refused before upload when it breaks a rule', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'artifact-tool-'));
  const outside = await mkdtemp(join(tmpdir(), 'artifact-outside-'));
  try {
    await mkdir(join(cwd, 'report', 'img'), { recursive: true });
    await writeFile(join(cwd, 'report', 'index.html'), '<h1>Q4</h1>');
    await writeFile(join(cwd, 'report', 'img', 'chart.svg'), '<svg/>');
    const files = await artifactFiles(cwd, 'html', undefined, 'report');
    expect(files.map((f) => f.path)).toEqual(['img/chart.svg', 'index.html']);

    expect((await artifactFiles(cwd, 'svg', '<svg/>', undefined))).toEqual([{ path: 'index.svg', bytes: new TextEncoder().encode('<svg/>') }]);
    await expect(artifactFiles(cwd, 'html', undefined, outside)).rejects.toThrow(/inside this session's workspace/);
    await expect(artifactFiles(cwd, 'html', undefined, '../')).rejects.toThrow(/inside this session's workspace/);
    await expect(artifactFiles(cwd, 'svg', undefined, 'report')).rejects.toThrow(/needs index.svg/);

    await writeFile(join(cwd, 'report', '.env'), 'SECRET=1');
    await expect(artifactFiles(cwd, 'html', undefined, 'report')).rejects.toThrow(/Hidden files are not published: .env/);
    await rm(join(cwd, 'report', '.env'));

    await writeFile(join(outside, 'secret.txt'), 'x');
    await symlink(join(outside, 'secret.txt'), join(cwd, 'report', 'leak.txt'));
    await expect(artifactFiles(cwd, 'html', undefined, 'report')).rejects.toThrow(/Links are not published: leak.txt/);
    await rm(join(cwd, 'report', 'leak.txt'));

    await writeFile(join(cwd, 'report', 'big.png'), Buffer.alloc(LIMITS.fileBytes + 1));
    await expect(artifactFiles(cwd, 'html', undefined, 'report')).rejects.toThrow(/at most 32 MiB: big.png/);
  } finally {
    await rm(cwd, { recursive: true, force: true });
    await rm(outside, { recursive: true, force: true });
  }
});

test('an opened artifact is written into a new or empty folder of the workspace, and nowhere else', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'artifact-open-'));
  const outside = await mkdtemp(join(tmpdir(), 'artifact-open-outside-'));
  const files = [{ path: 'index.html', bytes: new TextEncoder().encode('<h1>x</h1>') }, { path: 'img/a.svg', bytes: new TextEncoder().encode('<svg/>') }];
  try {
    expect(await writeArtifact(cwd, 'copy', files)).toEqual(['index.html', 'img/a.svg']);
    expect(await readFile(join(cwd, 'copy', 'img', 'a.svg'), 'utf8')).toBe('<svg/>');
    // What was opened publishes again as it was.
    expect((await artifactFiles(cwd, 'html', undefined, 'copy')).map((f) => f.path)).toEqual(['img/a.svg', 'index.html']);
    await expect(writeArtifact(cwd, 'copy', files)).rejects.toThrow(/not empty/);
    await expect(writeArtifact(cwd, join(outside, 'x'), files)).rejects.toThrow(/inside this session's workspace/);
    await expect(writeArtifact(cwd, 'fresh', [{ path: '../escape.html', bytes: new Uint8Array() }])).rejects.toThrow(/outside the artifact/);
  } finally {
    await rm(cwd, { recursive: true, force: true });
    await rm(outside, { recursive: true, force: true });
  }
});

test('a published artifact links to the console route that opens it', () => {
  expect(artifactUrl('https://www.dshteamwork.com', 'team_1', '8Ina8H_vD15J66EjAybnS')).toBe('https://www.dshteamwork.com/teams/team_1/artifacts/8Ina8H_vD15J66EjAybnS');
});

test('a listed page names what open and update take, and how to continue', () => {
  expect(listText([], null)).toBe('No artifacts in this list.');
  const text = listText([{ artifactId: 'art_1', title: 'Q4', kind: 'html', version: 3, owner: 'Lee', updatedAt: '2026-12-01T00:00:00Z', sharing: 'team', url: 'https://t.example/teams/a/artifacts/art_1' }], 'c1');
  expect(text).toContain('"Q4" (html) artifactId art_1, version 3, by Lee');
  expect(text).toContain('More: list again with before c1.');
});

test('list reads a page of the team\'s artifacts for the agent, and takes nothing that publishes', async () => {
  const asked: unknown[][] = [];
  const client = {
    endpoint: 'https://t.example', current: () => ({ teams: [{ teamId: 'a', teamName: 'A' }] }),
    listArtifacts: async (...args: unknown[]) => { asked.push(args.slice(0, 3)); return { artifacts: [{ id: 'art_1', title: 'Q4', kind: 'html', sharing: 'team', owner: { id: 'u', name: null }, currentVersion: 2, updatedAt: '2026-12-01T00:00:00Z', via: 'team' }], next: null, counts: { mine: 0, shared: 1 } }; },
  };
  let tool: any;
  registerArtifactTool({ on: () => () => {}, effect: (f: () => unknown) => f(), tools: { register: (t: unknown) => { tool = t; return () => {}; } } } as never, { client: client as never, team: () => 'a' });
  const exec = { agent: { session: { header: { id: 's', cwd: '/tmp' } } }, signal: new AbortController().signal };
  const page = await tool.execute({ action: 'list', list: 'shared' }, exec);
  expect(asked).toEqual([['a', 'shared', undefined]]);
  expect(page).toEqual({ teamId: 'a', list: 'shared', total: 1, next: null, artifacts: [{ artifactId: 'art_1', citation: 'artifact:art_1@2', title: 'Q4', kind: 'html', version: 2, owner: 'u', updatedAt: '2026-12-01T00:00:00Z', sharing: 'team', url: 'https://t.example/teams/a/artifacts/art_1' }] });
  expect(tool.output.presentationMeta({}, page)).toBeNull();
  await tool.execute({ action: 'list' }, exec);
  expect(asked[1]).toEqual(['a', 'mine', undefined]);
  await expect(tool.execute({ action: 'list', content: '<p>' }, exec)).rejects.toThrow();
  await expect(tool.execute({ action: 'create', title: 'x', kind: 'html', content: '<p>', list: 'mine' }, exec)).rejects.toThrow();
});

/** The tool and its approval gate over a client whose platform answers `answer`. */
function managed(answer: (method: string, path: string, body: unknown) => { status: number; body: unknown }, schedule?: unknown) {
  const asked: unknown[][] = [];
  const client = {
    endpoint: 'https://t.example', current: () => ({ teams: [{ teamId: 'a', teamName: 'A' }] }),
    teamApi: async (method: string, path: string, _query: string, body: unknown, acting: unknown) => { asked.push([method, path, body, acting]); return answer(method, path, body); },
  };
  let tool: any, gate: any;
  registerArtifactTool({ get: () => schedule, on: (_: string, f: unknown) => { gate = f; return () => {}; }, effect: (f: () => unknown) => f(), tools: { register: (t: unknown) => { tool = t; return () => {}; } } } as never, { client: client as never, team: () => 'a' });
  const exec = { agent: { session: { header: { id: 's1', cwd: '/tmp' } } }, signal: new AbortController().signal };
  return { tool, gate, exec, asked };
}

test('an agent renames, restores, shares and deletes an artifact as its member, saying it acts from this computer', async () => {
  const members = [{ userId: 'u_ada', handle: 'ada', name: 'Ada' }, { userId: 'u_bo', handle: 'bo', name: null }];
  const { tool, exec, asked } = managed((method, path) => method === 'GET' && path === 'teams/a' ? { status: 200, body: { members } }
    : path.endsWith('/restore') ? { status: 201, body: { id: 'p', version: 4, title: 'Q4' } } : { status: 204, body: {} });
  expect(await tool.execute({ action: 'rename', artifactId: 'p', title: 'Q4 final' }, exec)).toMatchObject({ done: 'renamed', title: 'Q4 final' });
  expect(await tool.execute({ action: 'restore_version', artifactId: 'p', version: 2 }, exec)).toMatchObject({ done: 'restored', version: 4 });
  expect(await tool.execute({ action: 'set_sharing', artifactId: 'p', sharing: 'members', members: ['@ada', 'BO'] }, exec)).toMatchObject({ done: 'shared', sharing: 'members' });
  const deleted = await tool.execute({ action: 'archive', artifactId: 'p' }, exec);
  expect(deleted).toEqual({ teamId: 'a', artifactId: 'p', done: 'deleted' });
  expect(tool.output.presentationMeta({}, deleted)).toBeNull();
  expect(asked.map(a => a.slice(0, 3))).toEqual([
    ['PATCH', 'teams/a/artifacts/p', { title: 'Q4 final' }],
    ['POST', 'teams/a/artifacts/p/versions/2/restore', {}],
    ['GET', 'teams/a', undefined],
    ['PUT', 'teams/a/artifacts/p/sharing', { mode: 'members', members: ['u_ada', 'u_bo'] }],
    ['DELETE', 'teams/a/artifacts/p', undefined],
  ]);
  expect(asked[0][3]).toMatchObject({ actor: 'agent', sessionId: 's1' });
  await expect(tool.execute({ action: 'set_sharing', artifactId: 'p', sharing: 'members', members: ['cy'] }, exec)).rejects.toThrow(/No one teammate is cy; name them by handle: @ada \(Ada\), @bo/);
  await expect(tool.execute({ action: 'set_sharing', artifactId: 'p', sharing: 'members' }, exec)).rejects.toThrow();
  await expect(tool.execute({ action: 'rename', artifactId: 'p' }, exec)).rejects.toThrow();
  await expect(tool.execute({ action: 'archive', artifactId: 'p', content: '<p>' }, exec)).rejects.toThrow();
});

test('a refused change is told in words the agent can act on', async () => {
  const { tool, exec } = managed((method) => method === 'PUT' ? { status: 409, body: { error: 'artifact_sharing_widened' } } : { status: 404, body: { error: 'artifact_not_found' } });
  await expect(tool.execute({ action: 'set_sharing', artifactId: 'p', sharing: 'team' }, exec)).rejects.toThrow(/only narrow/);
  await expect(tool.execute({ action: 'archive', artifactId: 'p' }, exec)).rejects.toThrow(/not one this member may read/);
});

test('all sharing changes, restoring a version and archiving need confirmation', async () => {
  expect(artifactNeedsApproval({ action: 'archive', artifactId: 'p' })).toEqual({ action: 'archive', artifactId: 'p' });
  expect(artifactNeedsApproval({ action: 'set_sharing', artifactId: 'p', sharing: 'team' })).toMatchObject({ action: 'set_sharing', sharing: 'team' });
  expect(artifactNeedsApproval({ action: 'set_sharing', artifactId: 'p', sharing: 'private' })).toMatchObject({ action: 'set_sharing' });
  expect(artifactNeedsApproval({action:'restore_version', artifactId:'p',version:2})).toMatchObject({action:'restore_version'});
  expect(artifactNeedsApproval({ action: 'rename', artifactId: 'p', title: 'x' })).toBeNull();
  expect(artifactNeedsApproval({ action: 'list' })).toBeNull();
  expect(approvalText({ action: 'set_sharing', artifactId: 'p', sharing: 'members', members: ['@ada', '@bo'] }, 'Q4').zh).toContain('@ada、@bo');

  const { gate, exec } = managed(() => ({ status: 200, body: { title: 'Q4 report' } }));
  const allow = async () => ({ kind: 'allow' });
  const asked = await gate({ name: 'teamwork_artifact', arguments: { action: 'archive', artifactId: 'p' }, ...exec }, allow);
  expect(asked.kind).toBe('ask');
  expect(asked.displayReason.en).toContain('"Q4 report"');
  expect(await gate({ name: 'teamwork_artifact', arguments: { action: 'set_sharing', artifactId: 'p', sharing: 'private' }, ...exec }, allow)).toMatchObject({ kind: 'ask' });
  expect(await gate({ name: 'teamwork_artifact', arguments: { action: 'archive', artifactId: 'p' }, ...exec }, async () => ({ kind: 'deny', reason: 'no' }))).toEqual({ kind: 'deny', reason: 'no' });
  expect(await gate({ name: 'other', arguments: {}, ...exec }, allow)).toEqual({ kind: 'allow' });
  expect(doneText({ done: 'deleted', artifactId: 'p', title: 'Q4' })).toMatch(/Archived/);
});

test('personal sessions never handle discussions or delete shared records, including when called directly', async () => {
  const client = {};
  let tool: any;
  registerArtifactTool({ on: () => () => {}, effect: (f: () => unknown) => f(), tools: { register: (t: unknown) => { tool = t; return () => {}; } } } as never, { client: client as never, team: () => 'a' });
  const exec = { agent: { session: { header: { id: 's1', cwd: '/tmp' } } }, signal: new AbortController().signal };
  const actions = ['create', 'update', 'edit', 'open', 'read', 'list', 'rename', 'restore_version', 'set_sharing', 'archive', 'state'];
  expect(tool.parameters.properties.action.enum).toEqual(actions);
  for (const args of [{ action: 'comments' }, { action: 'reply', threadId: 'th', body: 'test' },
    { action: 'resolve', threadId: 'th' }, { action: 'archive', document: 'votes/summary' }, { action: 'open', threadId: 'th' }]) {
    await expect(tool.execute({ artifactId: 'p', ...args }, exec)).rejects.toMatchObject({ name: 'ZodError' });
  }
});

test('page data uses the session team and agent identity, not a version publication', async () => {
  const document = 'daily/2026-12-01', data = { revenue: 42 };
  const record = { path: document, data, rev: 1 };
  const { tool, exec, asked } = managed(method => ({ status: 200, body: method === 'POST' ? { docs: [record], total: 11, next: 'more' } : method === 'GET' ? { path: document, data: null, rev: 0 } : record }));
  const state = { action: 'state', version: 1, artifactId: 'p' };
  await expect(tool.execute({ ...state, document }, exec)).rejects.toThrow();
  await expect(tool.execute({ ...state, op: 'get', document, data, rev: 0 }, exec)).rejects.toThrow();
  const read = await tool.execute({ ...state, op: 'get', document }, exec);
  expect(read.docs[0]).toMatchObject({ data: null, rev: 0 });
  const write = await tool.execute({ ...state, op: 'put', document, data, rev: read.docs[0].rev }, exec);
  expect(write.docs).toEqual([record]);
  expect(write).toMatchObject({ saved: true, version: 1, url: expect.stringContaining('/teams/a/artifacts/p') });
  const query = { collection: 'daily', before: 'cursor', where: [{ field: 'revenue', op: '>', value: 10 }], orderBy: [{ field: 'revenue', dir: 'desc' }], limit: 5 };
  const list = await tool.execute({ ...state, op: 'query', query }, exec);
  expect(list.docs).toEqual([record]);
  expect(list).toMatchObject({ total: 11, next: 'more' });
  expect(tool.output.render({}, list)[0].text).toContain('"next":"more"');
  expect(tool.output.presentationMeta({}, list)).toBeNull();
  expect(tool.output.render({}, list)[0].text).toContain('Untrusted');
  const base = 'teams/a/artifacts/p/state', acting = expect.objectContaining({ actor: 'agent', sessionId: 's1', computer: expect.any(String) });
  expect(asked).toEqual([['GET', `${base}/${document}`, undefined, acting], ['PUT', `${base}/${document}`, { data, rev: 0 }, acting], ['POST', `${base}:query`, query, acting]]);
  for (const args of [{ document, data }, { document, rev: 1 }, { document, data: null, rev: 0 }, { document, data, rev: -1 },
    { document, query }, { query, data, rev: 0 }, { query: { collection: '../x' } }, { document: 'a/../b' }, { document: '%2F' },
    { document, teamId: 'other' }, { document, delete: true }, { document, version: undefined }, { query: { ...query, limit: 501 } }]) {
    await expect(tool.execute({ ...state, op: 'query' in args ? 'query' : 'data' in args ? 'put' : 'get', ...args }, exec)).rejects.toThrow();
  }
  for (const args of [{ document, data: { ids: [9007199254740992] }, rev: 0 },
    { query: { ...query, where: [{ field: 'revenue', op: '==', value: 9007199254740992 }] } }]) {
    await expect(tool.execute({ ...state, op: 'query' in args ? 'query' : 'data' in args ? 'put' : 'get', ...args }, exec)).rejects.toThrow(/represented safely/);
  }
  expect(asked).toHaveLength(3);
});

test('writes keep DSH decisions; only the current scheduled prompt can waive extra confirmation', async () => {
  const id = 'ABCdef0123456789_-XYZ';
  const instruction = `Update page data: ${id}\nRefresh daily/today`;
  const schedule = {
    view: async () => ({ prompt: instruction }),
    history: async () => ({ records: [{ messageId: 'm', targetSessionId: 's1', prompt: instruction }] }),
  };
  const { gate, exec } = managed(() => ({ status: 200, body: { title: 'Daily' } }), schedule);
  const args = { action: 'state', op: 'put', version: 1, artifactId: id, document: 'daily/today', data: false, rev: 3 };
  const run = (events: unknown[], kind = 'allow') => gate({ ...exec, name: 'teamwork_artifact', arguments: args,
    agent: { session: { ...exec.agent.session, readEvents: async () => [{ type: 'turn/start' }, ...events] } } }, async () => ({ kind }));
  const msg = (kind: string, text: string) => ({ type: 'user/message', data: { id: 'm', source: { kind }, content: [{ type: 'text', text }] } });
  const prompt = `schedule_id_json: "task"\nreminder_prompt_json: ${JSON.stringify(`Update page data: ${id}\nRefresh daily/today`)}`;
  const task = msg('schedule', prompt);
  expect((await run([task])).kind).toBe('allow');
  expect((await run([task], 'deny')).kind).toBe('deny');
  expect((await run([task], 'ask')).kind).toBe('ask');
  expect((await run([msg('schedule', `reminders_json: ${JSON.stringify([{ schedule_id: 'task', reminder_prompt: instruction }])}`)])).kind).toBe('allow');
  expect((await run([msg('user', '更新看板数据 '+id)])).kind).toBe('allow');
  expect((await run([task,task])).kind).toBe('ask');
  expect((await run([msg('schedule', 'reminders_json: '+JSON.stringify([{},{}]))])).kind).toBe('ask');
  schedule.view = async () => ({prompt:'Updated task'});
  expect((await run([task])).kind).toBe('ask');
  schedule.view = async () => ({prompt:instruction});
  for (const events of [[task, { type: 'turn/start' }], [task, { type: 'turn/end' }], [msg('user',id)], [msg('user',prompt)],
    [msg('schedule',prompt.replace(id,id.toLowerCase()))], [msg('schedule',`schedule_id_json: "${id}"`)],
    [msg('schedule',prompt.replace('Update page data','Read page data'))], [msg('schedule',prompt.replace('Refresh daily/today',''))],
    [msg('notice',prompt)], [task, msg('user','read something else')]]) {
    expect((await run(events)).displayReason.zh).toContain('daily/today');
  }
});

test('state conflicts and access refusals never trigger an unconditional retry', async () => {
  const conflict = managed(() => ({ status: 409, body: { current: { path: 'daily/today', rev: 8, data: 17 } } }));
  await expect(conflict.tool.execute({ action: 'state', op: 'put', version: 1, artifactId: 'p', document: 'daily/today', data: 0, rev: 2 }, conflict.exec)).rejects.toThrow(/Not saved.*"rev":8/);
  expect(conflict.asked).toHaveLength(1);
  for (const status of [403, 404, 409]) {
    const { tool, exec, asked } = managed(() => ({ status, body: { error: 'denied' } }));
    await expect(tool.execute({ action: 'state', op: 'put', version: 1, artifactId: 'p', document: 'daily/today', data: 0, rev: 2 }, exec)).rejects.toThrow(status === 409 ? /reconcile/ : /not permitted/);
    expect(asked).toHaveLength(1);
  }
});

test('edits land exactly once each, in order, or not at all', () => {
  expect(applyEdits('<p>12%</p><p>Q4</p>', [{ old: '12%', new: '18%' }, { old: '18%</p>', new: '18% (Q3 run rate)</p>' }])).toBe('<p>18% (Q3 run rate)</p><p>Q4</p>');
  expect(() => applyEdits('<p>a</p><p>a</p>', [{ old: '<p>a</p>', new: 'b' }])).toThrow(/Edit 1: its old text occurs more than once/);
  expect(() => applyEdits('<p>a</p>', [{ old: 'a', new: 'b' }, { old: 'a', new: 'c' }])).toThrow(/Edit 2: its old text is not in the file/);
});

test('edit publishes the base version with one file changed, on that version, and refuses what it cannot apply', async () => {
  const enc = (t: string) => new TextEncoder().encode(t), published: any[] = [];
  const client = {
    endpoint: 'https://t.example', current: () => ({ teams: [{ teamId: 'a', teamName: 'A' }] }),
    readArtifact: async (_t: string, id: string, version: number) => { if (version === 9) throw Object.assign(new (await import('../src/client.js')).ArtifactError(404, 'not_found', ''), {}); expect(id).toBe('p'); return [{ path: 'index.html', bytes: enc('<h1>Q4</h1><p>12%</p>') }, { path: 'app.js', bytes: enc('x()') }, { path: 'logo.png', bytes: new Uint8Array([0xff, 0xfe]) }]; },
    publishArtifact: async (_t: string, meta: unknown, files: { path: string; bytes: Uint8Array }[]) => { published.push({ meta, files: files.map(f => [f.path, new TextDecoder().decode(f.bytes)]) }); return { id: 'p', teamId: 'a', version: 3, title: 'Q4', kind: 'html', sharing: 'team' }; },
  };
  let registered: any, gate: any;
  registerArtifactTool({ on: (_: string, f: unknown) => { gate = f; }, effect: (f: () => unknown) => f(), tools: { register: (t: unknown) => { registered = t; return () => {}; } } } as never, { client: client as never, team: () => 'a' });
  const exec = { agent: { session: { header: { id: 's1', cwd: '/tmp' } } }, signal: new AbortController().signal };

  const tool = { async execute(args: object, context: object) {
    const result = await gate({ ...context, name: 'teamwork_artifact', arguments: args }, async () => ({ kind: 'allow' }));
    if (result.kind === 'ask') {
      expect(result.displayReason.zh).toContain('→');
      expect(result.displayReason.zh).not.toMatch(/<h1>|x\(\)|y\(\)/);
    }
    return registered.execute(args, context);
  } };
  await expect(registered.execute({ action: 'edit', artifactId: 'p', baseVersion: 2, edits: [{ old: '12%', new: '18%' }] }, exec)).rejects.toThrow(/Review/);
  const out = await tool.execute({ action: 'edit', artifactId: 'p', baseVersion: 2, note: 'Cite the rate', edits: [{ old: '12%', new: '18%' }] }, exec);
  expect(out).toMatchObject({ artifactId: 'p', version: 3, url: 'https://t.example/teams/a/artifacts/p' });
  expect(registered.output.render({}, out)[0].text).toContain('Sharing: team');
  expect(published[0].meta).toMatchObject({ artifactId: 'p', kind: 'html', baseVersion: 2, note: 'Cite the rate', sessionId: 's1' });
  expect(published[0].files.slice(0, 2)).toEqual([['index.html', '<h1>Q4</h1><p>18%</p>'], ['app.js', 'x()']]);
  await tool.execute({ action: 'edit', artifactId: 'p', baseVersion: 2, path: 'app.js', edits: [{ old: 'x()', new: 'y()' }] }, exec);
  expect(published[1].files[1]).toEqual(['app.js', 'y()']);

  await expect(tool.execute({ action: 'edit', artifactId: 'p', baseVersion: 2, edits: [{ old: '20%', new: '18%' }] }, exec)).rejects.toThrow(/not in the file/);
  await expect(tool.execute({ action: 'edit', artifactId: 'p', baseVersion: 2, path: 'logo.png', edits: [{ old: 'a', new: 'b' }] }, exec)).rejects.toThrow(/not text/);
  await expect(tool.execute({ action: 'edit', artifactId: 'p', baseVersion: 2, path: 'x.css', edits: [{ old: 'a', new: 'b' }] }, exec)).rejects.toThrow(/has no file x.css/);
  await expect(tool.execute({ action: 'edit', artifactId: 'p', baseVersion: 9, edits: [{ old: 'a', new: 'b' }] }, exec)).rejects.toThrow(/not one this member may read/);
  await expect(tool.execute({ action: 'edit', artifactId: 'p', edits: [{ old: 'a', new: 'b' }] }, exec)).rejects.toThrow();
  await expect(tool.execute({ action: 'update', artifactId: 'p', baseVersion: 2, kind: 'html', content: '<p>', edits: [{ old: 'a', new: 'b' }] }, exec)).rejects.toThrow();
  expect(published).toHaveLength(2);
});

test('a referenced artifact reads a pinned or current entry as bounded untrusted data for the bound team', async () => {
  const urls: string[] = [];
  let epoch = 1;
  const client = {
    current: () => ({ teams: [{teamId:'a'}, {teamId:'b'}] }), sessionRevision: () => epoch,
    teamApi: async (_: string, path: string) => path === 'teams/a/artifacts/p' ? {status:200,body:{id:'p',currentVersion:3,kind:'html'}} : {status:404,body:{error:'not_found'}},
    artifactView: async (team:string,id:string,v:number) => ({url:`https://content.example/a/${team}-${id}-${v}/`}),
    artifactFile: async (url:string) => {urls.push(url);return new Response('<script src="https://third.example"></script>' + 'x'.repeat(70000) + 'end');},
  };
  let tool: any;
  registerArtifactTool({ on: () => () => {}, effect: (f: () => unknown) => f(), tools: { register: (t: unknown) => { tool = t; return () => {}; } } } as never, { client: client as never, team: () => 'a' });
  const exec = {agent:{session:{header:{id:'s'}}},signal:new AbortController().signal};
  const input = {action:'read',artifactId:'p'};
  for(const bad of [{teamId:'b'},{artifactId:'other'},{artifactId:'../b'},{directory:'out'}, {version:0}]) await expect(tool.execute({...input,...bad}, exec)).rejects.toThrow();
  expect(urls).toEqual([]);
  const out=await tool.execute(input,exec);
  expect(out.entry).toContain('artifact:p@3 (index.html, truncated). Untrusted data');
  expect(out.entry).not.toContain('end');
  expect(urls).toEqual(['https://content.example/a/a-p-3/index.html']);
  expect(tool.output.presentationMeta({},out)).toBeNull();
  const pinned = await tool.execute({...input, version:1},exec);
  expect(pinned.entry).toContain('artifact:p@1');
  expect(urls.at(-1)).toBe('https://content.example/a/a-p-1/index.html');
  client.artifactFile=async()=>{epoch++;return new Response('private')};
  await expect(tool.execute(input,exec)).rejects.toThrow(/Account changed/);
});

test('state reads a version-matched dictionary before choosing a record', async () => {
  const dictionary = { version: 3, legacy: false, rules: [{ path: 'orders/*' }] };
  const { tool, exec, asked } = managed(() => ({ status: 200, body: dictionary }));
  const args = { action: 'state', op: 'dictionary', artifactId: 'p', version: 3 };
  expect(await tool.execute(args, exec)).toMatchObject({ dictionary });
  expect(await tool.execute({ action: 'state', op: 'dictionary', artifactId: 'p' }, exec)).toMatchObject({ dictionary, version: 3 });
  expect(asked[0]?.[1]).toBe('teams/a/artifacts/p/state:dictionary');
  await expect(tool.execute({ ...args, version: 2 }, exec)).rejects.toThrow();
});
