<div align="center">

<img src="https://raw.githubusercontent.com/dsh-teamwork/dsh-teamwork/main/assets/readme/icon-256.png" width="96" height="96" alt="DSH Teamwork">

# DSH Teamwork

**Keep using your DSH from your phone.<br>Publish your team's models, presets and plugins once; every member syncs them.**

[![npm](https://badgen.net/npm/v/@dsh-teamwork/dsh-teamwork)](https://www.npmjs.com/package/@dsh-teamwork/dsh-teamwork)
[![CI](https://github.com/dsh-teamwork/dsh-teamwork/actions/workflows/ci.yml/badge.svg)](https://github.com/dsh-teamwork/dsh-teamwork/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)

[Self-host (open source)](https://github.com/dsh-teamwork/dsh-teamwork-platform) · [Hosted service](https://www.dshteamwork.com) · [User guide](docs/en/guide.md)

English · [简体中文](README.zh-CN.md)

</div>

DSH Teamwork is a plugin for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) that connects it to the
[hosted DSH Teamwork service](https://www.dshteamwork.com), or to your team's own
[open-source community server](https://github.com/dsh-teamwork/dsh-teamwork-platform) (Apache-2.0, `docker compose`).
Once it is installed, your DSH can be reached from your phone and your browser,
and a team publishes its configuration once for every member's DSH to sync.

![Members on desktop, terminal, phone and web reach Teamwork, and Teamwork reaches the model providers](https://raw.githubusercontent.com/dsh-teamwork/dsh-teamwork/main/assets/readme/overview.en.gif)

The plugin panel and the web console speak English and Simplified Chinese:
the panel follows DSH's language. In DSH, enter `/teamwork` to choose a team for a skill task.
The previous commands now use `/teamwork-cli` and print in English; model replies follow the
conversation. Screenshots use a local demonstration team.

## On your own

- ✅ **Carry on from your phone.** Pair the Teamwork App with your running DSH
  computer, then send it work, watch replies stream in and answer the agent
  while you are away. When the agent wants to write, it asks first: read it and
  tap once to let it continue.

  ![The phone sends a task; the office computer's DSH runs it](https://raw.githubusercontent.com/dsh-teamwork/dsh-teamwork/main/assets/readme/phone-runs.en.gif)

  ![A read-only session asks before it writes; one tap on the phone lets it continue](https://raw.githubusercontent.com/dsh-teamwork/dsh-teamwork/main/assets/readme/phone-approve.en.gif)

- ✅ **All your computers in one place.** My DSH in the web console lists every
  computer you have signed in and opens its sessions.
- ✅ **Scheduled tasks.** Manage your computers' DSH schedules from the web and
  the phone: once, every N minutes, daily, weekly or cron, with run now, pause
  and results.
- ✅ **Web search without a key of your own.** Signed in to a server that offers
  it (the hosted service does), DSH lists **Teamwork** under Web search and
  fetch, searching through the server.
- ✅ **Research reports and decks.** The bundled `teamwork-research` skill breaks
  a question down, reads primary sources and publishes a report with numbered
  citations, gaps and dated sources, which prints to PDF and saves as Markdown.
  The bundled `teamwork-slides` skill plans a talk, writes the slides and
  speaker notes, and publishes a deck that presents full screen and exports to
  PDF and an editable PowerPoint file.

The phone and the computer talk through the relay end to end encrypted: it
forwards and cannot read. Pairing is a scanned code plus a safety code both
ends confirm.

## As a team

- ✅ **A good preset or plugin, shared once, for everyone.** A member publishes
  a preset or a local plugin package to the team catalog; an administrator can
  recommend a version to the team. Every publication is versioned, so it can be
  compared, exported as a backup and restored. Publishing never installs code
  on a member's computer: installing a plugin stays their choice.

- ✅ **Provider keys stay on the server.** Team-model calls go through the
  chosen server's model gateway; provider keys are entered in the console's
  secure forms and kept there, never on members' computers.
- ✅ **Usage and budgets in view.** Usage per member and per model, with limits
  for the team, each member and each provider.
- ✅ **Manage the team from `/teamwork`.** Administrators ask for members, join
  requests, invitations, usage, budgets, models and the catalogue, and approve
  each change in DSH exactly as it will be sent.
- ✅ **Team knowledge your agents read.** The documents in the console's
  **Knowledge** sync to a read-only copy on each member's computer; agents
  search it, cite the document and heading they rely on, and propose changes
  that an editor accepts, or save them directly in a space that allows it. A
  session with a team's preset reads only that team's knowledge. Read, edit
  and discuss it in the panel as in the console, choose which spaces sync, and
  hand a document or a space to your agent in one click.
- ✅ **Artifacts.** An agent publishes the report, deck or dashboard it made
  to the team, where its owner opens it on any device and shares it; the panel
  shows each one, which computer and session made each version, and opens that
  session when it was this computer's.
- ✅ **A workbench in DSH.** The Teamwork panel's navigation leads to Home
  (start sessions with team presets, what waits for you, the open session),
  Artifacts, Knowledge, Presets, Plugins, Skills, Connectors and My usage; DSH’s Teamwork settings page has three tabs: **Account and server**, **Devices and remote access** and **Customize navigation**.

Publishing and recommendation happen inside the selected team. A publication
becomes available to its members; it installs nothing on their computers, and
nothing but the team assistant reaches a DSH until its member installs it there.
Each of the panel's **Presets**, **Plugins** and **Skills** pages lists what
this DSH has, more from the team, and your own to share: local presets, local
plugins (prepared with npm's package-file rules without running npm, lifecycle
scripts or any subprocess) and the skills in DSH's skills folder. Each share
publishes only after the final preview is confirmed. **MCP servers** lists the
team's connectors, which the Teamwork service runs with your own account so no
credential reaches your computer, and links to where you connect them; then the
servers in DSH's own settings. A session using an enabled team's preset
can also publish a complete preset to that team; persona-only native presets can be
converted without dropping custom plugin behavior.

In local Teamwork settings, open **Account and server → My teams**. The switch to the right of each team is on by default. Turning one off affects only this DSH, not your membership. Editing a document yourself in the panel uses your member permissions, without a preset. A session still needs a preset issued by that team to work with its knowledge base or publish to it. Web and mobile share one workspace setting on this computer for your account on this Teamwork service. By default, only enabled teams’ workspaces are accessible. To allow selected additional workspaces or all eligible workspaces, open **Devices and remote access** and scroll below **Security**. Switching teams does not change that choice; a disabled team’s workspace stays blocked.

If you have no teams and have not saved a scope, no workspaces are accessible remotely and the native DSH Web entry is hidden. Under **Devices and remote access → Security**, select specific workspaces or choose **All accessible workspaces**, then save. Selecting specific workspaces restores access only to those workspaces, not to native DSH Web.

Publishing a new version of a preset does not interrupt sessions already using it. Removing that preset or disabling its team still revokes access. On a hosted computer without a verified member identity, a fresh sync must confirm exactly one team before its dedicated workspace is available; other directories cannot be added. Credential renewal on the same computer keeps this workspace once the same server confirms the same team again.

On this computer, you can choose a model from any enabled team without switching presets. Choosing a model does not grant access to that team’s knowledge or let the session publish for it. Workspace limits apply to Teamwork access to this computer; the full remote DSH web interface is unavailable while limits apply. These settings are not operating-system file permissions or a policy on a cloud host’s separate direct connection.

## Install

**DSH Desktop:** open **Plugins → Add plugin** in the application, enter the
package name below, install it and enable it. Follow any restart prompt.

```text
@dsh-teamwork/dsh-teamwork
```

Desktop manages its own profile. Use its plugin manager for installation and
updates; a CLI installation into `web` belongs to a different profile.

**DSH CLI / Web:** install into the profile you actually run:

```sh
dsh plugin --profile web add @dsh-teamwork/dsh-teamwork
dsh web
```

For an existing web process, follow the host's reload/restart instructions.
Replace `web` with your custom profile name where appropriate.

| Requirement | Support |
| --- | --- |
| Declared DSH range | `>=0.2.2-rc.3 <0.3.0-0 \|\| 0.3.0-alpha.1 \|\| >=0.3.0-rc.1 <0.4.0-0` |
| CI host versions | `0.3.0-rc.4` as the primary host, plus DSH's `latest` and `alpha` releases; `alpha` also runs weekly to warn early |
| Node.js | Follow your DSH runtime's requirement; DSH 0.3 requires Node.js 24.22.3+ (or 26.13.1+). Desktop supplies its runtime. |

CI uses Linux, builds with pnpm 9.15.9 and runs the DSH host with pnpm 11.
Other host and package-manager combinations
follow their own build-script and installation policies. See
[installation troubleshooting](docs/en/guide.md#installation-and-updates).

## Start with your team

1. Open **Teamwork** in the DSH sidebar and choose the browser sign-in action.
2. Sign in to the service and authorize this DSH; the page hands the code back
   by itself. With the browser on another computer, choose to sign in with a
   code instead, and paste the code the page shows.
3. Select a team and refresh its resources. Create or join a team in the web
   console if you have no membership yet.
4. Select the team's assistant preset and create a new session. New teams receive
   an assistant named after the team; existing teams are not automatically changed.

Try asking:

> Sync my team's configuration and show my usage for this month.

The assistant runs on your session's model, like every preset. It needs a
working model to act: choose a team model or one of your own.

## Members and administrators

| Member | Team administrator |
| --- | --- |
| Read shared resources and personal usage; inspect applicable budgets. | Read authorized team usage and manage team/member/provider budgets. |
| Publish presets and local plugin packages, including updates. | Recommend member assets and manage team-owned versions. |
| Use published presets and explicitly install plugins. | Manage team configuration and prepare historical restorations. |

Mutations use DSH's real approval flow and the server rechecks permissions.
Enter provider keys and account passwords through the console's secure forms.
The [user guide](docs/en/guide.md) covers commands, configuration, device access
and the distinction between submitted, published, synced and installed.


## Service and data

- The default service is `https://www.dshteamwork.com`. Change it on the
  Teamwork sign-in screen to use a [self-hosted community server](https://github.com/dsh-teamwork/dsh-teamwork-platform).
- Team-model requests go through your chosen server. Provider keys stay on
  that server; prompts and model context pass through its model gateway.
- The sign-in is kept beside the cache (`<cache>.token.json`, readable only by
  you), so restarting DSH keeps you signed in. It lapses after 30 days unused,
  and signing out in the Teamwork panel (or `teamwork dsh logout`) revokes it on the server too. Configuration caches do
  not authenticate a session.
- The device relay requires an online web/desktop host, and on a phone the
  matching App. Pairing grants
  access to the owner's permitted DSH sessions across teams.

[Data, device pairing and recovery details](docs/en/guide.md#data-and-device-access)
explain which information is local, which reaches your server, and what the
paired channel protects.

## Help and development

- [User guide](docs/en/guide.md) · [中文使用指南](docs/zh-CN/guide.md)
- [Developer reference](docs/development.md) — build, host checks, runtime behavior and publishing.
- [Report an issue](https://github.com/dsh-teamwork/dsh-teamwork/issues) — include DSH/plugin versions, platform, profile type and a redacted error.
- [Teamwork service](https://www.dshteamwork.com) · [Community server](https://github.com/dsh-teamwork/dsh-teamwork-platform)

## License

[Apache License 2.0](LICENSE). The DSH Teamwork name and whale mark are covered
by [NOTICE](NOTICE); a fork uses its own branding.
