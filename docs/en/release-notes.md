# Release notes

## 0.40.13

- Explicit Teamwork tasks now return citations for specific document and artifact revisions, including section references for knowledge documents.

## 0.40.12

- Reuse one local DSH sign-in when remote Web assets load in parallel. Debug logs now distinguish sign-in wait time from WebSocket handshake time.
- Copy revision and section citations from team knowledge into sessions.

## 0.40.11

- Manage agent access to private work notes in a dedicated card below Team workspace on each team’s home page. The card explains how agents can reuse notes across authorized devices.

## 0.40.10

- Opt in to private work notes and manage them in the Knowledge panel. Agents can use note tools within their authorized task scope.
- Add support for DSH 0.4.0-rc.2 while retaining compatibility with earlier supported hosts.

## 0.40.9

- Restore remote history paging and turn navigation on DSH 0.4 while retaining support for older hosts.
- Stream session search results to compatible clients, check workspace access for each batch, and return a single result set to older clients.
- Verify scheduled Teamwork write destinations and simplify approval for routine writes.

## 0.40.8

- Connector titles and descriptions follow the panel language when the server provides translations. Search in English or Chinese without switching languages.

## 0.40.7

- Updated English and Chinese panel text, guides and package descriptions to explain how teams can use shared models, cite knowledge and share reports for review.

## 0.40.6

- Browse and search the Teamwork connector directory instead of the local MCP inventory. Connector links open on the signed-in service, and team proxy URLs follow the signed-in endpoint.
- Toolbar hints stay within the plugin panel, away from the host title bar.

## 0.40.5

- Teamwork's connector guidance no longer restricts public or independently authorized API calls. It still prohibits extracting team connector credentials or bypassing explicit denials.

## 0.40.4

- Preview and jump to earlier conversation turns from Teamwork Web without changing the phone's history cursor. The plugin indexes turns incrementally and yields during long scans.

## 0.40.3

- Shared-data pages in the DSH panel now detect their declared state through the artifact's state dictionary. The console-only runtime route refused the plugin token, so 0.40.2 still showed a data read error.
- Shared-page previews no longer use the Node 24.22 stream pipe path that could stop the DSH host with an internal assertion when a preview closed.

## 0.40.2

- Shared-data pages now load their Teamwork data runtime inside the DSH panel, so dashboards can read and update shared page records as the signed-in viewer.

## 0.40.1

- Fixed a “forbidden” error when opening shared pages in DeepSeek Harness Desktop.
- Search from the top right of shared pages, knowledge spaces and loops. Results now include matches beyond the first page, and read-only spaces have search too.
- Floating actions now appear only on documents and shared pages, with just Ask DSH and Summarize. The header separates save status from the details and more buttons.

## 0.40.0

- Ask questions in your local team workspace. When a knowledge page is pinned to a version, answers use that version. You can still request a cited reply through Loop separately.
- Team folders now work with default environments in DeepSeek Harness 0.4 and continue to work with earlier supported workspaces.

## 0.36.0

- **Breaking change.** Update scripts and saved prompts before upgrading. CLI commands, task actions and native tools no longer accept retired names. For cross-team browsing, member lookup and artifact creation, use matching web or mobile and plugin versions.
- Teamwork commands now follow resource order. Use `teamwork team list`, `teamwork knowledge tree`, `teamwork knowledge create`, `teamwork knowledge update` and `teamwork loop draft request`. Run `teamwork --help` for the complete command list and export the updated skill again.
- Native sessions use `teamwork_team` for status. State actions require an explicit operation. Task administrators can set and clear recommendations separately. Review and approval rules are unchanged.

## 0.35.6

- Rename knowledge documents from the CLI. The built-in guidance now explains how to set page icons in YAML.
- Panel titles and actions stay on one line in narrow panes.

## 0.35.5

- Read, query and update shared page records from Teamwork tasks or the CLI. Open content, search results and shared data in the browser using the links returned with results.
- In the panel, use **Show more** to keep searching knowledge documents or filtering artifacts by title beyond the first page.
- Filter loops by `archived` in native tools, Teamwork tasks and the CLI as well as MCP. Shared page records sort ascending if direction is omitted.

## 0.35.4

- In DSH Web and desktop, `/teamwork` now offers a native team picker instead of selection codes. Confirm once to bind the session permanently and submit your original task. Cancel or skip to do neither.
- Use `/teamwork` for dashboards, research reports and presentations instead of choosing separate skills. This is the only Teamwork slash command. Use the separate Teamwork CLI in a terminal.
- Teamwork reads its main Markdown instructions for each task and loads specialist guides as needed. For PowerPoint requests, the slides guide now calls for exporting and verifying an editable file, not just delivering a web link.
- Shared page previews, readers and version comparisons now respect the system color preference independently of the DSH theme.

## 0.35.3

