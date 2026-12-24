import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { TeamworkClient, capabilitySummary } from '../src/client.js';
import { call, saveAccount } from '../cli/src/account.js';
import { run } from '../cli/src/main.js';

const account = { server: 'https://example.test', token: 'private' };
const team = {
  teamId: 'one', teamName: 'One', role: 'member', edition: 'premium', access: 'read', configs: [],
  capabilities: { knowledge: true, artifacts: true, artifactState: true, loops: true, cloudDsh: true, assistant: false, webSearch: false },
};
let home: string;
beforeEach(async () => { home = await mkdtemp(join(tmpdir(), 'team-access-')); });
afterEach(async () => {
  vi.unstubAllGlobals(); vi.unstubAllEnvs();
  await rm(home, {recursive:true, force:true});
});

test.each(['local', 'cloud'])('the %s session reports its host separately from team eligibility', async environment => {
  const client = new TeamworkClient(account.server, join(home, 'cache.json'), async url => {
    if (String(url).endsWith('/configs')) return Response.json({ teams: [team] });
    return Response.json([]);
  });
  if (environment === 'cloud') await client.useToken(account.token);
  else {
    await writeFile(join(home, 'cache.token.json'), JSON.stringify(account), {mode:0o600});
    await client.restore();
  }
  await client.sync();
  const summary = capabilitySummary(client.teamStatus('one'));
  expect(summary).toContain(`"environment":"${environment}"`);
  expect(summary).toContain('"assistant":false');
  expect(summary).not.toContain(team.teamName);
  expect(capabilitySummary(client.teamStatus('other'))).toBe('');
  expect(client.teamStatus('one')).toEqual({teamId:'one', teamName:'One', role:'member', edition:'premium',
    access:'read', capabilities:team.capabilities, runtime:{environment}});
  expect(client.teamStatus('another')).toBeUndefined();
});

test('the external CLI shows grants and team capabilities, never claims a DSH runtime', async () => {
  vi.stubEnv('DSH_TEAMWORK_HOME', home); vi.stubEnv('OPENCODE_CONFIG_DIR', home);
  await saveAccount(home, account);
  vi.stubGlobal('fetch', async () => Response.json({teams:[team]}));
  const lines: string[] = [];
  await run(['team','status','--json'], line => lines.push(line));
  expect(JSON.parse(lines.join('')).teams[0]).toMatchObject({id:'one', role:'member', edition:'premium',access:'read',capabilities:team.capabilities});
  expect(lines.join('')).not.toMatch(/runtime|private/);
  await run(['team','status'], line => lines.push(line));
  expect(lines.join('\n')).toContain('read only');
});

test('knowledge pages pass the cursor through and keep totals, version context and edit rights', async () => {
  const page = {results:[],total:31,next:null};
  const document = {id:'doc', version:1, currentVersion:3, spaceId:'space', archived:true, canEdit:false, title:'Title', updatedAt:'2026-12-01', text:'Text'};
  const client = new TeamworkClient(account.server, join(home, 'cache.json'), async url => {
    const request = new URL(String(url));
    if (request.pathname.endsWith('/search')) {
      expect(request.searchParams.get('before')).toBe('page+2');
      expect(request.searchParams.get('q')).toBe('a b');
      return Response.json(page);
    }
    return Response.json(document);
  });
  await client.useToken(account.token);
  expect(await client.searchKnowledgeOnline('one','a b',undefined,'page+2')).toEqual(page);
  expect(await client.readKnowledge('one','doc',1)).toMatchObject(document);
});

test('an insufficient grant is not a revoked sign-in', async () => {
  vi.stubGlobal('fetch', async () => Response.json({error:'cli_forbidden'}, {status:403}));
  await expect(call(account,'GET','configs')).rejects.toMatchObject({code:'cli_forbidden',status:403});
  vi.stubGlobal('fetch', async () => Response.json({error:'unauthorized'}, {status:401}));
  await expect(call(account,'GET','configs')).rejects.toMatchObject({code:'signed_out'});
});

test('shared record and conflict responses preserve large identifiers or fail explicitly', async () => {
  const record = '{"rev":4,"data":{"id":9007199254740993}}';
  const fetchRecord = async () => new Response(record);
  vi.stubGlobal('fetch', fetchRecord);
  const client = new TeamworkClient(account.server, join(home, 'cache.json'), fetchRecord);
  await client.useToken(account.token);
  const read = () => call(account,'GET','teams/one/artifacts/p/state/item');
  const native = () => client.teamApi('GET','teams/one/artifacts/p/state/item','',undefined,{actor:'agent'});
  if (!('rawJSON' in JSON)) {
    await expect(read()).rejects.toThrow('large JSON number');
    await expect(native()).rejects.toThrow('large JSON number');
    return;
  }
  expect(JSON.stringify(await read())).toBe(record);
  expect(JSON.stringify((await native()).body)).toBe(record);
  vi.stubGlobal('fetch', async () => new Response(`{"error":"conflict","current":${record}}`, {status:409}));
  const failure = await call(account,'PUT','teams/one/artifacts/p/state/item',{}).catch(error => error);
  expect(failure).toMatchObject({status:409,code:'conflict'});
  expect(JSON.stringify(failure.current)).toBe(record);
});
