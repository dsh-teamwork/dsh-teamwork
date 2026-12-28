<div align="center">

<img src="https://raw.githubusercontent.com/dsh-teamwork/dsh-teamwork/main/assets/readme/icon-256.png" width="96" height="96" alt="DSH Teamwork">

# DSH Teamwork

**From your own DSH to an AI workspace for your whole team.**

Get the full experience of a commercial AI product with the freedom and control of open source.

**Choose your models. Control your data. Keep the work with your team.**

[![npm](https://badgen.net/npm/v/@dsh-teamwork/dsh-teamwork)](https://www.npmjs.com/package/@dsh-teamwork/dsh-teamwork)
[![CI](https://github.com/dsh-teamwork/dsh-teamwork/actions/workflows/ci.yml/badge.svg)](https://github.com/dsh-teamwork/dsh-teamwork/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)

[Self-host (open source)](https://github.com/dsh-teamwork/dsh-teamwork-platform) · [Hosted service](https://www.dshteamwork.com) · [User guide](docs/en/guide.md)

English · [简体中文](README.zh-CN.md)

</div>

DSH Teamwork builds on the DeepSeek Harness (DSH) ecosystem. Start on your desktop or in the terminal, follow up from a browser or phone, and share a report with teammates for review. Your team chooses the models, manages access and budgets, and can run the open-source community server on its own infrastructure.

This repository contains the [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) plugin. Connect to the [hosted service](https://www.dshteamwork.com) or [self-host the community server](https://github.com/dsh-teamwork/dsh-teamwork-platform) (Apache-2.0, `docker compose`).

![Members on desktop, terminal, phone and web reach Teamwork, and Teamwork reaches the model providers](https://raw.githubusercontent.com/dsh-teamwork/dsh-teamwork/main/assets/readme/overview.en.gif)

The plugin panel and the web console speak English and Simplified Chinese:
the panel follows DSH's language. In DSH Web or desktop, enter `/teamwork` to bind an unassigned session to a team once. If you include a task, it runs as soon as you confirm your choice. In a terminal or a client without a picker, start in the team's workspace.
Describe your task in plain language after `/teamwork`. For shell commands outside DSH, use the
[standalone Teamwork CLI](cli/README.md). Screenshots use a local demonstration team.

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
- ✅ **Data dashboards.** Ask `/teamwork Build a weekly sales dashboard`. On supporting servers, refresh authorized data without republishing the page. Ask explicitly to set up scheduled updates.
- ✅ **Research reports and decks.** Use the same `/teamwork` command for reports with numbered citations, dated sources and gaps (PDF or Markdown), or full-screen presentations with speaker notes (PDF or editable PowerPoint). No separate skill selection is needed.

The phone and the computer talk through the relay end to end encrypted: it
forwards and cannot read. Pairing is a scanned code plus a safety code both
ends confirm.

## As a team

- ✅ **A good plugin or skill, shared once, for everyone.** A member
  publishes one to the team catalog; an administrator can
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
- ✅ **Team knowledge your agents read.** An agent searches Teamwork online
  and cites the document and heading it used. It can only read documents you
  can access in the session’s team. You can read, edit and discuss documents
  in the panel, or hand a document or space to your agent. The agent proposes
  changes for review or saves them directly where the space allows it.
- ✅ **Artifacts.** An agent publishes the report, deck or dashboard it made
  to the team, where its owner opens it on any device and shares it; the panel
  shows each one, which computer and session made each version, and opens that
  session when it was this computer's.
- ✅ **A workbench in DSH.** The Teamwork panel's navigation leads to Home
  (start sessions in the team's workspace, what waits for you, the open session),
  Artifacts, Knowledge, Plugins, Skills, Connectors and My usage; DSH’s Teamwork settings page has three tabs: **Account and server**, **Devices and remote access** and **Customize navigation**.

Publishing and recommendation happen inside the selected team. A publication
becomes available to its members; it installs nothing on their computers.
Each of the panel's **Plugins** and **Skills** pages lists what
this DSH has, more from the team, and your own to share: local
plugins (prepared with npm's package-file rules without running npm, lifecycle
scripts or any subprocess) and the skills in DSH's skills folder. Each share
publishes only after the final preview is confirmed. **Connectors** lists the
team's connectors, which the Teamwork service runs with your own account so no
credential reaches your computer, and links to where you connect them; then the
servers in DSH's own settings.

A session belongs to at most one team. One started in a team's workspace works
for that team; elsewhere, `/teamwork` binds it to the team you pick, once. A
session with a team sees that team's skills, connected tools and knowledge, and may
publish to it; any session keeps DSH's own preset and model.

In local Teamwork settings, open **Account and server → My teams**. The switch to the right of each team is on by default. Turning one off affects only this DSH, not your membership. Editing a document yourself in the panel uses your member permissions. A session works with a team's knowledge base or publishes to it only once it belongs to that team. Web and mobile share one workspace setting on this computer for your account on this Teamwork service. By default, only enabled teams’ workspaces are accessible. To allow selected additional workspaces or all eligible workspaces, open **Devices and remote access** and scroll below **Security**. Switching teams does not change that choice; a disabled team’s workspace stays blocked.

If you have no teams and have not saved a scope, no workspaces are accessible remotely and the native DSH Web entry is hidden. Under **Devices and remote access → Security**, select specific workspaces or choose **All accessible workspaces**, then save. Selecting specific workspaces restores access only to those workspaces, not to native DSH Web.

Disabling a team, or leaving it, revokes the access of the sessions that belong to it. On a hosted computer without a verified member identity, a fresh sync must confirm exactly one team before its dedicated workspace is available; other directories cannot be added. Credential renewal on the same computer keeps this workspace once the same server confirms the same team again.

On this computer, you can choose a model from any enabled team in any session. Choosing a model does not grant access to that team’s knowledge or let the session publish for it. Workspace limits apply to Teamwork access to this computer; the full remote DSH web interface is unavailable while limits apply. These settings are not operating-system file permissions or a policy on a cloud host’s separate direct connection.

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
| Declared DSH range | `>=0.2.2-rc.3 <0.3.0-0 \|\| 0.3.0-alpha.1 \|\| >=0.3.0-rc.1 <0.4.0-0 \|\| 0.4.0-alpha.1 \|\| 0.4.x` |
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
4. Start a session in the team's workspace in DSH. It works for that team.

Try asking:

> Sync my team's configuration and show my usage for this month.

The session runs on the model you choose: a team model or one of your own.

## Members and administrators

| Member | Team administrator |
| --- | --- |
| Read shared resources and personal usage; inspect applicable budgets. | Read authorized team usage and manage team/member/provider budgets. |
| Publish local plugins and skills, including updates. | Recommend member assets and manage team-owned versions. |
| Use the team's skills and connectors, and explicitly install plugins. | Manage team configuration and prepare historical restorations. |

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