- Knowledge documents and attachments now require a connection to Teamwork. The plugin no longer keeps offline copies. On upgrade it removes verified synced files and their index, leaving personal edits and unrecognized files in place. Existing conversation history is unchanged.
- Restored sessions pick up their team's tools when access becomes available. Cross-team requests now explain which workspace to use. The knowledge directory lists readable documents and versions without loading every document.
- Collaboration references show the title, version and quoted passage. Open the cited document or shared page inside the plugin and return to the same request without losing an unsent reply.
- Team home and document lists are easier to scan. Document and shared page details start collapsed, with version history and sharing actions available from the reader.
- Remote access reconnects after a stalled connection or interrupted startup. Devices and remote access now explains when to check the network, sign in again or wait for another DSH to exit.
- Starting multiple copies of DSH no longer creates competing device identities. An unreadable device record is preserved instead of being replaced.
- The team header shows a dot only for work in the current team. Open the team list to see which other teams need you.

## 0.35.2

- Restored the Chinese sidebar label “MCP 连接器”, which was shortened to “连接器” in 0.35.1.

## 0.35.1

- Live pages expose their field definitions, units and write rules by page version. DSH previews changes to published pages and knowledge documents before they take effect. Scheduled document creations and edits always go to review. Only space owners and team administrators can manage space access in person.
- The knowledge panel shows space descriptions. Select a passage to ask privately or start a loop citing that version. This replaces document comments.
- Personal DSH sessions can read and refresh shared dashboard records without republishing the page, including explicitly authorized scheduled updates. The plugin no longer receives page discussions. Publication, editing, version management and references remain available.
- Web and phone composers can discover files, folders and sessions with `@`. A reference to a knowledge document or artifact uses the session's team. The agent can read an artifact without writing it to the computer.
- A session's team is its workspace's, or the one you pick with `/teamwork`, once: its team's skills, connected tools and knowledge come with it.
- Administrators manage the team from `/teamwork`: members, join requests, invitations, usage, budgets, models and the catalogue. Every change is shown exactly as it will be sent and happens only when you allow it. The team assistant's `teamwork_query`, `teamwork_manage`, `teamwork_export_usage`, `teamwork_new_session`, preset and plugin tools are gone; sharing stays in the panel and the CLI.
- Team presets are gone, the team assistant and the starter presets with them. A session runs on DSH's own preset; **New session** on the panel's home opens one in the team's workspace, where it works for that team. The panel no longer offers a **Presets** page or sharing local presets.
- A session with a team now gets that team's knowledge instructions in real DSH, not only in tests.

## 0.35.0

- Teamwork groups settings, credentials, persistent state and caches under `$DSH_HOME/dsh-teamwork/`. Stop older hosts before the first start. The plugin migrates its previous default layout automatically. The development launcher also recognizes its former flat layout. Custom cache locations retain their existing layout.
- The CLI continues to use the same control socket. Do not delete the whole data directory to clear the cache: it also holds sign-in and device information.

## 0.34.1

- Missing notification fields no longer break the sidebar or workspace after sign-in.
- The workspace and settings now show an error and a retry button if rendering fails. The sidebar keeps a fallback icon.

## 0.34.0

- **Comments on an artifact reach your session.** On the Teamwork service, threads you send from an artifact's **Comments** tab to one of your sessions arrive as its next message, after any running turn. The agent reads them with `teamwork_artifact`'s new `comments` action and answers and closes each with `reply` and `resolve`. A small change to an artifact is made with the new `edit` action: exact replacements in one file of a version, published as the next version, without resending the page.
- **Pages your team uses together.** The bundled `teamwork-live-pages` skill teaches an agent to write an artifact its readers use at once on the Teamwork service: a poll, a blind review or estimate, a deck that follows its presenter, a page that shows what its reader asks for in the **Ask** tab, or one that asks the team's model. It also keeps every comment on its passage across versions. `node check.mjs` checks a page's `artifact.json` and its anchors before it is published. The new `state` action reads what readers shared on such a page (votes, ballots, answers), as you and under the page's own rules, and never writes it.
- **Follow a Knowledge dot to its space and document.** Reading the current document clears that mention across devices without clearing other mentions or agent edits. The mentions summary still marks its whole list as seen.
- **A team's MCP servers are connectors now.** On the Teamwork service, a team admin adds connectors for the team and each member connects them with their own account, or adds their own; the service runs them, so no credential for them is on your computer. The plugin attaches each one you connected to sessions on that team's presets, as `mcp__<name>__<tool>`, and the panel's **MCP servers** entry is now **Connectors**. It lists each connector's owner and status and links to the service to connect, sign in again or rename it. Only an expired sign-in or a name conflict shows a warning icon beside **Connectors**. A connector you haven't connected yet doesn't trigger a warning.
- **Amber dots mean a decision or response is needed.** Only loops waiting on you and knowledge proposals you can review light up the team switcher and DSH sidebar. Direct shares, new mentions and edits by other members' agents in spaces you own use muted dots on **Artifacts** or **Knowledge**. **My usage**, budget levels and available plugin updates no longer show notification dots.
- **New markers stay with the right account and visit.** Switching accounts in the same team now uses the new account's mention history. Searching **Shared with me** or retrying a failed refresh keeps the summary and new markers you saw when you opened the tab.
- **What an agent changes through a connector waits for you.** DSH runs MCP tools without asking, so the plugin asks you before an agent uses any connector tool its server does not mark read-only, such as merging a pull request or deleting a file; reading goes ahead. Sessions under full access or Auto keep their own policy.
- **Team MCP templates are gone.** The team MCP server cards, the credentials you entered for them in the panel, sharing a server from the panel, and the Teamwork CLI's `teamwork mcp` commands (with the MCP servers they installed into OpenCode) are removed. The servers in DSH's own MCP settings are unaffected and stay listed under **Local MCP servers**. Credentials you entered for a template stay in DSH's credential store under their `TEAMWORK_…_MCP_…` names until you delete them in DSH's settings.

