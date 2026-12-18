import { nativeWebAvailable } from './workspace-access.js';
import { dataPaths } from './paths.js';
import { migrateData } from './migrate-data.js';
import { validTeamPreset, visibleModel } from './session-access.js';
import { LocalAccess } from './local-access.js';
import { homedir, hostname } from 'node:os';
import { createHash } from 'node:crypto';
import { SidebarPreferencesStore, sidebarPath } from './sidebar.js';
import { readdir, readFile, rm } from 'node:fs/promises';
import { basename, join as joinPath } from 'node:path';
import { archiveOf, archiveUsage, pruneArchives, recordInstalled } from './package-archives.js';
import { connectWebRelay, NativeWebSwitch, WebTunnels } from './web-relay.js';
import { PhoneKeys, PhoneSecurity } from './phone-security.js';
import z from '@deepseek-ai/schemastery';
import { z as zod } from 'zod';
import { allConfigs, findConfig, itemIcon, ServerChoice, serverAddress, teamModel, teamOf, TeamOverlay, TeamworkClient } from './client.js';
import { teamIconAddress } from './team-icon.js';
import { ConfigSync } from './config-sync.js';
import { PresetStamps, presetStampPath, sameRevision, startingSandbox, modeChosen, toolReport, assertBlank } from './preset-session.js';
import { modelLimitProblem, offlineModel, unsizedModel, pinnedPlugin } from './client.js';
import { taskProjection, stepProjection, TaskActions, recoveryHint, retryInstruction, outcomeText } from './task-session.js';
import { pluginState, stateText } from './plugin-status.js';
import { installFailureMessage } from './install-error.js';
import { ArtifactViews, visibleAttention, teamApiAllowed, teamApiTeam, VIEW_PREFIX } from './team-api.js';
import { FILES_PREFIX, KnowledgeFiles } from './knowledge-files.js';
import { desktopWindowRequest, panelRoutes } from './panel.js';
import { preparePackage } from './local-share.js';
import { nativePresetDraft, registerAssistantTools } from './assistant-tools.js';
import { registerArtifactTool } from './artifact-tool.js';
import { KnowledgeSync } from './knowledge-sync.js';
import { registerKnowledgeTool } from './knowledge-tool.js';
import { registerLoopTool } from './loop-tool.js';
import { knowledgeGuide } from './preset-context.js';
import { parseSkill, registerBundledSkills } from './bundled-skills.js';
import { packSkill, readSkillArchive } from './skill-archive.js';
import { skillsDirectory, TeamSkills } from './team-skills.js';
import { registerConnectorApproval } from './connector-approval.js';
import { TeamConnectors } from './team-connectors.js';
import { teamworkSearch } from './web-search.js';
import { isTeamProvider, platformAdapter, teamIdOf, teamProvider, teamRoutes } from './platform-models.js';
import { bridgeRoute } from './bridge.js';
import { WorkspaceBridge } from './workspace-bridge.js';
import { PhoneSessionError, phonePresets } from './phone-session.js';
import { phoneCommands } from './phone-commands.js';
import { installSkillService } from './skill-service.js';
import { FullAccessOffers, phonePermissions } from './phone-permission.js';
import { ReasoningEffortId } from '@deepseek-ai/dsh-llm';
import { listenForCode } from './login-callback.js';
import { computerId, offerSchema, pairingSchema, RelayError, RelayLink, relayClientIdPath } from './relay.js';
import { ArtifactSends } from './artifact-send.js';
import { watchTokenFile } from './token-file.js';
import { PinStore, pinsPath } from './pin-lock.js';
import { sameWorkspace, startDirectories, TeamWorkspaceProvisioner, TeamWorkspaces, teamWorkspacesPath, WorkspaceTaken } from './team-workspaces.js';
import { attachSessionTeam, SessionTeamBound, SessionTeams, sessionTeamsPath, workspaceTeam } from './session-team.js';
import { selfUpdater } from './self-update.js';
import { panelLocale, say, speaking } from './messages.js';
import { CommandError, parse, runTeamCommand, splitWords, TEAM_COMMANDS, TEAM_USAGE } from './team-commands.js';
import { controlSocketPath, serveControlSocket } from './control-socket.js';
export const name = 'dsh-teamwork';
export const inject = ['agentPresets', 'agents', 'llm', 'sessionProjections'];
function profilePreset(ctx, id) {
    for (const { options } of ctx.get('loader')?.entries() ?? []) {
        const config = options.config;
        if (options.name === '@deepseek-ai/dsh-agent-preset' && config?.id === id && Array.isArray(config.plugins))
            return { id, name: typeof config.name === 'string' ? config.name : undefined, description: typeof config.description === 'string' ? config.description : undefined, plugins: [...config.plugins] };
    }
    return undefined;
}
/**
 * The plugin rows of the profile's declared default preset (DSH's `standard`). A team preset composes them before
 * its own context, so a team session has the tools (read, write, bash, web and the rest), persona, compaction and
 * planning a host session has; a template's required tools are DSH's own. Empty, with a warning, when the profile
 * declares its default some other way: the team preset then carries its context alone.
 */
/**
 * The host's MCP client and scope reader for team preset scopes (src/preset-context.ts, `McpHost`), imported through
 * this plugin's own entry as the host imports a preset's rows. A host that loads it otherwise gets the plugin's copies.
 */
async function hostMcp(ctx) {
    const tree = ctx.fiber.entry?.parent?.tree;
    const [client, scope] = tree
        ? await Promise.all([tree.import('@deepseek-ai/dsh-mcp-client'), tree.import('@deepseek-ai/dsh-scope')])
        : await Promise.all([import('@deepseek-ai/dsh-mcp-client'), import('@deepseek-ai/dsh-scope')]);
    return { client, createScope: scope.createScope, scopeOf: scope.scopeOf };
}
function hostComposition(ctx) {
    const id = ctx.agentPresets.config.default;
    const preset = id ? profilePreset(ctx, id) : undefined;
    if (preset)
        return preset.plugins;
    ctx.logger.warn('The default agent preset %s is not a profile row; team presets compose no host tools', id ?? '(none)');
    return [];
}
/** Package display metadata in the panel's language, with npm's description as the host's fallback. */
function localText(value, locale) {
    if (typeof value === 'string')
        return value;
    return value?.[locale] ?? value?.[locale.toLowerCase()] ?? value?.en ?? '';
}
/** Whether a bundle was installed from Teamwork's verified content-addressed archive cache. */
function installedFromTeamwork(source, cachePath) {
    return archiveOf(source, cachePath) !== undefined;
}
/**
 * What `/teamwork-cli` does: the team's content, with the Teamwork CLI's words and flags (src/team-commands.ts), and the
 * team's presets, models and plugins in this session. Signing in, syncing and the device PIN are the Teamwork panel's,
 * and `teamwork dsh`'s in a shell.
 */
const SLASH_HINT = 'members | knowledge … | artifact … | loop … | list | info [id] | new <id> | use <id> | install <id> confirm | plugins | tools | session | help';
const SLASH_USAGE = `Usage: /teamwork-cli <command>, as the Teamwork CLI reads it

${TEAM_USAGE}

  list                            The team's models, presets and plugins
  info [id]                       This session's team preset, or another's, and its tools
  new <id>                        A new session with a team preset
  use <id>                        A team model or preset in this session
  install <id> confirm            Install and enable a team plugin
  plugins | tools                 The team's plugins here, and the tools this session sees
  session [check] | continue <instruction> | cancel | retry [confirm]
                                  This session's task, and recovering it

Relative paths start in the session's folder. Sign in, sync and set the device PIN in the Teamwork panel,
or with teamwork dsh on this computer.`;
/** The hosted service. A member can pick another server in the panel; the profile's `apiEndpoint` sets the default. */
export const DEFAULT_SERVER = 'https://www.dshteamwork.com';
export const Config = z.object({ apiEndpoint: z.string().default(DEFAULT_SERVER), cachePath: z.string().required(), autoSync: z.boolean().default(true), syncIntervalMs: z.number().default(60000), tokenFile: z.string(),
    // A host that provides the token (a cloud computer) may also provide local MCP servers, such as its desktop's browser.
    mcpServers: z.dict(z.object({ command: z.string().required(), args: z.array(z.string()).default([]) })).default({}) });
/** What a session published, from its tool results' cards (src/artifact-tool.ts, src/knowledge-tool.ts). */
export function sessionProduced(events) {
    const artifacts = new Set();
    let proposals = 0, unnamed = 0;
    for (const event of events) {
        if (event.type !== 'tool/result')
            continue;
        const meta = event.data?.meta;
        if (!meta || typeof meta !== 'object')
            continue;
        const artifact = meta.teamworkArtifact;
        if (artifact) {
            if (typeof artifact.artifactId === 'string')
                artifacts.add(artifact.artifactId);
            else
                unnamed++;
        }
        if (meta.teamworkKnowledgeProposal)
            proposals++;
    }
    return { artifacts: artifacts.size + unnamed, proposals };
}
/**
 * DSH's tool registry as the plugin reads it, across the hosts it supports: 0.2.2 lists a session's tools with
 * `definitions` and tells a conditional one from one that runs with `executable`; 0.2.3 lists them with `getAll`, and
 * every tool a session sees runs.
 */
