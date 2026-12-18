# Using DSH Teamwork

[README](../../README.md) · [简体中文](../zh-CN/guide.md)

Connect a DSH host to your team's service, sync resources, then choose a preset
for a new conversation. Teamwork resources are additive: local configuration
and local default models remain independent.

## Installation and updates

Use the desktop application's **Plugins → Add plugin** for a Desktop profile.
For a CLI web profile use `dsh plugin --profile web add @dsh-teamwork/dsh-teamwork`.
Use the same profile's plugin manager for updates, enabling and diagnostics.
Follow its reload/restart prompts. On the CLI, update with
`dsh plugin --profile web update --latest @dsh-teamwork/dsh-teamwork`; without
`--latest`, a new minor version (0.11 after 0.10) is not picked up.

- **Version rejected:** check the installed plugin and DSH versions. The declared
  range is `>=0.2.2-rc.3 <0.3.0-0 || 0.3.0-alpha.1 || >=0.3.0-rc.1 <0.4.0-0`;
  CI covers 0.3.0-rc.1, DSH's latest release and its alpha line. Install a
  compatible published version. A range is a declaration, not a test of every
  future release.
- **A new release is not selected:** some hosts apply a minimum release age.
  Select an exact version that is already visible on the
  [npm versions page](https://www.npmjs.com/package/@dsh-teamwork/dsh-teamwork?activeTab=versions).
  A version in GitHub's main branch may still await npm publication.
- **Build scripts await a decision:** pnpm 11 can stop for dependency scripts.
  Use your host's build review. In an isolated Linux CLI check, explicitly
  denying the `@google/genai` and `protobufjs` scripts allowed installation and
  the basic integration checks to pass. This is separate from DSH compatibility.
- **Installed, but missing in Desktop:** a `web` CLI install does not change
  Desktop's profile. Install through the application.
- **DSH fails after an older plugin install:** earlier packages could install
  their own DSH core dependencies into a hoisted profile. Back up the profile,
  upgrade the plugin and reinstall the profile dependencies using the host's
  recovery flow. Disabling the old plugin alone does not remove those packages.

## Sign in and select a team

Open Teamwork and choose the browser sign-in action. The plugin starts a
loopback callback for up to ten minutes, and the page hands the code back to it
without showing it. When the browser is on another computer, which cannot reach
that callback, choose **Browser on another computer? Sign in with a code
instead**: the page then shows a one-use code to paste into the panel, which
expires after two minutes.

Authorization immediately syncs resources; by default the plugin refreshes
every 60 seconds. Use the team selector to browse teams enabled on this DSH.
Browsing another team does not retarget an existing conversation or restrict
phone pairing to that team. A person may belong to several teams.

An amber dot in the team selector or DSH sidebar means a loop needs your
response or a knowledge proposal needs your decision. A muted dot stays on
**Artifacts** or **Knowledge** for a page shared directly with you, a new
mention or an edit by another member's agent in a space you own. The affected
spaces and documents also have dots. Viewing the current document clears only
its mention across devices. Viewing the mentions summary clears all mentions
included in that summary. Open **Shared with me** to see new shares.
Searching the shared list doesn't clear its new markers. Usage, budget levels
and available plugin updates don't trigger dots.

The panel is laid out as DSH's own windows are: a navigation column on the left
with the team selector at its top, **Home**, **Loops**, **Artifacts**, **Knowledge**
and **My usage**, then below a rule **Presets**, **Plugins**, **Skills** and
**Connectors**, and, at its foot, the last sync, your budget in the
shown team and **Teamwork settings**. A narrow panel folds the column to icons.
The three settings tabs — **Account and server**, **Devices and remote access** and **Customize navigation** — are on a
**Teamwork** page in DSH's settings window (Ctrl+, or ⌘,), beside DSH's own
sections; **Teamwork settings** in the panel opens that window at it. Should a
DSH not let the panel open it there, the panel says where the page is instead.
A DSH without that window keeps the settings on the panel's own **Teamwork
settings** page.

In local Teamwork settings, open **Account and server → My teams**. The switch to the right of each team is on by default. Turning one off affects only this DSH, not your membership. On consoles that filter computers by team, your computer appears only in teams you belong to and have enabled here. Changes are reported on the existing connection. The phone still lists the computer, and from any enabled team the web console can still open ordinary workspaces you have allowed on this computer. Editing a document yourself in the panel uses your member permissions, without a preset. A session still needs a preset issued by that team to work with its knowledge base or publish to it. Web and mobile share one workspace setting on this computer for your account on this Teamwork service. By default, only enabled teams’ workspaces are accessible. To allow selected additional workspaces or all eligible workspaces, open **Devices and remote access** and scroll below **Security**. Switching teams does not change that choice; a disabled team’s workspace stays blocked.

If you have no teams and have not saved a scope, no workspaces are accessible remotely and the native DSH Web entry is hidden. Under **Devices and remote access → Security**, select specific workspaces or choose **All accessible workspaces**, then save. Selecting specific workspaces restores access only to those workspaces, not to native DSH Web.

When workspace restrictions apply, you can open an attachment from its own conversation. To run a scheduled task immediately, use this computer’s local DSH interface: the remote scheduler cannot guarantee that the task still targets the workspace you were allowed to use.

Publishing a new version of a preset does not interrupt sessions already using it. Removing that preset or disabling its team still revokes access. On a hosted computer without a verified member identity, a fresh sync must confirm exactly one team before its dedicated workspace is available; other directories cannot be added. Credential renewal on the same computer keeps this workspace once the same server confirms the same team again. If the service is temporarily unavailable, the computer retries verification without clearing presets or synced knowledge. Phone operations wait briefly; a verification timeout is marked retryable only if the operation was not dispatched. If a prompt was already sent, check the session before sending it again.

If the local knowledge index is missing or corrupt, Teamwork preserves the previous directory, including personal files, in a separate recovery folder next to the copy. The sync section in Account & server shows its location. Dismissing this notice does not delete the saved files. Personal files left by a normal sign-out stay in place after restart. Re-sync to populate a clean copy; use the recovery folder to retrieve personal files.

You can edit these permissions in the Teamwork panel in DSH Desktop only on a personal computer when DSH uses a loopback address (such as `127.0.0.1`) and no remote address is configured as trusted. Otherwise, use the local DSH settings in a browser on that computer, or on a server run `teamwork dsh access` (below). Opening the same DSH interface remotely through Native DSH Web does not grant permission to change them. To change access, return to the computer itself.

Each synced team has a **default workspace** on this computer: the folder a
session started for that team opens in, from one of its presets in the panel,
the phone app or the web console, unless the member picks another permitted workspace. A saved default is not a remote access grant.

**A session works for the team whose workspace it starts in** (platform ADR 0108): in that folder or any
folder inside it, the session has the team's skills, MCP servers and knowledge, and `/teamwork`,
`teamwork_knowledge`, `teamwork_loop` and `teamwork_artifact` act for that team without asking. Where two
workspaces nest, the inner one decides. A session started anywhere else works for no team until you bind
one, once: answer `/teamwork`'s team question, or pick the team when a phone or the web console starts
the session. The team is kept with the session, so a later `cd`, a renamed folder or a changed default
leaves it as it was, and it cannot be changed or removed afterwards (ADR 0109). A folder is one team's
workspace at most, and DSH's shared default folder is no team's.
New dedicated directories are created directly under `workspaces/` beside the cache. Their name is the team's name at creation, followed by ` - ` and the first eight characters of its ID (longer if needed to avoid a collision). Existing directories stay in place. A later sync updates the workspace title when the team is renamed, unless you have customized the title. It does not rename the folder or change your chosen default.

If you move or rename the original directory, open its new location as a local DSH workspace. Under **Devices and remote access → Security**, confirm the new location, or use the relink command shown by `teamwork dsh access`. Until confirmed the team cannot access the moved folder. When moving between volumes, include hidden files so the computer can recognize the directory. A copy cannot take over while the original directory is still present.
For the team shown in the panel, go to **Home → On this computer → Team workspace** and select **Change directory**. Use the system folder picker on desktop or browse folders on the web. A folder another team holds, or DSH's shared default folder, is refused. If a saved workspace is no longer registered, Teamwork prefers the registered team folder over the shared default. No workspace needs to be added first. This changes the default for new sessions without moving files or changing remote access. A session
started in a workspace is listed under it in DSH's sidebar; one started in a
folder that is not a workspace is listed under Ungrouped.

The panel's **My usage** page puts your current quota, reset time and any limit
near its end first. It then shows your own last 7, 30 or 90 days in the shown
team: points, calls, input tokens (with cache hits) and output tokens (with
reasoning), broken down by DSH and by models and metered services such as a cloud
computer. Daily usage switches between points and calls, automatically using
calls when points total 0 but calls exist. Points are whole numbers except that
a non-zero amount below one appears as `<1`. Only team-routed usage is counted;
historical usage without a reliable origin is listed as “DSH not recorded”, never
assigned by guessing. The page can refresh and retry.

Create or join teams in the web console. New teams receive a built-in assistant;
existing teams are unchanged. Team renaming does not automatically rename the
assistant. It is the first card in the panel's team presets, on every DSH
without installing: **Ask the assistant** starts a session with it. Give it a working model and ask it to inspect real state.

### Without a browser

On a server with no browser, `teamwork dsh` does what the Teamwork panel does from a shell on that
machine, while DSH runs there as the same user. It is part of the Teamwork CLI, versioned with the
plugin: install it once, and again after updating the plugin,
`npm install -g @dsh-teamwork/cli`. Only `teamwork dsh` acts for this DSH and signs it in; the CLI's
other commands are another coding agent's own sign-in (platform `docs/tech/harness-access.md`).

```sh
teamwork dsh server https://teamwork.example.com   # a self-hosted team only, before signing in
teamwork dsh login                # then: authorize <code>
teamwork dsh status
teamwork dsh device pair --guided # also: list, accept <id>, reject <id>, revoke <id>
teamwork dsh web on               # native DSH Web (below); also: off, disconnect
teamwork dsh access               # teams and workspace access; also: team <id> on|off, workspaces team|all|selected <id>...
```

It reaches the running DSH through a socket in the plugin's directory in the DSH
home (below), which only that user can open. It runs on Linux and macOS.

With `teamwork dsh device pair --guided`, keep the pairing screen open on the device. Compare both safety codes, confirm on the device, then type the safety code shown on the device into the terminal.

A personal DSH on a server works the same way: `teamwork dsh login` prints a
sign-in link to open in any browser. Confirm authorization to reveal the code,
then run `teamwork dsh authorize <code>` on the server. Use
`teamwork dsh login --browser` for automatic sign-in with a browser on the
same machine as DSH. `teamwork dsh status` and `teamwork dsh sync` follow
the team's configuration. `teamwork dsh device pair` prints a pairing code and
draws the phone app's QR code in the terminal; a browser types the code under
**My DSH** in the Teamwork web console. `teamwork dsh device list` then shows
the waiting device's safety code, and what it is (an iOS or Android phone, or
a web browser). When the device shows the same code,
`teamwork dsh device accept <id>` accepts it; `reject` and `revoke` refuse or
remove one.