## 0.33.0

- Use `/teamwork` for an explicit team task. Compatible Web and mobile clients show the selected team on sent messages.
- Team presets can open an isolated panel for another team without changing the session's model or tool permissions. Creating documents and publishing HTML require a separate confirmation.
- New workspace folders use the team's filename-safe name. Only conflicts need a suffix. Existing folders stay in place.

## 0.32.5

- Teams now get separate folders even when DSH still lists old folders that no longer exist. On upgrade, Teamwork automatically repairs incomplete folder assignments from 0.32.4 without moving existing folders or changing personal choices.

## 0.32.4

- New team folders are created directly under `workspaces/`. Existing folders and personal workspace choices stay in place.
- The local Teamwork home panel now checks for updates. For supported registry installations, review the version change and release notes, then confirm an upgrade through DSH. The panel shows progress and tells you when to restart.

## 0.32.3

- Teamwork now runs on DSH 0.3.0-rc.1. CI uses that release as its primary host while 0.3 has no stable release, and keeps DSH's `latest` and `alpha` lines covered.
- Team tools keep their per-session preset visibility through DSH 0.3's Agent tool registry, and team MCP servers keep reporting their connection state.
- The plugin accepts the DSH 0.3 package versions for Cordis, pi-ai, schemastery and Office tools. DSH 0.3 requires Node.js 24.22.3 or newer.

## 0.32.2

- Teams with outdated workspace settings now use their registered dedicated folders before the shared default. Valid personal choices stay in place.
- Change directory now opens the system folder picker on desktop hosts that do not support browsing.

## 0.32.1

- Change a team's workspace from its Home page by browsing folders on the computer running DSH. The new path appears as soon as it is saved; no files are moved and remote access permissions do not change.
- My teams now shows a copyable local workspace path beneath each team name. Long paths retain their beginning and end.

## 0.32.0

- New team folders use the team name and an ID prefix. Renaming a team updates its workspace title without moving files or replacing a title you set yourself. Existing folders and chosen defaults stay in place.
- If you move a team folder, open its new location as a workspace and confirm it in local device settings or with `teamwork dsh access relink`. The plugin does not create an empty replacement.

## 0.31.3

- On a personal computer using a loopback address with no trusted remote addresses configured, DSH Desktop now lets you enable or disable teams and choose which workspaces are accessible remotely. Opening Native DSH Web remotely does not grant permission to change either setting.
- Native DSH Web now forwards each browser request over its own connection, so no remote request can reach the settings reserved for this computer.
- When the local knowledge copy is recovered more than once in quick succession, the recovery notice now always names the newest recovery folder, so dismissing an older notice can no longer hide a newer one.
- `teamwork dsh access` lists the teams on this DSH and the workspaces web and mobile may open, with their ids; `teamwork dsh access team <id> on|off` and `teamwork dsh access workspaces team|all|selected <id>...` change them, so a server without a browser can manage both.
- The device PIN, Native DSH Web and phone pairings follow the same rule as team and workspace access: DSH Desktop can change them on a personal loopback computer, and once a trusted remote address is configured they can be changed only in a browser on that computer or with `teamwork dsh` commands.

## 0.31.2

- On consoles that filter computers by team, a personal DSH appears only for teams its owner has joined and enabled on this computer. Team switches and membership sync update the existing connection without reconnecting. The phone still lists the computer, and from any enabled team the web console can still open ordinary workspaces you have allowed on this computer.

- Web and mobile show workspaces and presets even when no model is available. Any preset can use models from teams enabled on this computer; switching presets neither unlocks models nor changes the selected model. Cloud computers keep their existing default-model selection. This does not change team knowledge or publishing permissions. If the session cannot use its model or preset, sending reports that problem rather than saying the computer is offline.

- To enable or disable a team on this computer, use the switch beside its name under **Account and server → My teams**. To change workspace access, open **Devices and remote access** and scroll below **Security**. Web and mobile now share a single workspace setting on each personal computer, saved separately for each Teamwork service and account. For accounts that belong to at least one team, upgrading preserves the effective remote workspace scope: disabled teams’ old choices are ignored; if any enabled team allowed all eligible workspaces, the new setting allows all, otherwise it keeps the combined selection. With no extra workspaces granted, only enabled teams’ workspaces are available. Disabled teams’ workspaces stay blocked, and a managed computer remains limited to its own team workspace.
- **Accounts with no teams:** After upgrading, if you have not saved a scope, no workspaces are accessible remotely and the native DSH Web entry is hidden. Losing your last team no longer opens all workspaces by default. To restore workspace access, select specific workspaces or choose **All accessible workspaces** under **Devices and remote access → Security**, then save. Selecting specific workspaces does not enable native DSH Web.

