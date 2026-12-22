# Developer reference

[User documentation](README.md) covers installation and workflows. This file
owns build commands, runtime contracts, phone protocols and release operations.

## Build and verify

Use Node.js compatible with the host and pnpm 9.15.9 from `packageManager`.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm test
```

`build` compiles `src/` into committed `lib/`, declarations into `lib/types/`,
and the browser bundle into `lib/web/client.js`. The browser bundle embeds the
workspace `@dsh-teamwork/ui` components and takes React from DSH. Its ownership
rules are in [ui/README.md](../ui/README.md).

The panel's navigation follows the web console: the account row is a
full-width hit target; its settings icon shares the row's hover rather than
looking like a second action. The team row is clickable only for multiple
teams; a single team's identity is static. The collapse control stays visible;
only multiple teams get a switch arrow, revealed on hover or keyboard focus. An explicit 60px rail choice is kept in localStorage, while
an unset choice follows the panel width. The foot keeps Teamwork's settings
button; theme colors continue to follow DSH rather than a second theme setting.
New space belongs to the panel, not the knowledge browser: cancel preserves
the current page, and success opens the new space and syncs the navigation.
Loading chrome reuses the loaded header, icon-row and account layout classes,
including their control slots and responsive rail rules. The loading shell
receives the same remembered rail state, so data arrival does not change its width.

DSH core services are peer dependencies supplied by the host. Development
versions are pinned to rc.3 and Zod to 4.6.6 to avoid recursive type expansion
across mismatched versions. Never add `@deepseek-ai/dsh-*` to runtime dependencies:
hoisted installations can shadow the upgraded host even when the plugin is disabled.

For a live host, `pnpm dev` links this checkout into a `web` profile under the
gitignored `.dsh-home/` (as `DSH_HOME`, so `~/.dsh` is untouched), watch-builds `lib/`
with `dsh-hmr` reloading it, and boots `dsh web`; arguments after `pnpm dev` reach
`dsh web`. Put local overrides such as `apiEndpoint` in the gitignored
`cordis.local.patch.yml`, which outranks the generated `.dsh-home/cordis.patch.yml`.
The dev host now uses `.dsh-home/dsh-teamwork/` like a regular installation.
Stop older hosts before upgrading. `pnpm dev` opts into migration of the old
flat development layout. The CLI still connects to `dsh-teamwork/cache.sock`
with `DSH_HOME` set to `.dsh-home`. Custom cache paths retain their own layout.
`DSH_CLI` selects a specific host. `pnpm dev:reset` deletes the dev home, including
its sign-in cache. On exit the browser bundle is rebuilt without source maps.

The real-host suites install the packed plugin in temporary profiles and use
an isolated local fixture registry and package store. DSH installs with the
pnpm on `PATH`, and its profiles need pnpm 11 (a `pnpm-workspace.yaml` holding
only `allowBuilds`; pnpm 9 refuses it with "packages field missing or empty"),
so put pnpm 11 ahead of the repository's own:

```sh
npm install --prefix /tmp/dsh-test-runtime --no-package-lock @deepseek-ai/dsh@0.3.0-rc.4 pnpm@11
export DSH_CLI=/tmp/dsh-test-runtime/node_modules/@deepseek-ai/dsh/lib/bin.js
export PATH=/tmp/dsh-test-runtime/node_modules/.bin:$PATH
pnpm test:host
pnpm test:presets
pnpm test:assistant
```

CI repeats this on Linux against DSH 0.3.0-rc.4 as the primary host, DSH's
`latest` release and its `alpha` line, on every push to main or feat/**
and weekly. An `alpha` failure does not fail the run: it warns that a coming DSH
changes something the plugin relies on. Each job's summary names the DSH
version it ran. The in-process packer's
tests cover an empty PATH, npm file selection and standard long paths; that is
not a Windows Desktop GUI test.
The fixture profile sets `npm_config_ignore_workspace_root_check=true` for its
own workspace root and explicitly denies `@google/genai` and `protobufjs`
through `allowBuilds: false`, which the committed plugin does not need. On a
retry, `DSH_TEAMWORK_TEST_PNPM_HOME` and `DSH_TEAMWORK_TEST_XDG_CACHE_HOME` may name the
retained run's cache directories to reuse partial downloads; their defaults
remain unique per run. Successful runs clean up; failures retain diagnostics that
can contain a local browser token. Do not publish raw host logs.

## Bundled skills

Each folder under `skills/` with a `SKILL.md` ships in the package, and `src/bundled-skills.ts`
registers every one with DSH's skill registry (`ctx.skills.register`, resource base the skill's
folder) wherever the host has one, so the console's templates and any session find them without
an install. A skill is its `SKILL.md` (the model's instructions) and a `check.mjs` that checks the
agent's work without a browser (a headless browser in the agent's shell proved too unreliable to rely
on). The slides and research skills also hold a `template/` runtime the agent copies beside the data
file it writes, and their `check.mjs` runs the runtime's own `checks:start`…`checks:end` block on that
file; with them the agent never writes HTML or CSS.

- `teamwork-slides`: `deck.js`. The runtime computes each layout once as positioned elements on a
  1280x720 canvas, draws them as HTML, prints them to PDF and exports the same elements with
  pptxgenjs (pinned on jsDelivr with its integrity hash), so the page and the PowerPoint file
  match and stay editable.
- `teamwork-live-pages` has no template: it teaches the hosted service's page runtime (`window.dsh`, the
  `artifact.json` manifest, `data-anchor`), and its `check.mjs` reads the manifest as the closed server's
  `parseManifest` does, which drops a capability it cannot read rather than refusing the version, and lists
  `data-anchor` ids in the folder's HTML that repeat or are not kebab-case.
- `teamwork-research`: `report.js`. The runtime draws the answer, sections with numbered
  citations, gaps and sources; prints to PDF and saves Markdown with footnotes. Its checks hold the
  citations together: every `[n]` names a source, every source is cited, has a URL, an access date
  and a quote from the page, and a figure outside the summary carries a citation.

Saving a file from a published artifact needs the artifacts sandbox's `allow-downloads` (platform
`docs/tech/artifacts.md`).

## Teamwork search

`src/web-search.ts` registers a web search provider, id `teamwork`, with DSH's web seam (`ctx.web`)
while the signed-in server offers search: after each sync the plugin asks `GET /api/web/search`, and
registers on `available: true`, unregisters on a 404, 401 or 403, and keeps its last answer when the
server cannot be reached. A search is `POST /api/web/search` with `{ query, count }` (count at most 20)
and the plugin's Bearer, nothing else; the server answers `{ sources }` in the seam's shape. The
hosted service offers it on its own DeepSeek key; a self-hosted server has no such route, so nothing
is registered there. DSH's default provider is unchanged: a member picks Teamwork under **Web search
and fetch** in DSH's settings. A refusal is worded for the model: a spent daily allowance (429), a
lapsed sign-in (401), any other failure with its status.

## Team connectors

`src/team-connectors.ts` attaches the remote MCP servers a member connected on the Teamwork service (the
closed edition's connectors, which the service runs and proxies); it is the only way a team's MCP server
reaches DSH, since the team MCP templates are gone. After each sync, signing out included, the plugin writes
its own token to DSH's credential store as `TEAMWORK_TOKEN` (only when it changed, and deletes it on
sign-out), then reads `GET /api/connectors?team=…`, naming every team of the last sync: for each, every connector the
member sees there with its id, name, title, owner, proxy address and the member's `state` (`connected` with its
`connectedAt`, `connect`, `reconnect` or `held_out`) and its `icon`, an image data URL or none, never a
credential. Only a `connected` one is attached; the panel's Connectors page lists them all, each with its icon
on the light plate provider marks use. A 404 means the server runs no connectors (a self-hosted
one); a 401 or 403 means none; a server that could not be asked keeps what was attached. Each connector is
mounted in that team's preset scope only, through `attachMcp`, as a streamable-http server whose header is
`Authorization: Bearer ${credential:TEAMWORK_TOKEN}`, expanded by DSH; an address on another origin than
the signed-in server is ignored. A connector whose `connectedAt` moves is attached anew, because DSH gives
up on a server refused from its first request.

DSH runs every MCP tool without asking: it drops a tool's annotations, so a server's `readOnlyHint` never
reaches its approval. `src/connector-approval.ts` asks instead: its `tools/pre-execute` hook matches a call's
`mcp__{name}__{tool}` against the connected connectors of the agent's team preset and, after the rest of the
policy allows it, asks the member before any tool the server does not mark `readOnlyHint: true`. It learns that
with an MCP handshake of its own through the proxy (initialize, `tools/list` up to ten pages, the session
ended), read once a connector and connection; a server it cannot read is asked about, and read again next
time. A session whose approval policy is `never` (full access, Auto, whose reviewer already reviews every
call) keeps its policy, since an ask there would only refuse the call.

The panel's Connectors page lists the team's connectors, attached or not, each with whose it is and its state, and
links to the service's Connectors page (`/teams/{teamId}/connectors`) where the server answered the list;
then the servers in DSH's own MCP settings, read from its MCP manager without their headers. Nothing there
shares a server or takes a credential: connecting is the service's page.

Team preset scopes mount the host's own `@deepseek-ai/dsh-mcp-client`, and read the scope with the host's
own `@deepseek-ai/dsh-scope`, both imported through the plugin's loader entry (`hostMcp` in
`src/index.ts`) as the host imports a preset's rows. The copies the package manager installs beside the
plugin for its peer ranges hold another scope symbol and connection cache: through them no team server
ever saw a preset's scope. `pnpm test:presets` holds this against a real host.

## Artifact comments

On the hosted service a member sends comment threads on an artifact to one of their own sessions
(the closed edition's live artifacts). `src/artifact-send.ts` is the bridge. Every session on a team preset,
except a subagent, registers as the member's agent for that preset's team (`POST /api/agents`, upserted by
a `connectionKey` hashed from the relay's computer id and the session id), as DSH creates or resumes it,
selects a preset on it, or once the loop finds it after a sign-in; the registrations last the process and are
dropped when the account changes. One loop per process long-polls `POST /api/agents/claims?wait=25` with all
of them; the claim is also the heartbeat. A claimed send is refused as `session_archived` when DSH archived the
session (DSH would accept the message and then drop it), as the phone's readiness code when a live session's
model or preset cannot run, and otherwise rendered as one message (`renderSend`: each comment its author's
words, bidi and invisible characters stripped, never a leading slash) and queued through DSH's in-process
`sessionController.prompt` with `mode: 'queue'` and `requestId: teamwork-send:{sendId}`, so it waits for a
running turn and a lease that lapses delivers it once. `session/not-found` fails it as `session_not_found`,
any other refusal as `session_refused`; an acceptance reports `delivered`. DSH without a session controller
registers nothing, and a server that answers 404 is not asked again until the account changes.

`teamwork_artifact`'s `comments`, `reply` and `resolve` read an artifact's threads and answer them as the
agent, through `…/artifacts/{id}/threads`; the server lets an agent resolve only a thread of a send its
member made. Its `edit` (`applyEdits`, `src/artifact-tool.ts`) reads `baseVersion`, applies exact
`old → new` replacements to one text file (the entry file unless `path` names another), each refused
unless its `old` occurs exactly once in the text as it stands, and publishes every file as one version on
`baseVersion`, so a version added meanwhile is `artifact_stale`. It needs no live-artifacts route.
Its `state` reads a live page's shared data as the agent: `document` through `GET …/state/{path}`, `query`
through `POST …/state:query`, under the rules the current version's `artifact.json` declares at the member's
level. It has no write: readers' data is theirs, and an agent acts on it by publishing a version or replying.

## Team knowledge

`src/knowledge-sync.ts` (`KnowledgeSync`) keeps a read-only copy of what the member reads of
each team's knowledge (the platform's `docs/tech/knowledge.md`). It runs at the end of
`ConfigSync`'s flight, after a successful configuration sync, so it shares the interval and never
overlaps itself; its failure is logged as `Teamwork knowledge sync failed: …` (a status and code,
a file system error code, or "could not be reached", never a transport message) and never fails
the configuration's sync. A server without `GET /api/knowledge` (404) holds no knowledge.

- The default copy is `dsh-teamwork/knowledge/{team}/{space}/{folder…}/{title}.md` under DSH_HOME.
  Each segment is made safe for any file system (`segment`: no separators,
  control or reserved characters, no leading dot, so grep and ripgrep do not skip it as hidden, no
  trailing dot or space, no Windows device name, at most 160 bytes); names that still collide,
  compared without case, take ` ({id})`, and a folder never ends in `.md`.
- A file is the document's text under `knowledge: {documentId}@{version}`, then
  `knowledge-review-by: {day}` when the manifest gives the document a `reviewBy` (platform ADR 0088),
  first in the text's own front matter when it opens with some, else in a block of its own;
  `stripFrontMatter` is its exact inverse. A changed `reviewBy` fetches the document again, so the
  header follows the space's review interval. Files are written beside the tree, made 0444 and renamed into place.
- A document's attachments (the manifest's `attachments: [{name, size, digest}]`) are beside it in
  `{title}.files/{name}`, the folder named after the document's own path, so it takes the document's
  ` ({id})` too. The name's part before its extension goes through `segment` and the extension is
  kept; names that collide without case take ` ({digest's first 8})`, counted on if that is taken
  too. A folder never ends in `.files`, and an attachment over 20 MiB is skipped. Each is fetched from
  `GET …/knowledge/documents/{id}/attachments/{name}`, held to its digest (the first 24 bytes of its
  SHA-256, base64url) and the 20 MiB bound, and placed read-only as a document is.
- `<cache>.knowledge.json` is `{ documents: { [id]: { teamId, version, path, attachments: { [name]:
  { digest, path } } } } }`. A sync fetches `GET /api/teams/{teamId}/knowledge/documents/{id}?version=n`
  only for a new or changed version or a missing file, and an attachment only for a new or changed
  digest or a missing file; it renames a document or attachment whose path changed (so a `.files`
  folder moves with its document), then deletes every file the state does not name and every empty
  folder. A document or attachment that cannot be fetched keeps what it had; the sync then fails
  with how many of the changed ones failed, after doing everything else.
- `TeamworkClient.clear` (sign-out, a new sign-in, a 401/403 on `configs`) removes the copy and its
  state; a sync that finds the account changed under it removes them again when it finishes.

While the copy holds a document, every session gets the `teamwork:knowledge` system prompt section
(`knowledgeGuide` in `src/preset-context.ts`, order 95): the copy's absolute path, that it is
read-only, to search it with grep rather than list it, to cite
`knowledge:{documentId}@{version}#{heading}`, to name a conflict between documents and a gap in
them, to find a document's attachments in `{title}.files/` and that its text names them as
`![[name]]` or `[[name]]`, and to change a document only by proposing. It says "documents (pages)"
(platform ADR 0069).

`src/knowledge-tool.ts` registers `teamwork_knowledge` with one action, `propose`: `documentId`,
`baseVersion`, `note`, `content` or `path` (a file inside the session's folder, after following
links, at most 1 MiB), and optional `attachments` (files resolved the same way, at most 20 MiB each,
named by their base names). The team is the synced document's. The copy's `knowledge:` line is
removed, and one naming another document or version is refused. Each attachment is uploaded first,
`POST …/knowledge/documents/{id}/attachments` as multipart part `file`; the same name and bytes are
already held (200), and `knowledge_name_taken` stops the tool, telling the agent to rename its file
and name it so in the text, which the tool never rewrites. The result lists what it attached. It posts
`POST /api/teams/{teamId}/knowledge/documents/{id}/proposals` with `{ baseVersion, text, note,
computer, sessionId }`; the server records a plugin's change as an agent's proposal, so the tool
cannot write a version or change access. A sent proposal's card is
`presentationMeta.teamworkKnowledgeProposal`; `knowledge_stale` is answered with the current version
and text, for the agent to reapply its change.

## Host and browser boundary

The package declares `dsh.bundle.patch` and `dsh.client`, exporting its browser
entry as `./client`. `cordis.patch.yml` inserts one root entry. A manual development
patch uses `insert` with an absolute path to `lib/index.js`; normal installations
load the package's patch automatically and must not duplicate that entry.

The browser half (`src/web/index.tsx`) fills three DSH slots: `sidebar.panellist`
and `main` for the panel (`TeamworkPanel`), and `settings.section` with its
`settings.section.icon` for a Teamwork page in DSH's settings window
(`TeamworkSettings`). Both read the host through `useTeamworkHost`. DSH asks for
settings sections only where it has that window; the factory then calls
`settingsWindow.declare(open)`, and **Teamwork settings** in the panel opens the
window at the Teamwork section. DSH has no public way to do that: `open` calls
`openSection` on the store the settings shell keeps on its `sidebar.settings`
entry (`ctx.slots.entries`), the action its own launcher uses. Where that store
is missing, the panel's settings page gives way to a note saying where they are. A team
chosen to browse there reaches a mounted panel through `browseRequests` and an
unmounted one through the saved `teamwork:team:*` key. The layout is `Shell` and
`NavItem` from `@dsh-teamwork/ui`; sign-in and loading keep the centred `Panel`.

`src/panel.ts` defines `/api/teamwork/*`. The browser calls these host routes;
DSH admits only its owner. The platform token remains in the host. Commands and
panel actions reuse operations. Session continuation/retry/cancellation are commands.
State polls wait for the previous request, failures preserve the displayed data,
and dependency inventory is shared only within one state request. The Plugins
tab reads profile-installed third-party local bundles on demand, excluding
Teamwork itself. `pluginPackages.packageOf` resolves their directories in the
host, so the browser sends only package name and version. `prepare-share` packs and inspects exact bytes without uploading;
`share-plugin` publishes the retained preview after the member's confirmation,
then attempts sync. Cancelling discards its temporary directory, account changes
invalidate it, and a bounded host-owned map evicts abandoned previews.

The Presets tab reads the native roster on demand. It filters the current
default, installation/official bundle preset rows and every `team:` id, then
uses the same `nativePresetDraft` conversion as the assistant. Only converted
configs cross to the browser; publication retains a host preview and accepts
only name, description, target and base version.

The server selection persists beside the cache as `<cache>.server.json`. The owner's native Web switch (`NativeWebSwitch`, `src/web-relay.ts`) is `<cache>.web.json`, mode 0600, whose presence means on; signing out or changing server removes it. `WebTunnels` in the same file counts the tunnels it serves for the panel and status, and `disconnectNativeWeb` ends them and sends the relay `webRevoke`.
Changing it revokes the old token at its server and clears old identity/resources.
The token persists as `<cache>.token.json` (`{ server, token }`, mode 0600,
replaced atomically) and is restored only for the same server; it names a
revocable grant that lapses after 30 days unused (platform ADR 0060). Logout
and a 401/403 from `configs` delete it; logout also sends
`DELETE /api/auth/plugin/token` and removes the private plugin archives in
`dsh-teamwork/packages/` that no installed bundle names as its source
(`src/package-archives.ts`); an installed bundle's archive stays, since the host
reads it again on a later install or repair. A `tokenFile` host never writes it. Configuration
caches use private file permissions and atomic replacement. Periodic/manual sync
requests coalesce; unload stops timers and waits before releasing registrations.
401/403 clear team resources and suspend automatic sync. Network/schema failures
retain the previous snapshot. Sync never installs plugins or uploads conversations.

## Models and preset generations

Each team is its own provider, `teamwork-platform-<teamId>`, named `Teamwork <team>`
(`teamGroupName`), so DSH's model menu groups a team's models under that heading,
apart from the member's own providers. A team model's DSH id and wire model is
its `modelId` (platform ADR 0080): readable, close to the upstream model, and
unique only in its team, so the team rides in the path. Each team model is
described by the upstream model its configuration calls (`data.model`); the
console and the phone show its id under its name, as for any other model. The routes follow the synced teams
(`teamRoutes`). `src/platform-models.ts` adapts text, tool calls and streamed
output to the chosen service's `/api/llm/teams/<teamId>/chat/completions`. There is no provider-direct fallback or
local provider-key lookup. Model capability values come from team configuration.
A model without `contextWindow` is not guessed: the adapter
does not offer it; selection, readiness, `agent/request` and sync report
`modelLimitProblem` (`say('model.noContextWindow')`), and the panel words
`contextWindowMissing` itself. (A guessed 32K window left DSH's compaction,
which reserves 64K headroom by default, no budget: `MODEL_SWITCH_COMPACTION_FAILED`.)
A synced `maxTokens` is only the model's output capability, not a request default:
`configuredMaxTokens` stays empty, and the payload hook removes the cap pi-ai's
`streamSimple` synthesizes only when the caller omitted one. An explicit cap is
forwarded and the gateway rejects one above the capability. A missing output
limit uses 4096, bounded by the context window, to size the model only.
A hosted model its service took out of service carries `offline: true` in its
`data` and stays in the team: the adapter does not offer it, or a preset on it,
`modelLimitProblem` says `model.offline` first, and the panel words
`modelOffline`. It is offered again as soon as a sync brings it back without
the mark.
Multimodal input and other provider protocols are not implemented by this adapter.

Presets use native `agentPresets` registration, mounting, selection and revisions.
A team preset composes the plugin rows of the profile's declared default preset
(DSH's `standard`: its tools, persona, compaction and planning, read from the
loader as the preset registers) and then its own team context, so a template's
required tools such as `read`, `bash` or `web_search` are DSH's own. A profile
whose default is not a `dsh-agent-preset` row gives team presets no host rows,
and the plugin logs a warning. A preset names no model, as DSH's own do (platform ADR 0079): selecting one,
or creating a session under one, leaves the session's model as it is, and a preset's ID is never a model of
the team's provider. Human-readable instructions/output notes are not system
instructions; behavior belongs in `systemPrompt`. Team prompts are additive.
Required tools and pinned plugin dependencies are checked when selecting and
before team inference; optional tools warn. Tool registration is not permission.
Package-to-tool ownership is declared by the team, not inferred from DSH.

Started sessions keep their native generation. `<cache>.sessions.json` privately
records team/preset/version stamps instead of adding unknown events to DSH logs.
A restored session with an incompatible stamp is blocked; historical deleted
preset definitions are not reconstructed. Unstamped/forked sessions are stamped
on first inference. A pinned revision does not freeze current server permissions,
routing or budgets.

Task summaries use native session projections; `teamworkStep` gives the phone's
session list a running turn's tool-call count and the latest call's target (its
first line, at most 120 characters, never file contents). Follow-up/recovery checks model,
team access, generations and dependencies before admission. Retry confirms a new
recovery instruction for failed/blocked/cancelled/truncated/interrupted work; it
never replays tools. Queued/guidance input is not bypassed. Cancellation keeps
inbox/file changes; concurrent or cancelled preparation cannot dispatch a new turn.
Errors report bounded categories without upstream response bodies.

Goal reads and lifecycle mutations use DSH's native `goals/get`, `goals/edit`,
`goals/pause`, `goals/resume` and `goals/clear` through the same bridge
allow-list. The exact `{ id, revision }` CAS ref and edit request pass through
unchanged; process-local `goal/activation-changed` notifications ride `$events`.

## Assistant and private resources

Management tools bind to the active preset's team and current account epoch.
Preset preparation and publication require a preset issued by the enabled destination team. A caller-supplied team id cannot override that binding. DSH's actual approval pipeline gates mutations, even in
permissive sessions. An approval is bound to the account and destination, and to
the active preset generation when one exists. Review reads frozen server contents
and checks revisions. Provider secrets and initial account passwords use the
console's forms. Server membership/role checks remain authoritative.

`teamwork_prepare_preset` reads the native and default declarations from DSH's
loader. Conversion is allowed only when every plugin entry and configuration is
identical except the persona prefix; anything else is refused rather than
presenting a team preset as equivalent while dropping behavior. Publication
accepts the console's portable JSON (ownership is always set by the host), then
attempts sync and returns the config id, version, console URL and separate
publication/selection/sync outcomes. A failed sync is not retried as a new
publication. The real-host assistant suite drives this complete path over a
fixture Teamwork server, including the failed-sync case.

The tools' parameter schemas spell out a preset's fields (`PresetData`) and each
read's filters under the server's own names (`since`/`until` for usage), and a
filter a route would ignore is refused; a refused change returns the server's
error code and its field issues, so the model can correct itself. The built-in
assistant (`builtin: team-assistant`) also gets `ASSISTANT_GUIDE`
(`src/preset-context.ts`), a system prompt section ahead of the team's own
prompt: it is proactive, acts within the member's role, drafts a complete preset
before proposing or changing one, and uses only the Teamwork tools. It ships
with the plugin, so teams created before it get it too.

Local packages use npm's packlist rules in process, without npm, lifecycle
scripts or any subprocess, and their actual archives are inspected before upload.
After publication, private downloads authenticate to the service, verify SHA-256 and
persist a private content-addressed archive before installing disabled and checking
conflicts. Exact historical pins remain installable. Existing local plugins use
the host's separate update flow. See the community server's
[resource contract](https://github.com/dsh-teamwork/dsh-teamwork-platform/blob/main/docs/tech/team-assistant.md).

## Host-provided token

`tokenFile` (`src/token-file.ts`) is for hosts that sign DSH in themselves, such
as a DSH Teamwork cloud computer, where a supervisor writes a short-lived token
after DSH has booted. The file is polled once a second with `watchFile`, which
sees an atomic replacement that a directory watch can miss, and only a changed
value reaches `TeamworkClient.useToken`. Renewing one token with another keeps
the session revision, so pending approvals and preset stamps survive renewal;
gaining or losing a token moves it, and losing one drops the cache. A 401/403
still clears the token until the file changes. In this mode the relay is never
opened, and sign-in, sign-out and server changes are refused: the server reaches
a cloud computer itself, and the token belongs to the host, not a member.
The server reaches it through DSH's own web server: streams on DSH's
`/api/remote.mux`, and a phone's unary calls on `POST /api/teamwork/bridge`
(`bridgeRoute` in `src/bridge.ts`), registered only in this mode. Its body is a
relay `call` frame's `{ id, method, body }` and its answer the `result`'s
`{ status, body }`, through the same allow-list and session operations, under
the one pairing `cloud`; DSH's sign-in guards it as it guards `/api/`.
A host in this mode may also name local MCP servers in `mcpServers`
(`{ <name>: { command, args } }`, stdio): the plugin registers each with DSH's
MCP manager (`ctx.mcpManager.register`) for its own lifetime, so they never
replace the servers the owner configured in Settings. A cloud computer names
its desktop's browser this way, Playwright's MCP server over CDP.

## Phone transport

The hosted relay is optional and discovered through `GET /api/relay`. The host
connects out over WebSocket using its in-memory token and `<cache>.host.json`
identity. Logout disconnects it. A relay that refuses the account as no team
member (close 4401) stops the link until sign-in, or until a config sync finds a
team; one replaced by another connection from this computer (4409), such as a
second DSH on the same home, dials again about every half minute with
`standby: true`, which the relay refuses with 4409 while the other socket holds
the computer and admits once it has left, so the two never take turns and the
computer stays online after either quits. Only confirmed pairings can reach allowlisted
DSH calls. Headless-only hosts return 503. Pairing is account/host-wide, not
limited by the panel's team filter. Model selection changes a session, not the
computer's default. Notifications omit conversation/question contents and session IDs.

Phone and desktop pin Ed25519 identities and authenticate through libp2p Noise XX.
A single-use six-letter locator and matching eight-digit safety codes establish
trust, with phone confirmation and desktop approval. QR links pin the desktop
public key. Missing/changed keys require new pairing; plaintext has no fallback.
Once both ends trust each other, a channel is `pinned` (the platform's ADR
0071): no commit/reveal, Noise from the first packet (a `noise` packet for an
untrusted pairing is ignored), and each end sends once its own key is set.
Packets cross the relay as binary messages (`encodePacket`, `decodePacket`;
the platform's ADR 0072), and `src/relay.ts` reads every binary message as one.
After Noise authentication, endpoints exchange independent AES-256 sending keys.
Payloads use native AES-256-GCM (Node/OpenSSL and Expo Crypto), authenticating the
channel, direction and monotonic counter. Replay, reordering, cipher failure and
exhausted key budgets close the channel. The relay sees metadata, timing and
sizes but cannot read encrypted request content. Team gateway model traffic is
outside this channel. Upgrade relay and both clients together.

`src/secure-channel.ts` matches the mobile implementation, checked by integration
tests. `src/phone-security.ts` gates every request on the devices trusted here.
`<cache>.phone-keys.json` atomically stores the identity seed and account/server
peers with restrictive permissions. Desktop revocation saves trust removal and
closes the channel before notifying the relay; phone revocation needs an encrypted
acknowledgement and can wait for an offline host.

`src/pin-lock.ts` is the owner's optional PIN lock (`<cache>.pins.json`, mode
0600): one four-digit PIN, set or turned off in the Teamwork panel or with
`teamwork dsh pin set | clear`, kept as scrypt under the key `owner`, with a
failure count that survives a restart. Once a channel is authorized,
`PhoneSecurity` tells the device `pinRequired`, answers `unlock` with
`unlocked`, `pinWrong` or `pinLocked` (a device never sets the PIN: `setPin` is
answered as if asked again), and refuses every call (`teamwork/locked`) and
stream until unlocked, and again after fifteen minutes with nothing sent. An
unlock belongs to the pairing, not to the channel: a device whose channel was
dropped and opened again within those fifteen minutes is told `unlocked` at
once (`resume`), and `drop()`, which the relay socket reconnecting calls,
keeps it where `reset()` (sign-out, a PIN change) forgets it. Five
wrong PINs lock every device until the owner sets a new PIN, in the panel or
with `teamwork dsh pin set`, or turns the lock off. The PIN outlives a sign-out.

Whatever the bridge sends back fits one 1 MiB message of the encrypted channel
(`fitFrame`): long strings are cut short, a snapshot or a page keeps its newest
records and says `hasMore`, and a stream frame that still cannot fit ends its
stream with `too_large` rather than closing the channel. A follow's opening
snapshot is held to 256 KiB (`SNAPSHOT_BYTES`, `newestRecords`), since the
screen waits for it to cross the relay: tool output is shortened first, then
the oldest records go whole, and replies are never shortened unless the
newest record alone does not fit. The current `todos` projection and live
`todo/write` keep every task string whole; transcript content is shortened
instead. A frame whose size bound (`sizeBound`,
six bytes a character) is under the limit passes without being serialised to
be measured, which is every stream delta in practice.

`src/relay.ts` pings the relay every fifteen seconds once welcomed and dials
again when twenty pass with nothing heard (enough for a large record on a slow
link to finish arriving), so a socket a sleep or a network change left half
open is replaced within half a minute.

File intake uses `teamwork/uploadStart`, `uploadChunk`, `uploadFinish` and
`uploadCancel` after native admission. Receipt/transfer identity binds pairing and
session. Staging works during a busy/unavailable model; prompt readiness is checked
on send. Budgets: five files, 20 MiB each, 50 MiB total, 256 KiB chunks, one active
transfer per pairing and two per host. Idle/total expiry is 60 seconds/five minutes;
completed receipts expire after ten minutes. Cancellation/revocation release
transfer state, not stored DSH objects or workspace files. Native file receipts and
stable request IDs support deduplication. Ordinary files and common phone videos
(MP4, MOV, M4V, WebM and 3GP) use native file receipts under the same limits;
image input uses native image parts after the model capability check. Document
extraction is separate from attachment transport.

A session's list row offers what DSH's own sidebar does that fits a phone:
`session/rename`, and `workspace/pinSession`, `unpinSession`, `archiveSession`
and `unarchiveSession`, each passed on only as `{ sessionId }` (a rename adds
`title`), so `stopActivity` never reaches DSH and a running session's archive
is refused as `workspace/session-active`. `session/list` marks every item with
`teamwork: { pinned, archived, workspace }` from DSH's workspace registry
(`pinnedSessionIds`, `archivedSessionIds`, and `list()` with each workspace's
`sessionIds`): `workspace` is `{ id, title, index, position }`, the workspace
that lists the session and both places in DSH's own order, or null for
Ungrouped, so a client groups the list as DSH's sidebar does. A client hides
the actions where an item has no mark, an older plugin's list. Forking
and opening a session in another app stay on the desktop.

The Web session browser also uses native `session/search` with exactly `{ query }`, a trimmed non-blank string of at
most 500 code units, and `workspace/follow` on the stream allow-list. The former reads content without activating an
Agent; the latter carries DSH's Workspace baseline and ordered upsert/remove/order/archive/pin increments, including
empty Workspaces. Neither is implemented by the plugin itself: both pass through the same answering identity and
end-to-end encrypted channel, and an older host's refusal leaves the console on its list-marks and local-search
fallback.

A computer's automation tasks, DSH's Schedule, are passed on unchanged
(`SCHEDULE_CALLS` in `src/bridge.ts`): `schedule/catalog`, `history`,
`create`, `edit` (update, pause, resume, delete) and `run`, with
`schedule/changed` on `$events` after each committed change (the server's ADR
0066).

A session's permission preset (DSH's `@deepseek-ai/dsh-permission-presets`:
read-only, workspace write, full access and whatever else DSH composes) is in
`teamwork/configuration`'s `permissions` (`src/phone-permission.ts`): the
offered presets, the session's current one and the default. Each is `risky`
when it leaves the workspace's sandbox or skips approval, which a client
confirms once. `teamwork/selectPermission` (`{ sessionId, preset }`, the
preset one word) switches an idle session by running DSH's own `/permission`
command in process (`commands.execute`), as DSH's picker does, so the switch is
logged in the session; a preset DSH does not offer is `teamwork/invalid_request`.

A session's files are read, never written, through `teamwork/listFiles`
(`{ sessionId, path }`), `teamwork/searchFiles` (`{ sessionId, query }`, by
name), `teamwork/readFile` (`{ sessionId, path, offset?, version? }`),
`teamwork/readDocument` (`{ sessionId, path, offset, version? }`) and
`teamwork/statFile` (`{ sessionId, path }`), all in `src/phone-files.ts` and
all under the session's working directory: a path is resolved to its real path
first, so neither `..`, an absolute path elsewhere nor a symbolic link reaches
past it, and what does is `not_found`. DSH's own `workspaceFiles` reads beyond
the workspace, so it is not passed on. A folder lists at most 500 entries, a
search walks no link, `.git` or `node_modules` and returns at most 200 names.
A text file is read 256 KiB a page, cut between UTF-8 characters: each page
carries the file's `version` (device, inode, size and both times) and the
`next` offset until the end, and a later page asked of another version is
`invalid_request`; one with a NUL byte is `teamwork/not_text`. `statFile`
answers the same `version` and the size, so a client notices a change without
reading the file. `readDocument` sends a PDF, a workbook or an image (png, jpg,
gif, webp, bmp, ico, svg, avif) as it is, and a Word or PowerPoint file as the
PDF DSH's Office Kit renders, with the font families it lacked
(`missingFonts`), in 128 KiB ranges of one version.

A message's durable attachments are read through `teamwork/readAttachment`
(`{ sessionId, attachment, offset }`) after the same native session admission.
`AttachmentReader` passes the complete reference to DSH's `readImage` or
`readFileStream`, so its digest, size and image metadata are verified, then
returns 128 KiB ranges at most 16 MiB in total. The latest immutable object is
cached to keep its later ranges from reading and hashing it again. No storage
path is exposed, and a host without `ctx.attachments` answers
`configuration_unsupported`.

What a turn changed is DSH's own record (its `workspaceChanges` service, which
announces each summary with a `workspace/changes` event): `teamwork/changes`
(`{ sessionId, seq }`, the event's sequence) answers the turn's files with
their added and deleted lines, at most 200, and `teamwork/changeDiff`
(`{ sessionId, seq, index }`) DSH's comparison of one of them, its hunks cut
after a whole line at 192 KiB (`truncated`) and each line at 2,000
characters. Only a file under the session's working directory, by its real
path, is compared; one elsewhere is `not_found`. A DSH without the service
answers `preview_unavailable`.

## Publishing

Update `package.json`, build and commit the matching `lib/`, and merge reviewed
changes to main. A matching `v<version>` tag runs `.github/workflows/publish.yaml`:
its package job builds, verifies committed output, tests and packs the plugin and
the Teamwork CLI (`cli/`, `@dsh-teamwork/cli`, the one way a DSH on a server gets
`teamwork dsh`); the protected publish job verifies each tarball's exact SHA-256 and
publishes it through trusted OIDC publishing with lifecycle scripts disabled, the
plugin first. No npm token is stored in the repository, and npm attaches provenance.

Nobody approves a release: the tag publishes both packages, so whoever can push a
tag on main can publish. `PUBLISHING=off` pauses publishing. Each package's npm
Trusted Publisher points at this repository, workflow and `npm-release`
environment, and must allow `npm publish` (npm's default for a new one is staging
only); without that, the step fails with `E403 OIDC permission denied`. Run `npm pack --ignore-scripts --dry-run --json` to inspect the file list for
both READMEs, guides and images.

Keep `screenshots.json` to 1–8 relative GitHub-hosted images. Public catalog entries
belong in Awesome DSH's `data/plugins/<owner>__<repo>.yml`; never edit its generated
README or add an `npm:` key. dsh.so's existing entry is
[dsh-teamwork-2](https://www.dsh.so/artifact/dsh-teamwork-2/); update that record
rather than the unrelated same-name repository. Community verification remains
the community's own result, not this project's CI status.
