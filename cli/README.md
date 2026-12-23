# Teamwork CLI

`@dsh-teamwork/cli`, the `teamwork` command: how a coding agent other than
DSH reaches its DSH Teamwork team. DSH itself uses the plugin at the root of
this repository instead, and `teamwork dsh` drives that plugin from a shell:
what its Teamwork panel does, for a DSH on a server with no browser. The two
sign-ins stay apart — `teamwork login` is the CLI's own grant, which never
opens the gateway, and `teamwork dsh login` signs the DSH here in. The design is the platform repository's
`docs/tech/harness-access.md`; what its sign-in opens is the platform's
`docs/adr/0097-what-the-cli-opens.md`, `0099-the-cli-publishes-and-installs-skills.md`,
`0100-team-mcp-servers-are-templates.md` and `0108-mcp-over-oauth.md`, under which the person
chooses on the sign-in page whether the CLI reads only and which teams it reaches; `--read-only` and
`--team` preselect that choice.

```
teamwork login [--server <url>] [--paste] [--read-only] [--team <id>[,<id>…]]
teamwork status
teamwork members --team <id>
teamwork knowledge spaces | search | read | propose | add
teamwork artifact create | update
teamwork artifact state get <artifact> [--path <record>]
teamwork artifact state query <artifact> --file <query.json>
teamwork artifact state put <artifact> --path <record> --base-version <n> --rev <n> --file <record.json>
teamwork connect --target opencode [--team <id>] [--yes]
teamwork disconnect --target opencode [--team <id>] [--yes]
teamwork skill list | install | uninstall | publish | export
teamwork loop list | read | drafts | open | reply
teamwork dsh server | login | authorize | status | sync | logout | pin | web | access | device
```

On servers with shared page data, `state get` without a path returns the page version and field definitions.
Use `--path metrics/today` to read a record and its revision. A query file contains `collection` and optionally
`where`, an `orderBy` array of `{field, dir}` objects and `limit`, for example `{"collection":"metrics","limit":10}`.
With write permission, `put` takes the complete record as a JSON object, the dictionary's page version and
the current revision (`0` for a new record). It does not publish a page version. Stop on conflict and review the latest data.
All three commands accept `--team <id>` and `--json`.

- `src/main.ts` is every command; `src/bin.ts` runs one. `knowledge`,
  `artifact` and `loop` are `src/team-commands.ts` at the root, which DSH's
  `/teamwork-cli` runs with the same words. `teamwork dsh` is
  `src/dsh-commands.ts` at the root, which reaches the running DSH through the
  plugin's socket (`src/control-socket.ts`) and holds no account of the CLI's.
- `src/account.ts` signs in through the plugin's flow, asking for a code for
  the CLI, and keeps the token in `account.json` under `$DSH_TEAMWORK_HOME`, else
  `$XDG_CONFIG_HOME/dsh-teamwork`. It never reads or stores a gateway key.
- `src/opencode.ts` is the OpenCode target: the Teamwork skill
  (`src/skill.ts`) and a provider per team, merged into `opencode.json` and
  undone key by key, and the team skills installed into its `skills/<name>/`.
  Unit tests: `tests/cli-opencode.test.ts` and `tests/team-skills.test.ts` at
  the root.
- `teamwork skill export <folder>` writes the Teamwork skill as
  `<folder>/teamwork/SKILL.md`, for an agent with no `connect` target that reads
  skill folders, such as Claude Code (`~/.claude/skills`) or Codex
  (`~/.codex/skills`); it needs no sign-in and refuses another skill's file.
- `src/skill-archive.ts` at the root packs a skill folder and unpacks an
  archive, for the CLI and the plugin alike.
- `node cli/build.mjs` (part of the root `pnpm build`) bundles it into one
  dependency-free file, `cli/dist/teamwork.js`, which is not committed. The
  platform's `server/e2e/opencode_test.go` runs it with OpenCode.

It is versioned with the plugin and published by the same release workflow
(`.github/workflows/publish.yaml`).

Set `DSH_TEAMWORK_SERVER` to choose the server for `teamwork login`. An explicit `--server` takes precedence.