## 0.31.1

- **Every change an agent makes comes with its link.** `teamwork_knowledge` now answers with the console address of the document it made or changed, or of the proposal while an editor decides, and tells the agent to give it to you, as `teamwork_artifact` already did. The Teamwork CLI's `artifact create`, `artifact update`, `knowledge add` and `knowledge propose` print it and return it as `url` under `--json`, and the Teamwork skill tells other agents to pass it on.

## 0.31.0

- This release introduced local team controls, with each team enabled by default. Turning one off affects only this DSH, not your membership. Editing a document yourself in the panel uses your member permissions, without a preset. A session must use a preset issued by that team to act for it. In this release the workspace choices were shown under each team. On a personal computer the web console and mobile app used their combined grants, not separate access lists for each team.

- **Larger artifacts.** `teamwork_artifact` publishes a folder of up to 32 MiB a file and 64 MiB a version (were 5 MiB and 16 MiB), as the server now takes, so a film's web player with its clips can be an artifact.

## 0.30.9

- **The agent's approval questions follow DSH's language.** In a Chinese DSH,
  the questions an agent asks before changing team knowledge or publishing an
  artifact are shown in Chinese; they were always in English.

## 0.30.8

- **`/teamwork` works with the team's content, as the CLI does.**
  `/teamwork members`, `knowledge`, `artifact` and `loop` take the Teamwork CLI's words and
  options, acting as an agent of the session: knowledge changes are proposed,
  and loops are drafted for you to send from the panel. `--team` may be left out
  in one team or a team preset's session; `/teamwork help` lists everything.
- **Account commands left `/teamwork`.** `login`, `authorize`, `status`, `sync`,
  `logout` and `pin reset` are gone: use the Teamwork panel, or `teamwork dsh …`
  from a shell (`teamwork dsh pin set` replaces `pin reset`). The sign-in page
  shows only the code, where it shows one, which the panel and
  `teamwork dsh authorize` take.
- **The code is shown only where it is pasted.** When the page hands the code
  back to this DSH or terminal by itself, it no longer shows it. With the
  browser on another computer, choose **Browser on another computer? Sign in
  with a code instead** in the panel (or `teamwork login --paste` for the CLI).
- **`/teamwork` in a new session shows its result.** DSH Web kept a blank
  session on its start screen, so the command seemed to do nothing; the result
  now shows above the input.

## 0.30.7

- **`teamwork members` lists a team's members.** Each with their handle,
  name, role and the mention a document names them by, `@[Name](id)`, so an
  agent can set a document's owner or mention someone without guessing an id.

## 0.30.6

- **The CLI adds a document to any space you read.** `teamwork knowledge add`
  now proposes the new document: it lands at once where the space takes your
  agent's changes directly, and waits for an editor everywhere else, instead
  of being refused in a space that reviews them. `teamwork knowledge spaces`
  says which of the two each space does, rather than calling a reviewing space
  read only. It needs a server that has the matching release.

## 0.30.5

- **No change to the plugin or the CLI.** This release is the first published
  straight from its tag through npm trusted publishing, with no staging step;
  it behaves exactly like 0.30.4.

## 0.30.4

- **Dots clear when you have dealt with them.** After you answer, close or
  claim a loop, send a draft, or decide or withdraw a proposal, the panel's
  dots and DSH's sidebar update at once. In the Knowledge tree, a document is
  marked only for a proposal you can decide (not your own) or a mention newer
  than your last look, and that mark goes once you open the document.

## 0.30.3

- **Amber dots show what waits on you.** The panel's **Loops**, **Artifacts**,
  **Knowledge** and **My usage** entries carry a dot when something waits on
  you there, and the team switcher carries one when another team needs you.
  Teamwork's entries in DSH's sidebar show the same dot. Opening **Shared with
  me** or **Knowledge** clears its dot on the web console and the phone too.
  Needs a server with platform ADR 0107.

## 0.30.2

- **Knowledge spaces have a dedicated header.** See who can read the space,
  document and folder counts, and available actions. Loading placeholders match
  the new layout.
- **Local paths are easier to scan.** The default workspace is read-only, and
  knowledge copies show their names and paths on separate lines beside a sync
  switch. Long paths omit whole directories; copying still gives the full path.
- **Archived tabs are easier to find.** The Loops and Artifacts pages place
  **Archived** at the right with an archive icon.
- **Desktop artifact views** use the desktop app's own framing. The CLI can
  also export a shared skill for agents without a supported install target.

## 0.30.1

- **Workspace lists are yours, for admins too.** The panel's **Artifacts**
  page no longer has a **Whole team** tab, and the agent's artifact, loop and
  assistant tools and `teamwork loop list --box` no longer list the whole
  team's artifacts or loops. An admin still opens any artifact or loop of the
  team from its link. Needs a server with platform ADR 0106; an older plugin
  that asks such a server for the whole team's list is refused.

## 0.30.0

- **Archive instead of Recently deleted:** the agent's and the panel's delete
  now archives a shared page or a knowledge document. An archived item leaves
  the lists but stays readable, read-only, to whoever could read it, and is
  restored or deleted for good from **Archived** or from the item itself;
  nothing expires after 30 days any more. Loops are archived the same way.
  Needs a server with platform ADR 0102.
