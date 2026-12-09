import { expect, test } from 'vitest';
import { snapshotSchema } from '../src/client.js';
import { assertBlank, modeChosen, sameRevision, startingSandbox, toolReport, PresetStamps, presetStampPath } from '../src/preset-session.js';
import { mkdtemp, readFile, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pinnedPlugin } from '../src/client.js';
import type { PresetContext } from '../src/preset-context.js';
const preset: PresetContext = {teamId:'t',id:'p',name:'Review',version:1,description:'Review code',instructions:'Provide a diff',outputDescription:'List issues',systemPrompt:'Literal {{text}}',requiredTools:['Read'],optionalTools:['Shell']};
test('native session rules reject started and running conversations, allow blank ones', () => {
  expect(()=>assertBlank({lastTurn:0,openTurnStartSeq:null})).not.toThrow();
  for (const boundary of [{lastTurn:1,openTurnStartSeq:null},{lastTurn:0,openTurnStartSeq:0}]) expect(()=>assertBlank(boundary)).toThrow('new session');
});
test('tool checks distinguish registration, conditions, absence, and unavailable host inspection', () => {
  expect(toolReport(preset, name=>name==='Read'?'available':'conditional')).toEqual([{name:'Read',required:true,state:'available'},{name:'Shell',required:false,state:'conditional'}]);
  expect(toolReport(preset, ()=>'missing')[0].state).toBe('missing');
  expect(toolReport(preset, ()=>'unknown')[0].required).toBe(true);
});
test('revision comparison includes team identity and survives a serialized session stamp', () => {
  const stamp = JSON.parse(JSON.stringify({teamId:'t',id:'p',version:1}));
  expect(sameRevision(stamp,preset)).toBe(true);
  expect(sameRevision(stamp,{...preset,version:2})).toBe(false);
  expect(sameRevision(stamp,{...preset,teamId:'other'})).toBe(false);
});
test('a preset names no model (platform ADR 0079): what an older server or cache sent to choose one is not kept', () => {
  const data = {inheritModel:true,modelConfigId:'m',provider:'kimi',model:'k2',contextWindow:8192,maxTokens:1024,systemPrompt:'Review'};
  const snapshot = snapshotSchema.parse({teams:[{teamId:'t',teamName:'T',role:'member',configs:[{id:'p',kind:'preset',name:'Review',version:1,data}]}]});
  expect(snapshot.teams[0]!.configs[0]!.data).toEqual({systemPrompt:'Review'});
});
test('preset stamps live in a file of the plugin, survive a restart, and never in the session log', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'stamps-'));
  const path = presetStampPath(join(dir, 'teamwork-cache.json'));
  expect(path).toBe(join(dir, 'teamwork-cache.sessions.json'));
  const first = new PresetStamps(path); await first.load();
  await first.set('s1', preset);
  // A host restart reads them back, so a resumed session still knows the revision it started on.
  const second = new PresetStamps(path); await second.load();
  expect(second.get('s1')).toEqual({teamId:'t',id:'p',version:1});
  expect(sameRevision(second.get('s1'),{...preset,version:2})).toBe(false);
  // Windows does not implement POSIX permission bits; keep this invariant on POSIX hosts.
  if (process.platform !== 'win32') expect((await stat(path)).mode & 0o777).toBe(0o600);
  await second.clear('s1');
  expect(JSON.parse(await readFile(path,'utf8'))).toEqual({});
  // An unreadable file starts empty: the stamp is retaken on the next request.
  await writeFile(path, 'not json');
  const third = new PresetStamps(path); await third.load();
  expect(third.get('s1')).toBeNull();
});

test('an install confirms the plugin at the version the team pins now, never another', () => {
 const snapshot=snapshotSchema.parse({teams:[{teamId:'t',teamName:'T',role:'member',configs:[{id:'p',kind:'plugin',name:'Tool',version:2,data:{package:'tool',version:'2.0.0'}}]}]});
 expect(pinnedPlugin(snapshot,'p','2.0.0')?.data.version).toBe('2.0.0');
 expect(pinnedPlugin(snapshot,'p','1.0.0')).toBeUndefined();
});

test('a read-only preset starts its session read-only once, and a later version leaves the member\'s choice', () => {
  const preset = { teamId: 't', id: 'qa', sandbox: 'read-only' as const };
  expect(startingSandbox(null, preset, false)).toBe('read-only');
  expect(startingSandbox({ teamId: 't', id: 'other', version: 1 }, preset, false)).toBe('read-only');
  expect(startingSandbox({ teamId: 't', id: 'qa', version: 1 }, preset, false)).toBeUndefined();
  expect(startingSandbox(null, { teamId: 't', id: 'qa' }, false)).toBeUndefined();
  // A fork of a session, or one whose stamp was lost, keeps the mode its log already sets.
  expect(startingSandbox(null, preset, true)).toBeUndefined();
});

test('a new session\'s host default mode is not the member\'s choice; a mode in a session that had a turn is', () => {
  const mode = [{ type: 'session' }, { type: 'sandbox/mode' }];
  // DSH Web writes the composer's mode as it creates every session: a read-only preset still starts it read-only.
  expect(modeChosen(mode, 0)).toBe(false);
  expect(startingSandbox(null, { teamId: 't', id: 'qa', sandbox: 'read-only' }, modeChosen(mode, 0))).toBe('read-only');
  // A fork, or a session whose stamp was lost, has had a turn: its mode is the member's.
  expect(modeChosen(mode, 1)).toBe(true);
  expect(modeChosen([{ type: 'session' }], 1)).toBe(false);
});

test('the snapshot keeps a read-only preset and drops a sandbox mode it does not know', () => {
  const preset = (sandbox: string) => ({ teams: [{ teamId: 't', teamName: 'T', role: 'member', configs: [{ id: 'p', kind: 'preset', name: 'P', version: 1, data: { systemPrompt: '', sandbox } }] }] });
  const data = (sandbox: string) => (snapshotSchema.parse(preset(sandbox)).teams[0]!.configs[0] as { data: { sandbox?: string } }).data.sandbox;
  expect(data('read-only')).toBe('read-only');
  expect(data('danger-full-access')).toBeUndefined();
});
