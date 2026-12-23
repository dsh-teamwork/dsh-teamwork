import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { CliError } from './account.js';

/**
 * The Teamwork skill `teamwork connect` writes into a harness (platform docs/tech/harness-access.md, "The CLI and its
 * skill"): when the agent reaches for the team, and how. It is guidance; what the CLI's sign-in opens is the boundary
 * (platform ADR 0097).
 */
export const SKILL = `---
name: teamwork
description: Use the team's shared knowledge and artifacts in DSH Teamwork through the teamwork command. Use before answering from memory about how this team builds, deploys, names or decides things; when the user asks what the team knows or has documented; to record a lesson learned for the team; to publish a report, progress page or diagram for the team to open; or when the user asks what teammates are waiting on, or wants to ask a teammate something or answer them (loops).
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
  \`teamwork knowledge add --team <id> --space <id> --title "<title>" --file <path> --note "<why>" --json\`. It lands
  at once where the space takes your changes directly, and waits for an editor everywhere else.
- Each answer's \`url\` is where the user opens the document, or the proposal while it waits: give it to them.
- To name a member, as a document's \`owner:\` or in its text, write the mention
  \`teamwork members --team <id> --json\` gives for them, \`@[Name](id)\`, never a bare name.
- On \`knowledge_stale\`, the document moved on: read it again, reapply your change to the new text and propose
  again with the new version. Never overwrite what someone else wrote.

Propose only what the team would want to keep: a decision and its reason, a fix that took a while to find, a
step that was missing. Not a transcript, not terminal output, not source code, and nothing secret.

## Show progress or results

Put a report, a progress page or a diagram in a folder with an \`index.html\` (or one \`.svg\`), then
\`teamwork artifact create --team <id> --title "<title>" --directory <dir> --json\`. To revise it,
\`teamwork artifact update <artifact> --team <id> --base-version <n> --directory <dir> --json\`; on
\`artifact_stale\`, read the current version first. The answer's \`url\` is where the user opens it: give it to
them. A new artifact is visible only to the user until they share it there.

For shared page data, run \`teamwork artifact state get <artifact> --team <id> --json\` for the page version and
field definitions. Add \`--path <record>\` to read a record and its rev. Use \`state query <artifact> --file <query.json>\`
with collection and optional where, orderBy (array of {field, dir}) and limit. Only on an explicit request, follow the dictionary and
use \`teamwork artifact state put <artifact> --team <id> --path <record> --base-version <n> --rev <n> --file <record.json> --json\`
with the full record, preserving unrelated fields and using the latest rev (0 to create). Stop on conflict. Do not republish the page.

## Team skills

\`teamwork skill list --team <id> --json\` lists the team's skills. Install one into OpenCode only when the user
asks: \`teamwork skill install <skill> --team <id> --target opencode --json\`; it is listed from OpenCode's next
session. \`teamwork skill publish <folder> --team <id> --json\` shares a folder holding a SKILL.md with the team,
also only when the user asks; \`--update <skill>\` publishes a new version of one the user published.

## Loops: what teammates ask, and what the user asks them

A loop is a request that needs someone's answer: a question (\`ask\`), a task (\`do\`), a review or a handoff. You
read loops and draft; the user sends. Every step (taking a loop on, replying, forwarding, declining, closing) is
theirs, in the console or DSH's Teamwork panel, and the CLI cannot take one.

- \`teamwork loop list --json\` shows what waits for the user in every team; \`--box mine\` what they opened,
  \`--box done\` what is closed. \`teamwork loop read <loop> --team <id> --json\` gives a loop with every step.
- When the user asks you to answer a loop, do the work, then write the full answer to a file and run
  \`teamwork loop reply <loop> --team <id> --file <path> --json\`.
- When the user asks you to ask someone: write the full request to a file, then
  \`teamwork loop open --team <id> --kind ask --title "<one line>" --file <path> --to @handle,@handle --json\`
  (\`--everyone\` for the whole team; \`--subject document:<id>\` for what it is about; \`--due <ISO 8601 with offset>\`
  only when the user named a time).
- Both keep a draft and send nothing. Tell the user it waits for them at the link in the result. To change it,
  run the same command again with \`--draft <id>\`; \`teamwork loop drafts --team <id> --json\` lists them.

Draft only when the user asked. A loop lets nobody read a document or artifact they could not already; when the
result names people who cannot read a link, tell the user.

## What this does not do

It does not call models (the harness does that with a team gateway key an admin issued), change team settings, manage
members or keys, send anything on the user's behalf, or share anything beyond the user. If a command answers \`cli_forbidden\`, that action is not
open to the CLI: tell the user to do it in the console.
`;

/**
 * `teamwork skill export <folder>`: the Teamwork skill as `<folder>/teamwork/SKILL.md`, for a harness `connect` has no
 * target for that reads skill folders (Claude Code, Codex). Rewrites an earlier export; refuses any other skill there.
 */
export async function exportSkill(folder: string): Promise<{ path: string; action: 'create' | 'change' | 'none' }> {
  const file = join(resolve(folder), 'teamwork', 'SKILL.md');
  const before = await readFile(file, 'utf8').catch(() => undefined);
  if (before === SKILL) return { path: file, action: 'none' };
  if (before !== undefined && !before.startsWith('---\nname: teamwork\n')) throw new CliError(`${file} is another skill; Teamwork will not replace it.`);
  await mkdir(join(resolve(folder), 'teamwork'), { recursive: true });
  await writeFile(file, SKILL);
  return { path: file, action: before === undefined ? 'create' : 'change' };
}
