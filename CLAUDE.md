# DSH Teamwork plugin

## Naming normalization

Use Platform's `api/agent-operations.json` as the shared inventory. Name a business
operation `module[.resource].action` in singular resource order. Use `tree` for a
hierarchy, `list` for a collection, `read` for an item, `create` and `update` for
distinct writes. Keep draft requests and replies separate from sending. Distinguish
`archive`, `unarchive`, `purge` and `restore_version` by their effect.

Web and panel use the ID. MCP and direct task actions join segments with underscores,
CLI uses spaces and mobile uses lower camel case with an explicit handler binding.
The task-local guide stays `guide`. Native tools use `teamwork_<module>` and an
action. Folder and state operations require an explicit `op`. Delegated tasks
retain that native binding. A shared name never grants a route or skips review.

Change each registration, its examples, bundled and exported skills, both user
guide languages and the contract tests together. Check the matching branches
with TestAgentContract, TestAgentEntrypoints and TestAgentParity. Reject obsolete
spellings and check read-only grants, task scope, confirmation and version guards.