- **Row-shaped team cards.** Every resource page shows the team's entries as
  compact cards: name and tags, two lines of description, one line of facts,
  the one action that matters now and a **…** menu with the rest.
- **Your local resources are a table.** Local presets, plugins, skills and MCP
  servers list one row each: name, identifier or address, status, actions.
- **Sharing is one confirmation.** Sharing a skill, plugin or MCP server no
  longer asks which entry to update or for a name, description, headers or
  credential labels: one you shared before is updated as it is, and a new one
  takes its own.
- **What you install shows at once under this DSH's own.** A team skill or MCP
  server you install appears in **Your local skills** or **Local MCP servers**
  straight away, marked **From the team**.
- **MCP servers share from this DSH only.** The **Share an MCP server** paste
  box is gone; share one of your own from its row in **Local MCP servers**.
- **Fetched skills stay out of the local list.** A skill the `skills` CLI
  installed from a public source, such as `find-skills`, is no longer listed
  for sharing.
- **The MCP servers page lists this DSH's own servers.** **Local MCP
  servers** shows each server in DSH's MCP settings, whether it is connected
  and whether you shared it, and shares or updates a remote one from its row
  without pasting its configuration; its secrets are taken out first, as
  before. A local (stdio) server is listed but cannot be shared.
- **`teamwork mcp uninstall` takes the server's own name** (`team-docs`), as
  well as its key in `opencode.json` or its id; `teamwork mcp list` shows it first.
- **MCP credentials are easier to get right.** The **Credentials** dialog
  shows each credential once, says which header it is sent in (so you enter
  the token without `Bearer `), and keeps its buttons on one line. Sharing a
  server from a pasted configuration saves the token you pasted on this DSH,
  and uninstalling a server deletes the credentials you entered for it here.
- **Cards stay where they are.** Installing or uninstalling no longer moves a
  card while the page is open, and a card whose new version this DSH has not
  synced yet says so (`v1, updating to v2`) and syncs at once.
- A local preset that cannot be shared now says why in your language.
- **Skills written for other harnesses share as they are.** A `SKILL.md`
  whose `description` is a folded (`>`) or literal (`|`) block, or runs on
  over indented lines, is read whole, where the panel used to show only `>`
  and the server refused it.
- **Stay on a version.** A card installed here offers **Stay on vN**, which
  holds this DSH at that version until you choose **Follow latest**.
- **Sharing says what it installed.** Sharing something new says it is now on
  this DSH, following its latest version; it no longer claims installing
  still waits for a confirmation.
- **A read-only team preset now starts its session read-only in DSH Web.** DSH
  Web records the composer's sandbox mode as it creates every session, and the
  plugin took that for the member's own choice, so a session from a read-only
  preset such as Team knowledge Q&A ran with workspace write. Only a mode in a
  session that has already had a turn, a fork, is now kept.
- **`teamwork connect` no longer forgets team MCP servers installed before
  it.** `teamwork mcp list` and `mcp uninstall` lost them after a `connect`, and
  `disconnect` left their entries in `opencode.json`.

- **The Plugins page shows the whole team and everything on this DSH.** **Team
  plugins** is a grid of cards of every plugin the team shares, recommended
  first, marked **On this DSH** where this profile has it, with **Install
  here** (one confirmation now records and installs it) and **Uninstall**,
  which now removes the package from this DSH profile; it used to drop only
  the install record and leave the plugin running. **Use team version**
  replaces another local version of a colleague's plugin with the team's,
  after you confirm. A plugin you shared says **Shared by you** and can be
  **withdrawn** from the panel. **Local plugins** lists every plugin in this
  profile and whether it is in the team, with a switch to turn it on or off,
  **Share to team**, **Update in team** when your local version is newer,
  **Share again** after a withdrawal, and **Uninstall**. A plugin you shared
  is no longer offered for sharing again, and the per-row "Managed in DSH's
  plugin manager" note is gone.
- **Presets, skills and MCP servers share the plugin page's layout.** Each
  page is a grid of cards of everything the team shares of that kind, yours
  included and marked **Shared by you** with **Withdraw**, recommended first,
  each saying at its foot what this DSH has: **Install here**, **Follow
  latest** and **Uninstall** on every card, **Start a session** and
  **Details** on a preset, and **Credentials** on an MCP server, which opens
  its credentials and a held version's confirmation. Your local presets and
  skills say whether you shared one of their name and offer **Update in
  team** or **Share again** where you did. The separate "More from the team"
  list is gone, and the team assistant is the presets grid's first card
  instead of a banner with example questions above it.
- **Search is in the page header.** The presets, plugins, skills and MCP
  server pages search from the header, as shared pages do.

- **A team preset depends on no plugin, skill or MCP server** (platform ADR
  0105): it is a prompt and the tools it asks for, over your own DSH. A preset
  no longer waits on a plugin, its details list none, the phone's preset list
  no longer sends `dependencies` or the `missing_plugins` block, and
  `/teamwork plugins` takes no preset: it lists the team's plugins on this DSH.
  Install plugins, skills and MCP servers on their own pages.