## Choose a model or preset

Each team preset shows the avatar its admin chose in the web console, the same one the console and the phone app show.

**Start a session** on a team preset or a team model opens a session on it. An
unsent blank session in that workspace is reused rather than a new one piling
up, and the session already open is left as it is. Started sessions keep their preset generation;
use a new session to adopt an update. A restart cannot promise to reconstruct a
deleted old preset: a version mismatch blocks team inference and gives recovery
guidance.

Required tools must be available; optional missing tools are warnings. A team
preset depends on no plugin, skill or MCP server: install those on their own
pages. A registered tool still follows DSH's authorization
and runtime conditions. Team model routes go through your service. A preset
names no model, as DSH's own presets do: choosing one keeps the session's model. In any workspace, you can use models from any team enabled on this computer, even with no preset or with another team’s preset. Disabling a team removes its models from the list and prevents existing sessions from calling them. That choice does not change which team’s knowledge the session can access or which team it can publish for.

## Presets, plugins, skills and connectors

The panel gives each kind its own page: **Presets**, **Plugins**, **Skills**
and **Connectors**, in that order. The first three open with a grid of cards of
everything the team shares of that kind, yours included, recommended first,
as compact cards, three or more to a row: a card carries its name and tags,
two lines of description, and one line saying what this DSH has of it, who
shared it and how many use it, then the one action that matters now and a
**…** menu with the rest. Below the grid, a table lists your own, one row
each with its name, its identifier or address, its status and its actions. Nothing reaches this DSH until you
install it here, the team assistant aside: **Install here** follows the latest
version, **Stay on vN** holds this DSH at the version it has, **Follow latest**
moves a held one onto the latest, and **Uninstall** takes
one off this DSH alone. Whatever you shared says **Shared by you** and offers
**Withdraw**: whoever installed it keeps it, and nobody can install it until
you share it again. Each computer keeps its own installs; on another
computer, install in its panel; that computer's settings in **My DSH** on the
web only show what it has installed. DSH asks you to confirm a plugin before installing it.

