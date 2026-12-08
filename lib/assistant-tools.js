import { readFile, rm } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { preparePlugin } from './local-share.js';
import { artifactTeam } from './artifact-tool.js';
import { z } from 'zod';
/** Each read's query parameters, as the server names them (api/openapi.yaml in the platform repository). */
const FILTERS = {
    usage: ['userId', 'configId', 'since', 'until', 'page', 'size'],
    export: ['userId', 'configId', 'since', 'until'],
    history: ['configId', 'kind', 'authorId', 'from', 'to', 'offset'],
    submissions: ['state', 'mine', 'offset'],
    knowledge: ['q'],
    artifacts: ['list', 'before'],
};
/** A model writes a page size as a number as often as a string; the query string takes either. */
const filters = z.record(z.string(), z.union([z.string(), z.number(), z.boolean()]).transform(String));
/** Refuses a filter the action's route would silently ignore, naming the ones it takes. */
export function checkFilters(action, given) {
    const allowed = FILTERS[action] ?? [];
    const unknown = Object.keys(given ?? {}).filter((key) => !allowed.includes(key));
    if (unknown.length)
        throw Error(`${action} takes no filter ${unknown.join(', ')}; it takes ${allowed.join(', ') || 'none'}`);
}
/** Which artifacts `artifacts` lists: the caller's own unless named. */
function artifactList(list) {
    if (list === undefined || list === '')
        return 'mine';
    if (list === 'mine' || list === 'shared' || list === 'all')
        return list;
    throw Error('artifacts takes list mine, shared or all');
}
/** A search the server takes: words, at most 100 characters. */
function knowledgeQuery(q) {
    const query = q.trim();
    if ([...query].length > 100)
        throw Error('knowledge takes q of at most 100 characters');
    return query;
}
const filterSchema = {
    type: 'object',
    additionalProperties: false,
    properties: {
        since: { type: 'string', description: 'usage, export: ISO 8601 start, e.g. 2026-11-01T00:00:00Z' },
        until: { type: 'string', description: 'usage, export: ISO 8601 end, exclusive' },
        userId: { type: 'string', description: 'usage, export: one member (administrators)' },
        configId: { type: 'string', description: 'usage, export, history: one model or configuration' },
        page: { type: 'string', description: 'usage: page number from 1' },
        size: { type: 'string', description: 'usage: rows per page, at most 200' },
        state: { type: 'string', enum: ['draft', 'pending', 'published', 'rejected', 'withdrawn'], description: 'submissions: only this state; pending is what awaits review' },
        mine: { type: 'string', enum: ['true'], description: "submissions: only the caller's own" },
        kind: { type: 'string', enum: ['model', 'preset', 'plugin'], description: 'history' },
        authorId: { type: 'string', description: 'history' },
        from: { type: 'string', description: 'history: ISO 8601 start' },
        to: { type: 'string', description: 'history: ISO 8601 end' },
        offset: { type: 'string', description: 'history, submissions' },
        q: { type: 'string', description: 'knowledge: words to search the documents for, at most 100 characters' },
        list: { type: 'string', enum: ['mine', 'shared', 'all'], description: 'artifacts: whose; all is for administrators' },
        before: { type: 'string', description: "artifacts: the previous page's next" },
    },
};
/** The tools DSH registers by these names; a preset may also name a plugin's. */
const HOST_TOOLS = 'read, write, edit, apply_patch, glob, grep, bash, web_search, web_fetch, todo_write, ask_user_question, skill';
/** One of the team's items at one version (AssetRef in api/openapi.yaml). */
const assetRef = { type: 'object', required: ['configId', 'version'], additionalProperties: false, properties: { configId: { type: 'string' }, version: { type: 'integer', minimum: 1 } } };
/** A preset as the server stores it, typed so a model writes arrays as arrays (PresetData in api/openapi.yaml). */
const presetData = {
    type: 'object',
    additionalProperties: false,
    description: "No model: as with DSH's own presets, a session chooses its model apart from its preset.",
    properties: {
        description: { type: 'string', description: 'One line shown in the preset list' },
        systemPrompt: { type: 'string', description: 'Persona, method and deliverable, in the language the team works in' },
        outputDescription: { type: 'string', description: 'What a session under the preset delivers' },
        instructions: { type: 'string', description: 'Notes for people; never sent to the model' },
        requiredTools: { type: 'array', items: { type: 'string' }, description: `Tools it cannot work without. DSH's: ${HOST_TOOLS}` },
        optionalTools: { type: 'array', items: { type: 'string' } },
        pluginDependencies: {
            type: 'array',
            items: {
                type: 'object',
                required: ['pluginConfigId', 'version'],
                additionalProperties: false,
                properties: { pluginConfigId: { type: 'string' }, version: { type: 'string' } },
            },
        },
        avatar: { type: 'string', description: "Keep the one it has; omit it for a new preset and clients pick one" },
        // Kept through an update: what configs returned goes back with the change made.
        skills: { type: 'array', items: assetRef, description: 'Team skills it brings, as configs returned them' },
        mcpServers: { type: 'array', items: assetRef, description: 'Team MCP servers it brings, as configs returned them' },
        sandbox: { type: 'string', enum: ['read-only'], description: 'Its sessions start read-only; keep it when configs returned it' },
    },
};
const presetConfig = {
    type: 'object',
    required: ['kind', 'name', 'data'],
    additionalProperties: false,
    properties: {
        kind: { type: 'string', enum: ['preset'] },
        name: { type: 'string', maxLength: 120 },
        memberAsset: { type: 'boolean', description: 'Accepted in an imported file; the host always sets it' },
        data: presetData,
    },
};
const sharePresetInput = z.object({
    teamId: z.string().min(1).optional(),
    config: z.object({
        kind: z.literal('preset'),
        name: z.string().min(1).max(120),
        memberAsset: z.boolean().optional(),
        data: z.record(z.string(), z.unknown()),
    }).strict(),
    configId: z.string().max(32).optional(),
    baseVersion: z.number().int().min(0),
}).strict().superRefine((input, context) => {
    if (/-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----|sk-[A-Za-z0-9_-]{20,}/.test(JSON.stringify(input.config)))
        context.addIssue({ code: 'custom', message: 'Remove potential credentials before sharing' });
});
/** A local preset is convertible only when its sole behavioral change from the host default is the persona prefix. */
export function nativePresetDraft(local, host) {
    const comparable = (preset) => preset.plugins.map(plugin => {
        if (!plugin || typeof plugin !== 'object' || plugin.name !== '@deepseek-ai/dsh-persona')
            return plugin;
        const entry = plugin;
        if (!entry.config || typeof entry.config !== 'object')
            return plugin;
        return { ...plugin, config: Object.fromEntries(Object.entries(entry.config).filter(([key]) => key !== 'prefix')) };
    });
    if (!isDeepStrictEqual(comparable(local), comparable(host)))
        throw Error('This preset changes plugins or their configuration. Only a preset that changes the host default persona can be converted without losing capabilities');
    const persona = local.plugins.find(plugin => plugin && typeof plugin === 'object' && plugin.name === '@deepseek-ai/dsh-persona');
    if (typeof persona?.config?.prefix !== 'string' || !persona.config.prefix.trim())
        throw Error('This preset has no persona prefix to publish');
    return {
        kind: 'preset',
        name: local.name ?? local.id,
        data: {
            description: local.description ?? '',
            systemPrompt: persona.config.prefix,
            outputDescription: '',
            instructions: '',
            requiredTools: [],
            optionalTools: [],
            pluginDependencies: [],
        },
    };
}
/** The published preset in the console, independent of the member's sync choices. */
export function presetUrl(server, teamId, configId) {
    return `${server}/teams/${encodeURIComponent(teamId)}/presets?item=${encodeURIComponent(configId)}`;
}
const query = z
    .object({
    filters: filters.optional(),
    action: z.enum([
        'status',
        'sync',
        'configs',
        'usage',
        'budgets',
        'members',
        'submissions',
        'history',
        'providers',
        'knowledge',
        'artifacts',
    ]),
})
    .strict();
