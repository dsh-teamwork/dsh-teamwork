import { ReasoningEffortId } from '@deepseek-ai/dsh-llm';
import { test, expect } from 'vitest';
import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findConfig, modelLimitProblem, offlineModel, TeamworkClient, unsizedModel } from '../src/client.js';
import { platformAdapter, teamProvider, teamRoutes } from '../src/platform-models.js';
test('team model uses platform only, with session credential, by its readable model id on its team\'s route', async () => {
  let authorization = '', wire: any, path = '';
  const server = createServer(async (req, res) => {
    authorization = req.headers.authorization ?? ''; path = req.url ?? '';
    let body = ''; for await (const part of req) body += part;
    wire = JSON.parse(body);
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    res.end('data: '+JSON.stringify({id:'test',object:'chat.completion.chunk',created:1,model:'kimi-for-coding',choices:[{index:0,delta:{role:'assistant',content:'OK'},finish_reason:null}]})+'\n\ndata: '+JSON.stringify({id:'test',object:'chat.completion.chunk',created:1,model:'kimi-for-coding',choices:[{index:0,delta:{},finish_reason:'stop'}]})+'\n\ndata: [DONE]\n\n');
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = (server.address() as {port:number}).port;
  const dir = await mkdtemp(join(tmpdir(), 'platform-adapter-'));
  const contextWindow = 1048576;
  const configs = [
    { id: 'config1', kind: 'model', modelId:'kimi-for-coding', name: 'Team Kimi', version: 1, data: { provider: 'kimi', model: 'kimi-for-coding', contextWindow, maxTokens: contextWindow, vision: true, reasoningEfforts: ['low', 'max'] } },
    { id: 'plugin1', kind: 'plugin', name: 'Writer', version: 1, data: { package: '@a/writer', version: '1.0.0' } },
  ];
  const client = new TeamworkClient(`http://127.0.0.1:${port}`, join(dir,'cache'), async input => Response.json(String(input).endsWith('/auth/plugin/token') ? {token:'platform-session-only'} : {teams:[{teamId:'t', teamName:'T', role:'member', configs}]}));
  try {
    client.beginLogin(); await client.completeLogin('code'); await client.sync();
    const adapter = platformAdapter(client);
    const info = await adapter.resolveModel(teamProvider('t'), 'kimi-for-coding');
    expect(info.context?.contextWindow).toBe(contextWindow);
    expect(info.reasoning?.efforts.map(({ id }) => id)).toEqual(['low', 'max']);
    expect(info.inputModalities).toEqual(['text', 'image']);
    expect(client.current()?.teams[0]?.configs[0]?.data).toMatchObject({ vision: true });
    const provider = teamProvider('t');
    expect((await adapter.listModels(provider)).map(model => model.id)).toEqual(['kimi-for-coding']);
    // Named by its model id (platform ADR 0080), and described by the model it calls: what DSH, the console and the phone show.
    expect((await adapter.listModels(provider)).map(({ name, description }) => ({ name, description }))).toEqual([{ name: 'Team Kimi', description: 'kimi-for-coding' }]);
    // Only a team model is a model: another item's id is never a model of the team's provider.
    await expect(async () => adapter.prepareCall(provider, 'plugin1')).rejects.toThrow('no configured model "plugin1"');
    for (const model of ['kimi-for-coding']) {
      const call = await adapter.prepareCall(provider, model);
      expect(call.model).toMatchObject({ id: model, context: { contextWindow } });
      expect(call.model.defaultMaxTokens).toBeUndefined();
      let text = '';
      for await (const chunk of call.stream({ provider, model, messages: [{ role: 'user', content: [{ type: 'text', text: 'Hello' }] }] })) {
        if (chunk.type === 'text-delta') text += chunk.text;
      }
      expect(text).toBe('OK');
      expect(path).toBe('/api/llm/teams/t/chat/completions');
      expect(authorization).toBe('Bearer platform-session-only');
      expect(wire.model).toBe(model);
      expect(wire.max_tokens).toBeUndefined();
      expect(wire.max_completion_tokens).toBeUndefined();
    }
    for await (const chunk of adapter.stream({
      provider, model: 'kimi-for-coding', maxTokens: 8192,
      messages: [{ role: 'user', content: [{ type: 'text', text: 'Hello' }] }],
    })) {
      if (chunk.type === 'finish') expect(chunk.reason.kind).not.toBe('error');
    }
    expect(wire.max_tokens ?? wire.max_completion_tokens).toBe(8192);
    expect(wire.reasoning_effort).toBeUndefined();
    for await (const chunk of adapter.stream({
      provider: teamProvider('t'), model: 'kimi-for-coding', reasoningEffort: ReasoningEffortId('max'),
      system: 'Instructions', messages: [{ role: 'user', content: [{ type: 'text', text: 'Hello' }] }],
    })) {
      if (chunk.type === 'finish') expect(chunk.reason.kind).not.toBe('error');
    }
    expect(wire.reasoning_effort).toBe('max');
    expect(wire.messages[0].role).toBe('system');
    await client.logout();
    await expect((async () => { for await (const chunk of adapter.stream({provider:teamProvider('t'),model:'kimi-for-coding',messages:[]})) { if(chunk.type==='finish' && chunk.reason.kind==='error') throw new Error('unauthorized'); } })()).rejects.toThrow();
  } finally { server.closeAllConnections(); await new Promise<void>(resolve=>server.close(()=>resolve())); await rm(dir,{recursive:true,force:true}); }
});
test('a team model without its context window is not offered, and says why', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'platform-limits-'));
  const configs = [
    {id:'sized',kind:'model',modelId:'sized', name:'Sized',version:1,data:{provider:'kimi',model:'kimi-for-coding',contextWindow:131072}},
    {id:'unsized',kind:'model',modelId:'unsized', name:'DeepSeek Flash',version:1,data:{provider:'hosted:billing',model:'deepseek-flash'}},
    {id:'writer',kind:'plugin',name:'Writer',version:1,data:{package:'@a/writer',version:'1.0.0'}},
  ];
  const client = new TeamworkClient('http://127.0.0.1:9', join(dir,'cache'), async input => Response.json(String(input).endsWith('/auth/plugin/token') ? {token:'t'} : {teams:[{teamId:'t',teamName:'T',role:'member',configs}]}));
  try {
    client.beginLogin(); await client.completeLogin('code'); await client.sync();
    const adapter = platformAdapter(client);
    expect((await adapter.listModels(teamProvider('t'))).map(m => m.id)).toEqual(['sized']);
    expect((await adapter.resolveModel(teamProvider('t'), 'sized')).context?.contextWindow).toBe(131072);
    const snapshot = client.current()!, config = (id: string) => findConfig(snapshot, id)!;
    expect(modelLimitProblem(config('sized'))).toBeUndefined();
    expect(modelLimitProblem(config('writer'))).toBeUndefined();
    expect(unsizedModel(config('unsized'))).toBe('DeepSeek Flash');
    expect(modelLimitProblem(config('unsized'))).toContain('“DeepSeek Flash” has no context window');
  } finally { await rm(dir,{recursive:true,force:true}); }
});
test('a hosted model taken offline stays in the team but is not offered, and says why; back in service it is offered again', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'platform-offline-'));
  let offline = true;
  const configs = () => [
    {id:'live',kind:'model',modelId:'live', name:'Live',version:1,data:{provider:'hosted:billing',model:'live',contextWindow:131072}},
    {id:'opus',kind:'model',modelId:'opus', name:'Opus',version:offline ? 2 : 3,data:{provider:'hosted:billing',model:'opus',contextWindow:200000,...(offline ? {offline:true} : {})}},
  ];
  const client = new TeamworkClient('http://127.0.0.1:9', join(dir,'cache'), async input => Response.json(String(input).endsWith('/auth/plugin/token') ? {token:'t'} : {teams:[{teamId:'t',teamName:'T',role:'member',configs:configs()}]}));
  try {
    client.beginLogin(); await client.completeLogin('code'); await client.sync();
    const adapter = platformAdapter(client);
    expect((await adapter.listModels(teamProvider('t'))).map(m => m.id)).toEqual(['live']);
    const snapshot = client.current()!, config = (id: string) => findConfig(snapshot, id)!;
    expect(offlineModel(config('opus'))).toBe('Opus');
    expect(offlineModel(config('live'))).toBeUndefined();
    expect(modelLimitProblem(config('opus'))).toContain('“Opus” has been taken offline');
    offline = false; await client.sync();
    expect((await adapter.listModels(teamProvider('t'))).map(m => m.id)).toEqual(['live', 'opus']);
    expect((await adapter.resolveModel(teamProvider('t'), 'opus')).context?.contextWindow).toBe(200000);
    expect(modelLimitProblem(findConfig(client.current()!, 'opus')!)).toBeUndefined();
  } finally { await rm(dir,{recursive:true,force:true}); }
});
test('each team is its own provider, headed Teamwork and the team’s name, and the routes follow the teams', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'platform-teams-'));
  const model = (id: string) => ({id,modelId:id,kind:'model',name:'MiniMax-M3',version:1,data:{provider:'minimax',model:'m3',contextWindow:131072}});
  let teams = [{teamId:'a',teamName:'Alpha',role:'member',configs:[model('ma')]},{teamId:'b',teamName:'Beta',role:'admin',configs:[model('mb')]}];
  const client = new TeamworkClient('http://127.0.0.1:9', join(dir,'cache'), async input => Response.json(String(input).endsWith('/auth/plugin/token') ? {token:'t'} : {teams}));
  const registered: string[][] = [], replaced: string[][] = []; let released = 0;
  const llm = { registerAdapter: (providers: string[]) => { registered.push(providers); return Object.assign(() => { released++; }, { replace: (next: string[]) => { replaced.push(next); } }); } };
  try {
    const adapter = platformAdapter(client), routes = teamRoutes(llm, client, adapter);
    routes.sync(); expect(registered).toEqual([]);
    client.beginLogin(); await client.completeLogin('code'); await client.sync(); routes.sync();
    expect(registered).toEqual([[teamProvider('a'), teamProvider('b')]]);
    expect(adapter.providerInfo(teamProvider('a')).name).toBe('Teamwork Alpha');
    expect((await adapter.listModels(teamProvider('a'))).map(m => m.id)).toEqual(['ma']);
    expect((await adapter.listModels(teamProvider('b'))).map(m => m.id)).toEqual(['mb']);
    teams = [teams[1]!]; await client.sync(); routes.sync();
    expect(replaced).toEqual([[teamProvider('b')]]);
    await client.logout(); routes.sync(); expect(replaced.at(-1)).toEqual([]);
    routes.dispose(); expect(released).toBe(1);
  } finally { await rm(dir,{recursive:true,force:true}); }
});