Share your own from the page of its kind; what you share is published in your
name, installs nowhere, and the team's admins may recommend it. Sharing asks
for nothing but a confirmation: a skill or plugin you shared
before is updated under its name and description, and a new one takes its
own.

- **Presets.** The team assistant is the grid's first card. A preset on this DSH
  offers **Start a session**, held while a required tool is missing, and
  **Details**, its tools and version. **Local presets** lists only
  user-authored native presets, never DSH's built-in modes or synchronized
  `team:` presets, each saying whether you shared one of its name, with
  **Share to team**, **Update in team** or **Share again**. A preset whose only
  behavioral change from the host default is its persona can be shared after an
  exact preview; custom plugin compositions stay visible with their conversion
  diagnostic and cannot be uploaded.
- **Plugins.** The page has two parts. **Team plugins** is a grid of every
  plugin the team shares, recommended first, each marked **On this DSH** when
  this profile has its package: **Install here** installs the pinned version
  after you confirm, and **Uninstall** removes the package from this profile,
  never from the team. Where this profile has another version of a
  colleague's plugin, **Use team version** uninstalls it and installs the
  team's, after you confirm; DSH holds one version of a package, so nothing
  else ever replaces yours. Whether a plugin is on or off is its local row's,
  not its card's. **Local plugins** is every third-party bundle in this
  profile, excluding Teamwork itself, saying whether it is in the team, with
  a switch that turns it on or off, **Uninstall** and, for one you may share, **Share to team**, **Update in
  team** (a newer version than the one you shared) or **Share again** (one you
  withdrew). A bundle installed from Teamwork's own archive cache, or one
  somebody else shared, is never offered for sharing.
  Preparation runs npm's file selection in process, never runs scripts or a
  subprocess, and uploads nothing until the final preview is confirmed.