- The panel gives **Presets**, **Plugins**, **Skills** and **MCP servers** a
  page each, in that order, in place of one page with tabs. Nothing but the
  team assistant reaches this DSH until you install it here. Share a skill
  from DSH's skills folder (`~/.agents/skills`) or a remote MCP server pasted
  from another agent's configuration from their pages; a secret in a pasted
  header is taken out in the panel and never sent. The **MCP servers** entry
  shows a dot while an installed server waits for a credential or a
  confirmation. `teamwork_share_preset` no longer returns a console link: the
  web console's Workspace catalogue is gone, and admins manage the catalogue
  on its four Team management pages. A computer's settings in My DSH only read
  what it has installed: the relay no longer accepts installing, removing,
  or setting or confirming an MCP server's credential from a browser or a
  phone.

- Plugins, skills and MCP servers show their own icons in the panel, as the
  server read them from their source: a plugin's package (else the icon DSH
  read from the installed one), a skill's folder, an MCP server's own answer
  or its site.

- **Breaking for a DSH on a server:** the `dsh-teamwork` command is now
  `teamwork dsh`, in the Teamwork CLI. Install it with
  `npm install -g @dsh-teamwork/cli` (the plugin's package no longer installs
  a command) and run `teamwork dsh login`, `teamwork dsh status`,
  `teamwork dsh device pair` and the rest as before; `npm uninstall -g
  @dsh-teamwork/dsh-teamwork` removes the old one. One command now does both:
  `teamwork dsh …` acts for the DSH on this machine with its own sign-in,
  while `teamwork login` and the CLI's other commands are another coding
  agent's.

- Remote session clients can edit or withdraw still-pending native inbox messages. The bridge admits bounded text edits, removals and native steering of the same queued occurrence into the current running turn, and never truncates editable pending input to fit transport frames.

- The sidebar now includes **Loops**, with the console’s counted tabs,
  due-first lists, searchable people rail, invitations and bounded composers.
  Open and review requests, read the thread, reply, hand over, follow up and
  close without leaving the panel; AI suggestions remain unsent. Recipients
  use the web's avatar chip and searchable popup: select people or the whole
  team, then choose Done. Escape and outside clicks dismiss it without sending.

- Home's **Start work** now matches the web's personal work table: mine,
  waiting and private drafts, one row per request, waiting and drafts first,
  at most ten rows. It never calls the admin-only all-team list. A row opens
  its request or draft directly, and focus refreshes the data. Empty work
  shows three unsent assistant shortcuts instead of a table; **Find team
  assistant** opens the actual team assistant and preserves existing input. The
  `teamwork_loop` tool still only drafts; the member confirms what is sent.

## 0.29.0

- The panel's home follows the web console: the team's name appears as a
  Teamwork Space, the sidebar shows its member count, and members can start from
  its presets and model services, recent knowledge and artifacts, team updates
  and the mobile app links. Each team has its own default workspace, with local
  paths and copy actions for the workspace and knowledge copies.
- Personal usage now puts the current quota first, offers 7, 30 and 90-day
  periods, breaks usage down by DSH, model and metered service, and switches
  daily charts between points and calls without treating zero-point activity as
  no usage.
- Knowledge and artifact lists name their collaborators and versions more
  consistently. Knowledge spaces share their tree and local-copy status, while
  artifact details keep their source session, versions, readers and activity
  together. Phones can attach video as well as images and documents.
- Sign-in and settings are simpler: the three team benefits lead the login page,
  the account shows its handle and teams, local team choices live on the home,
  and remote access opens the device settings directly. Loading placeholders
  follow the panel, list, document and settings layouts. Opening a team from
  settings now enters that team's workbench instead of leaving the old session
  on screen.

## 0.28.0

- The panel's navigation lists the team's spaces under **Knowledge**, with
  **New space** for those who may make one, as the console's does. Every page
  has the panel's header over content across the width, the knowledge home
  too; a space's pages have its tree as a column from the top of the panel to
  its foot that stays put while the page scrolls, and a document's bar and
  cover run edge to edge. Covers are no longer dimmed in a light DSH on a
  system set to dark.
- The panel's **Knowledge** home, space and document pages now work as the
  console's. The home lists changes by day, with each author's face or their
  agent's mark, beside a card of what waits on you, where an agent's change in a
  space you own is undone or a document it deleted restored. A space counts its
  documents, lists the twelve changed last, and starts empty spaces from a
  template; a new document can start from the space's templates. An editor
  reads a document already open to change, with its icon, cover and properties
  over the title, saved a minute after they stop typing or from **Save** in the
  bar. A heading's link is copied from beside it, selected words get a
  **Comment** button, a document says when suggestions to it wait, and a
  proposal shows its change in the text or by line beside who suggested it.
- The panel's **Knowledge** pages follow the console's layout more closely:
  the tree column has the space's name, its proposals, mentions, Recently
  deleted and settings as buttons, **New document**, a find, and a **…** menu
  on each folder; a document has a sticky bar (back to the space, where it is,
  its version, Edit, comments, History, **…**), its cover, icon and
  properties, and its comments or outline beside the text; a folder opens as
  a table; space settings open in a dialog. The parts come from the platform's
  knowledge package. A narrow panel stacks the columns.
