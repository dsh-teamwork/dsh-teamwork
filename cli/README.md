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

Team content commands print web links. With `--json`, use `url` on each search hit, space, document,
loop or draft, or on the single result. `knowledge read --at` opens that version. Pending proposals
open the review; accepted ones open the document. Shared data results link to the page, not to a
record. Members and team skills link to the team home. Links never change access.

## Refresh shared page data

Use `artifact state` to read or change records on a server supporting shared page data. `artifact update`
publishes page files instead. `teamwork artifact state --help` shows the examples without signing in.
Replace `TEAM` and `PAGE` with the IDs from the page URL `/teams/TEAM/artifacts/PAGE` on your server.

```sh
teamwork artifact state get PAGE --team TEAM --json
teamwork artifact state get PAGE --team TEAM --path orders/1 --json
```

The first result gives the page `version` and dictionary `rules`. Check path, field types, units and update
mode before writing. If `legacy` is true or a matching rule is missing, stop rather than guessing. The
second command reads one record's `data` and `rev`. A missing record has `data: null` and `rev: 0`.

For a page declaring `orders/*` with a numeric `amount`, save this as `query.json`:

```json
{"collection":"orders","where":[{"field":"amount","op":">=","value":10}],"orderBy":[{"field":"amount","dir":"desc"}],"limit":10}
```

Run `teamwork artifact state query PAGE --team TEAM --file query.json --json`. `docs` contains only readable
direct children, here up to ten orders with the highest matching amounts. All `where` conditions must match
(up to eight, using `==`, `!=`, `<`, `<=`, `>` or `>=`). `orderBy` takes up to two fields with `asc` or `desc`.
`limit` defaults to 100, maximum 500. Only `collection` is required.

To write, you need both a read/write grant and permission for that path. `create` allows only new records,
`replace` only existing records and `upsert` either. Read the path just before writing. Save the complete
data object in `record.json` (up to 64 KiB), e.g. `{"amount":20}` if there are no other fields. Preserve all
unrelated fields. Do not wrap the object in `data` or include revision metadata.

```sh
teamwork artifact state put PAGE --team TEAM --path orders/1 --base-version VERSION --rev REV --file record.json --json
teamwork artifact state get PAGE --team TEAM --path orders/1 --json
```

Replace `VERSION` with the dictionary version and `REV` with the record revision (0 only for creation).
The change is visible to readers without republishing. Verify the saved values and new `rev`. If the page
or record changed, stop and review both reads before deciding what to do. There is no delete command.

## Implementation and distribution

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