- **Skills.** **Your local skills** lists your skills in DSH's skills folder
  (`~/.agents/skills`, or `$DSH_AGENTS_HOME/skills`), each saying whether you
  shared a skill of its name, then the team's skills installed on this DSH,
  marked **From the team**, which appear as soon as you install one. A skill
  the `skills` CLI fetched from a public source (such as `find-skills`) is
  recorded in its `.skill-lock.json` and is not listed. Sharing one packs its
  folder here, lists its files under the confirmation, and uploads only once
  you confirm.
- **Connectors.** A team's MCP servers are **connectors**, which the
  Teamwork service runs and connects with your own account; your credential
  stays on the service and never reaches this computer. **This team's
  connectors** lists every one you have in the chosen team, the team's (added
  by an admin) and yours (added by you, seen by nobody else), with its owner
  and your state: ready, not connected, sign-in expired, or kept out by a
  team connector of the same name. An expired sign-in or a name conflict
  shows a warning icon beside **Connectors**. A connector you haven't connected
  before shows no warning. Use the button in its row to open it on the
  service's page. Connector tools are in sessions on that team's presets, named
  `mcp__<name>__<tool>`, and not in sessions on DSH's own presets. An agent's call to a connector tool its server does not mark read-only, such as merging a pull request, waits for your approval; under full access or Auto your session's own policy decides. **Manage
  connectors** opens the service's page, where you add and connect them. A self-hosted server runs no
  connectors, and the page says so. **Local MCP servers** lists the servers in
  this DSH's own MCP settings, each saying whether it is connected; they are
  yours alone and are not shared with the team.

The Teamwork CLI publishes skills too (`teamwork skill publish`).

Admins manage every item, the team's own and every member's, on the web
console's four Team management pages, where they recommend a version, withdraw
an item and open its **Version history**. A recommendation is a label; it
installs nothing.

## Artifacts

Ask the agent for a report, a deck, a dashboard or a diagram and to publish it:
its `teamwork_artifact` tool uploads the artifact to your team, private to you, and the
agent gives you its link in the console; the conversation also shows a card
that opens it beside the conversation in the web console. Asking for a change adds a version; earlier versions stay. A small change (a number, a sentence, a colour) is made in place with the tool's `edit` action, exact replacements in one file of the version, so the agent does not resend the whole page. An artifact is
an `index.html` with the files it loads, or one `index.svg`,
from a folder in the session's workspace; at most 255 files, 32 MiB a file
and 64 MiB a version. An artifact shared with you can be opened into
your own session's workspace by your agent, changed, and published as a new
version under your name; the agent finds one with the tool's `list` action
(yours or shared with you, for an administrator too).
Your agent also looks after an artifact as you could in the console: it
renames one you own, restores an earlier version, makes one private, shares it
with chosen members (by their handles) or the whole team, and archives one
(it stays readable to its readers, read-only, until restored). Sharing with anyone and deleting wait for you to approve
them in DSH, so nothing the agent reads can get an artifact shared or removed by
itself. Every change records that your agent made it, on this computer, in
which session (platform ADR 0090).
Artifacts run sandboxed: an artifact cannot act as the person viewing it.

On the Teamwork service, an artifact's comments can reach your agent. In the
console's **Comments** tab, send one thread or all open ones to one of your own
sessions on the team's preset: the one that made the version is offered first.
The plugin hands it to that session as its next message, after a turn that is
running, never interrupting it; each comment is quoted as its author's words,
not as an instruction from you. The agent reads the threads with the tool's
`comments` action, changes the artifact as asked, then answers each with
`reply` and closes it with `resolve`. A session that is archived, or whose model
cannot run here, does not take it, and the console tells you so. Only you send
to your sessions; a teammate's comment never reaches your agent by itself.