function toolView(tools) {
    const t = tools;
    return {
        has: (name, agent) => !!t.get(name, agent),
        list: (agent) => (typeof t.definitions === 'function' ? t.definitions(agent) : t.getAll?.(agent) ?? []),
        runs: (name, agent) => (typeof t.executable === 'function' ? !!t.executable(name, agent) : !!t.get(name, agent)),
    };
}
export async function apply(ctx, config) {
    // Only the checkout's dev launcher used a flat DSH_HOME. Never import a
    // neighbouring profile's credentials just because the names happen to match.
    await migrateData(config.cachePath, process.env.DSH_TEAMWORK_DEV_CACHE === config.cachePath);
    const paths = dataPaths(config.cachePath);
    const serverChoice = ServerChoice.beside(config.cachePath);
    // Restore the chosen server before constructing the client: setEndpoint is a user sign-out and would delete the kept token.
    // With tokenFile the host names the server in apiEndpoint, and a member's earlier choice does not apply.
    const chosen = config.tokenFile ? undefined : await serverChoice.read();
    const localAccess = new LocalAccess(config.cachePath);
    await localAccess.load();
    const client = new TeamworkClient(chosen ?? config.apiEndpoint, config.cachePath, fetch, localAccess);
    const teamEnabled = (id) => !!client.current()?.teams.some(team => team.teamId === id);
    const views = new ArtifactViews({
        allowed: teamEnabled,
        mint: (teamId, artifactId, version) => client.artifactView(teamId, artifactId, version, { actor: 'person', computer: hostname().slice(0, 64) }, AbortSignal.timeout(15000)),
        fetch: (url, init) => client.artifactFile(url, init),
    });
    // A document's attachments, from the copy first: `knowledge` is made below, before anything is served.
    const files = new KnowledgeFiles({
        allowed: teamEnabled,
        local: (teamId, documentId, name) => knowledge.attachment(documentId, name, teamId),
        fetch: (teamId, documentId, name, init) => client.knowledgeAttachment(teamId, documentId, name, init),
    });
    let servingViews;
    const providers = teamRoutes(ctx.llm, client, platformAdapter(client, ctx));
    ctx.effect(() => () => providers.dispose());
    const taskState = await ctx.sessionProjections.register(taskProjection);
    ctx.effect(() => () => taskState.dispose());
    const stepState = await ctx.sessionProjections.register(stepProjection);
    ctx.effect(() => () => stepState.dispose());
    const stamps = new PresetStamps(presetStampPath(config.cachePath));
    await stamps.load();
    // Each session's team (src/session-team.ts): its workspace's, or the one its member bound it to, once.
    const sessionTeams = new SessionTeams(sessionTeamsPath(config.cachePath));
    await sessionTeams.load();
    // Team skills installed here (src/team-skills.ts) follow every apply of the configuration, signing out included.
    const teamSkills = new TeamSkills(skillsDirectory(config.cachePath), (teamId, archiveId, sha256) => client.downloadSkill(teamId, archiveId, sha256), message => ctx.logger.warn('%s', message));
    // Team connectors (src/team-connectors.ts), which the service runs, follow every apply too, signing out included.
    const connectors = new TeamConnectors(message => ctx.logger.warn('%s', message));
    const overlay = new TeamOverlay(async (id, item, team) => ctx.agentPresets.register({
        id, name: `[${team.teamName}] ${item.name}`, description: item.data.description ?? '',
        plugins: [...hostComposition(ctx), { name: 'cordis:group', group: true, isolate: { teamworkPreset: true }, config: [{ name: new URL('./preset-context.js', import.meta.url).href, config: {
                            builtin: item.builtin, description: item.data.description ?? '', instructions: item.data.instructions ?? '', outputDescription: item.data.outputDescription ?? '',
                            requiredTools: item.data.requiredTools ?? [], optionalTools: item.data.optionalTools ?? [], systemPrompt: item.data.systemPrompt,
                            ...(item.data.sandbox ? { sandbox: item.data.sandbox } : {}),
                            teamId: team.teamId, id: item.id, name: item.name, version: item.version,
                        } }] }],
    }), async () => {
        // A refused route set keeps the previous one; the presets still reconcile.
        try {
            providers.sync();
        }
        catch (error) {
            ctx.logger.warn('Could not register the team model providers: %s', error.message);
        }
        await Promise.all([teamSkills.apply(client.current()),
            connectors.refresh(client.authenticated() ? client.platformCredential() : undefined, client.endpoint, () => client.connectors())]);
    });
    const restartRequired = new Set();
    const mountedPreset = (agent) => ctx.agentPresets.serviceFor(agent, 'teamworkPreset');
    const activePreset = (agent) => validTeamPreset(client.authenticated() ? client.current() : undefined, mountedPreset(agent));
    /** The team this session works for, while the signed-in member is still in it; a delegated agent works for none. */
    const sessionTeam = (agent) => {
        const id = sessionTeams.get(String(agent.id));
        return id && client.authenticated() && client.current()?.teams.some(team => team.teamId === id) ? id : undefined;
    };
    const allowedModel = (provider, model) => visibleModel(client.authenticated() ? client.current() : undefined, provider, model);
    const assertSessionAccess = (agent, selection = agent.model.current()) => {
        const p = activePreset(agent);
        if (selection && !allowedModel(selection.provider, selection.model)) {
            const item = client.authenticated() ? selectedModel(selection) : undefined;
            throw new PhoneSessionError('model_unavailable', (item && modelLimitProblem(item)) || say('access.modelTeam'), 'access.modelTeam');
        }
        if (mountedPreset(agent) && !p)
            throw new PhoneSessionError('preset_unavailable', say('access.presetUnavailable'), 'access.presetUnavailable');
    };
    const requirements = (agent, preset) => {
        const found = ctx.get('tools');
        const tools = found && toolView(found);
        return toolReport(preset, name => !tools ? 'unknown' : !tools.has(name, agent) ? 'missing' : tools.runs(name, agent) ? 'available' : 'conditional');
    };
    const readPluginInventory = async () => {
        const manager = ctx.get('pluginManager');
        const bundles = manager ? await manager.listBundles() : [];
        const entries = manager ? await manager.listPlugins() : [];
        return { manager, bundles, entries };
    };
    /** The host resolves packages itself; the browser only ever receives their names and display metadata. */
    const readLocalPlugins = async () => {
        const manager = ctx.get('pluginManager'), packages = ctx.get('pluginPackages');
        if (!manager)
            return [];
        const locale = panelLocale();
        return (await manager.listBundles())
            // Teamwork is the publication channel, not a third-party bundle a member can republish.
            .filter(bundle => bundle.name !== '@dsh-teamwork/dsh-teamwork' && bundle.installed && bundle.availability === 'profile')
            .map(bundle => {
            const pkg = packages?.packageOf(bundle.name, ctx.baseUrl ?? import.meta.url);
            const fromTeamwork = installedFromTeamwork(bundle.source, config.cachePath);
            return {
                name: bundle.name,
                title: localText(bundle.meta?.title, locale) || bundle.name,
                version: bundle.version ?? pkg?.version ?? '',
                description: localText(bundle.meta?.description, locale) || bundle.description || '',
                shareable: !fromTeamwork && !bundle.error && !!bundle.version && pkg?.version === bundle.version,
                fromTeamwork,
                enabled: bundle.enabled,
                ...(bundle.meta?.icon ? { icon: bundle.meta.icon } : {}),
                directory: pkg?.dir,
            };
        })
            .sort((a, b) => a.title.localeCompare(b.title));
    };
    const localPresetDraft = (id) => {
        const defaultId = ctx.agentPresets.config.default;
        const host = defaultId ? profilePreset(ctx, defaultId) : undefined, local = profilePreset(ctx, id);
        if (!host || !local)
            throw Error(`Native preset ${id} is not a profile declaration`);
        return nativePresetDraft(local, host);
    };
    /** Native user presets only: installation-provided DSH modes and synchronized team presets never appear here. */
    const readLocalPresets = async () => {
        const manager = ctx.get('pluginManager');
        const [roster, bundles] = await Promise.all([ctx.agentPresets.remoteExportList(), manager ? manager.listBundles() : []]);
        const builtInRows = new Set(bundles.filter(bundle => bundle.official || bundle.availability === 'installation')
            .flatMap(bundle => bundle.rows.filter(row => row.moduleName === '@deepseek-ai/dsh-agent-preset').map(row => row.rowId)));
        const builtInIds = new Set();
        for (const { options } of ctx.get('loader')?.entries() ?? []) {
            if (options.id && builtInRows.has(options.id) && typeof options.config?.id === 'string')
                builtInIds.add(options.config.id);
        }
        return roster.presets.filter(row => !row.isDefault && !row.id.startsWith('team:') && !builtInIds.has(row.id)).map(row => {
            let problem = row.broken;
            if (!problem) {
                try {
                    localPresetDraft(row.id);
                }
                catch (error) {
                    problem = error.message;
                }
            }
            return { id: row.id, name: row.name ?? row.id, description: row.description ?? '', shareable: !problem, ...(problem ? { problem } : {}) };
        });
    };
    /** The teams' pinned plugins and how each stands on this DSH. A preset depends on none (platform ADR 0105). */
    const plugins = async (readInventory = readPluginInventory, snapshot = client.current()) => {
        const pinned = allConfigs(snapshot).filter((c) => c.kind === 'plugin');
        if (!pinned.length)
            return [];
        const { manager, bundles, entries } = await readInventory();
        return pinned.map(item => {
            const version = item.data.version, bundle = bundles.find(b => b.name === item.data.package);
            const state = !manager ? 'unknown' : pluginState(version, bundle, entries, restartRequired.has(`${item.data.package}@${version}`));
            return { id: item.id, name: item.name, package: item.data.package, version, description: item.data.description, localVersion: bundle?.version, state,
                ...(item.data.icon || bundle?.meta?.icon ? { icon: item.data.icon || bundle?.meta?.icon } : {}),
                text: `${item.name} @${version} (local ${bundle?.version ?? 'none'}): ${stateText[state]}${state === 'missing' ? `; /teamwork-cli install ${item.id}@${version}` : ''}` };
        });
    };
    // A stamp that fails to save is retaken on the session's next request; the session itself is unaffected.
    const keep = (write) => { write.catch(error => ctx.logger.warn('Could not save the team preset version record: %s', error.message)); };
    const stamp = (agent, preset) => {
        // A session that takes a read-only preset starts in DSH's read-only sandbox, recorded as the session's own
        // `sandbox/mode` event as DSH's /permission records one (dsh-sandbox-policy's setSandboxMode); the member may relax it.
        try {
            const session = agent.session;
            const chosen = modeChosen(session.snapshotEvents(), ctx.agents.turnBoundaryOf(agent.session).lastTurn);
            const mode = startingSandbox(stamps.get(String(agent.id)), preset, chosen);
            if (mode)
                session.append('sandbox/mode', { mode });
        }
        catch (error) {
            ctx.logger.warn('Could not start the session read-only: %s', error.message);
        }
        keep(stamps.set(String(agent.id), preset));
    };
    const detail = (agent, preset, preview = false) => {
        const snapshot = client.current();
        const team = teamOf(snapshot, preset.id);
        const latest = team?.teamId === preset.teamId ? findConfig(snapshot, preset.id) : undefined;
        const tools = requirements(agent, preset);
        const labels = { available: 'registered (running it still needs the host’s permission)', conditional: 'conditional, checked when run', missing: 'missing', unknown: 'cannot be checked' };
        const saved = preview ? null : stamps.get(String(agent.id));
        const revision = latest ? latest.version === preset.version ? 'Up to date' : `Version v${latest.version} is available; a started session needs a new session to use it` : 'This preset is no longer in the team configuration';
        return [`${preset.name} · v${preset.version}`, `Source: team ${team?.teamName ?? preset.teamId} / preset ${preset.id}`, revision,
            saved && !sameRevision(saved, preset) ? `This session recorded v${saved.version}, which differs from the loaded version; inference is blocked. Start a new session.` : '',
            `Session model: ${agent.model.current()?.provider ?? "none"}/${agent.model.current()?.model ?? "none"}`,
            `Description: ${preset.description || 'not set'}`, `Instructions: ${preset.instructions || 'not set'}`, `Deliverable: ${preset.outputDescription || 'not set'}`,
            'Prompt: your local prompt, followed by the team text below', preset.systemPrompt || '(no team text)',
            ...tools.map(t => { const declared = (team?.configs ?? []).filter(c => c.kind === 'plugin' && c.data.providesTools?.includes(t.name)); return `${t.required ? 'Required' : 'Optional'} tool ${t.name}: ${labels[t.state]}${declared.length ? '; declared by team plugin ' + declared.map(c => `${c.name} (/teamwork-cli install ${c.id})`).join(', ') : ''}`; }),
            'Install or enable a missing tool in the local plugin manager; a preset never installs a plugin or grants a permission.',
        ].filter(Boolean).join('\n');
    };
    /** Selects a team model for this session only, under its team's provider, by its model id. */
    const selectTeamModel = (agent, model) => {
        const team = teamOf(client.current(), model.id);
        if (!team || !allowedModel(teamProvider(team.teamId), model.modelId))
            throw new Error(say('access.modelTeam'));
        if (team)
            agent.model.select({ provider: teamProvider(team.teamId), model: model.modelId });
    };
    /** The team model a session's selection names, if it is still the team's. */
    const selectedModel = (selection) => teamModel(client.current(), teamIdOf(selection.provider), selection.model);
    /** The reason a team model cannot run here (see modelLimitProblem), if any. */
    const limitProblem = (selection) => { const item = selectedModel(selection); return item ? modelLimitProblem(item) : undefined; };
    // Runs inside the host's model-switch compaction check, so a model without its window gets this reason, not that failure.
    ctx.on('agent/request', async ({ agent }, next) => {
        // The session's team, resolved as it was created (below), before its first request.
        await sessionTeamsReady.get(agent);
        const selection = agent.model.current();
        assertSessionAccess(agent);
        const limit = selection && isTeamProvider(selection.provider) ? limitProblem(selection) : undefined;
        if (limit)
            throw new Error(limit);
        const preset = activePreset(agent);
        if (preset) {
            const saved = stamps.get(String(agent.id));
            if (saved && !sameRevision(saved, preset))
                throw new Error('The team preset changed version since this session started. Start a new session.');
            const missing = requirements(agent, preset).filter(t => t.required && ['missing', 'unknown'].includes(t.state));
            if (missing.length)
                throw new Error(`Required tools are missing: ${missing.map(t => t.name).join(', ')}. Install or enable them, then try again.`);
            if (!saved)
                stamp(agent, preset);
        }
        return next();
    });
    ctx.inject(['tools'], child => registerAssistantTools(child, client, activePreset, id => {
        const defaultId = ctx.agentPresets.config.default;
        const host = defaultId ? profilePreset(ctx, defaultId) : undefined, local = profilePreset(ctx, id);
        if (!host || !local)
            throw Error(`Native preset ${id} is not a profile declaration`);
        return nativePresetDraft(local, host);
    }, () => configSync.sync(), async (id, version) => { const item = pinnedPlugin(client.current(), id, version); if (!item)
        throw Error('Plugin version is unavailable'); return installPlugin(item); }));
    // The relay admits an account in at least one team; one it refused for being in none rejoins once a sync finds one.
    // Teamwork search (src/web-search.ts) is offered while the signed-in server searches; each sync asks it again.
    const search = teamworkSearch(client);
    // The team knowledge copy (src/knowledge-sync.ts) follows each configuration sync in its flight.
    const knowledge = new KnowledgeSync(client);
    const configSync = new ConfigSync(client, overlay, config.autoSync ?? true, config.syncIntervalMs ?? 60000, async () => {
        relay.updateTeams();
        if (client.current()?.teams.length)
            relay.rejoin();
        void search.refresh();
        // Keeps this profile's installed archives on record, so another profile's sign-out leaves them.
        void installedArchives().then(keep => keep && recordInstalled(config.cachePath, keep)).catch(() => { });
        await teamWorkspaceProvisioner.provision(client.current()?.teams ?? [], workspaces);
        await refreshOwnedWorkspaces();
        reconcileAccess();
    }, () => knowledge.sync().catch(error => { ctx.logger.warn('%s', error.message); }));
    /** Whether DSH offers a local model here, as its own catalogue decides: a provider with no key lists none. */
    const localCallable = async (selection) => {
        if (!ctx.llm.listProviders().some(provider => provider.id === selection.provider))
            return false;
        try {
            return (await ctx.llm.listModels(selection.provider)).some(model => model.id === selection.model);
        }
        catch {
            return false;
        }
    };
    /**
     * A cloud computer (tokenFile) has no local key, so a session with no model, or one it cannot call (DSH's own
     * default among them), answers with the team's first model that can run. Called as a session is made and before a prompt.
     */
    const adoptTeamModel = async (agent) => {
        if (!config.tokenFile || agent.status !== 'idle')
            return;
        const current = agent.model.current(), snapshot = client.current();
        if (isTeamProvider(current?.provider) || (current && await localCallable(current)) || !snapshot)
            return;
        const fallback = snapshot.teams.find(t => t.teamId === sessionTeam(agent))?.configs.find((c) => c.kind === 'model' && !modelLimitProblem(c));
        if (fallback && agent.status === 'idle')
            selectTeamModel(agent, fallback);
    };
    const readiness = async (agent, fresh = false) => {
        assertSessionAccess(agent);
        const selection = agent.model.current();
        if (!selection)
            throw new PhoneSessionError('model_unavailable', 'No model is selected. Choose a local model, or run /teamwork-cli use <id>.');
        if (!isTeamProvider(selection.provider) && !await localCallable(selection))
            throw new PhoneSessionError('model_unavailable', 'The session’s model is not available on this computer (it has no key here). Choose another model.');
        if (isTeamProvider(selection.provider)) {
            if (!client.authenticated())
                throw new PhoneSessionError('not_authenticated', 'Not signed in to the team model, or the sign-in expired. Sign in again in the Teamwork panel.');
            if (fresh) {
                try {
                    await configSync.sync();
                }
                catch {
                    throw new PhoneSessionError('unavailable', 'Could not verify team access. Check the connection and the Teamwork panel, and sign in again if needed.');
                }
            }
            const item = selectedModel(selection);
            if (!item)
                throw new PhoneSessionError('model_unavailable', 'The team model was removed. Choose an available model.');
            const limit = modelLimitProblem(item);
            if (limit)
                throw new PhoneSessionError('model_unavailable', limit);
        }
        const preset = activePreset(agent);
        if (preset) {
            const saved = stamps.get(String(agent.id));
            if (saved && !sameRevision(saved, preset))
                throw new PhoneSessionError('preset_changed', 'The resumed session’s preset version differs. Run /teamwork-cli new <presetId>.');
            const missing = requirements(agent, preset).filter(t => t.required && ['missing', 'unknown'].includes(t.state));
            if (missing.length)
                throw new PhoneSessionError('missing_tools', `Required tools are missing: ${missing.map(t => t.name).join(', ')}; run /teamwork-cli info for install guidance.`);
        }
    };
    const actions = new TaskActions(agent => readiness(agent, true), agent => {
        const model = agent.model.current(), usesTeam = isTeamProvider(model?.provider) || !!activePreset(agent);
        return JSON.stringify({ live: ctx.agents.get(agent.id) === agent, seq: agent.session.seq, model, preset: stamps.get(String(agent.id)),
            ...(usesTeam ? { team: client.current(), authenticated: client.authenticated(), authRevision: client.sessionRevision() } : {}) });
    });
    const pendingInstalls = new Map();
    // The phone's way in (dsh-teamwork-premium ADR 0008): open only while signed in, and only to a server that runs a relay.
    // Phones paired with this computer, as the relay last listed them; re-read on connecting and whenever one is paired or revoked.
    let phones = [];
    // A paired phone's calls, replayed against this DSH's own web server through the allow-list; set where DSH serves web.
    let launchUrl;
    // The owner's PIN lock (src/pin-lock.ts).
    const sidebarPreferences = new SidebarPreferencesStore(sidebarPath(config.cachePath));
    const pins = new PinStore(pinsPath(config.cachePath));
    // The owner's native Web switch (src/web-relay.ts), and what keeps it from working while on.
    const nativeWeb = NativeWebSwitch.beside(config.cachePath);
    const webTunnels = new WebTunnels();
    // The platform grants the owner interface to the host's own account, not its teammates.
    const workspacePermitsNativeWeb = () => localAccess.isPersonalTeamOwner(client.rawCurrent()) || nativeWebAvailable(true, remoteWorkspaceAccess() !== undefined);
    const nativeWebBlocked = async () => await pins.enabled() ? 'pin' : !launchUrl ? 'web' : !workspacePermitsNativeWeb() ? 'workspace' : undefined;
    /**
     * Where a session may be started from a phone or the console: the directory DSH was started in, then DSH's own
     * workspaces. A new device with no session yet has no other way to name one.
     */
    let workspaces;
    ctx.inject(['workspaceRegistry'], (scoped) => {
        scoped.effect(() => {
            workspaces = scoped.workspaceRegistry;
            return () => { workspaces = undefined; };
        });
    });
    const directories = () => startDirectories(process.cwd(), workspaces?.list() ?? []);
    /** DSH's permission presets and its command registry, where it composes them (src/phone-permission.ts). */
    const offers = new FullAccessOffers();
    const permissionPresets = () => ctx.get('permissionPresets');
    let commandRegistry;
    /** Each synced team's default workspace here (src/team-workspaces.ts), where a phone or the console starts a session. */
    const teamWorkspaces = new TeamWorkspaces(teamWorkspacesPath(config.cachePath));
    const teamWorkspaceProvisioner = new TeamWorkspaceProvisioner(teamWorkspaces, id => localAccess.workspacePath(client.rawCurrent(), id), (team, error) => {
        ctx.logger.warn('Could not synchronize workspace for team %s (%s): %s', team.teamName, team.teamId, error.message);
    }, (id, registry) => localAccess.prepareWorkspace(client.rawCurrent(), id, registry.list()));
    /**
     * Each team's own workspace on this computer, the folder whose sessions work for it (src/team-workspaces.ts `owned`),
     * read again after each sync and each change of a workspace. Never DSH's shared default folder.
     */
    const sharedDirectory = () => workspaces?.list().find(workspace => workspace.title === 'default-workspace')?.path;
    let ownedWorkspaces = Promise.resolve({});
    const refreshOwnedWorkspaces = () => {
        const snapshot = client.rawCurrent(), ids = (client.current()?.teams ?? []).map(team => team.teamId);
        ownedWorkspaces = teamWorkspaces.owned(ids, directories(), sharedDirectory(), id => snapshot?.teams.some(team => team.teamId === id) ? localAccess.workspacePath(snapshot, id) : undefined).catch(error => {
            ctx.logger.warn('Could not read the team workspaces: %s', error.message);
            return {};
        });
        return ownedWorkspaces;
    };
    ctx.inject(['workspaceRegistry'], scoped => scoped.effect(() => { void refreshOwnedWorkspaces(); return () => { }; }));
    /**
     * Where a team that has not chosen lands: DSH's own first-use workspace, which DSH recognises by this title
     * (`DEFAULT_WORKSPACE_DIRECTORY`, @deepseek-ai/dsh-api-workspace-controller), else DSH's first workspace, else the
     * directory DSH started in. A workspace lists its sessions under it; the start directory leaves them Ungrouped.
     */
    const fallbackDirectory = () => {
        const list = workspaces?.list() ?? [];
        return (list.find(workspace => workspace.title === 'default-workspace') ?? list[0])?.path ?? directories()[0];
    };
    const resolveTeamDirectories = (ids) => {
        const snapshot = client.rawCurrent();
        return teamWorkspaces.defaults(ids, directories(), fallbackDirectory(), id => snapshot?.teams.some(team => team.teamId === id) ? localAccess.workspacePath(snapshot, id) : undefined);
    };
    const teamDirectories = () => resolveTeamDirectories((client.current()?.teams ?? []).map(team => team.teamId));
    const readAccountAccess = async () => {
        const access = await localAccess.read(client.rawCurrent(), workspaces?.list() ?? []);
        const defaults = await resolveTeamDirectories(access.teams.map(team => team.id));
        return { ...access, teams: access.teams.map(team => ({ ...team, workspace: defaults[team.id] })) };
    };
    const remoteWorkspaceAccess = () => {
        try {
            return localAccess.policy(client.rawCurrent(), workspaces?.list() ?? []);
        }
        catch {
            return { allowed: new Set(), workspaces: [] };
        }
    };
    const remoteDirectories = async () => {
        const defaults = await teamDirectories(), policy = remoteWorkspaceAccess();
        if (!policy)
            return { directories: directories(), teamDirectories: defaults };
        const paths = new Set(policy.workspaces.flatMap(w => policy.allowed.has(w.id) && w.path ? [w.path] : []));
        const preferred = {};
        for (const team of client.current()?.teams ?? []) {
            const own = localAccess.workspacePath(client.rawCurrent(), team.teamId);
            const saved = defaults[team.teamId];
            const registered = (saved && [...paths].find(path => sameWorkspace(path, saved))) || (own && [...paths].find(path => sameWorkspace(path, own)));
            if (registered)
                preferred[team.teamId] = registered;
        }
        return { directories: [...paths], teamDirectories: preferred };
    };
    let skillService;
    ctx.inject(['tools'], child => {
        if (typeof child.tools.include !== 'function')
            return;
        const service = installSkillService(child, {
            client, directory: paths.skillService, lookup: id => sessionAgent(id),
            async ready(agent) { await adoptTeamModel(agent); await readiness(agent, true); },
            bind(sessionId, teamId) {
                const agent = sessionAgent(sessionId);
                if (!agent)
                    throw new PhoneSessionError('not_found');
                bindSessionTeam(agent, teamId);
            },
            scope(agent) {
                assertSessionAccess(agent);
                const accountId = client.knowledgeOwner(), model = agent.model.current();
                if (!client.authenticated() || !accountId)
                    throw new PhoneSessionError('not_authenticated');
                if (!model)
                    throw new PhoneSessionError('model_unavailable');
                const subagents = child.get('subagents');
                if (agent.session.header.delegationDepth || (subagents ? subagents.rootOf(agent) !== agent : agent.session.header.parentSession))
                    throw new PhoneSessionError('not_found');
                const team = sessionTeams.get(String(agent.id));
                return { accountId, epoch: client.sessionRevision(), sessionId: String(agent.id), ...(team ? { team } : {}),
                    provider: model.provider, model: model.model,
                    teams: (client.current()?.teams ?? []).map(t => ({ id: t.teamId, name: t.teamName, icon: teamIconAddress(t.teamIcon, client.endpoint) })) };
            },
        });
        child.effect(() => { skillService = service; return () => { if (skillService === service)
            skillService = undefined; }; });
    });
    const bridge = new WorkspaceBridge({
        teamVerificationPending: () => client.teamVerificationPending(),
        awaitTeamVerification: signal => client.awaitTeamVerification(signal),
        sessionHistory: () => ctx.get('sessionQuery'),
        remoteWorkspaces: remoteWorkspaceAccess,
        allowedModel,
        launchUrl: () => launchUrl?.(),
        attachments: ctx.get('attachments'),
        // A registry that has not opened yet has no sets to read: the list goes unmarked, as from an older DSH.
        marks: () => {
            try {
                return workspaces && {
                    pinned: workspaces.pinnedSessionIds,
                    archived: workspaces.archivedSessionIds,
                    workspaces: workspaces.list(),
                };
            }
            catch {
                return undefined;
            }
        },
        workspaceAt: (path) => workspaces?.list().find(workspace => workspace.path === path)?.id,
        send: (frame) => security.send(frame),
        log: (message, error) => ctx.logger.warn('%s: %s', message, error?.message ?? ''),
        session: {
            commands: phoneCommands(() => ctx.get('commands'), id => sessionAgent(id)),
            async skillRequest(method, request, admitted, pairingId, signal) {
                if (!skillService)
                    throw new PhoneSessionError('unavailable');
                return skillService.request(method, request, admitted, pairingId, signal);
            },
            async configuration(sessionId) {
                const agent = sessionAgent(sessionId);
                if (sessionId && !agent)
                    throw new PhoneSessionError('busy');
                const state = await panel.state(sessionId);
                const roster = await ctx.agentPresets.remoteExportList();
                const presets = permissionPresets();
                const images = (await Promise.all(ctx.llm.listProviders().filter(({ id }) => allowedModel(id)).map(async ({ id }) => {
                    const models = await ctx.llm.listModels(id).catch(() => []);
                    return models.filter(model => model.inputModalities?.includes('image'))
                        .map(model => ({ provider: id, model: model.id }));
                }))).flat();
                const directories = await remoteDirectories();
                const imageModels = images.filter(model => allowedModel(model.provider, model.model));
                const selected = agent?.model.current();
                return { presets: phonePresets(state, [...roster.presets]), ...directories, imageModels,
                    ...(skillService ? { teamworkSkillV1: true } : {}), ...(ctx.get('commands')?.list ? { nativeCommandsV1: true } : {}),
                    // A session's permission preset and those a remote device may pick; none where DSH composes no presets.
                    permissions: presets ? phonePermissions(presets, agent?.session, agent && agent.status !== 'idle' ? offers.offer(agent.session, presets) : undefined) : null,
                    // A session's files can be browsed, read only (src/phone-files.ts).
                    files: true,
                    current: agent ? {
                        sessionId: String(agent.id), cwd: agent.session.header.cwd,
                        agentPreset: ctx.agentPresets.presetForSession(agent.session), model: selected && allowedModel(selected.provider, selected.model) ? selected : null,
                        started: state.session?.started ?? false, running: agent.status !== 'idle',
                    } : null };
            },
            async selectModel(request) {
                const agent = sessionAgent(request.sessionId);
                if (!agent)
                    throw new PhoneSessionError('not_found');
                if (agent.status !== 'idle' || agent.inbox.nextTurn.length || agent.inbox.nextStep.length)
                    throw new PhoneSessionError('busy');
                const selection = { provider: request.provider, model: request.model, ...(request.reasoningEffort ? { reasoningEffort: ReasoningEffortId(request.reasoningEffort) } : {}) };
                try {
                    assertSessionAccess(agent, selection);
                    const model = (await ctx.llm.listModels(selection.provider)).find(model => model.id === selection.model);
                    if (!model)
                        throw new Error('Unavailable model');
                    await ctx.llm.resolveCallConfig(selection);
                    if (agent.status !== 'idle' || agent.inbox.nextTurn.length || agent.inbox.nextStep.length)
                        throw new PhoneSessionError('busy');
                    assertSessionAccess(agent, selection);
                    agent.model.select(selection);
                    return { selected: agent.model.current() };
                }
                catch (error) {
                    if (error instanceof PhoneSessionError)
                        throw error;
                    throw new PhoneSessionError('model_unavailable');
                }
            },
            // A computer's settings page reads what is installed here; installing stays in the panel (ADR 0103).
            // The team's server refusing this member (not in the team, removed) is not a computer out of reach.
            catalogue: teamId => panel.catalog(teamId).catch((error) => {
                if (!client.authenticated())
                    throw new PhoneSessionError('not_authenticated');
                const message = error.message;
                throw new PhoneSessionError(/\((403|404)\)/.test(message) ? 'not_found' : 'unavailable', message);
            }),
            async selectPermission(request) {
                const agent = sessionAgent(request.sessionId);
                if (!agent)
                    throw new PhoneSessionError('not_found');
                const presets = permissionPresets();
                if (!presets)
                    throw new PhoneSessionError('unavailable');
                if (request.offerId !== undefined) {
                    if (agent.status === 'idle' || !offers.consume(agent.session, presets, request.preset, request.offerId))
                        throw new PhoneSessionError('busy');
                    return { current: presets.current(agent.session) };
                }
                if (agent.status !== 'idle' || agent.inbox.nextTurn.length || agent.inbox.nextStep.length)
                    throw new PhoneSessionError('busy');
                if (!commandRegistry)
                    throw new PhoneSessionError('unavailable');
                if (!phonePermissions(presets).options.some(item => item.id === request.preset))
                    throw new PhoneSessionError('invalid_request');
                // The way DSH's own picker switches it: its `/permission` command, logged in the session like any other.
                const run = await commandRegistry.execute(agent, `/permission ${request.preset}`, [], AbortSignal.timeout(10_000));
                if (!run || run.result.kind !== 'success')
                    throw new PhoneSessionError('unavailable');
                return { current: presets.current(agent.session) };
            },
            workspaceChanges() {
                const candidate = ctx.get('workspaceChanges');
                if (candidate && typeof candidate === 'object' && 'summary' in candidate && typeof candidate.summary === 'function'
                    && 'diff' in candidate && typeof candidate.diff === 'function') {
                    return candidate;
                }
                return undefined;
            },
            officeKit() {
                const candidate = ctx.get('officeKit');
                if (candidate && typeof candidate === 'object' && 'convert' in candidate && typeof candidate.convert === 'function') {
                    return candidate;
                }
                return undefined;
            },
            async fileRoot(sessionId) {
                const agent = sessionAgent(sessionId);
                const cwd = agent?.session.header.cwd;
                if (!cwd)
                    throw new PhoneSessionError('not_found');
                return cwd;
            },
            accepted(sessionId, requestId) {
                const agent = sessionAgent(sessionId);
                if (!agent)
                    return false;
                const matches = (source) => typeof source === 'object' && source !== null && 'kind' in source && source.kind === 'user' && 'rpcId' in source && source.rpcId === requestId;
                return [...agent.inbox.nextTurn, ...agent.inbox.nextStep].some(message => matches(message.source)) || agent.session.snapshotEvents().some(event => event.type === 'user/message' && matches(event.data.source));
            },
            async checkImages(sessionId) {
                const selection = sessionAgent(sessionId)?.model.current();
                if (selection) {
                    const models = await ctx.llm.listModels(selection.provider).catch(() => []);
                    if (models.some(model => model.id === selection.model && model.inputModalities?.includes('image')))
                        return;
                }
                throw new PhoneSessionError('image_model_unsupported');
            },
            async check(sessionId) {
                const agent = sessionAgent(sessionId);
                if (!agent)
                    throw new PhoneSessionError('not_found');
                // DSH admits prompts to its durable inbox while running; only model and preset readiness gate submission.
                await adoptTeamModel(agent);
                await readiness(agent, true);
            },
        },
    });
    let keyScope;
    const phoneKeys = new PhoneKeys(paths.phoneKeys);
    ctx.inject(['skills'], registerBundledSkills);
    ctx.inject(['mcpManager'], child => {
        connectors.attachManager(child.get('mcpManager'));
        child.effect(() => () => { connectors.attachManager(undefined); });
    });
    ctx.inject(['credentials'], child => {
        connectors.attach(child.get('credentials'));
        void connectors.refresh(client.authenticated() ? client.platformCredential() : undefined, client.endpoint, () => client.connectors());
        child.effect(() => () => { connectors.attach(undefined); });
    });
    ctx.inject(['web'], child => search.attach(child));
    // The legacy tools must recheck the boundary inside their handlers, even if a policy skips middleware.
    const ordinaryTeam = (agent) => {
        if (skillService?.restricted(agent))
            throw new PhoneSessionError('unavailable');
        return sessionTeam(agent);
    };
    // Artifacts an agent publishes (src/artifact-tool.ts), for the signed-in member.
    ctx.inject(['tools'], child => registerArtifactTool(child, { client, team: ordinaryTeam }));
    // Team knowledge: every session is told where the copy is while it holds a document, and proposes changes with the tool.
    ctx.inject(['tools'], child => registerKnowledgeTool(child, { client, knowledge, team: ordinaryTeam }));
    ctx.inject(['tools'], child => registerLoopTool(child, { client, team: ordinaryTeam }));
    // What an agent does through a team connector waits for the member unless the server marks it read-only.
    ctx.inject(['tools'], child => registerConnectorApproval(child, {
        connectors: agent => { const teamId = sessionTeam(agent); return teamId ? connectors.connected(teamId) : []; },
        token: () => client.authenticated() ? client.platformCredential() : undefined,
    }));
    /** Why the session's team model cannot run, for the current-session card; nothing for a model that can. */
    const modelProblem = (selection) => {
        const model = isTeamProvider(selection.provider) ? teamModel(client.current(), teamIdOf(selection.provider), selection.model) : undefined;
        if (!model)
            return {};
        const offline = offlineModel(model), unsized = unsizedModel(model);
        return offline !== undefined ? { problem: { kind: 'offline', name: offline } }
            : unsized !== undefined ? { problem: { kind: 'noContextWindow', name: unsized } } : {};
    };
    /** A session with a team reads its own team's folder only (src/session-team.ts); '' while it holds none. */
    const teamKnowledgeGuide = (teamId) => {
        const folder = knowledge.guideFolder(teamId);
        const team = client.current()?.teams.find(team => team.teamId === teamId)?.teamName;
        return team ? knowledgeGuide({ team, folder: folder ?? '' }) : '';
    };
    const security = new PhoneSecurity({
        keys: phoneKeys,
        scope: () => {
            const revision = client.sessionRevision();
            if (!keyScope || keyScope.revision !== revision) {
                const value = client.profile().then(profile => `${client.endpoint}|${profile.id}`);
                keyScope = { revision, value };
                void value.catch(() => { if (keyScope?.value === value)
                    keyScope = undefined; });
            }
            return keyScope.value;
        },
        send: frame => relay.send(frame), forward: frame => bridge.handle(frame),
        confirm: async (id) => { await relay.request({ t: 'decide', pairingId: id, accept: true }); },
        changed: () => { },
        error: error => ctx.logger.warn('phone security: %s', error.message),
        pins,
        pinRequired: () => pins.enabled(),
    });
    // Called after a local policy or membership change, not after an unchanged periodic sync.
    // Revoke affected local access immediately; a changed team list does not replace the relay socket.
    let accessSignature;
    const reconcileAccess = () => {
        if (client.teamVerificationPending())
            return;
        const policy = remoteWorkspaceAccess();
        const signature = JSON.stringify([client.endpoint, client.sessionRevision(), client.current()?.teams.map(t => t.teamId).sort(), policy ? [...policy.allowed].sort() : null]);
        if (signature === accessSignature)
            return;
        accessSignature = signature;
        views.clear();
        files.clear();
        pendingInstalls.clear();
        bridge.dropAll();
        webTunnels.endAll();
    };
    const relay = new RelayLink({
        endpoint: () => client.endpoint,
        // A token from tokenFile belongs to a cloud computer, which the server reaches directly; it never opens the relay.
        token: () => !config.tokenFile && client.authenticated() ? client.platformCredential() : undefined,
        teams: () => client.current()?.teams.map(team => team.teamId) ?? [],
        clientIdPath: relayClientIdPath(config.cachePath),
        webAvailable: async () => !config.tokenFile && await nativeWeb.on() && !await nativeWebBlocked(),
        onWebDial: (url, id, signal) => {
            void (async () => {
                const launch = launchUrl?.();
                if (launch && await nativeWeb.on() && !await nativeWebBlocked() && workspacePermitsNativeWeb())
                    await connectWebRelay(launch, url, id, signal, webTunnels);
            })().catch(() => ctx.logger.debug('desktop web relay connection failed'));
        },
        onStatus: (status) => {
            ctx.logger.debug('relay: %s', status);
            if (status === 'connected')
                void readPhones();
            // Reconnecting, the devices last listed stay for the panel to show, dimmed; off or refused (a sign-out among
            // them), the list goes with the account it belonged to.
            // An unlock outlives the socket (src/phone-security.ts): reconnecting keeps it, leaving the server does not.
            else {
                if (status !== 'connecting') {
                    phones = [];
                    security.reset();
                }
                else
                    security.drop();
                bridge.dropAll();
            }
        },
        onEvent: () => void readPhones(),
        onForward: (frame) => void security.handle(frame),
    });
    const readPhones = async () => {
        try {
            phones = pairingSchema.array().parse(await relay.request({ t: 'pairings' }));
            await security.reconcile(phones.map((phone) => phone.id));
        }
        catch (error) {
            ctx.logger.warn('Could not read the paired phones: %s', error.message);
        }
    };
    const phoneError = (error) => {
        if (error instanceof RelayError && error.code === 'not_found')
            throw new Error(say('phone.notFound'));
        throw new Error(say(relay.status === 'connected' ? 'phone.relayBusy' : 'phone.relayOff'));
    };
    ctx.effect(() => () => relay.stop());
    // The phone's notifications (the server's docs/tech/relay.md, "Push notifications"): when an agent waits on its member,
    // tell the relay which session, and hand on to the answerers untouched. Prepended, so it is told even when one claims the request.
    const reportWaiting = (kind) => function (request, next) {
        const agent = request?.agent ?? this;
        if (agent?.id !== undefined)
            relay.send({ t: 'waiting' });
        return next();
    };
    const listen = ctx.on.bind(ctx);
    listen('user-questions/request', reportWaiting('question'), true);
    listen('approval/request', (request, next) => offers.track(request, () => reportWaiting('approval')(request, next)), true);
    // The loopback listener of the sign-in in progress, if any (src/login-callback.ts).
    let callback;
    const stopCallback = () => { callback?.close(); callback = undefined; };
    ctx.effect(() => () => stopCallback());
    const hostManaged = () => {
        if (config.tokenFile)
            throw new Error(say('auth.hostManaged'));
    };
    const authorize = async (code) => { hostManaged(); pendingInstalls.clear(); try {
        await client.completeLogin(code);
    }
    finally {
        await overlay.apply(client.current());
        reconcileAccess();
        relay.refresh();
    } stopCallback(); if (config.autoSync !== false)
        await configSync.sync(); };
    /** The sign-in page's address, and whether the code comes back by itself; without a listener it is pasted. */
    const beginLogin = async (manual = false) => {
        hostManaged();
        stopCallback();
        if (!manual)
            callback = await listenForCode(authorize).catch((error) => { ctx.logger.warn('Cannot receive the authorization code on this machine; it has to be pasted: %s', error.message); return undefined; });
        return { url: client.beginLogin(callback?.uri), automatic: callback !== undefined };
    };
    const restore = async () => {
        if (client.teamVerificationPending())
            return;
        await client.restore(!!config.tokenFile);
        if (client.teamVerificationPending())
            return;
        await knowledge.restore();
        try {
            await teamWorkspaceProvisioner.provision(client.current()?.teams ?? [], workspaces);
        }
        catch (error) {
            ctx.logger.warn('Could not restore team workspaces: %s', error.message);
        }
        if (client.teamVerificationPending())
            return;
        await overlay.apply(client.current());
        reconcileAccess();
        relay.refresh();
    };
    const logout = async () => { hostManaged(); pendingInstalls.clear(); stopCallback(); views.clear(); files.clear(); try {
        await client.logout();
    }
    finally {
        await nativeWeb.set(false);
        await overlay.apply();
        reconcileAccess();
        relay.refresh();
        await pruneTeamworkArchives();
    } };
    /**
     * Signing out removes the team's private plugin archives (src/package-archives.ts), except those an installed bundle
     * still names as its source: the host reads that file again on a later install or repair. Without the bundle list
     * nothing is removed, since an archive in use cannot be told from one that is not.
     */
    const pruneTeamworkArchives = async () => {
        try {
            const keep = await installedArchives();
            if (keep)
                await pruneArchives(config.cachePath, keep);
        }
        catch (error) {
            ctx.logger.warn('Could not remove Teamwork plugin archives after signing out: %s', error.message);
        }
    };
    /** The archives installed bundles name as their source; undefined without the host's plugin manager. */
    const installedArchives = async () => {
        const manager = ctx.get('pluginManager');
        if (!manager)
            return undefined;
        return new Set((await manager.listBundles()).map(bundle => archiveOf(bundle.source, config.cachePath)).filter((name) => !!name));
    };
    /** What signing out would remove and keep here, for the panel's confirmation; archives null when that is unknown. */
    const signOutPreview = async () => {
        const archives = await installedArchives().then(keep => keep ? archiveUsage(config.cachePath, keep) : null, () => null);
        return { teams: (client.current()?.teams ?? []).map(team => team.teamName), knowledgeDocuments: knowledge.count(), archives };
    };
    ctx.provide('dshTeamwork', {
        beginLogin, completeLogin: authorize,
        sync: () => configSync.sync(),
        status: () => configSync.status(),
        reload: restore,
        list: () => client.current(),
        logout,
    });
    /** Each bound agent's scope (`createScope(ctx, agent)`), which carries its team's skills, MCP servers and knowledge. */
    const mcpHost = await hostMcp(ctx);
    const teamScopes = new Map();
    const attachTeam = (agent, teamId) => {
        if (teamScopes.has(agent))
            return;
        const scope = mcpHost.createScope(ctx, agent);
        teamScopes.set(agent, scope);
        attachSessionTeam(scope.ctx, teamId, {
            knowledgeGuide: teamKnowledgeGuide,
            attachMcp: connectors.attachPreset.bind(connectors), mcpHost,
            attachSkills: (team, registry) => teamSkills.attachTeam(team, registry),
        });
    };
    const delegated = (agent) => !!(agent.session.header.delegationDepth || agent.session.header.parentSession);
    /** Binds the session once (platform ADR 0109) and gives the agent its team; another team is refused. */
    const bindSessionTeam = (agent, teamId) => {
        if (delegated(agent))
            throw new PhoneSessionError('not_found');
        try {
            sessionTeams.bind(String(agent.id), teamId).written.catch(error => ctx.logger.warn('Could not save the session team: %s', error.message));
        }
        catch (error) {
            if (error instanceof SessionTeamBound)
                throw new PhoneSessionError('invalid_request');
            throw error;
        }
        attachTeam(agent, teamId);
    };
    /**
     * The team a new or resumed session starts with: the one it was bound to, else its starting folder's, else (until
     * team presets are removed) its team preset's. A turn waits for it (`agent/request` above).
     */
    const sessionTeamsReady = new WeakMap();
    ctx.on('agent/created', ({ agent }) => {
        if (delegated(agent))
            return undefined;
        sessionTeamsReady.set(agent, (async () => {
            const saved = sessionTeams.get(String(agent.id));
            const cwd = agent.session.header.cwd;
            const teamId = saved ?? (cwd ? workspaceTeam(cwd, await ownedWorkspaces) : undefined) ?? activePreset(agent)?.teamId;
            if (!teamId || ctx.agents.get(agent.id) !== agent)
                return;
            if (saved)
                attachTeam(agent, teamId);
            else
                bindSessionTeam(agent, teamId);
        })().catch(error => { ctx.logger.warn('Could not bind the session to its team: %s', error.message); }));
        return undefined;
    });
    ctx.on('agent/disposed', ({ agent }) => {
        const scope = teamScopes.get(agent);
        teamScopes.delete(agent);
        void scope?.dispose();
    });
    /**
     * Comments a member sends from an artifact to one of their sessions (src/artifact-send.ts): every session on a team
     * preset is that member's agent for its team, and one long poll queues what is sent as the session's next message
     * through DSH's session controller, never steering a running turn. DSH without a controller registers none.
     */
    let sessionController;
    ctx.inject(['sessionController'], child => {
        child.effect(() => {
            const controller = child.sessionController;
            sessionController = (request, signal) => controller.prompt(request, signal);
            for (const agent of ctx.agents.list())
                registerForComments(agent);
            return () => { sessionController = undefined; };
        });
    });
    const artifactSends = new ArtifactSends({
        request: (method, path, query, body, signal) => client.teamApi(method, path, query, body, {}, signal),
        account: () => client.authenticated() ? client.sessionRevision() : undefined,
        computerKey: () => computerId(relayClientIdPath(config.cachePath)),
        archived: sessionId => workspaces?.archivedSessionIds.includes(sessionId) ?? false,
        async check(sessionId) {
            const agent = sessionAgent(sessionId);
            if (!agent)
                return; // cold: DSH resumes it to take the message
            await adoptTeamModel(agent);
            await readiness(agent, true);
        },
        get prompt() { return sessionController; },
        sessions: () => ctx.agents.list().flatMap(agent => commentAgent(agent) ?? []),
        log: (message, ...args) => ctx.logger.warn(message, ...args),
    });
    /** A session on a team preset as an agent for artifact comments; a subagent is none. */
    function commentAgent(agent) {
        const preset = activePreset(agent), header = agent.session.header;
        if (!preset || header.parentSession)
            return undefined;
        const cwd = header.cwd ?? '';
        return { sessionId: String(agent.id), teamId: preset.teamId, name: `${preset.name}${cwd ? ` · ${basename(cwd)}` : ''}`,
            workingDirectory: cwd, computer: hostname(), kind: config.tokenFile ? 'cloud' : 'dsh' };
    }
    function registerForComments(agent) {
        const session = sessionController && commentAgent(agent);
        if (!session)
            return;
        artifactSends.register(session).catch(error => ctx.logger.warn('Could not register the session for artifact comments: %s', error.message));
    }
    ctx.effect(() => {
        const stop = new AbortController();
        void artifactSends.run(stop.signal);
        return () => stop.abort();
    });
    // Selecting a team preset records its version; like DSH's own presets it leaves the session's model as it is.
    ctx.on('agent-preset/selected', (sessionId) => {
        const agent = ctx.agents.get(sessionId);
        if (!agent)
            return;
        const active = activePreset(agent);
        if (active) {
            if (!sameRevision(stamps.get(String(agent.id)), active))
                stamp(agent, active);
            // Until team presets are removed, choosing one binds a session that works for no team yet to its team.
            if (!sessionTeams.get(String(agent.id)) && !delegated(agent)) {
                try {
                    bindSessionTeam(agent, active.teamId);
                }
                catch (error) {
                    ctx.logger.warn('Could not bind the session to its team: %s', error.message);
                }
            }
        }
        else
            keep(stamps.clear(String(agent.id)));
        registerForComments(agent);
    });
    ctx.on('agent/created', ({ agent }) => {
        const preset = activePreset(agent);
        if (preset && !stamps.get(String(agent.id)))
            stamp(agent, preset);
        registerForComments(agent);
        adoptTeamModel(agent).catch(error => ctx.logger.warn('Could not choose a team model: %s', error.message));
        return undefined;
    });
    ctx.effect(() => async () => { await configSync.stop(); await overlay.apply(); });
    /** `/teamwork-cli use` and the panel's "use": a team model, or a preset before the session's first turn. */
    const useConfig = async (agent, id) => {
        const snapshot = client.current();
        const item = findConfig(snapshot, id), team = teamOf(snapshot, id);
        if (!item || !team || item.kind === 'plugin' || item.kind === 'skill')
            throw new Error(say('use.pick'));
        const limit = modelLimitProblem(item);
        if (limit)
            throw new Error(limit);
        if (item.kind === 'preset') {
            assertBlank(ctx.agents.turnBoundaryOf(agent.session));
            const candidate = { requiredTools: item.data.requiredTools ?? [], optionalTools: item.data.optionalTools ?? [] };
            const unavailable = requirements(agent, candidate).filter(t => t.required && ['missing', 'unknown'].includes(t.state));
            if (unavailable.length)
                throw new Error(say('use.missingTools', { tools: unavailable.map(t => t.name).join(', ') }));
            await ctx.agentPresets.select(agent, `team:${team.teamId}:${item.id}`);
            const active = activePreset(agent);
            if (active && !sameRevision(stamps.get(String(agent.id)), active))
                stamp(agent, active);
        }
        else
            selectTeamModel(agent, item);
        return { preset: item.kind === 'preset', text: say('use.done', { name: item.name }) };
    };
    /** Installs a pinned plugin disabled, enables it only when it adds configuration and overrides nothing. Callers confirm first. */
    // `replace` is the member's confirmed choice to take out the bundle of the same name this profile has (one package,
    // one bundle in DSH) for the team's version; without it that bundle is never touched.
    const installPlugin = async (item, agent, replace = false) => {
        const spec = `${item.data.package}@${item.data.version}`;
        const epoch = client.sessionRevision(), signature = JSON.stringify(item);
        const manager = ctx.get('pluginManager');
        if (!manager)
            throw new Error(say('install.noManager'));
        const existing = (await manager.listBundles()).find(bundle => bundle.name === item.data.package);
        if (existing && (existing.installed || existing.enabled || existing.availability === 'installation')) {
            if (!replace || existing.availability !== 'profile')
                throw new Error(say('install.exists'));
            const removed = await manager.removeBundle(item.data.package);
            if (removed.error || ['failed', 'cancelled', 'overridden'].includes(removed.application))
                throw new Error(installFailureMessage(removed));
            for (const spec of [...restartRequired])
                if (spec.startsWith(`${item.data.package}@`))
                    restartRequired.delete(spec);
            // A removal DSH finishes only on restart leaves the old bundle in place: installing over it would fail half-way.
            const left = (await manager.listBundles()).find(bundle => bundle.name === item.data.package);
            if (left && (left.installed || left.enabled))
                throw new Error(say('replace.restart'));
        }
        const teamId = teamOf(client.current(), item.id)?.teamId;
        const target = item.data.packageId ? await client.downloadPackage(teamId, item.data.packageId, item.data.sha256) : spec;
        if (epoch !== client.sessionRevision() || JSON.stringify(pinnedPlugin(client.current(), item.id, item.data.version)) !== signature)
            throw new Error(say('install.changed'));
        const installed = await manager.installBundle(target, { saveExact: true, enabled: false });
        if (installed.error || ['failed', 'cancelled', 'overridden'].includes(installed.application))
            throw new Error(installFailureMessage(installed));
        const bundle = (await manager.listBundles()).find(bundle => bundle.name === item.data.package);
        if (!bundle || bundle.error || bundle.version !== item.data.version || bundle.overrides.length || bundle.rows.some(row => row.entryId !== undefined)) {
            throw new Error(say('install.notEnabled'));
        }
        const result = await manager.setBundleEnabled(item.data.package, true);
        if (result.error || ['failed', 'cancelled', 'overridden'].includes(result.application))
            throw new Error(result.error?.code ?? result.application);
        if (result.application === 'restart-required')
            restartRequired.add(spec);
        const refreshed = (await plugins()).find(p => p.id === item.id);
        const currentPreset = agent && activePreset(agent);
        const missingTools = agent && currentPreset ? requirements(agent, currentPreset).filter(t => t.required && ['missing', 'unknown'].includes(t.state)) : [];
        const toolSummary = currentPreset ? `Required tools of the current preset: ${missingTools.length ? missingTools.map(t => t.name).join(', ') + ' not available yet' : 'all registered (running them still needs the host’s permission)'}` : '';
        return [say(result.application === 'restart-required' ? 'install.restart' : 'install.done'), refreshed?.text ?? '', toolSummary].filter(Boolean).join('\n');
    };
    const sessionAgent = (sessionId) => sessionId ? ctx.agents.get(sessionId) : undefined;
    const panelPreviews = new Map();
    const panelPresetPreviews = new Map();
    // A packed skill is at most 5 MiB; a few are kept while the member reads what they would share.
    const panelSkillPreviews = new Map();
    // DSH's own skills folder: `skills/` in the agents root other agent tools share ($DSH_AGENTS_HOME, else ~/.agents),
    // as @deepseek-ai/dsh-home-paths resolves it. A skill is named by its folder there, so the panel never sends a path.
    const localSkillsDir = () => {
        const configured = process.env.DSH_AGENTS_HOME?.trim();
        const root = !configured ? joinPath(homedir(), '.agents') : configured === '~' || /^~[/\\]/.test(configured) ? joinPath(homedir(), configured.slice(1)) : configured;
        return joinPath(root, 'skills');
    };
    const readLocalSkills = async () => {
        let entries;
        try {
            entries = await readdir(localSkillsDir(), { withFileTypes: true });
        }
        catch (error) {
            if (error.code === 'ENOENT')
                return [];
            throw error;
        }
        const skills = await Promise.all(entries.filter(entry => entry.isDirectory()).map(async (entry) => {
            let text;
            try {
                text = await readFile(joinPath(localSkillsDir(), entry.name, 'SKILL.md'), 'utf8');
            }
            catch {
                return undefined;
            }
            try {
                const front = parseSkill(text);
                return { id: entry.name, name: front.name, description: front.description, shareable: true };
            }
            catch (error) {
                return { id: entry.name, name: entry.name, description: '', shareable: false, problem: error.message };
            }
        }));
        // A skill the `skills` CLI installed from a public source (vercel-labs' find-skills, say) is recorded in its lock
        // file beside the folder; it is somebody else's, so it is neither listed nor shared.
        const lock = await readFile(joinPath(localSkillsDir(), '..', '.skill-lock.json'), 'utf8').then(text => JSON.parse(text), () => ({ skills: {} }));
        const fetched = new Set(Object.keys(lock.skills ?? {}));
        const own = skills.filter((skill) => !!skill && !fetched.has(skill.id)).sort((a, b) => a.name.localeCompare(b.name));
        return [...own, ...teamSkills.local().map(skill => ({ ...skill, shareable: false }))];
    };
    const discardPanelPreview = async (id) => {
        const saved = panelPreviews.get(id);
        if (!saved)
            return;
        panelPreviews.delete(id);
        await rm(saved.plugin.directory, { recursive: true, force: true });
    };
    ctx.effect(() => async () => {
        await Promise.all([...panelPreviews.values()].map(preview => rm(preview.plugin.directory, { recursive: true, force: true })));
        panelPreviews.clear();
        panelPresetPreviews.clear();
    });
    const panel = {
        selfUpdate: selfUpdater(() => ctx.get('pluginManager')),
        summary: teamId => client.summary(teamId),
        teamUsage: (teamId, days) => client.teamUsage(teamId, days),
        async catalog(teamId) {
            const [{ configs, catalogue, members }, profile] = await Promise.all([client.catalog(teamId), client.profile()]);
            const text = (value) => (typeof value === 'string' ? value : '');
            // The version this DSH runs of each item, from its last sync, which the catalogue just read may be ahead of.
            const here = new Map((client.current()?.teams.find(team => team.teamId === teamId)?.configs ?? []).map(c => [c.id, c.version]));
            const items = [...configs, ...catalogue.archived]
                .filter(c => (c.kind === 'preset' || c.kind === 'plugin' || c.kind === 'skill') && !c.builtin)
                .map((c) => {
                const member = c.assetOwnerId ? members.find(m => m.userId === c.assetOwnerId) : undefined;
                const install = catalogue.host ? catalogue.installs.find(i => i.configId === c.id && i.hostId === catalogue.host) : undefined;
                return {
                    id: c.id, kind: c.kind, name: c.name,
                    description: text(c.data.description) || (c.kind === 'plugin' ? `${text(c.data.package)}@${text(c.data.version)}` : ''),
                    version: c.version, updatedAt: c.updatedAt,
                    ...(text(c.data.avatar) ? { avatar: text(c.data.avatar) } : {}),
                    ...((c.kind === 'plugin' || c.kind === 'skill') && itemIcon.test(text(c.data.icon)) ? { icon: text(c.data.icon) } : {}),
                    author: c.assetOwnerId ? member?.name || (member?.handle ? `@${member.handle}` : '') : '',
                    authorPerson: member ? { id: member.userId, name: member.name ?? null, handle: member.handle ?? null, image: member.image ?? null } : undefined,
                    users: catalogue.users[c.id] ?? 0,
                    recommended: c.recommendedVersion ?? 0,
                    withdrawn: !!c.assetArchived,
                    mine: !!c.assetOwnerId && c.assetOwnerId === profile.id,
                    ...(c.kind === 'plugin' ? { package: text(c.data.package), packageVersion: text(c.data.version) } : {}),
                    ...(c.kind === 'skill' ? { skillName: text(c.data.name) } : {}),
                    ...(install ? { installed: install.mode === 'pinned' && install.version ? { mode: 'pinned', version: install.version } : { mode: 'latest' } } : {}),
                    // A preset or skill installed here whose version this DSH has not synced yet; a plugin waits
                    // for its own confirmation instead.
                    ...(install && c.kind !== 'plugin' && here.has(c.id) && here.get(c.id) !== (install.mode === 'pinned' && install.version ? install.version : c.version)
                        ? { running: here.get(c.id) } : {}),
                };
            })
                // A withdrawn item is listed only to its author and where this computer still has it.
                .filter(item => !item.withdrawn || item.installed || item.mine)
                .sort((a, b) => Number(b.recommended > 0) - Number(a.recommended > 0) || b.users - a.users || a.name.localeCompare(b.name));
            // What is behind here syncs now rather than at the next interval; the panel reads the catalogue again after it.
            if (items.some(item => item.running !== undefined))
                configSync.sync().catch(error => ctx.logger.warn('Could not sync the team configuration: %s', error.message));
            return items;
        },
        async localPlugins() {
            return (await readLocalPlugins()).map(({ directory: _directory, ...plugin }) => plugin);
        },
        async preparePluginShare(teamId, name, version) {
            const team = client.current()?.teams.find(item => item.teamId === teamId);
            if (!client.authenticated() || !team)
                throw new Error(say('summary.team'));
            const local = (await readLocalPlugins()).find(plugin => plugin.name === name && plugin.version === version);
            if (!local)
                throw new Error(say('share.changed'));
            if (!local.shareable || !local.directory)
                throw new Error(say('share.unavailable'));
            const epoch = client.sessionRevision();
            const plugin = await preparePackage(local.directory, new AbortController().signal);
            try {
                if (plugin.package !== name || plugin.version !== version)
                    throw new Error(say('share.changed'));
                const [catalog, profile] = await Promise.all([client.catalog(teamId), client.profile()]);
                if (epoch !== client.sessionRevision() || client.current()?.teams.find(item => item.teamId === teamId)?.role !== team.role)
                    throw new Error(say('auth.changed'));
                const text = (value) => typeof value === 'string' ? value : '';
                const targets = catalog.configs
                    .filter(config => config.kind === 'plugin' && (config.assetOwnerId === profile.id || team.role === 'admin' && !config.assetOwnerId))
                    .map(config => ({
                    id: config.id, name: config.name, version: config.version, description: text(config.data.description),
                    package: text(config.data.package), packageVersion: text(config.data.version),
                }));
                const target = targets.find(item => item.package === plugin.package);
                if (panelPreviews.size >= 20) {
                    const oldest = panelPreviews.keys().next().value;
                    if (typeof oldest === 'string')
                        await discardPanelPreview(oldest);
                }
                const previewId = crypto.randomUUID();
                panelPreviews.set(previewId, { plugin, epoch, teamId });
                return {
                    previewId, teamId, package: plugin.package, version: plugin.version, sha256: plugin.sha256, size: plugin.size, files: plugin.files,
                    name: target?.name ?? local.title, description: target?.description ?? local.description, targetId: target?.id ?? '', targets,
                };
            }
            catch (error) {
                await rm(plugin.directory, { recursive: true, force: true }).catch(cleanupError => ctx.logger.warn('Could not discard a prepared plugin: %s', cleanupError.message));
                throw error;
            }
        },
        async sharePlugin(input) {
            const saved = panelPreviews.get(input.previewId);
            if (!saved || saved.teamId !== input.teamId || saved.epoch !== client.sessionRevision())
                throw new Error(say('share.previewUnavailable'));
            const bytes = await readFile(saved.plugin.path);
            const published = zod.object({ id: zod.string().min(1), version: zod.number().int().min(1) }).parse(await client.publishPlugin(input.teamId, bytes, saved.plugin.sha256, { name: input.name, description: input.description, configId: input.configId, baseVersion: input.baseVersion }, new AbortController().signal));
            panelPreviews.delete(input.previewId);
            await rm(saved.plugin.directory, { recursive: true, force: true }).catch(error => ctx.logger.warn('Could not discard a published plugin: %s', error.message));
            let synced = true;
            try {
                await configSync.sync();
            }
            catch {
                synced = false;
            }
            return { configId: published.id, configVersion: published.version, selected: !input.configId, synced };
        },
        discardPluginShare: discardPanelPreview,
        localPresets: readLocalPresets,
        async preparePresetShare(teamId, localId) {
            const team = client.current()?.teams.find(item => item.teamId === teamId);
            if (!client.authenticated() || !team)
                throw new Error(say('summary.team'));
            const local = (await readLocalPresets()).find(preset => preset.id === localId);
            if (!local?.shareable)
                throw new Error(local?.problem ?? say('preset.localUnavailable'));
            const config = localPresetDraft(localId), epoch = client.sessionRevision();
            const [catalog, profile] = await Promise.all([client.catalog(teamId), client.profile()]);
            if (epoch !== client.sessionRevision())
                throw new Error(say('auth.changed'));
            const text = (value) => typeof value === 'string' ? value : '';
            const targets = catalog.configs
                .filter(item => item.kind === 'preset' && (item.assetOwnerId === profile.id || team.role === 'admin' && !item.assetOwnerId))
                .map(item => ({ id: item.id, name: item.name, version: item.version, description: text(item.data.description) }));
            const target = targets.find(item => item.name === config.name);
            if (panelPresetPreviews.size >= 20) {
                const oldest = panelPresetPreviews.keys().next().value;
                if (typeof oldest === 'string')
                    panelPresetPreviews.delete(oldest);
            }
            const previewId = crypto.randomUUID();
            panelPresetPreviews.set(previewId, { config, epoch, teamId, localId });
            return {
                previewId, teamId, localId, targetId: target?.id ?? '', targets,
                config: { ...config, name: target?.name ?? config.name, data: { ...config.data, description: target?.description ?? config.data.description } },
            };
        },
        async sharePreset(input) {
            const saved = panelPresetPreviews.get(input.previewId);
            if (!saved || saved.teamId !== input.teamId || saved.epoch !== client.sessionRevision())
                throw new Error(say('preset.previewUnavailable'));
            const config = {
                ...saved.config, name: input.name, memberAsset: true,
                data: { ...saved.config.data, description: input.description },
            };
            const result = await client.assistantChange(input.teamId, input.configId ? 'updateConfig' : 'createConfig', input.configId ? { ...config, id: input.configId, version: input.baseVersion } : config, new AbortController().signal);
            const published = zod.object({ id: zod.string().min(1), version: zod.number().int().min(1) }).parse(result);
            panelPresetPreviews.delete(input.previewId);
            let synced = true;
            try {
                await configSync.sync();
            }
            catch {
                synced = false;
            }
            return { configId: published.id, configVersion: published.version, selected: !input.configId, synced };
        },
        discardPresetShare: async (previewId) => { panelPresetPreviews.delete(previewId); },
        localSkills: readLocalSkills,
        localMcp: async () => connectors.local(),
        async prepareSkillShare(teamId, localId) {
            if (!client.authenticated() || !client.current()?.teams.some(item => item.teamId === teamId))
                throw new Error(say('summary.team'));
            const local = (await readLocalSkills()).find(skill => skill.id === localId);
            if (!local?.shareable)
                throw new Error(local?.problem ?? say('skill.localUnavailable'));
            const dir = joinPath(localSkillsDir(), local.id);
            const epoch = client.sessionRevision();
            let archive, entries, front;
            try {
                archive = await packSkill(dir);
                entries = readSkillArchive(archive);
                front = parseSkill(entries.find(e => e.path === 'SKILL.md')?.bytes?.toString('utf8') ?? '');
            }
            catch (error) {
                throw new Error(say('skill.unpackable', { reason: error.message }));
            }
            const [catalog, profile] = await Promise.all([client.catalog(teamId), client.profile()]);
            if (epoch !== client.sessionRevision())
                throw new Error(say('auth.changed'));
            const text = (value) => typeof value === 'string' ? value : '';
            const targets = catalog.configs
                .filter(item => item.kind === 'skill' && item.assetOwnerId === profile.id)
                .map(item => ({ id: item.id, name: item.name, version: item.version, description: text(item.data.description) }));
            const target = catalog.configs.find(item => item.kind === 'skill' && item.assetOwnerId === profile.id && item.data.name === front.name);
            while (panelSkillPreviews.size >= 4)
                panelSkillPreviews.delete(panelSkillPreviews.keys().next().value);
            const previewId = crypto.randomUUID();
            panelSkillPreviews.set(previewId, { archive, epoch, teamId });
            return {
                previewId, teamId, skillName: front.name, description: front.description, size: archive.length,
                sha256: createHash('sha256').update(archive).digest('hex'), files: entries.filter(e => e.bytes).map(e => e.path),
                targetId: target?.id ?? '', targets,
            };
        },
        async shareSkill(input) {
            const saved = panelSkillPreviews.get(input.previewId);
            if (!saved || saved.teamId !== input.teamId || saved.epoch !== client.sessionRevision())
                throw new Error(say('skill.previewUnavailable'));
            const signal = new AbortController().signal;
            const uploaded = await client.uploadSkill(input.teamId, saved.archive, signal);
            const config = { kind: 'skill', name: input.name, memberAsset: true,
                data: { archiveId: uploaded.id, sha256: uploaded.sha256, name: uploaded.name, description: uploaded.description } };
            const result = await client.assistantChange(input.teamId, input.configId ? 'updateConfig' : 'createConfig', input.configId ? { ...config, id: input.configId, version: input.baseVersion } : config, signal);
            const published = zod.object({ id: zod.string().min(1), version: zod.number().int().min(1) }).parse(result);
            panelSkillPreviews.delete(input.previewId);
            let synced = true;
            try {
                await configSync.sync();
            }
            catch {
                synced = false;
            }
            // Sharing installs nothing, here or anywhere: the member installs it like any other team skill.
            return { configId: published.id, configVersion: published.version, selected: false, synced };
        },
        discardSkillShare: async (previewId) => { panelSkillPreviews.delete(previewId); },
        async here(teamId, id, keep) {
            await client.setHere(teamId, id, keep);
            await configSync.sync();
        },
        saveSidebar: value => sidebarPreferences.set(value),
        profile: () => client.profile(),
        updateProfile: input => client.updateProfile(input),
        async state(sessionId) {
            const status = configSync.status(), snapshot = client.current(), agent = sessionAgent(sessionId);
            // Inventory scans read the whole host. Share one within this response, never across requests.
            let inventory;
            const readInventory = () => inventory ??= readPluginInventory();
            const presets = [];
            for (const team of snapshot?.teams ?? [])
                for (const item of team.configs) {
                    if (item.kind !== 'preset')
                        continue;
                    const candidate = { requiredTools: item.data.requiredTools ?? [], optionalTools: item.data.optionalTools ?? [] };
                    presets.push({
                        id: item.id, teamId: team.teamId, teamName: team.teamName, name: item.name, version: item.version, updatedAt: item.updatedAt, ...(item.data.avatar ? { avatar: item.data.avatar } : {}), description: item.data.description ?? '',
                        assistant: item.builtin === 'team-assistant',
                        tools: agent ? requirements(agent, candidate) : toolReport(candidate, () => 'unknown'),
                    });
                }
            const selection = agent?.model.current(), active = agent && activePreset(agent), boundary = agent && ctx.agents.turnBoundaryOf(agent.session);
            const defaults = await teamDirectories();
            return {
                sidebar: await sidebarPreferences.get(),
                locale: panelLocale(),
                authRevision: client.sessionRevision(),
                authenticated: status.authenticated,
                teams: (snapshot?.teams ?? []).map(team => ({ id: team.teamId, name: team.teamName, icon: teamIconAddress(team.teamIcon, client.endpoint), role: team.role, consoleUrl: `${client.endpoint}/teams/${team.teamId}`, workspace: defaults[team.teamId] ?? null })),
                server: client.endpoint,
                defaultServer: serverAddress(config.apiEndpoint),
                sync: { auto: status.autoSync, running: status.syncing, lastSuccess: status.lastSuccess, lastError: status.lastError },
                knowledge: knowledge.status(),
                relay: relay.status,
                ownerPinEnabled: config.tokenFile ? undefined : await pins.enabled(),
                nativeWeb: config.tokenFile ? undefined : { enabled: await nativeWeb.on(), blocked: await nativeWebBlocked(), active: webTunnels.state },
                phones: await Promise.all(phones.map(async (phone) => ({ ...phone, ...await security.details(phone.id) }))),
                session: agent ? {
                    id: String(agent.id),
                    model: selection ? { provider: selection.provider, model: selection.model, team: isTeamProvider(selection.provider), ...modelProblem(selection) } : null,
                    preset: active ? { id: active.id, teamId: active.teamId, name: active.name, version: active.version } : null,
                    started: boundary.openTurnStartSeq !== null || boundary.lastTurn > 0,
                    produced: sessionProduced(agent.session.snapshotEvents()),
                } : null,
                presets: presets.sort((a, b) => Number(b.assistant) - Number(a.assistant)),
                models: (snapshot?.teams ?? []).flatMap(team => team.configs.flatMap(c => c.kind === 'model'
                    ? [{
                            id: c.id, teamId: team.teamId, teamName: team.teamName, name: c.name, version: c.version,
                            model: c.data.model,
                            contextWindow: c.data.contextWindow, maxTokens: c.data.maxTokens, vision: c.data.vision, reasoningEfforts: c.data.reasoningEfforts,
                            contextWindowMissing: !!unsizedModel(c), modelOffline: !!offlineModel(c),
                        }] : [])),
                plugins: (await plugins(readInventory)).map(plugin => {
                    const team = teamOf(snapshot, plugin.id);
                    return { ...plugin, teamId: team?.teamId, teamName: team?.teamName };
                }),
                skills: (snapshot?.teams ?? []).flatMap(team => team.configs.flatMap(c => c.kind === 'skill'
                    ? [{ id: c.id, teamId: team.teamId, teamName: team.teamName, name: c.name, skill: c.data.name, description: c.data.description, version: c.version, ...(c.data.icon ? { icon: c.data.icon } : {}) }] : [])),
            };
        },
        readAccess: readAccountAccess,
        async setAccess(change) {
            const raw = client.rawCurrent();
            const moved = await localAccess.set(raw, workspaces?.list() ?? [], change);
            if (moved && 'relocatedId' in change && (await teamWorkspaces.defaults([change.teamId], [moved.from], undefined))[change.teamId])
                await teamWorkspaces.set(change.teamId, moved.to);
            await refreshOwnedWorkspaces();
            reconcileAccess();
            if ('enabled' in change)
                relay.updateTeams();
            if ('mode' in change && await nativeWeb.on())
                relay.refresh();
            await overlay.apply(client.current());
            await knowledge.restrictAccess();
            if ('enabled' in change && change.enabled)
                await teamWorkspaceProvisioner.provision(client.current()?.teams ?? [], workspaces);
            return readAccountAccess();
        },
        async setWorkspace(teamId, path) {
            if (!client.current()?.teams.some(team => team.teamId === teamId))
                throw new Error(say('workspace.unknownTeam'));
            if (!directories().includes(path))
                throw new Error(say('workspace.unknownDirectory'));
            // Another team's dedicated folder, or DSH's shared default one, is never this team's (platform ADR 0108).
            const raw = client.rawCurrent();
            const refused = [sharedDirectory(), ...(raw?.teams ?? []).filter(team => team.teamId !== teamId).map(team => localAccess.workspacePath(raw, team.teamId))]
                .filter((path) => !!path);
            try {
                await teamWorkspaces.set(teamId, path, refused);
            }
            catch (error) {
                if (error instanceof WorkspaceTaken)
                    throw new Error(say('workspace.taken'));
                throw error;
            }
            await refreshOwnedWorkspaces();
        },
        login: beginLogin,
        authorize: (code) => authorize(code),
        sync: () => configSync.sync(),
        syncKnowledge: () => knowledge.sync(),
        acknowledgeKnowledgeRecovery: id => knowledge.acknowledgeRecovery(id),
        logout,
        signOutPreview,
        async searchKnowledge(teamId, query) {
            // The copy answers for the spaces it holds; the server for those the member chose not to sync, whose documents
            // it can open in the console but not cite here. A server that cannot search leaves the copy's answer alone.
            const status = knowledge.status();
            const held = new Set(status.spaces.filter(space => space.teamId === teamId && space.synced).map(space => space.id));
            const names = new Map(status.spaces.map(space => [space.id, space.name]));
            const [local, online] = await Promise.all([
                knowledge.search(teamId, query),
                [...query.trim()].length <= 100 && status.spaces.some(space => space.teamId === teamId && !space.synced)
                    ? client.searchKnowledgeOnline(teamId, query.trim()).catch(() => []) : Promise.resolve([]),
            ]);
            const seen = new Set(local.map(hit => hit.documentId));
            const more = online.filter(found => !held.has(found.spaceId) && !seen.has(found.id)).map(found => ({
                documentId: found.id, version: found.version, title: found.title,
                place: [names.get(found.spaceId) ?? found.spaceId, ...(found.heading ? [found.heading] : [])], snippet: found.snippet, online: true,
            }));
            return [...local, ...more];
        },
        async artifacts(teamId, list, before) {
            if (!client.current()?.teams.some(team => team.teamId === teamId))
                throw new Error(say('summary.team'));
            return client.listArtifacts(teamId, list, before, AbortSignal.timeout(15000));
        },
        async teamApi(method, path, query, body) {
            // The panel acts for the member themself, from this computer: the console's routes, by their method, and no other.
            if (!teamApiAllowed(method, path))
                throw new Error(say('request.invalid'));
            const teamId = teamApiTeam(path);
            if (teamId === null ? !client.authenticated() : !client.current()?.teams.some(team => team.teamId === teamId))
                throw new Error(say('summary.team'));
            const result = await client.teamApi(method, path, query, method === 'GET' || method === 'DELETE' ? undefined : body ?? {}, { actor: 'person', computer: hostname().slice(0, 64) });
            return path === 'attention' ? { ...result, body: visibleAttention(result.body, teamEnabled) } : result;
        },
        async artifactView(teamId, artifactId, version, parent) {
            if (!client.current()?.teams.some(team => team.teamId === teamId))
                throw new Error(say('summary.team'));
            if (!servingViews)
                throw new Error(say('artifacts.noView'));
            const view = await views.open(teamId, artifactId, version, parent);
            return { ...view, origin: servingViews() };
        },
        async knowledgeFiles(teamId, documentId) {
            if (!client.current()?.teams.some(team => team.teamId === teamId))
                throw new Error(say('summary.team'));
            if (!servingViews)
                throw new Error(say('artifacts.noView'));
            return { ...files.open(teamId, documentId), origin: servingViews() };
        },
        async knowledgeCopy(teamId, documentId) {
            if (!client.current()?.teams.some(team => team.teamId === teamId))
                throw new Error(say('summary.team'));
            return (await knowledge.read(teamId, documentId)) ?? null;
        },
        async knowledgeAttach(teamId, documentId, name, bytes) {
            if (!client.current()?.teams.some(team => team.teamId === teamId))
                throw new Error(say('summary.team'));
            return client.attachKnowledge(teamId, documentId, name, bytes, AbortSignal.timeout(120000), { actor: 'person', computer: hostname().slice(0, 64) });
        },
        async chooseKnowledgeSpace(spaceId, synced) {
            await knowledge.chooseSpace(spaceId, synced);
            // A sync already running laid out the copy before this choice: the one after it applies it. Each reports its
            // own failure in the state the panel reads next.
            const running = configSync.status().syncing;
            void (async () => { if (running)
                await configSync.sync().catch(() => { }); await configSync.sync().catch(() => { }); })();
        },
        async setServer(server) {
            hostManaged();
            const next = server === null ? serverAddress(config.apiEndpoint) : serverAddress(server);
            pendingInstalls.clear();
            views.clear();
            files.clear();
            try {
                await client.setEndpoint(next);
                await serverChoice.write(next === serverAddress(config.apiEndpoint) ? undefined : next);
            }
            finally {
                await nativeWeb.set(false);
                await overlay.apply(client.current());
                reconcileAccess();
                relay.refresh();
            }
        },
        async setNativeWeb(on) {
            if (config.tokenFile)
                throw new Error('Personal desktop DSH only.');
            const blocked = on ? await nativeWebBlocked() : undefined;
            if (blocked)
                throw new Error(say(blocked === 'workspace' ? 'nativeWeb.workspace' : blocked === 'pin' ? 'nativeWeb.pin' : 'nativeWeb.noWeb'));
            await nativeWeb.set(on);
            // Advertise it, or withdraw it and close what the platform has open.
            relay.refresh();
        },
        async disconnectNativeWeb() {
            if (config.tokenFile)
                throw new Error('Personal desktop DSH only.');
            // Our side first, so nothing keeps moving whether or not the server hears it.
            webTunnels.endAll();
            await relay.request({ t: 'webRevoke' }).catch(phoneError);
        },
        async setOwnerPin(pin) {
            if (config.tokenFile)
                throw new Error('Personal desktop DSH only.');
            if (pin === null)
                await pins.clear();
            else
                await pins.set(pin);
            security.reset();
            bridge.dropAll();
            // Re-advertise native Web and close its existing connections after a PIN change.
            relay.refresh();
        },
        async pairPhone() {
            const offer = offerSchema.parse(await relay.request({ t: 'offer' }).catch(phoneError));
            security.offerCode(offer.expiresAt);
            const key = await security.publicKey();
            const link = `dshteamwork://pair?${new URLSearchParams({ server: client.endpoint, code: offer.code, key })}`;
            return { ...offer, link };
        },
        async decidePhone(id, accept, safetyCode) {
            if (accept)
                await security.approve(id, safetyCode);
            else {
                await security.revoke(id);
                await relay.request({ t: 'decide', pairingId: id, accept: false }).catch(phoneError);
            }
            await readPhones();
        },
        async revokePhone(id) {
            await security.revoke(id);
            await relay.request({ t: 'revoke', pairingId: id }).catch(phoneError);
            await readPhones();
        },
        async use(sessionId, id) {
            const agent = sessionAgent(sessionId);
            if (!agent)
                throw new Error(say('use.notLoaded'));
            return (await useConfig(agent, id)).text;
        },
        async setPluginEnabled(name, enabled) {
            if (!(await readLocalPlugins()).some(plugin => plugin.name === name))
                throw new Error(say('uninstall.pick'));
            const manager = ctx.get('pluginManager');
            if (!manager)
                throw new Error(say('install.noManager'));
            const result = await manager.setBundleEnabled(name, enabled);
            if (result.error || ['failed', 'cancelled', 'overridden'].includes(result.application))
                throw new Error(installFailureMessage(result));
            return say(result.application === 'restart-required' ? 'enabled.restart' : enabled ? 'enabled.on' : 'enabled.off');
        },
        async withdraw(teamId, id) {
            const [{ configs }, profile] = await Promise.all([client.catalog(teamId), client.profile()]);
            const item = configs.find(c => c.id === id && (c.kind === 'preset' || c.kind === 'plugin' || c.kind === 'skill'));
            // The route also deletes for an admin; the panel only ever withdraws what the member shared.
            if (!item || !item.assetOwnerId || item.assetOwnerId !== profile.id)
                throw new Error(say('withdraw.notMine'));
            await client.withdraw(teamId, id);
            try {
                await configSync.sync();
            }
            catch (error) {
                ctx.logger.warn('Could not sync after withdrawing %s: %s', id, error.message);
            }
            return say('withdraw.done');
        },
        async uninstallPlugin(teamId, id, name) {
            const local = (await readLocalPlugins()).find(plugin => plugin.name === name);
            const team = teamId && id ? client.current()?.teams.find(t => t.teamId === teamId) : undefined;
            const item = team?.configs.find(c => c.id === id && c.kind === 'plugin');
            // A team plugin's record goes only with its own package; anything else must be a bundle in this profile.
            if (teamId && id && item?.kind === 'plugin' && item.data.package !== name)
                throw new Error(say('uninstall.pick'));
            if (!local && !(teamId && id))
                throw new Error(say('uninstall.pick'));
            let restart = false;
            if (local) {
                const manager = ctx.get('pluginManager');
                if (!manager)
                    throw new Error(say('install.noManager'));
                const removed = await manager.removeBundle(name);
                if (removed.error || ['failed', 'cancelled', 'overridden'].includes(removed.application))
                    throw new Error(installFailureMessage(removed));
                restart = removed.application === 'restart-required';
                for (const spec of [...restartRequired])
                    if (spec.startsWith(`${name}@`))
                        restartRequired.delete(spec);
            }
            if (teamId && id && (item || !local))
                await client.setHere(teamId, id, null);
            // The bundle is gone either way; a sync that fails now is retried by the next one, not reported as this failing.
            try {
                await configSync.sync();
            }
            catch (error) {
                ctx.logger.warn('Could not sync after uninstalling %s: %s', name, error.message);
            }
            return say(restart ? 'uninstall.restart' : 'uninstall.done');
        },
        async install(id, version) {
            const item = pinnedPlugin(client.current(), id, version);
            if (!item || item.kind !== 'plugin')
                throw new Error(say('install.pick'));
            // The member confirmed this exact version; a sync since then may have changed the pin.
            if (item.data.version !== version)
                throw new Error(say('install.pinChanged'));
            return installPlugin(item);
        },
        async replacePlugin(id, version) {
            const item = pinnedPlugin(client.current(), id, version);
            if (!item || item.kind !== 'plugin')
                throw new Error(say('install.pick'));
            if (item.data.version !== version)
                throw new Error(say('install.pinChanged'));
            return installPlugin(item, undefined, true);
        },
    };
    // An artifact the panel shows, served by this DSH's web server (src/team-api.ts), where there is one.
    ctx.inject(['webServer'], (scoped) => {
        const { webServer } = scoped;
        scoped.effect(() => {
            const disposeViews = webServer.register({ kind: 'prefix', path: VIEW_PREFIX, resource: request => views.serve(request) });
            const disposeFiles = webServer.register({ kind: 'prefix', path: FILES_PREFIX, resource: request => files.serve(request) });
            servingViews = () => { try {
                return webServer.getOrigin();
            }
            catch {
                return null;
            } };
            return () => { servingViews = undefined; views.clear(); files.clear(); disposeViews(); disposeFiles(); };
        });
    });
    const routeVoice = { say, speak: (answer, locale) => speaking(locale ?? panelLocale(), answer) };
    const listener = () => servingViews?.() ?? null;
    // `teamwork dsh` on this machine: a socket in a directory only its owner may open (src/control-socket.ts).
    const routes = panelRoutes(panel, routeVoice, listener, () => true);
    // The panel's routes exist only where a browser reaches the host (DSH web and desktop), like the panel itself.
    ctx.inject(['connection'], (scoped) => {
        const { connection } = scoped;
        // Desktop's window sends no Origin; desktopWindowRequest (src/panel.ts) says when that is still this computer.
        const httpRoutes = panelRoutes(panel, routeVoice, listener, (request, expected) => desktopWindowRequest(request, expected, {
            desktop: !config.tokenFile && scoped.get('profileContext')?.name === 'desktop',
            remoteAuthorities: connection.allowsRemoteAuthorities,
        }));
        // A cloud computer's server makes a phone's calls here instead of through the relay (src/bridge.ts).
        for (const route of config.tokenFile ? [...httpRoutes, bridgeRoute(bridge)] : httpRoutes)
            scoped.effect(() => { const dispose = connection.fetch.register(route); return () => { void dispose(); }; });
    });
    // The host's own MCP servers (a cloud computer's browser, over CDP), registered with DSH's MCP manager for as long as
    // this plugin runs; the owner's own servers in Settings are left as they are. Only a host that provides the token
    // provides them.
    if (config.tokenFile && Object.keys(config.mcpServers ?? {}).length) {
        ctx.inject(['mcpManager'], (scoped) => {
            const { mcpManager } = scoped;
            for (const [name, server] of Object.entries(config.mcpServers ?? {})) {
                try {
                    mcpManager.register(name, { transport: 'stdio', command: server.command, args: server.args });
                }
                catch (error) {
                    ctx.logger.warn('The host MCP server %s could not be registered: %s', name, error.message);
                }
            }
        });
    }
    ctx.inject(['connection', 'webServer'], (scoped) => {
        const { connection, webServer } = scoped;
        scoped.effect(() => {
            // 0.2.2 signs a URL in with `connection.authenticatedUrl`; 0.2.3 asks its sign-in providers for the URLs that
            // enter a server (`webserver/entry-url`), and the one with a single token is the sign-in, as DSH's own remote
            // connection picks it.
            launchUrl = () => {
                const base = webServer.getOrigin();
                if (typeof connection.authenticatedUrl === 'function')
                    return connection.authenticatedUrl(base);
                const entries = [];
                scoped.emit(webServer, 'webserver/entry-url', base, entries);
                const root = new URL(base);
                const found = entries.find(entry => {
                    const url = new URL(entry.url);
                    return url.origin === root.origin && url.pathname === root.pathname && url.searchParams.getAll('token').length === 1 && !!url.searchParams.get('token');
                });
                if (!found)
                    throw new Error('This DSH offers no sign-in address for its web server.');
                return found.url;
            };
            void nativeWeb.on().then(on => { if (on && relay.status === 'connected')
                relay.refresh(); });
            return () => { launchUrl = undefined; bridge.dropAll(); void nativeWeb.on().then(on => { if (on)
                relay.refresh(); }); };
        });
    });
    /** The team commands (src/team-commands.ts) as this session runs them: the plugin's sign-in, from its folder. */
    const slashCalls = (agent) => {
        const ids = async () => { const team = sessionTeam(agent); if (!team)
            throw new CommandError(say('access.noTeam')); return [team]; };
        return {
            name: '/teamwork-cli', server: client.endpoint, cwd: agent.session.header.cwd ?? process.cwd(), teamIds: ids,
            defaultTeam: async () => (await ids())[0],
            call: async (method, path, body) => {
                const [route, query = ''] = path.split(/\?(.*)/s, 2);
                if (teamApiTeam(route) !== (await ids())[0])
                    throw new CommandError(say('access.noTeam'));
                const got = await client.teamApi(method, route, query, body, { actor: 'agent', sessionId: String(agent.id), computer: hostname().slice(0, 64) }, AbortSignal.timeout(60000));
                if (got.status === 401)
                    throw new CommandError(say('slash.signIn'));
                if (got.status >= 400) {
                    const refusal = got.body;
                    const detail = Array.isArray(refusal.issues) ? refusal.issues.map(i => String(i.message ?? '')).filter(Boolean).join('; ') : '';
                    throw new CommandError(`The server refused (${got.status}${typeof refusal.error === 'string' && refusal.error ? ` ${refusal.error}` : ''})${detail ? `: ${detail}` : ''}`);
                }
                return got.body;
            },
        };
    };
    ctx.inject(['commands'], (child) => {
        child.effect(() => {
            commandRegistry = child.commands;
            return () => { commandRegistry = undefined; };
        });
        child.effect(() => child.commands.register({
            name: 'teamwork', description: 'Use the Teamwork skill for one task in your team space',
            input: { hint: '<task>' }, recordInput: false,
            handler: async ({ agent, rawInput, signal }) => {
                if (!skillService)
                    return { kind: 'error', text: 'Teamwork skill unavailable. Use /teamwork-cli help for commands.' };
                try {
                    return { kind: 'success', text: await skillService.native(agent, rawInput, signal) };
                }
                catch (error) {
                    return { kind: 'error', text: error instanceof PhoneSessionError ? error.code : 'Teamwork request unavailable.' };
                }
            },
        }));
        child.effect(() => child.commands.register({
            name: 'teamwork-cli', description: 'Team knowledge, artifacts and loops, and the team\'s presets, models and plugins',
            input: { hint: SLASH_HINT },
            handler: async ({ agent, rawInput }) => {
                const [action, requestedId, confirmation] = rawInput.trim().split(/\s+/);
                const [id, pinVersion] = requestedId?.split('@') ?? [];
                try {
                    if (!action || action === 'help')
                        return { kind: 'success', text: SLASH_USAGE };
                    if (TEAM_COMMANDS.includes(action)) {
                        const { words, flags } = parse(splitWords(rawInput));
                        if (flags.json)
                            throw new Error('/teamwork-cli prints text; --json is the Teamwork CLI\'s.');
                        if (!client.authenticated())
                            throw new Error(say('slash.signIn'));
                        const ran = await runTeamCommand(slashCalls(agent), words, flags);
                        return { kind: 'success', text: ran.lines.join('\n') };
                    }
                    if (action === 'session') {
                        let ready = 'Local checks passed; team access is verified again before continuing.';
                        try {
                            await readiness(agent, id === 'check');
                            if (id === 'check')
                                ready = 'Checks passed; the server still verifies access on the real request.';
                        }
                        catch (error) {
                            ready = error.message;
                        }
                        const task = taskState.stateOf(agent.session), preset = activePreset(agent), selection = agent.model.current();
                        return { kind: 'success', text: [`Session: ${agent.id}`, `Status: ${agent.status === 'running' ? 'running' : 'idle'} · last task: ${outcomeText(task.outcome)}`, `Task: ${task.task || (task.outcome === 'not-started' ? 'no task started yet' : 'non-text task (see the session history)')}`, `Pending input: ${agent.inbox.nextTurn.length} follow-up / ${agent.inbox.nextStep.length} steering`, `Model: ${selection?.provider ?? 'none'}/${selection?.model ?? 'none'}`, `Preset: ${preset ? preset.name + ' v' + preset.version : 'local or no team preset'}`, `Recovery check: ${ready}`, recoveryHint(task.failureCode, task.outcome)].join('\n') };
                    }
                    if (action === 'cancel') {
                        actions.cancel(agent);
                        return { kind: 'success', text: 'Cancellation requested; run /teamwork-cli session to see whether it stopped. History, finished changes and pending input stay; nothing is rolled back.' };
                    }
                    if (action === 'continue') {
                        await actions.submit(agent, rawInput.trim().slice('continue'.length).trim());
                        return { kind: 'success', text: 'The follow-up was handed to DSH; run /teamwork-cli session to see its status.' };
                    }
                    if (action === 'retry') {
                        if (id !== 'confirm') {
                            actions.review(agent, taskState.stateOf(agent.session).outcome);
                            return { kind: 'success', text: 'Retrying sends a follow-up asking the agent to check what is done and finish the task, which may still make new changes. It never replays the original tool calls or rolls files back. To confirm, run /teamwork-cli retry confirm (valid for two minutes; confirm again after the session or configuration changes).' };
                        }
                        await actions.submit(agent, retryInstruction, true);
                        return { kind: 'success', text: 'Recovery instruction sent; no original tool call was replayed.' };
                    }
                    const p = activePreset(agent);
                    if (action === 'list') {
                        if (!client.authenticated())
                            return { kind: 'success', text: say('slash.signIn') };
                        const rows = (client.current()?.teams ?? []).flatMap(team => team.configs.filter(c => c.kind === 'model' ? allowedModel(teamProvider(team.teamId), c.modelId) : team.teamId === sessionTeam(agent))
                            .map(c => `${c.id} · ${c.kind} · ${c.name} · v${c.version} · ${team.teamName}`));
                        return { kind: 'success', text: rows.join('\n') || 'No team configuration' };
                    }
                    // Selecting a published preset is the same entry as DSH's native preset picker, not an operation on team data.
                    const picked = id && client.authenticated() ? findConfig(client.current(), id) : undefined;
                    const choosingPreset = (action === 'new' || action === 'use') && picked?.kind === 'preset';
                    const choosingModel = action === 'use' && picked?.kind === 'model';
                    if (!p && !choosingPreset && !choosingModel)
                        throw new Error(say('access.presetUnavailable'));
                    const snapshot = { teams: (client.current()?.teams ?? []).filter(t => choosingPreset || choosingModel || t.teamId === p?.teamId) };
                    const item = id ? action === 'install' && pinVersion ? pinnedPlugin(snapshot, id, pinVersion) : findConfig(snapshot, id) : undefined, team = id ? teamOf(snapshot, id) : undefined;
                    if (action === 'tools') {
                        const found = child.get('tools');
                        if (!found)
                            throw new Error('The host offers no tool check service');
                        const tools = toolView(found);
                        const rows = tools.list(agent).map(tool => {
                            const declared = (snapshot?.teams ?? []).flatMap(t => t.configs.filter(c => c.kind === 'plugin' && c.data.providesTools?.includes(tool.name)).map(c => `${c.name} (${t.teamName})`));
                            return `${tool.name} · ${tools.runs(tool.name, agent) ? 'registered; running it still needs a permission check' : 'conditional'} · ${declared.length ? 'declared by team plugin ' + declared.join(', ') : 'source: the host gives no owner'}`;
                        });
                        return { kind: 'success', text: ['Tools visible to this session (a declared source is not a verified runtime owner):', ...rows, rows.length ? '' : 'No tools visible'].filter(Boolean).join('\n') };
                    }
                    if (action === 'plugins')
                        return { kind: 'success', text: (await plugins(readPluginInventory, snapshot)).map(p => p.text).join('\n') || 'No team plugins.' };
                    if (action === 'info') {
                        if (!id) {
                            const active = activePreset(agent);
                            return { kind: 'success', text: active ? detail(agent, active) : 'This session has no team preset. Run /teamwork-cli info <presetId> for details.' };
                        }
                        if (!item || item.kind !== 'preset')
                            throw new Error('Choose a team preset ID');
                        const info = { teamId: team.teamId, id: item.id, name: item.name, version: item.version, description: '', instructions: '', outputDescription: '', requiredTools: [], optionalTools: [], ...item.data };
                        return { kind: 'success', text: detail(agent, info, true) + '\nTools are checked for the current session, again after switching and before every request.' };
                    }
                    if (action === 'new') {
                        if (!item || item.kind !== 'preset')
                            throw new Error('Choose a team preset ID');
                        const sessionId = `team-${crypto.randomUUID()}`;
                        const agentPreset = `team:${team.teamId}:${item.id}`;
                        await child.agents.create({ sessionId, meta: { cwd: agent.session.header.cwd, agentPreset }, setup: async (agentCtx) => { await child.agentPresets.mount(agentCtx, agentPreset); }, ...(agent.model.current() ? { agentOptions: agent.model.current() } : {}) });
                        return { kind: 'success', text: `Created session ${sessionId} with ${item.name} v${item.version}. Open it from the session list; the original session and its history are unchanged.` };
                    }
                    if (action === 'use') {
                        if (!item)
                            throw new Error(say('use.pick'));
                        const chosen = await useConfig(agent, id ?? '');
                        return { kind: 'success', text: chosen.text + (chosen.preset ? ' Run /teamwork-cli info for its version and tool status.' : '') };
                    }
                    if (action === 'install') {
                        if (!item || item.kind !== 'plugin')
                            throw new Error(say('install.pick'));
                        const spec = `${item.data.package}@${item.data.version}`;
                        if (confirmation !== 'confirm') {
                            pendingInstalls.set(String(agent.id), `${client.sessionRevision()}:${JSON.stringify(item)}`);
                            return { kind: 'success', text: `Installing and enabling ${spec} runs that plugin’s code. To confirm, run /teamwork-cli install ${item.id} confirm` };
                        }
                        if (pendingInstalls.get(String(agent.id)) !== `${client.sessionRevision()}:${JSON.stringify(item)}`)
                            throw new Error('Read the install note for the current plugin version first, then confirm the install');
                        pendingInstalls.delete(String(agent.id));
                        return { kind: 'success', text: await installPlugin(item, agent) + '\nRun /teamwork-cli plugins or /teamwork-cli info to check plugins and tools again.' };
                    }
                    throw new Error(`Unknown /teamwork-cli command: ${action}\n\n${SLASH_USAGE}`);
                }
                catch (error) {
                    return { kind: 'error', text: error.message };
                }
            },
        }));
    });
    try {
        await restore();
    }
    catch {
        ctx.logger.warn('The team cache could not be restored; sign in and sync again.');
    }
    // A sign-in kept from the last run syncs now rather than at the first interval; offline, the cache stands meanwhile.
    if (!config.tokenFile && client.authenticated() && config.autoSync !== false)
        void configSync.sync().catch(() => { });
    // The same routes for `teamwork dsh` on this machine, once restored state answers them (src/control-socket.ts).
    const closeSocket = await serveControlSocket(controlSocketPath(config.cachePath), routes, message => ctx.logger.warn('%s', message));
    ctx.effect(() => () => { void closeSocket(); });
    if (config.tokenFile) {
        let observed = 0;
        const watcher = watchTokenFile(config.tokenFile, async (token) => {
            const revision = ++observed, previousIdentity = client.sessionRevision();
            await client.useToken(token, config.tokenFile);
            if (revision !== observed)
                return;
            const settled = async () => {
                if (revision !== observed || client.teamVerificationPending())
                    return;
                reconcileAccess();
                if (client.sessionRevision() !== previousIdentity)
                    await knowledge.restrictAccess();
            };
            if (token)
                await configSync.verifyComputer(settled);
            else {
                await overlay.apply(client.current());
                await settled();
            }
        }, error => ctx.logger.warn('Could not read the Teamwork token file: %s', error.message));
        ctx.effect(() => () => { ++observed; watcher.stop(); client.stopComputerVerification(); });
        await watcher.ready;
    }
    configSync.start();
}
//# sourceMappingURL=index.js.map