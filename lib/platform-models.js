import { PiAiAdapter } from '@deepseek-ai/dsh-llm-pi-ai';
import { resolveImageAttachmentAccess, resolveRetryPolicy } from '@deepseek-ai/dsh-llm';
import { openAICompletionsApi } from '@earendil-works/pi-ai/api/openai-completions.lazy';
const prefix = 'teamwork-platform-';
/** Each team is its own provider route, so DSH's model menu groups a team's models under the team's name. */
export const teamProvider = (teamId) => prefix + teamId;
export const isTeamProvider = (provider) => !!provider?.startsWith(prefix);
/** The team a team provider's route belongs to. */
export const teamIdOf = (provider) => provider.slice(prefix.length);
/** Provider credentials never exist here: the adapter authenticates only to platform. */
/** How DSH's model picker heads a team's models: `Teamwork <team>`, apart from the member's own providers. */
export const teamGroupName = (teamName) => `Teamwork ${teamName}`;
export function platformAdapter(client, ctx) {
    let previous;
    let profiles = new Map();
    const api = openAICompletionsApi();
    class TeamworkAdapter extends PiAiAdapter {
        async listModels(provider) {
            const models = await super.listModels(provider);
            const team = (client.authenticated() ? client.current() : undefined)?.teams.find(team => teamProvider(team.teamId) === provider);
            const configs = new Map(team?.configs.flatMap(config => config.kind === 'model' ? [[config.modelId, config.data.model]] : []));
            // The description is the upstream model it calls, which its readable id is derived from (platform ADR 0080).
            return models.filter(model => configs.has(model.id)).map(model => ({ ...model, description: configs.get(model.id) }));
        }
    }
    return new TeamworkAdapter({
        profiles: () => {
            const snapshot = client.authenticated() ? client.current() : undefined;
            if (snapshot === previous)
                return profiles;
            previous = snapshot;
            profiles = new Map((snapshot?.teams ?? []).map(team => {
                const provider = teamProvider(team.teamId);
                // The gateway takes the team from the path and the model by its id in that team (platform ADR 0080).
                const baseUrl = `${client.endpoint.replace(/\/$/, '')}/api/llm/teams/${encodeURIComponent(team.teamId)}`;
                // Only a team model is a model: the catalogue's other kinds name none (platform ADR 0079). One without its contextWindow, or
                // taken offline, is not offered at all (see modelLimitProblem); the plugin says why.
                const models = team.configs.flatMap(c => {
                    if (c.kind !== 'model')
                        return [];
                    const { data } = c, contextWindow = data.contextWindow;
                    if (contextWindow === undefined || data.offline)
                        return [];
                    const efforts = data.reasoningEfforts ?? [];
                    const thinkingLevelMap = {
                        off: null,
                        minimal: efforts.includes('minimal') ? 'minimal' : null,
                        low: efforts.includes('low') ? 'low' : null,
                        medium: efforts.includes('medium') ? 'medium' : null,
                        high: efforts.includes('high') ? 'high' : null,
                        xhigh: efforts.includes('xhigh') ? 'xhigh' : null,
                        max: efforts.includes('max') ? 'max' : null,
                    };
                    // The gateway hides the upstream, so pi-ai cannot detect its dialect: send the plain
                    // OpenAI reasoning_effort (the gateway translates it) and a system role every upstream
                    // accepts. Without efforts, `reasoning: false` keeps the effort out of the request.
                    return [{
                            id: c.modelId, name: c.name, provider, api: 'openai-completions', baseUrl,
                            reasoning: efforts.length > 0, thinkingLevelMap, compat: { supportsDeveloperRole: false, supportsReasoningEffort: true, thinkingFormat: 'openai' }, input: data.vision ? ['text', 'image'] : ['text'], contextWindow, maxTokens: data.maxTokens ?? Math.min(4096, contextWindow),
                            cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
                        }];
                });
                const auth = {
                    apiKey: { name: 'Platform session', resolve: async ({ credential }) => ({ auth: { apiKey: credential?.key }, source: 'Platform session' }) },
                };
                const stream = (model, context, options) => api.stream(model, context, options);
                const streamSimple = (model, context, options) => api.streamSimple(model, context, {
                    ...options,
                    onPayload: async (params, currentModel) => {
                        // streamSimple otherwise replaces an omitted cap with model.maxTokens before building the body.
                        if (options?.maxTokens === undefined) {
                            const payload = params;
                            delete payload.max_tokens;
                            delete payload.max_completion_tokens;
                        }
                        return options?.onPayload ? options.onPayload(params, currentModel) : params;
                    },
                });
                const resolved = {
                    provider, displayName: teamGroupName(team.teamName), api: 'openai-completions', baseURL: baseUrl,
                    // DSH's own default. The wait covers an upstream's first token, which a long context can take past two minutes;
                    // the gateway waits longer for a response (server/internal/team/network.go), so this one decides.
                    streamIdleTimeoutMs: 300000, maxRequestImageBytes: 1048576, maxRequestImages: 1,
                    imageOffloadCountQuantum: 1, requestImageBudgetCount: 1, requestImagePixelBudget: 1048576,
                    // 0.2 read the hard cap under the old name; 0.3's resolved profile calls it maxImageBytes.
                    requestImageMaxBytes: 1048576, maxImageBytes: 1048576,
                    retryPolicy: resolveRetryPolicy({ mode: 'normal', maxRetries: 0 }, provider), modelErrors: new Map(),
                    // The synced maxTokens sizes the model; it is not a per-request default. An omitted cap stays omitted.
                    configuredMaxTokens: new Map(),
                    piProvider: { id: provider, name: teamGroupName(team.teamName), baseUrl,
                        auth,
                        getModels: () => models,
                        stream,
                        streamSimple,
                    },
                };
                return [provider, resolved];
            }));
            return profiles;
        },
        resolveApiKey: async () => client.platformCredential(),
        resolveAttachments: () => ctx?.get('attachments'),
        resolveImageAccess: (attachments, ref) => resolveImageAttachmentAccess(attachments, hostPath => ctx?.get('fs')?.processPathFromHostPath(hostPath), ref),
        auth: {
            credentials: { read: async () => undefined, list: async () => [], modify: async () => undefined, delete: async () => { } },
            authContext: { env: async () => undefined, fileExists: async () => false },
        },
    });
}
/**
 * Keeps DSH's routes equal to the synced teams: one per team, replaced as teams are joined or left. DSH refuses an
 * empty first registration, so the first is made once there is a team.
 */
export function teamRoutes(llm, client, adapter) {
    let handle;
    return {
        sync() {
            const providers = ((client.authenticated() ? client.current() : undefined)?.teams ?? []).map(team => teamProvider(team.teamId));
            if (handle)
                handle.replace(providers);
            else if (providers.length)
                handle = llm.registerAdapter(providers, adapter);
        },
        dispose() { handle?.(); handle = undefined; },
    };
}
//# sourceMappingURL=platform-models.js.map