- The panel's **Knowledge** page is laid out as the console's: a home with
  search, what waits on you, what changed lately and by whom, and the spaces;
  a space's tree beside the page; a document drawn with the console's own
  editor, read-only, with its history and what each version changed; and
  proposals, mentions and Recently deleted. A document and its files open
  from the copy on this computer first. Each change shows whether a person or
  their agent made it, and on which computer.
- The panel's **Artifacts** page is laid out as the console's: tabs with
  counts, a title filter and **Recently deleted**, and each artifact opens in
  the panel, its version in a sandboxed frame this DSH serves, with where it
  came from, its versions side by side, who reads it and its activity. You
  rename, share, restore and delete it there; the platform records each change
  as yours, from this computer (platform ADR 0090).
- In the panel's **Knowledge** page you edit a document in the console's
  editor, saved as the next version as you go, with files you paste, drop or
  attach; suggest a change to a document you only read; comment on words of
  it; rename, move and delete it and restore a version; accept, decline or
  withdraw a proposal; restore or delete for good what was deleted; and make
  and set up spaces and folders. Each change is recorded as yours, from this
  computer.
- `teamwork_knowledge` comments on, renames, moves, restores a version of and
  deletes a document for its member; deleting waits for the member's approval.
  It also brings a document back from Recently deleted, resolves or reopens a
  comment thread, and accepts or declines a proposal. In a space it makes,
  renames and deletes empty folders, and changes who reads and edits it by
  handle; letting more people in waits for the member's approval.
- **Ask the agent** on a document, a space or an artifact in the panel opens a
  session with the team's assistant, the subject cited and a task typed in;
  the knowledge home has an **Ask the knowledge base** box. A change an agent
  made in a session of this DSH names that session and opens it on a click.
- `teamwork_artifact` renames, restores, shares and deletes an artifact for its
  member. Sharing with anyone and deleting wait for the member's approval.
  Its changes are recorded as the member's agent's, with the computer and
  session. **This needs a Teamwork server with ADR 0090.**

## 0.27.1

- In a knowledge space that takes changes directly (platform ADR 0081), the
  agent of a member who edits it saves its change as the next version at once,
  and `teamwork_knowledge` says so; the space's owner is told and can undo it.
  Elsewhere the change is still a proposal for an editor. The knowledge guide
  in every session says which happens. Older servers answer every change as a
  proposal, as before.

## 0.27.0

- A team model's ID in DSH is its readable model ID (platform ADR 0080), such
  as `deepseek-v4-pro`, in place of the configuration's random ID, so session
  logs and usage tools name the model. Team models are called at
  `/api/llm/teams/<teamId>/chat/completions`. **This needs a Teamwork server
  from 2026-12-01 or later**; a session saved with an older team model ID asks
  for a model again.

- A team preset names no model, as DSH's own presets do (platform ADR 0079).
  Choosing one, starting a session on one, `/teamwork use` and `/teamwork new`
  leave the session's model as it is, and a preset's ID is no longer a model
  of the team's provider. The panel and the phone show no model for a preset,
  and a team model that cannot run no longer blocks one. The assistant's preset
  drafts carry no model choice. **This needs a Teamwork server from
  2026-12-01 or later**, which refuses a preset's ID as a model; an older
  plugin's sessions started on a preset have to choose a team model.

## 0.26.1

- Any signed-in session can prepare and publish a team preset through
  `teamwork_prepare_preset` and `teamwork_share_preset`, with the same team
  resolution and host approval as artifact publication. Persona-only native
  presets convert without dropping custom plugin behavior. Publication returns
  the version and console link and attempts sync, reporting a failed sync
  separately instead of repeating the write. The console exports portable
  preset JSON and opens imports in the complete editor with field-level errors.
- A phone or browser can read the images and files already attached to a DSH
  message. `teamwork/readAttachment` verifies the durable reference after the
  pairing's usual session admission and returns 128 KiB ranges, so image bytes
  never get cut to fit one encrypted frame. A compatible client draws images
  inline and opens or saves other attachments.
- Phones and browsers reach this DSH in fewer trips through the relay. A
  device this computer already trusts reconnects in one round trip, with no
  commitments, and its first request goes with the handshake. Its PIN
  unlock lasts fifteen idle minutes across reconnects, so a dropped
  connection no longer asks for the PIN again. Records cross the relay as
  binary rather than base64 JSON. **This changes the wire:** it needs a
  Teamwork server and phone app from 2026-11-27 or later, and an older one
  cannot reach this DSH, nor this one an older server's devices.
- The relay connection is checked every fifteen seconds, and dialled again
  when twenty pass with nothing heard, so a computer that slept or changed
  networks is reachable again within half a minute.
- A follow's opening snapshot is held to 256 KiB: tool output is shortened
  first, then the oldest messages wait behind **Show earlier messages**, and
  the newest replies are never cut. A burst of output is sent as one record.