/** The server is authoritative for access; a team preset fixes the destination, otherwise the member chooses among their teams. */
export function registerAssistantTools(ctx, client, preset, nativePreset, sync, install) {
    const bindings = new Map();
    const previews = new Map();
    const writes = new Set([
        'teamwork_prepare_plugin',
        'teamwork_share_plugin',
        'teamwork_share_preset',
        'teamwork_manage',
        'teamwork_export_usage',
        'teamwork_new_session',
        'teamwork_install',
    ]);
    ctx.on('tools/pre-execute', async (exec, next) => {
        if (!writes.has(exec.name))
            return next();
        const policy = await next();
        if (policy.kind === 'deny' || policy.kind === 'cancel')
            return policy;
        const bound = exec.agent && preset(exec.agent);
        if (!bound && exec.name !== 'teamwork_share_preset')
            return { kind: 'deny', reason: 'A team-bound preset is required' };
        let teamId;
        try {
            const requested = exec.name === 'teamwork_share_preset' ? sharePresetInput.parse(exec.arguments).teamId : undefined;
            teamId = bound && exec.name !== 'teamwork_share_preset' ? bound.teamId : artifactTeam(client.current(), bound?.teamId, requested);
        }
        catch (error) {
            return { kind: 'deny', reason: error.message };
        }
        bindings.set(exec.token, {
            epoch: client.sessionRevision(),
            teamId,
            presetId: bound?.id,
            version: bound?.version,
        });
        let preview = '';
        if (exec.name === 'teamwork_share_plugin') {
            const args = z.object({ previewId: z.string() }).passthrough().parse(exec.arguments);
            const saved = previews.get(args.previewId);
            if (!saved ||
                saved.agentId !== String(exec.agent?.id) ||
                saved.teamId !== teamId ||
                saved.epoch !== client.sessionRevision())
                return { kind: 'deny', reason: 'Prepared package is unavailable' };
            preview = JSON.stringify({
                package: saved.plugin.package,
                version: saved.plugin.version,
                sha256: saved.plugin.sha256,
                size: saved.plugin.size,
                files: saved.plugin.files,
            });
        }
        return {
            kind: 'ask',
            reason: `Team ${teamId}: review the exact ${exec.name} arguments before permitting this operation. ${preview}`,
        };
    });
    ctx.on('tools/result', (exec) => {
        bindings.delete(exec.token);
    });
    ctx.effect(() => async () => {
        await Promise.all([...previews.values()].map((preview) => rm(preview.plugin.directory, { recursive: true, force: true })));
        previews.clear();
        bindings.clear();
    });
    const output = {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, value) => [
            { type: 'text', text: JSON.stringify(value) },
        ],
    };
    const add = (name, description, schema, execute, memberTool = false) => {
        ctx.effect(() => ctx.tools.register({
            name,
            description,
            parameters: schema,
            output,
            async execute(input, exec) {
                if (!exec.agent)
                    throw Error('An agent session is required');
                const bound = preset(exec.agent);
                if (memberTool && !writes.has(name)) {
                    const requested = input.teamId;
                    return execute(input, exec.agent, exec.signal, artifactTeam(client.current(), bound?.teamId, requested));
                }
                const binding = bindings.get(exec.token);
                if (!binding ||
                    binding.epoch !== client.sessionRevision() ||
                    (bound && (binding.teamId !== bound.teamId || binding.presetId !== bound.id || binding.version !== bound.version)) ||
                    (!bound && !memberTool))
                    throw Error('Approval expired because the account or team preset changed');
                return execute(input, exec.agent, exec.signal, binding.teamId);
            },
        }, memberTool ? {} : { when: ({ agent }) => !!preset(agent) }));
    };
    add('teamwork_prepare_plugin', 'Prepare a local plugin inside this session workspace without executing lifecycle scripts. Returns the exact archive file list and digest; does not upload. Requires host permission.', {
        type: 'object',
        properties: { directory: { type: 'string' } },
        required: ['directory'],
        additionalProperties: false,
    }, async (input, agent, signal, teamId) => {
        const { directory } = z
            .object({ directory: z.string().min(1) })
            .strict()
            .parse(input);
        if (previews.size >= 20)
            throw Error('Too many prepared packages; restart the plugin to discard old preparations');
        const epoch = client.sessionRevision();
        const cwd = agent.session.header.cwd;
        if (!cwd)
            throw Error('Session workspace is unavailable');
        const plugin = await preparePlugin(cwd, directory, signal);
        if (epoch !== client.sessionRevision() || preset(agent)?.teamId !== teamId) {
            await rm(plugin.directory, { recursive: true, force: true });
            throw Error('Account or team changed during preparation');
        }
        const previewId = randomUUID();
        previews.set(previewId, { plugin, agentId: String(agent.id), epoch, teamId });
        return {
            previewId,
            teamId,
            package: plugin.package,
            version: plugin.version,
            sha256: plugin.sha256,
            size: plugin.size,
            files: plugin.files,
            uploaded: false,
        };
    });
    add('teamwork_share_plugin', 'Publish a prepared plugin to the bound team after showing the exact archive preview. A configId and baseVersion update your own existing plugin. New assets are selected for the author. Updates keep existing version selections.', {
        type: 'object',
        properties: {
            previewId: { type: 'string' },
            name: { type: 'string' },
            description: { type: 'string', maxLength: 1000 },
            configId: { type: 'string' },
            baseVersion: { type: 'integer', minimum: 0 },
        },
        required: ['previewId', 'name', 'description', 'baseVersion'],
        additionalProperties: false,
    }, async (input, agent, signal, teamId) => {
        const data = z
            .object({
            previewId: z.string(),
            name: z.string().min(1).max(120),
            description: z.string().refine((value) => [...value].length <= 1000),
            configId: z.string().max(32).optional(),
            baseVersion: z.number().int().min(0),
        })
            .strict()
            .parse(input);
        const saved = previews.get(data.previewId);
        if (!saved ||
            saved.agentId !== String(agent.id) ||
            saved.epoch !== client.sessionRevision() ||
            saved.teamId !== teamId)
            throw Error('Prepared archive is unavailable for this session');
        const bytes = await readFile(saved.plugin.path);
        const result = await client.publishPlugin(teamId, bytes, saved.plugin.sha256, {
            name: data.name,
            description: data.description,
            configId: data.configId,
            baseVersion: data.baseVersion,
        }, signal);
        previews.delete(data.previewId);
        await rm(saved.plugin.directory, { recursive: true, force: true }).catch(error => ctx.logger.warn('Could not discard a published plugin: %s', error.message));
        let synced = true;
        try {
            await sync();
        }
        catch {
            synced = false;
        }
        return { teamId, result, published: true, synced, ...(!data.configId ? { selected: true } : {}) };
    });
    add('teamwork_prepare_preset', 'Convert a native preset into a team preset draft without uploading. Only a preset whose behavior differs from the host default by its persona prefix is convertible; custom plugin compositions are refused rather than dropping capabilities. Review the returned config, then publish with teamwork_share_preset.', {
        type: 'object',
        properties: {
            localPresetId: { type: 'string', description: "The native preset's id, for example standard or team-deputy" },
            teamId: { type: 'string', description: "Only when asked to choose: one of the member's teams" },
        },
        required: ['localPresetId'],
        additionalProperties: false,
    }, async (input, _agent, _signal, teamId) => {
        const data = z.object({ localPresetId: z.string().min(1), teamId: z.string().min(1).optional() }).strict().parse(input);
        return { teamId, config: nativePreset(data.localPresetId), baseVersion: 0, published: false };
    }, true);
    add('teamwork_share_preset', 'Publish a complete agent preset to Teamwork from any signed-in session; never use teamwork_artifact for a preset. teamId is required only with multiple teams and no team-bound preset. A configId and baseVersion update your own existing preset. A preset names no model. New assets are selected for the author. Updates keep existing version selections. The result separates publication, selection and sync. Host approval is required; when approval is disabled, use the console\'s Import a preset instead. Never read the Teamwork token or call the API through a shell. Remove local paths and secrets before publishing.', {
        type: 'object',
        properties: {
            teamId: { type: 'string', description: "Only when asked to choose: one of the member's teams" },
            config: presetConfig,
            configId: { type: 'string', description: 'The team preset this changes; omit for a new one' },
            baseVersion: { type: 'integer', minimum: 0, description: '0 for a new preset, else the version read from configs' },
        },
        required: ['config', 'baseVersion'],
        additionalProperties: false,
    }, async (input, _agent, signal, teamId) => {
        const data = sharePresetInput.parse(input);
        const config = { ...data.config, memberAsset: true };
        const result = await client.assistantChange(teamId, data.configId ? 'updateConfig' : 'createConfig', data.configId ? { ...config, id: data.configId, version: data.baseVersion } : config, signal);
        const published = z.object({ id: z.string().min(1), version: z.number().int().positive() }).parse(result);
        let synced = true;
        try {
            await sync();
        }
        catch {
            synced = false;
        }
        return {
            teamId, result, published: true, synced, ...(!data.configId ? { selected: true } : {}),
            configId: published.id, configVersion: published.version, url: presetUrl(client.endpoint, teamId, published.id),
        };
    }, true);
    add('teamwork_manage', 'Administrator operations on the bound team. createConfig: input {kind, name, data}. updateConfig: input {id, version, kind, name, data}, the whole configuration as configs returned it with the change made, and the version read. deleteConfig and removeMember: input {id}. setBudget: input {scope, subjectId, period, timezone, revision, enabled, notify, points}, with the revision read from budgets (0 for a new budget); its token limits stay unset unless the person asks for one. An enabled budget with any limit refuses every call to a model whose largest possible cost the server cannot bound, today any team model other than the official DeepSeek API: say so, naming the team models it would stop, before asking to set one. restore: input {id, baseVersion, note}, with a history entry id and the current version or 0 for a deleted configuration. Provider key entry and account creation with passwords use secure console forms.', {
        type: 'object',
        properties: {
            input: {
                type: 'object',
                additionalProperties: true,
                properties: {
                    id: { type: 'string', description: 'The configuration, member or history entry acted on' },
                    version: { type: 'integer', minimum: 1, description: 'updateConfig: the version read from configs' },
                    kind: { type: 'string', enum: ['model', 'preset', 'plugin'] },
                    name: { type: 'string', maxLength: 120 },
                    data: { ...presetData, additionalProperties: true, description: `A preset's: ${presetData.description} A model's data is {provider, model, contextWindow, maxTokens}.` },
                    revision: { type: 'integer', minimum: 0, description: "setBudget: the policy's revision from budgets, 0 for a new one" },
                    scope: { type: 'string', enum: ['team', 'member', 'default_member', 'provider'], description: 'setBudget: whose spend it limits' },
                    subjectId: { type: 'string', description: "setBudget: a member's user id for member, a provider's name for provider, empty for team and default_member" },
                    period: { type: 'string', enum: ['day', 'month'], description: 'setBudget' },
                    timezone: { type: 'string', description: 'setBudget: IANA name the period follows, e.g. Asia/Shanghai' },
                    enabled: { type: 'boolean', description: 'setBudget' },
                    notify: { type: 'string', enum: ['admins', 'owner', 'both', 'none'], description: 'setBudget: owner and both only for member budgets' },
                    points: { type: ['string', 'null'], description: 'setBudget: the points limit as a decimal string, e.g. "15000"; null for none' },
                },
            },
            action: {
                type: 'string',
                enum: [
                    'createConfig',
                    'updateConfig',
                    'deleteConfig',
                    'setBudget',
                    'removeMember',
                    'restore',
                ],
            },
        },
        required: ['action', 'input'],
        additionalProperties: false,
    }, async (input, _agent, signal, teamId) => {
        const data = z
            .object({
            action: z.enum([
                'createConfig',
                'updateConfig',
                'deleteConfig',
                'setBudget',
                'removeMember',
                'restore',
            ]),
            input: z.record(z.string(), z.unknown()),
        })
            .strict()
            .parse(input);
        if (['updateConfig', 'deleteConfig', 'removeMember', 'restore'].includes(data.action) &&
            !z
                .string()
                .regex(/^[A-Za-z0-9_-]{1,32}$/)
                .safeParse(data.input.id).success)
            throw Error('An exact resource id is required');
        if (data.action === 'setBudget' && !('revision' in data.input))
            throw Error('Read the current budget revision first');
        if (data.action === 'setBudget') {
            // The server reads points as a decimal string; a model writes a round limit as a number.
            if (typeof data.input.points === 'number')
                data.input.points = String(data.input.points);
            // Token limits are left out of the schema: a field named input inside input garbles some models' calls.
            data.input = { subjectId: '', input: null, output: null, total: null, ...data.input };
        }
        return {
            teamId,
            result: await client.assistantChange(teamId, data.action, data.input, signal),
        };
    });
    add('teamwork_export_usage', 'Export authorized usage to a private local CSV file. Members export only their own usage; administrators can filter by member, model and time (since, until).', {
        type: 'object',
        properties: { filters: filterSchema },
        additionalProperties: false,
    }, async (input, _agent, signal, teamId) => {
        const data = z.object({ filters: filters.optional() }).strict().parse(input);
        checkFilters('export', data.filters);
        return {
            teamId,
            path: await client.exportUsage(teamId, data.filters ?? {}, signal),
        };
    });
    add('teamwork_new_session', 'Create a new session from a preset of the bound team. Does not start a task or change the existing conversation.', {
        type: 'object',
        properties: { id: { type: 'string' } },
        required: ['id'],
        additionalProperties: false,
    }, async (input, agent, signal, teamId) => {
        const { id } = z
            .object({ id: z.string().regex(/^[A-Za-z0-9_-]{1,32}$/) })
            .strict()
            .parse(input);
        if (!client
            .current()
            ?.teams.find((t) => t.teamId === teamId)
            ?.configs.some((c) => c.id === id && c.kind === 'preset'))
            throw Error('Choose a preset in this team');
        const commands = ctx.get('commands');
        if (!commands)
            throw Error('Host command service is unavailable');
        const result = await commands.execute(agent, `/teamwork new ${id}`, [], signal);
        if (!result)
            throw Error('Host did not handle session creation');
        if (result.result.kind === 'error')
            throw Error(result.result.text);
        return { teamId, result: result.result };
    });
    add('teamwork_install', 'Install and enable an exact published team plugin after explicit host approval. This changes the local DSH profile for all sessions and may execute plugin code. Existing local plugins are protected; upgrades use the local plugin manager.', {
        type: 'object',
        properties: { id: { type: 'string' }, version: { type: 'string' } },
        required: ['id', 'version'],
        additionalProperties: false,
    }, async (input, _agent, _signal, teamId) => {
        const { id, version } = z
            .object({
            id: z.string().regex(/^[A-Za-z0-9_-]{1,32}$/),
            version: z.string().regex(/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/),
        })
            .strict()
            .parse(input);
        const team = client.current()?.teams.find((t) => t.teamId === teamId);
        if (!team?.configs.some((c) => c.id === id && c.kind === 'plugin') &&
            !team?.pluginVersions?.some((c) => c.configId === id))
            throw Error('Choose a plugin in this team');
        return { teamId, result: await install(id, version) };
    });
    ctx.effect(() => ctx.tools.register({
        name: 'teamwork_query',
        description: "Read the team bound to this preset. status: sign-in and team. sync: refresh this computer's copy of the team configuration. configs: the team's models, presets and plugins with ids and versions. members: the team, the caller's role and the members. usage: a member's own calls, an administrator's whole team; filter a period with since and until. budgets: the budgets that apply. submissions: archived review history; administrators can read the team history. history: published versions. providers: administrators only. knowledge: with q, the team documents the caller reads that match, synced to this computer or not; without, what waits for the caller (mentions, their proposals, others' recent changes). artifacts: the caller's own, those shared with them, or with list all an administrator's every one; continue with before. Unknown usage is not zero.",
        parameters: {
            type: 'object',
            properties: {
                action: {
                    type: 'string',
                    enum: [
                        'status',
                        'sync',
                        'configs',
                        'usage',
                        'budgets',
                        'members',
                        'submissions',
                        'history',
                        'providers',
                        'knowledge',
                        'artifacts',
                    ],
                },
                filters: filterSchema,
            },
            required: ['action'],
            additionalProperties: false,
        },
        output: {
            schema: { type: 'object', additionalProperties: true },
            render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
        },
        async execute(input, exec) {
            const { action, filters: requestedFilters } = query.parse(input);
            checkFilters(action, requestedFilters);
            if (!exec.agent)
                throw new Error('A team-bound session is required');
            const bound = preset(exec.agent);
            if (!bound)
                throw new Error('A team-bound preset is required');
            const epoch = client.sessionRevision(), teamId = bound.teamId;
            if (action === 'status')
                return {
                    teamId,
                    authenticated: client.authenticated(),
                    team: client.current()?.teams.find((t) => t.teamId === teamId)?.teamName ?? null,
                };
            if (action === 'sync') {
                await sync();
                if (epoch !== client.sessionRevision() || preset(exec.agent)?.teamId !== teamId)
                    throw new Error('Session changed during sync');
                return { teamId, synced: true };
            }
            if (action === 'knowledge' || action === 'artifacts') {
                const given = (requestedFilters ?? {});
                const result = action === 'artifacts'
                    ? await client.listArtifacts(teamId, artifactList(given.list), given.before || undefined, exec.signal)
                    : given.q?.trim()
                        ? await client.searchKnowledgeOnline(teamId, knowledgeQuery(given.q), exec.signal)
                        : await client.teamInbox(teamId, exec.signal);
                if (preset(exec.agent)?.teamId !== teamId)
                    throw new Error('Team changed during operation');
                return { teamId, result };
            }
            const result = await client.assistantRead(teamId, action, exec.signal, requestedFilters);
            if (preset(exec.agent)?.teamId !== teamId)
                throw new Error('Team changed during operation');
            return { teamId, result };
        },
    }, { when: ({ agent }) => !!preset(agent) }));
}
//# sourceMappingURL=assistant-tools.js.map