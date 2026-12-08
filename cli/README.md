# Teamwork CLI

`@dsh-teamwork/cli`, the `teamwork` command: how a coding agent other than
DSH reaches its DSH Teamwork team. DSH itself uses the plugin at the root of
this repository instead. The design is the platform repository's
`docs/tech/harness-access.md`; what its sign-in opens is the platform's
`docs/adr/0097-what-the-cli-opens.md`, `0099-the-cli-publishes-and-installs-skills.md` and
`0100-team-mcp-servers-are-templates.md`.

```
teamwork login [--server <url>] [--paste]
teamwork status
teamwork knowledge spaces | search | read | propose | add
teamwork artifact create | update
teamwork connect --target opencode [--team <id>] [--yes]
teamwork disconnect --target opencode [--team <id>] [--yes]
teamwork skill list | install | uninstall | publish
teamwork mcp list | install | uninstall | publish
teamwork loop list | read | drafts | open | reply
```

- `src/main.ts` is every command; `src/bin.ts` runs one.
- `src/account.ts` signs in through the plugin's flow, asking for a code for
  the CLI, and keeps the token in `account.json` under `$TEAMWORK_HOME`, else
  `$XDG_CONFIG_HOME/dsh-teamwork`. It never reads or stores a gateway key.
- `src/opencode.ts` is the OpenCode target: the Teamwork skill
  (`src/skill.ts`) and a provider per team, merged into `opencode.json` and
  undone key by key, the team skills installed into its `skills/<name>/`,
  and the team MCP servers in its `mcp`, each credential read from an
  environment variable the member sets (`TEAMWORK_<TEAM>_MCP_<SERVER>_<REF>`).
  Unit tests: `tests/cli-opencode.test.ts` and `tests/team-skills.test.ts` at
  the root.
- `src/skill-archive.ts` at the root packs a skill folder and unpacks an
  archive, for the CLI and the plugin alike.
- `node cli/build.mjs` (part of the root `pnpm build`) bundles it into one
  dependency-free file, `cli/dist/teamwork.js`, which is not committed. The
  platform's `server/e2e/opencode_test.go` runs it with OpenCode.

It is versioned with the plugin and not yet published to npm: staging it from
the release workflow waits on `@dsh-teamwork/cli` being registered there as a
trusted publisher.