- Native DSH Web counts as in use only while a tunnel carries a request.
- A team model waits up to five minutes, DSH's own default, for its first
  token instead of two. A provider slow to answer a long conversation no
  longer ends the turn with `pi-ai stream idle timeout after 120000ms`. A
  Teamwork server before 2026-11-27 still gives up on the provider after
  two minutes.
- The panel's list is called **Presets and plugins**, as in the web console.
  Below what syncs to this DSH, its Presets and Plugins tabs list the team's
  other items with their author, how many members use them and whether the
  team recommends them. **Install here** adds one to this computer alone
  (`PUT /asset-choices/{id}/here`); **Remove from this DSH** keeps one off it.
  The team assistant stays. Installing and removing need a Teamwork server
  with per-DSH choices; an older one answers 404.
- The panel's Plugins tab also lists readable profile-installed local plugins,
  with **Share to Teamwork**. Preparation follows npm's package-file rules in
  process, without npm, lifecycle scripts or a subprocess, and its exact archive
  preview uploads nothing. One final confirmation publishes and attempts sync;
  installation stays separate. Teamwork's own bundle is excluded, and bundles
  installed from its archive cache are labeled instead of offered back for
  sharing. The host owns previews and local directories, invalidates them on
  account changes and discards them on cancellation.
- The Presets tab follows the same local-management pattern. Its **Local
  presets** list contains user-authored native presets only: DSH's built-in
  modes and synchronized team presets are excluded. Persona-only changes can be
  shared after an exact preview; custom compositions remain visible with their
  diagnostic.
- Members publish their own presets and plugins straight from the DSH
  assistant, after the host confirms. The legacy approval actions and the
  review indicator are gone.
- The knowledge guide says that `@[Name](member-id)` mentions a member and
  `![[artifact:{id}]]` embeds an artifact, both to be kept as written.
- The knowledge guide in every session now says what the richer format
  means: a document's front matter may give its owner, status, tags and
  summary, and a draft or outdated status is named beside its citation;
  `[[Title]]` links a document, a `> [!kind]` quote is a callout and a
  `mermaid` block is a diagram, written the same way in a proposal.
- Knowledge attachments. A document's images and files are synced read-only
  beside it, in `{title}.files/{name}`, fetched only when new or changed and
  moved with their document; the agent is told where they are and that the
  text names them as `![[name]]` or `[[name]]`. `teamwork_knowledge`'s
  `propose` takes `attachments`, files in the session's folder of at most
  20 MiB each, and uploads them under their file names before the proposal;
  a name the document already holds with other bytes stops it, for the agent
  to rename its file. It needs a Teamwork server with knowledge attachments
  (the manifest's `attachments`); against an older one the sync fails.
- Teamwork knowledge, synced read-only for agents, and the `teamwork_knowledge`
  tool to propose changes. Each sync keeps a read-only copy of every knowledge
  document (page) the member may read in `teamwork-knowledge` beside the cache
  (`{team}/{space}/{folder…}/{title}.md`, each opening with
  `knowledge: {documentId}@{version}`), fetching only new and changed
  documents and deleting what the member no longer reads; signing out removes
  it. Every session is told where the copy is, to cite
  `knowledge:{documentId}@{version}#{heading}`, and to change a document only
  by proposing; an editor accepts or declines the proposal. It needs a
  Teamwork server with the knowledge routes (`GET /api/knowledge`); against
  an older one the copy stays empty.
- Breaking: this release needs a Teamwork server with the renamed routes
  (platform ADR 0069); an older server refuses it, and an older plugin is
  refused by a new server. What an agent publishes is an artifact: the tool
  `teamwork_page` is now `teamwork_artifact`, its `pageId` argument and result
  field are `artifactId`, its card is `presentationMeta.teamworkArtifact`, its
  link is `/teams/{teamId}/artifacts/{id}`, and it calls
  `/api/teams/{teamId}/artifacts/*`. The `markdown` kind is gone; an artifact
  is `html` or `svg`. Private plugin archives are packages: a plugin pin's
  `artifactId` is `packageId`, downloads come from
  `/api/teams/{teamId}/packages/{id}/download`, and the cache beside the
  configuration is `teamwork-packages` (an old `teamwork-artifacts` folder is
  no longer read and can be deleted).
- A session list names each workspace's registered parent folders
  (`teamwork.workspace.ancestors`: id, title and place, root first), so the
  console and the app can show workspaces as a tree. Folder paths stay on this
  computer; a Windows path matches its parent in any case and with either
  separator.
- A paired phone or browser manages this computer's automation tasks (DSH's
  Schedule): the bridge passes on `schedule/catalog`, `history`, `create`,
  `edit` and `run` unchanged, and the server's console and app draw them.
- Team DSH (a shared DSH signed in with a team host key) is removed. The
  `dsh-teamwork-audit` command and the `@hpke/core` dependency go with it. A
  DSH left in shared mode by an older plugin no longer cleans up its
  `<cache>.shared.json`, `<cache>.shared-roster.json` and `<cache>.audit.json*`
  files; nothing reads them, and they can be deleted.
- Native Web Relay adds the runtime dependency `ws@8.23.0`. The outbound
  desktop connector uses its WebSocket stream to apply backpressure to uploads.