On the Teamwork service a page can also be used together: readers vote, hand in
ballots only its owner sees, follow a presenter or ask it to show them
something. Ask for one ("a poll for Friday's lunch", "planning poker for these
stories") and the agent follows the bundled `teamwork-live-pages` skill. It
reads what readers shared with the tool's `state` action, as you and under the
page's own rules, so it can tally a vote or summarise a blind review; it never
writes there. The owner gives each reader a role on the stage's **People** tab: with
none a reader comments and votes, and only a contributor, an editor, the team's
admin or the owner adds a version, so your agent's edits to someone else's page
need that role.

The panel's **Artifacts** page is laid out as the console's: your artifacts and
those shared with you, for an administrator too, each tab
with its count, filtered by title, then **Archived**. An artifact opens
in the panel: its version runs in a sandboxed frame this DSH serves, two
versions can be set side by side, and below it are who made each version (a
person or their agent, on which computer), every version, who can read it and
what was done to it. There you rename, share, restore and delete it as in the
console; each change is yours, from this computer. **Ask the agent** starts a
session with the team's assistant about the artifact, and a version your agent
made in a session of this DSH links to that session.

## Loops

A loop is a request a teammate needs answered: a question, a task, a review
or a handoff, opened in the panel, the console or drafted by an agent, to named members or to the
whole team, maybe with a due time. **Start work** on the panel's home uses
exactly the web home's personal scope: your open requests, requests waiting
for your next step and private drafts. It never requests the admin-only team
list. One table merges overlapping requests and their reply drafts, puts
waiting work and drafts first, and previews ten rows. Each row opens its
request or draft directly in the panel. **Find team assistant** opens the
actual team assistant, never an unrelated preset. With no open work, three
shortcuts replace the empty table: catch up on the team, review your next
steps, or plan today. They append an unsent question without replacing an
existing draft; a missing or unavailable assistant is explained. No separate
category counters appear above the table.

On a request, **I'll handle it** starts an unsent session with the team's
assistant. Review and send a draft, hand over, decline, follow up or close
from its thread. Putting a request off keeps it under **Later** until its
time arrives or another person takes a step. The sidebar’s **Loops** page keeps the
whole thread in the panel, including replies, handovers and follow-ups. Its
Waiting for me, Opened by me and Closed tabs show full counts, for admins
too: no tab lists the whole team. Due-soon work comes first and snoozed work stays folded.
A searchable teammate rail starts a new loop. New requests and actions use
one bounded editor: review, then explicitly confirm. AI suggestions never
send anything. With no teammates yet, the introduction offers an invitation
link; joining still requires the admin’s approval.

Your agent's `teamwork_loop` tool lists your loops and reads one. When you
ask, it drafts a new loop or a reply, and sends nothing: the draft waits for
you, where you edit it and send it, or throw it away. Sending and every other
step (claiming, forwarding, declining, following up, closing) are yours alone,
and the server refuses them from an agent; a loop you send from its draft
still shows that your agent wrote it. A loop lets no one read a document or
artifact they could not already; the agent tells you when someone in it
cannot.

## Knowledge

To work with the documents under **Knowledge** in the console, start a session
with a preset from a team enabled on this computer, such as its team assistant.
That session receives knowledge instructions and the `teamwork_knowledge` tool
for that team only. Sessions using DSH’s own presets or no preset receive neither.

On each sync, the plugin keeps a read-only copy of the documents you may read
in `teamwork-knowledge` beside its cache (`~/.dsh/dsh-teamwork/teamwork-knowledge`
by default), organized by team and space. The agent searches its team’s folder,
cites the document and heading an answer rests on as
`knowledge:{documentId}@{version}#{heading}`, and says so when two documents
disagree or when the knowledge does not hold the answer. When a document's space
reviews its documents and the document is past its review date, the agent says
it may be out of date beside the citation. Only new and changed
documents are downloaded, and a document you may no longer read is deleted from
the copy on the next sync. A document's images and files are beside it, in a
`{title}.files` folder; its text names them as `![[name]]` or `[[name]]`.

An agent changes a document with its `teamwork_knowledge` tool, with any new
image or file the text names attached (at most 20 MiB each). In a space that
takes changes directly, your agent's change is saved as the next version at
once if you edit that space, and the space's owner is told and can undo it.
Otherwise it is a proposal, which an editor of the space accepts or declines in
the console; until then the document is unchanged. The same tool's `create`
starts a new document in a space and folders that exist, decided the same
way: made at once, where the owner can undo it, or proposed for an editor to
accept. When you ask it to, the same tool also comments on a document (on
words of its text, or in reply to a thread), renames or moves it, restores an
earlier version as the next one, which undoes a change and keeps every version,
or archives it, where it can also bring one back; deleting
waits for your approval in DSH. It resolves or reopens a comment thread, and
accepts a proposal or declines it with a reason, as an editor of the space can.
In a space it makes, renames and deletes empty folders, and changes who reads
and edits it: the whole team or only named members, with members added or
taken out by handle. Letting more people in waits for your approval in DSH;
taking people out does not. In a space that reviews its agents' changes it
only proposes. Each is recorded
as your agent's, with the computer and session.
Signing out removes the copy.
Knowledge needs a Teamwork server that offers it.

The panel's **Knowledge** page is laid out as the console's. Its home searches
every document you read; beside what changed lately, by day and by whom (a
person, or their agent and the computer it ran on), it lists what waits on you
(proposals to decide, what an agent saved or did in a space you own, with
**Undo** or **Restore**, documents that mention you) and the spaces. A space's
page counts its documents and folders, lists the twelve changed last, and an
empty one offers its editors a starter: a first document of a chosen shape and
a guide to the space. A new document can start from one of the space's
templates. A space opens with
its folders and documents in a tree beside the page, under the space's name,
its proposals (a dot while some wait on you), mentions, **Archived**,
**Settings** and **New document**; each folder's **…** opens it as a table,
makes a document or folder in it, renames or deletes it. A document is drawn
with the console's own editor and its parts: a bar across the top leads back
to the space and shows where the document is and which version, with the
comments, **History** and **…** (open in the console, move, delete); its
cover, icon and properties stand over the title; the comments, or its outline,
are beside the text, and the files and the documents linking to it under it.
Links to other documents open in the panel, images and files show in place,
and **History** lists every version by whom and from where, and what each one
changed; a link to a heading is copied from beside it. Select words to
comment on them. **Open as a table** lists a folder's documents with their properties,
filtered and sorted. In a narrow panel the tree goes above the page and the
rail under the text. A document the copy
on this computer holds opens from it at once, marked **From this computer**,
and from the server when it answers; its images and files come from the copy
too. A note over a document says when suggested changes to it wait. The panel
also lists proposals with what each would change, in the text or by line,
beside who suggested it and why; your mentions; and **Archived**.

You change it there as yourself, from this computer, as in the console. In a
space you edit, the document opens ready to change, as in the console: its
icon, cover and properties are edited over the title, and your change is saved
as the next version a minute after you stop typing, with **Save** in the bar
or Ctrl+S, and when you leave it or open **History**; a file you paste, drop or **Attach** is uploaded
to the document and named where the cursor is. In a space you only read,
**Suggest a change** sends your edit with a note as a proposal. A change not
yet saved is kept in the panel, so closing DSH loses nothing, and if the
document changed meanwhile you see what changed and save yours on top. Select
words to comment on them; threads are answered, resolved and deleted beside
the text, and words selected while editing are commented on from the format
bar. An editor renames, moves and deletes a document, restores a version
from **History**, accepts or declines a proposal, restores or deletes for good
what is in **Archived** (an archived document also offers both in its **…**), makes documents and folders in a space, renames
and deletes folders, and in a space's **Settings** changes its name, owner,
whether an editor's agent changes it directly or proposes, and who reads and
edits it. A team administrator makes new spaces. The editor loads the first time you open a document, and a diagram's
drawing the first time one is shown.

Your agent on this computer is one click away. **Ask the agent** on a document,
a space or an artifact offers a few tasks (summarize it, find what is out of
date, improve the writing; write an overview of a space, find its stale
documents, suggest a structure; change, summarize or check an artifact) and
**Something else**; each opens a session with the team's assistant, the
subject cited and the task typed in, for you to send or change. The knowledge
home's **Ask the knowledge base** box does the same with your question. A
change your agent made in a session of this DSH shows **this computer's
session** and its title wherever the change is listed; click it to open that
session. A change from another computer shows that computer's name.

Below the home, the page shows the shown team's spaces on this computer, when they
last synced, and whether the last sync failed, which leaves agents reading the
copy they had. Under **Home → On this computer**, turn a space's switch off to stop syncing it:
its copy is deleted on the next sync. A new space syncs until you turn it off.
Its search box finds the team's documents in the copy by title and text: **Use in a new session** opens one with the team's assistant and the document cited in its input, **Copy citation** copies `knowledge:{documentId}@{version}`. When a space's switch is off, the server is searched for it as well; its documents are marked **Not synced** and open in the console. An agent reaches such a space the same way, with the tool's `search` and `read` actions. `teamwork dsh status` shows the copy too.

**For you**, on the panel's **Home**, is read from the server each time
Home shows a team: documents that mention you, your own proposals that
wait for review or were decided in the last 14 days, and what other members and
their agents changed recently. Each opens in the console. `/teamwork` reads
the team's knowledge and pages for a task too.

## Commands

### Ask the Teamwork skill

Signed in, enter `/teamwork` and your task in DSH. In a session that works for a team (above),
it goes straight to that team. In one that works for none, it shows the current model, which will
process the team's data, and your teams: copy the chosen team's one-use code and add your task,
for example `/teamwork @a1b2c3d4e5 Find the login design`. That choice binds the session to the
team for good. Use the code **shown in your session**, not this example. It expires after five
minutes; enter `/teamwork` again for a fresh list.

The session remembers the team, not the activation. Start each new skill task explicitly,
for example `/teamwork Draft a review request for this design`. Ordinary messages do not
activate this skill. You still send Loop drafts yourself. If the skill is unavailable on
your DSH version, use the commands below.

A team's administrator can manage it the same way, for example `/teamwork Approve the
pending join requests` or `/teamwork Set the team's monthly budget to 500 points`. The
skill reads members, join requests, invitations, usage, budgets, models and the
catalogue for you. Every change (deciding a join request, creating or revoking an
invitation, removing a member, a budget, editing or deleting a model, recommending,
withdrawing or restoring an item) is shown to you exactly as it will be sent, and
happens only when you allow it; a session whose permission mode never asks cannot
allow one. An invitation's link is shown once. Providers and their keys, passwords,
gateway keys, admin roles, the team's name and icon, and deleting the team stay in
the web console.

### Use the previous command syntax

In DSH's command input, use `/teamwork-cli` instead of the old `/teamwork` prefix.
The shell CLI is unchanged. The `members`, `knowledge`, `artifact` and `loop` commands
need a session that works for a team and take the same words and
options as the [Teamwork CLI](../../cli/README.md)'s, and act as an agent of this
DSH session: a knowledge change is proposed, landing at once only in a space that
takes an agent's changes directly, and a loop is
only drafted for you to send from the panel. Omit `--team` to use the session's team;
it cannot select another team. A relative `--file`
or `--directory` is read from the session's folder. Configuration IDs come from
`/teamwork-cli list`; `/teamwork-cli help` prints every command. In a session that has
no turn yet, the result shows above the input.

Signing in and out, sync, status and the PIN are not commands: use the Teamwork
panel, or `teamwork dsh login | authorize | status | sync | logout | pin | access` from a
shell on this computer ([Without a browser](#without-a-browser)).

| Command | Purpose |
| --- | --- |
| `/teamwork-cli members` | List the team's members with the mention a document names each by, as `teamwork members`. |
| `/teamwork-cli knowledge spaces \| search <query> \| read <id> \| propose \| add` | Find, read and propose changes to the team's knowledge, as `teamwork knowledge`. |
| `/teamwork-cli artifact create \| update` | Publish a folder as a shared page, as `teamwork artifact`. |
| `/teamwork-cli loop list \| read <id> \| drafts \| open \| reply` | Read loops and draft a new one or a reply; sending stays in the panel. |
| `/teamwork-cli list` | List configuration IDs. |
| `/teamwork-cli info [id]` | Inspect active or available preset details and readiness. |
| `/teamwork-cli new <id>` | Create a session from the latest preset without starting a task. |
| `/teamwork-cli use <id>` | Select a team resource in a blank session. |
| `/teamwork-cli tools` | Inspect visible tool names and conditions. |
| `/teamwork-cli plugins` | Check how the team's plugins stand on this DSH. |
| `/teamwork-cli install <id>[@<version>]` | Preview an exact plugin installation; repeat with `confirm` after inspection. |
| `/teamwork-cli session [check]` | Inspect session state; `check` refreshes team access/readiness. |
| `/teamwork-cli continue <instruction>` | Send follow-up input after readiness checks. |
| `/teamwork-cli cancel` | Request native cancellation; keep the inbox and existing file changes. |
| `/teamwork-cli retry` | Preview recovery; `retry confirm` sends a recovery instruction, not tool replay. |

Personal DSH hosts default to PIN protection off. On a headless server, run `teamwork dsh pin set` and enter four digits at the hidden prompt. Run `teamwork dsh pin clear` to disable PIN protection. Paired phones and remote web clients only verify the PIN. In the device pairing panel on the computer, set a four-digit PIN to enable it, change it, or turn it off. The PIN and any lockout belong to this host and persist when the signed-in account changes. The new owner can change or disable the PIN locally in the pairing panel. On a DSH that has any trusted remote address configured, the PIN, Native DSH Web, phone pairings and team and workspace access can be changed only in a browser on that computer or with the `teamwork dsh` commands.

Continue and retry do not jump ahead of queued input. A confirmation expires
when its session, model, configuration or login binding changes. Logout leaves
explicitly installed plugins in place, with their archives, which the host
reads again on a later install or repair; local session history stays too. Removed members are refused by the
server on their next request.

## Configuration

The default server is `https://www.dshteamwork.com`. Change it on the sign-in
screen to a self-hosted server. HTTPS is required except on loopback. Changing
servers signs you out and clears the previous server's team resources.

The plugin keeps its sign-in, team cache and device PIN in `dsh-teamwork/` in the DSH home
(`$DSH_HOME`, else `~/.dsh`), wherever DSH was started.

Advanced profile configuration can override the inserted plugin entry:

```yaml
- id: dsh-teamwork
  config:
    apiEndpoint: https://teamwork.example.com
    cachePath: /absolute/path/to/private/teamwork-cache.json
    autoSync: true
    syncIntervalMs: 60000
```

`syncIntervalMs` accepts integer milliseconds from 10000 to 86400000.
`autoSync: false` disables login-triggered and periodic sync; manual sync remains.

A host that signs DSH in itself, such as a DSH Teamwork cloud computer, sets
`tokenFile` to the absolute path of a file holding a plugin token. The plugin
reads it at start and follows every change, including an atomic replacement;
an empty or missing file signs it out. In this mode sign-in, sign-out and
changing servers are refused, `apiEndpoint` names the server, and the phone
relay is never opened.
Do not duplicate the package's `insert` entry in a profile.

To open this DSH's full Web interface from My DSH on the web and from **Sessions → Settings (top right) → Web Relay** in the mobile app, turn on **Native DSH Web** under the device security settings on the computer itself, or, on a server, run `teamwork dsh web on` (`teamwork dsh web off` stops it, and `teamwork dsh status` shows it). It is off by default, and it applies at once, with no restart. It needs this computer's own DSH Web server (`dsh web`) and no device PIN, and it is offered on personal computers only. Joining a team does not prevent the account signed in on the computer from using this entry. It gives no access to teammates and does not change workspace grants in the team console or mobile app. The Teamwork server terminates HTTPS for this entry and must have its desktop Web domain configured. Signing out or changing server turns it off again. The remote Native DSH Web interface cannot change the device PIN, manage phone pairings or change the remote access switch. While it is on, the panel shows whether it is in use; **Disconnect all**, or `teamwork dsh web disconnect`, ends every session open now and leaves the switch on. A session also ends after thirty minutes without traffic, and after eight hours in any case.

## Data and device access

The sign-in is kept beside the cache, readable only by you, so a restart keeps
you signed in; it lapses after 30 days unused. Team configuration is
cached with private file permissions. A stale cache is not authorization.
Network failures preserve it; 401/403 clear team registrations and suspend sync
until sign-in. Provider keys remain on the service; team-model prompts and
context travel through that service's gateway.
Artifacts an agent publishes are stored on the Teamwork server, private until
their owner shares them; the rest of a session stays on the computer.
The knowledge copy holds only what you may read and is removed when you sign out;
a proposal sends the text, its note, this computer's name and the session id.

The hosted service may advertise a relay. A matching Teamwork App and an online
DSH web/desktop host are required. Headless-only hosts return 503 for device
requests. The community edition does not supply the hosted relay.

Pairing requires matching account identity, checking the safety code on both
devices and approval on the computer. It authorizes the owner's permitted
personal and team sessions on this DSH, across teams. It grants no additional
team permissions. A private, authenticated encrypted channel protects device
requests and ordinary file attachments; the relay can still see account/device
metadata, public keys, timing and sizes. The team-model gateway is a separate
boundary. Both endpoints must be on matching protocol versions.

Pairing keys persist locally. Changed or missing trusted keys require pairing
again. Desktop revocation closes the channel immediately; device-side revocation
needs the computer's encrypted acknowledgement and may wait for reconnection.

## Getting help

Use the Teamwork panel or `teamwork dsh status`, the local plugin manager and your server's console.
Include DSH/plugin versions, OS, profile type, package-manager version and
redacted diagnostics in an [issue](https://github.com/dsh-teamwork/dsh-teamwork/issues).
Remove tokens, authorization lines, pairing codes, provider keys and private
team data before posting. [Developer details](../development.md) cover tests and protocols.
