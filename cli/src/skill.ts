/**
 * The Teamwork skill `teamwork connect` writes into a harness (platform docs/tech/harness-access.md, "The CLI and its
 * skill"): when the agent reaches for the team, and how. It is guidance; what the CLI's sign-in opens is the boundary
 * (platform ADR 0097).
 */
export const SKILL = `---
name: teamwork
description: Use the team's shared knowledge and artifacts in DSH Teamwork through the teamwork command. Use before answering from memory about how this team builds, deploys, names or decides things; when the user asks what the team knows or has documented; to record a lesson learned for the team; or to publish a report, progress page or diagram for the team to open.
---

# Teamwork

The \`teamwork\` command reaches the user's DSH Teamwork teams as the user's agent. Run every command with
\`--json\` and read its result. If a command says the user is not signed in, ask them to run \`teamwork login\`
themselves; never sign in for them, and never open or print the CLI's files in its configuration directory.

## Find what the team knows

- \`teamwork status --json\` lists the teams (their ids) and their models.
- \`teamwork knowledge search "<words>" --json\` searches every team; add \`--team <id>\` for one.
- \`teamwork knowledge read <document> --team <id> --json\` gives a document's text and its version.

When an answer rests on a document, cite it by title and version, e.g. *Deploy checklist (v7)*. A document is
the team's agreed practice: prefer it over a guess, and say when the code you see disagrees with it.

## Give back what you learned

- A correction or a lesson for an existing document: write the whole new text to a file, then
  \`teamwork knowledge propose <document> --team <id> --base-version <n> --file <path> --note "<why>" --json\`,
  where \`<n>\` is the version you read. An editor of the space decides; you do not.
- Something new: \`teamwork knowledge spaces --team <id> --json\` shows the spaces, then
  \`teamwork knowledge add --team <id> --space <id> --title "<title>" --file <path> --note "<why>" --json\`.
- On \`knowledge_stale\`, the document moved on: read it again, reapply your change to the new text and propose
  again with the new version. Never overwrite what someone else wrote.

Propose only what the team would want to keep: a decision and its reason, a fix that took a while to find, a
step that was missing. Not a transcript, not terminal output, not source code, and nothing secret.

## Show progress or results

Put a report, a progress page or a diagram in a folder with an \`index.html\` (or one \`.svg\`), then
\`teamwork artifact create --team <id> --title "<title>" --directory <dir> --json\`. To revise it,
\`teamwork artifact update <artifact> --team <id> --base-version <n> --directory <dir> --json\`; on
\`artifact_stale\`, read the current version first. A new artifact is visible only to the user until they share
it in the console.

## Team skills

\`teamwork skill list --team <id> --json\` lists the team's skills. Install one into OpenCode only when the user
asks: \`teamwork skill install <skill> --team <id> --target opencode --json\`; it is listed from OpenCode's next
session. \`teamwork skill publish <folder> --team <id> --json\` shares a folder holding a SKILL.md with the team,
also only when the user asks; \`--update <skill>\` publishes a new version of one the user published.

## Team MCP servers

\`teamwork mcp list --team <id> --json\` lists the team's remote MCP servers. Install one into OpenCode only when
the user asks: \`teamwork mcp install <server> --team <id> --target opencode --json\`; it answers with the names of
the environment variables its credentials are read from, which the user sets themself. Never ask for, read or
write a credential's value. \`teamwork mcp publish <name> --team <id> --json\` shares a remote server from
\`opencode.json\` as a template, only when the user asks; it refuses a header that holds a secret literally.

## What this does not do

It does not call models (the harness does that with the user's gateway key), change team settings, manage
members or keys, or share anything beyond the user. If a command answers \`cli_forbidden\`, that action is not
open to the CLI: tell the user to do it in the console.
`;
