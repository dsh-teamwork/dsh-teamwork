/** Team content commands bundled by the standalone Teamwork CLI, without DSH dependencies. */
import { lstat, readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';
import { parseTeamJSON } from './team-json.js';
import { artifactUrl, knowledgeDocumentUrl, knowledgeProposalUrl, knowledgeSpaceUrl, teamUrl } from './console-links.js';
import { loopBoxes, draftWhat, loopDraftUrl, loopListText, loopText, loopUrl, unreadableText } from './loop-text.js';
/** A mistake in the command or a refusal, said as it is, without a stack. */
export class CommandError extends Error {
}
export const TEAM_COMMANDS = ['team', 'knowledge', 'artifact', 'loop'];
export const TEAM_USAGE = `  team members [--team <id>]           The team's members, and how a document mentions each
  knowledge tree [--team <id>]  List readable spaces and documents without fetching their contents
  knowledge search <query> [--team <id> [--before <cursor>]]
            Search all authorized teams by default. Follow next with the same query and team.
  knowledge read <document> [--team <id>] [--at <version>]
  knowledge rename <document> [--team <id>] --title <title>
  knowledge update <document> [--team <id>] --base-version <n> --file <path> --note <why>
  knowledge create [--team <id>] --space <id> --title <title> --file <path> --note <why> [--folder <id>]
  artifact list [--team <id>] [--list mine|shared] [--before <cursor>]
            Defaults to mine. Repeat with --list shared for pages others shared with you.
  artifact read <artifact> [--team <id>]  Page details, access and version history (not files)
  artifact create [--team <id>] --title <title> --directory <dir> [--kind html|svg] [--note <text>]
  artifact update <artifact> [--team <id>] --base-version <n> --directory <dir> [--title <title>] [--note <text>]
  artifact state dictionary <artifact> [--team <id>]
  artifact state get <artifact> [--team <id>] --path <record>
            Read the page version and field rules, or one record and its rev with --path orders/1.
  artifact state query <artifact> [--team <id>] --file <query.json>
            Filter readable records. Example file: {"collection":"orders","limit":10}
  artifact state put <artifact> [--team <id>] --path <record> --base-version <n> --rev <n> --file <record.json>
            Save a complete JSON object without publishing. Use the page version and latest record rev (0 to create).
            Add --help to artifact state for examples of reads, filters and writes.
  loop list [--team <id>] [--box ${loopBoxes.join('|')}]
  loop read <loop> [--team <id>]
  loop draft list [--team <id>]       Your drafts, which you send in the console or DSH's Teamwork panel
  loop draft request [--team <id>] --kind ask|do|review|handoff --title <title> --file <path> (--to <@handle,…> | --everyone)
            [--subject document:<id>|artifact:<id>] [--refs <ref,…>] [--due <ISO 8601 with offset>] [--draft <id>]
  loop draft reply <loop> [--team <id>] --file <path> [--refs <ref,…>] [--draft <id>]

--team may be left out when the CLI has access to one team.`;
export function stateHelp() {
    return `Read or refresh shared page data without publishing a page version. The top-level url opens the page.
Use IDs from /teams/TEAM/artifacts/PAGE or artifact list (--list shared for others' pages).
These examples assume the page declares orders/* with a numeric amount.

  teamwork artifact state dictionary PAGE --team TEAM --json
    Read version and rules first. Stop if legacy is true or the matching rule is missing.
  teamwork artifact state get PAGE --team TEAM --path orders/1 --json
    Read data and rev. A missing record has data: null and rev: 0.
  teamwork artifact state query PAGE --team TEAM --file query.json --json
    query.json: {"collection":"orders","where":[{"field":"amount","op":">=","value":10}],"orderBy":[{"field":"amount","dir":"desc"}],"limit":10}
    Returns docs directly under the collection. Optional: up to 8 conditions (== != < <= > >=),
    2 sort fields (asc or desc), limit 1-500 (default 100). For more, set before to next in query.json.
  teamwork artifact state put PAGE --team TEAM --path orders/1 --base-version VERSION --rev REV --file record.json --json
    Requires write access and page permission. VERSION is the dictionary version, REV the record rev.
    Use 0 only to create. Respect create, replace or upsert. record.json is the full data object,
    e.g. {"amount":20}, not a patch or a {data,rev} wrapper. Keep unrelated fields.
    Stop on conflict; review the current rules and record before writing again. Verify with get.`;
}
/** Arguments: the words, and every --flag with its value (a flag with no value is "true"). */
export function parse(argv) {
    const words = [], flags = {};
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (!a.startsWith('--')) {
            words.push(a);
            continue;
        }
        const [name, inline] = a.slice(2).split(/=(.*)/s, 2);
        if (inline !== undefined)
            flags[name] = inline;
        else if (['json', 'yes', 'help', 'version', 'paste', 'everyone', 'read-only'].includes(name))
            flags[name] = 'true';
        else if (i + 1 < argv.length && !argv[i + 1].startsWith('--'))
            flags[name] = argv[++i];
        else
            throw new CommandError(`--${name} needs a value.`);
    }
    return { words, flags };
}
export const need = (flags, name) => {
    const v = flags[name];
    if (!v)
        throw new CommandError(`--${name} is required.`);
    return v;
};
const count = (flags, name) => {
    const n = Number(need(flags, name));
    if (!/^\d+$/.test(flags[name]) || !Number.isSafeInteger(n) || n < 1)
        throw new CommandError(`--${name} must be a whole number from 1.`);
    return n;
};
export const path = (...parts) => parts.map(encodeURIComponent).join('/');
/** `--team`, or the team the caller means without it. */
async function teamOf(api, flags) {
    const team = flags.team || await api.defaultTeam();
    if (!team)
        throw new CommandError('--team is required: you are in more than one team, or in none yet.');
    return team;
}
/** Every file in a folder, by its path inside it; the server holds the rules on names, types and sizes. */
export async function folderFiles(dir, cwd = process.cwd()) {
    const root = resolve(cwd, dir);
    if (!(await lstat(root).catch(() => undefined))?.isDirectory())
        throw new CommandError(`${dir} is not a folder.`);
    const files = [];
    const walk = async (at) => {
        for (const entry of await readdir(at, { withFileTypes: true })) {
            if (entry.name.startsWith('.'))
                continue;
            const full = join(at, entry.name);
            if (entry.isDirectory())
                await walk(full);
            else if (entry.isFile())
                files.push({ path: relative(root, full).split(sep).join('/'), bytes: await readFile(full) });
            // A link is left out: what it points to may be outside the folder.
        }
    };
    await walk(root);
    if (files.length === 0)
        throw new CommandError(`${dir} holds no files.`);
    return files;
}
function artifactForm(meta, files) {
    const form = new FormData();
    form.append('meta', JSON.stringify(meta));
    for (const file of files)
        form.append(file.path, new Blob([new Uint8Array(file.bytes)]), file.path.split('/').pop());
    return form;
}
/** The text of `--file`; a path that cannot be read is the caller's mistake, said as one. */
async function readText(flags, cwd) {
    const file = need(flags, 'file');
    try {
        return await readFile(resolve(cwd, file), 'utf8');
    }
    catch (error) {
        const code = error.code;
        if (code === 'ENOENT' || code === 'EISDIR' || code === 'EACCES')
            throw new CommandError(`Cannot read --file ${file}: ${code === 'ENOENT' ? 'no such file' : code === 'EISDIR' ? 'it is a directory' : 'permission denied'}.`);
        throw error;
    }
}
const ISO_WITH_OFFSET = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
const LOOP_KINDS = ['ask', 'do', 'review', 'handoff'];
const list = (value) => (value ?? '').split(',').map((v) => v.trim()).filter(Boolean);
/** Links a loop carries, as `document:<id>` or `artifact:<id>`, at most ten. */
function loopRefs(value) {
    const refs = list(value);
    if (refs.length > 10 || refs.some((r) => !/^(document|artifact):[A-Za-z0-9_-]{1,32}$/.test(r)))
        throw new CommandError('--refs is up to ten of document:<id> or artifact:<id>, comma-separated.');
    return refs;
}
/** What the caller is told once a draft is kept: that nothing was sent, and where its member sends it. */
function draftLines(d, url) {
    return [`Kept draft ${d.id}: ${draftWhat(d)}. Nothing was sent.`,
        `The member reads it, changes what they like and sends it in the console (${url}) or DSH's Teamwork panel; to change it, run the same command with --draft ${d.id}.${unreadableText(d.unreadable)}`];
}
/** The names from the space's root down to folder `id`, which a new document's proposal names its folder by. */
async function folderPath(api, team, spaceId, id) {
    const tree = await api.call('GET', `teams/${path(team)}/knowledge`);
    const folders = tree.spaces.find((s) => s.id === spaceId)?.folders ?? [];
    const names = [];
    for (let at = id; at;) {
        const folder = folders.find((f) => f.id === at);
        if (!folder || names.length === folders.length)
            throw new CommandError(`No folder ${id} in space ${spaceId}.`);
        names.unshift(folder.name);
        at = folder.parentId;
    }
    return names;
}
/** Every team's answer that came, and the teams that could not be read, which do not hide the others'. */
async function acrossTeams(ids, read) {
    const settled = await Promise.allSettled(ids.map(read));
    const failed = settled.flatMap((r, i) => r.status === 'rejected' ? [{ teamId: ids[i], error: r.reason.message }] : []);
    if (ids.length > 0 && failed.length === ids.length)
        throw settled[0].reason;
    return { values: settled.flatMap((r) => r.status === 'fulfilled' ? [r.value] : []), failed };
}
/**
 * Runs `members`, `knowledge`, `artifact` or `loop`: its result, for `--json`, and the lines it prints. `words` start with the
 * command's name.
 */
export async function runTeamCommand(api, words, flags) {
    const [command, sub, arg] = words;
    if (flags.before !== undefined && !(command === 'knowledge' && sub === 'search' || command === 'artifact' && sub === 'list')) {
        throw new CommandError('--before is for knowledge search or artifact list. For artifact state query, set before in the query file.');
    }
    if (flags.list !== undefined && !(command === 'artifact' && sub === 'list'))
        throw new CommandError('--list is for artifact list.');
    const done = (result, lines) => ({ result, lines });
    switch (command) {
        case 'team': {
            if (sub !== 'members')
                throw new CommandError('teamwork team members');
            const teamId = await teamOf(api, flags);
            const url = teamUrl(api.server, teamId);
            const team = await api.call('GET', `teams/${path(teamId)}`);
            // A document names a member as `@[Name](id)`, in its text or as its owner (platform docs/tech/knowledge.md).
            const members = team.members.map((m) => {
                const name = m.name || m.handle;
                return { id: m.userId, name, handle: m.handle, role: m.role, mention: `@[${name}](${m.userId})` };
            });
            return done({ teamId, members, url }, [url, ...members.map((m) => `@${m.handle}  ${m.name}  ${m.role}  ${m.mention}`)]);
        }
        case 'knowledge': {
            if (sub === 'tree') {
                const team = await teamOf(api, flags);
                const tree = await api.call('GET', `teams/${path(team)}/knowledge`);
                const url = teamUrl(api.server, team, 'knowledge');
                const spaces = tree.spaces.map(({ folders, documents, ...space }) => {
                    const url = knowledgeSpaceUrl(api.server, team, space.id);
                    return {
                        ...space, url,
                        folders: folders.map(f => ({ ...f, url })),
                        documents: documents.map(({ text: _, ...doc }) => ({ ...doc, url: knowledgeDocumentUrl(api.server, team, doc.id) })),
                    };
                });
                // canEdit is the server's answer for this agent: true only where its change lands directly. Anywhere else
                // it may still propose, and an editor of the space decides (platform ADR 0092).
                return done({ ...tree, teamId: team, spaces, url }, spaces.length === 0 ? ['You read no knowledge space in this team.', url]
                    : spaces.flatMap((s) => [
                        `${s.id}  ${s.name}  (${s.canEdit ? 'your change lands directly' : 'your change is proposed; an editor decides'})${s.description ? `  ${JSON.stringify(s.description)}` : ''}  ${s.url}`,
                        ...s.folders.map(f => `  folder ${f.id}  ${JSON.stringify(f.name)}${f.parentId ? ` in ${f.parentId}` : ''}`),
                        ...s.documents.map(d => `  ${d.id}  ${JSON.stringify(d.title)}  v${d.currentVersion}${d.folderId ? ` in ${d.folderId}` : ''}  ${d.url}`),
                    ]));
            }
            if (sub === 'search') {
                const query = words.slice(2).join(' ').trim();
                if (!query)
                    throw new CommandError('Say what to search for.');
                const params = new URLSearchParams({ q: query });
                if (flags.before !== undefined) {
                    need(flags, 'team');
                    params.set('before', need(flags, 'before'));
                }
                const ids = flags.team ? [flags.team] : await api.teamIds();
                const { values, failed } = await acrossTeams(ids, async (teamId) => {
                    const found = await api.call('GET', `teams/${path(teamId)}/knowledge/search?${params}`);
                    return {
                        page: { teamId, total: found.total, next: found.next, url: teamUrl(api.server, teamId, 'knowledge') },
                        hits: found.results.map(r => ({ ...r, teamId, url: knowledgeDocumentUrl(api.server, teamId, r.id) })),
                    };
                });
                const teams = values.map(v => v.page);
                const results = values.flatMap(v => v.hits);
                return done({ ...(ids.length === 1 ? teams[0] : { teams }), results, ...(failed.length ? { failed } : {}) }, [
                    ...(ids.length ? [] : ['No team is available to search.']),
                    ...values.flatMap(({ page, hits }) => [
                        ...(hits.length ? [] : [`No matches on this page for team ${page.teamId}. ${page.url}`]),
                        ...hits.flatMap(r => [
                            `${r.title}  (document ${r.id}, team ${r.teamId}, version ${r.version})  ${r.url}`, ...(r.snippet ? [`  ${r.heading ? `${r.heading}: ` : ''}${r.snippet}`] : []),
                        ]),
                        ...(page.next ? [`${page.total} matches in team ${page.teamId}. Continue with --team ${page.teamId} --before ${page.next}`] : []),
                    ]),
                    ...failed.map((f) => `Could not search team ${f.teamId}: ${f.error}`),
                ]);
            }
            if (sub === 'read') {
                if (!arg)
                    throw new CommandError('Say which document to read.');
                const version = flags.at === undefined ? undefined : count(flags, 'at');
                const team = await teamOf(api, flags);
                const doc = await api.call('GET', `teams/${path(team)}/knowledge/documents/${path(arg)}${version ? `?version=${version}` : ''}`);
                const url = knowledgeDocumentUrl(api.server, team, doc.id, version);
                const current = doc.currentVersion !== doc.version ? `, latest ${doc.currentVersion}` : '';
                return done({ ...doc, teamId: team, url }, [`# ${doc.title}`, `(document ${doc.id}, version ${doc.version}${current}${doc.archived ? ', archived' : ''})  ${url}`, '', doc.text]);
            }
            if (sub === 'rename') {
                if (!arg || words.length !== 3)
                    throw new CommandError('Specify one document to rename.');
                const title = need(flags, 'title').trim();
                if (!title)
                    throw new CommandError('Provide a non-empty --title.');
                const team = await teamOf(api, flags);
                const doc = await api.call('PATCH', `teams/${path(team)}/knowledge/documents/${path(arg)}`, { title });
                const url = knowledgeDocumentUrl(api.server, team, doc.id);
                return done({ id: doc.id, title: doc.title, teamId: team, url }, [`Renamed ${doc.id} to ${doc.title}: ${url}`]);
            }
            if (sub === 'update') {
                if (!arg)
                    throw new CommandError('Say which document to propose a change to.');
                const team = await teamOf(api, flags);
                const text = await readText(flags, api.cwd);
                const proposal = await api.call('POST', `teams/${path(team)}/knowledge/documents/${path(arg)}/proposals`, { baseVersion: count(flags, 'base-version'), text, note: need(flags, 'note') });
                const url = proposal.state === 'accepted' ? knowledgeDocumentUrl(api.server, team, arg) : knowledgeProposalUrl(api.server, team, proposal.id);
                return done({ ...proposal, teamId: team, url }, [proposal.state === 'accepted'
                        ? `Saved to document ${arg}, version ${proposal.version}: ${url}`
                        : `Proposed (${proposal.state}); an editor of the space decides. Proposal ${proposal.id}: ${url}`]);
            }
            if (sub === 'create') {
                const team = await teamOf(api, flags);
                const spaceId = need(flags, 'space');
                const text = await readText(flags, api.cwd);
                const folders = flags.folder ? await folderPath(api, team, spaceId, flags.folder) : [];
                // A new document is proposed: the server makes it at once where this agent's change lands directly, and
                // leaves it for an editor of the space everywhere else (platform ADR 0092).
                const proposal = await api.call('POST', `teams/${path(team)}/knowledge/proposals`, { spaceId, folders, title: need(flags, 'title'), text, note: need(flags, 'note') });
                const url = proposal.state === 'accepted' ? knowledgeDocumentUrl(api.server, team, proposal.documentId) : knowledgeProposalUrl(api.server, team, proposal.id);
                return done({ ...proposal, teamId: team, url }, [proposal.state === 'accepted'
                        ? `Added ${proposal.documentTitle} (document ${proposal.documentId}, version ${proposal.version}): ${url}`
                        : `Proposed ${proposal.documentTitle} (${proposal.state}); an editor of the space decides. Proposal ${proposal.id}: ${url}`]);
            }
            throw new CommandError('teamwork knowledge tree | search | read | rename | update | create');
        }
        case 'artifact': {
            if (sub === 'list') {
                if (arg)
                    throw new CommandError('Use --list mine or --list shared.');
                const list = flags.list ?? 'mine';
                if (list !== 'mine' && list !== 'shared')
                    throw new CommandError('--list is mine or shared.');
                const params = new URLSearchParams({ list });
                if (flags.before !== undefined)
                    params.set('before', need(flags, 'before'));
                const teamId = await teamOf(api, flags);
                const page = await api.call('GET', `teams/${path(teamId)}/artifacts?${params}`);
                const url = teamUrl(api.server, teamId, 'artifacts');
                const artifacts = page.artifacts.map(a => ({ ...a, teamId, url: artifactUrl(api.server, teamId, a.id) }));
                return done({ ...page, artifacts, teamId, list, url }, [
                    `${list} (mine: ${page.counts.mine}, shared: ${page.counts.shared})  ${url}`,
                    ...artifacts.map(a => `${a.id}  ${JSON.stringify(a.title)}  ${a.kind}  v${a.currentVersion}  ${a.sharing}  ${a.url}`),
                    ...(page.next ? [`Continue with --team ${teamId} --list ${list} --before ${page.next}`] : []),
                ]);
            }
            if (sub === 'read') {
                if (!arg || words.length !== 3)
                    throw new CommandError('Say which artifact to read.');
                const teamId = await teamOf(api, flags);
                const page = await api.call('GET', `teams/${path(teamId)}/artifacts/${path(arg)}`);
                const url = artifactUrl(api.server, teamId, page.id);
                return done({ ...page, teamId, url }, [
                    `${page.title} (artifact ${page.id}, version ${page.currentVersion}, ${page.access}, ${page.sharing}${page.archived ? ', archived' : ''})  ${url}`,
                    ...page.versions.map(v => `  v${v.number}  ${v.createdAt}  ${v.note}`),
                ]);
            }
            if (sub === 'state') {
                const id = words[3];
                if (!id || words.length !== 4 || !arg || !['dictionary', 'get', 'query', 'put'].includes(arg)) {
                    throw new CommandError('teamwork artifact state dictionary | get | query | put <artifact>');
                }
                const team = await teamOf(api, flags);
                const parts = flags.path === undefined ? [] : flags.path.split('/');
                if ([team, id, ...parts].some(p => !p || p === '.' || p === '..'))
                    throw new CommandError('Invalid team, artifact or record path.');
                const base = `teams/${path(team)}/artifacts/${path(id)}/state`;
                const record = `${base}/${path(...parts)}`;
                let result;
                if (arg === 'get' || arg === 'dictionary') {
                    if ((arg === 'get') !== (flags.path !== undefined))
                        throw new CommandError('Only get requires --path for reads.');
                    result = await api.call('GET', parts.length ? record : `${base}:dictionary`);
                }
                else {
                    const text = await readText(flags, api.cwd);
                    let data;
                    try {
                        data = parseTeamJSON(text);
                    }
                    catch (err) {
                        throw new CommandError(err instanceof RangeError ? err.message : '--file must contain valid JSON.');
                    }
                    if (data === null || typeof data !== 'object' || Array.isArray(data))
                        throw new CommandError('--file must contain a JSON object.');
                    if (arg === 'query') {
                        result = await api.call('POST', `${base}:query`, data);
                    }
                    else {
                        need(flags, 'path');
                        const version = count(flags, 'base-version');
                        const raw = need(flags, 'rev');
                        const rev = Number(raw);
                        if (!/^\d+$/.test(raw) || !Number.isSafeInteger(rev))
                            throw new CommandError('--rev must be a nonnegative whole number.');
                        result = await api.call('PUT', `${record}?version=${version}`, { rev, data });
                    }
                }
                const linked = { ...result, teamId: team, artifactId: id, url: artifactUrl(api.server, team, id) };
                return done(linked, [JSON.stringify(linked, null, 2)]);
            }
            if (sub !== 'create' && sub !== 'update')
                throw new CommandError('teamwork artifact list | read | create | update | state');
            if (sub === 'update' && !arg)
                throw new CommandError('Say which artifact to update.');
            const team = await teamOf(api, flags);
            const files = await folderFiles(need(flags, 'directory'), api.cwd);
            const note = flags.note ?? '';
            if (sub === 'create') {
                const kind = flags.kind ?? 'html';
                if (kind !== 'html' && kind !== 'svg')
                    throw new CommandError('--kind is html or svg.');
                const made = await api.call('POST', `teams/${path(team)}/artifacts`, artifactForm({ title: need(flags, 'title'), kind, note }, files));
                const url = artifactUrl(api.server, team, made.id);
                return done({ ...made, teamId: team, url }, [`Published ${made.title} as artifact ${made.id}, version ${made.version}: ${url}`, 'Only you see it until you share it there.']);
            }
            const current = await api.call('GET', `teams/${path(team)}/artifacts/${path(arg)}`);
            const made = await api.call('POST', `teams/${path(team)}/artifacts/${path(arg)}/versions`, artifactForm({ kind: current.kind, note, baseVersion: count(flags, 'base-version'), ...(flags.title ? { title: flags.title } : {}) }, files));
            const url = artifactUrl(api.server, team, made.id);
            return done({ ...made, teamId: team, url }, [`Published version ${made.version} of artifact ${made.id}: ${url}`]);
        }
        case 'loop': {
            // An agent's part in a loop (platform docs/tech/loops.md): read, and keep drafts its member sends. Every step
            // and every send is the member's; the server refuses them to this token.
            if (sub === 'list') {
                const box = flags.box ?? 'waiting';
                if (!loopBoxes.some(value => value === box))
                    throw new CommandError(`--box is one of ${loopBoxes.join(', ')}.`);
                const ids = flags.team ? [flags.team] : await api.teamIds();
                const { values: lists, failed } = await acrossTeams(ids, async (teamId) => {
                    const page = await api.call('GET', `teams/${path(teamId)}/loops?${new URLSearchParams({ box })}`);
                    return { ...page, teamId, url: teamUrl(api.server, teamId, 'loops'), loops: page.loops.map(l => ({ ...l, teamId, url: loopUrl(api.server, teamId, l.id) })) };
                });
                return done({ teams: lists, ...(failed.length ? { failed } : {}) }, [
                    ...lists.flatMap((l) => [...(ids.length > 1 ? [`Team ${l.teamId}:`] : []), loopListText(l.loops, box), ...(l.loops.length ? [] : [l.url])]),
                    ...failed.map((f) => `Could not read team ${f.teamId}: ${f.error}`),
                ]);
            }
            if (sub !== 'read' && !(sub === 'draft' && ['list', 'request', 'reply'].includes(arg ?? '')))
                throw new CommandError('teamwork loop list | read | draft list | draft request | draft reply');
            if (sub === 'read' && !arg)
                throw new CommandError('Say which loop to read.');
            if (sub === 'draft' && arg === 'reply' && !words[3])
                throw new CommandError('Say which loop to reply to.');
            const team = await teamOf(api, flags);
            if (sub === 'read') {
                const loop = await api.call('GET', `teams/${path(team)}/loops/${path(arg)}`);
                const url = loopUrl(api.server, team, loop.id);
                return done({ ...loop, teamId: team, url }, [loopText(loop, url) + unreadableText(loop.unreadable)]);
            }
            if (sub === 'draft' && arg === 'list') {
                const { drafts } = await api.call('GET', `teams/${path(team)}/loop-drafts`);
                const linked = drafts.map((d) => ({ ...d, teamId: team, url: loopDraftUrl(api.server, team, d.id) }));
                const url = teamUrl(api.server, team, 'loops');
                return done({ teamId: team, drafts: linked, url }, linked.length === 0 ? ['No drafts.', url]
                    : linked.map((d) => `- draft ${d.id}: ${draftWhat(d)}  ${d.url}`));
            }
            const body = (await readText(flags, api.cwd)).trim();
            if (!body)
                throw new CommandError('--file is empty.');
            let input;
            if (arg === 'reply') {
                input = { loopId: words[3], body, refs: loopRefs(flags.refs) };
            }
            else {
                const kind = need(flags, 'kind');
                if (!LOOP_KINDS.includes(kind))
                    throw new CommandError(`--kind is one of ${LOOP_KINDS.join(', ')}.`);
                const everyone = flags.everyone === 'true';
                const handles = list(flags.to).map((h) => h.replace(/^@/, ''));
                if (everyone === handles.length > 0)
                    throw new CommandError('Name members with --to, or ask the whole team with --everyone; not both.');
                let to = [];
                if (!everyone) {
                    const { members } = await api.call('GET', `teams/${path(team)}`);
                    const byHandle = new Map(members.map((m) => [m.handle.toLowerCase(), m.userId]));
                    to = handles.map((h) => {
                        const id = byHandle.get(h.toLowerCase());
                        if (!id)
                            throw new CommandError(`No member @${h} in the team; the members: ${members.map((m) => `@${m.handle}`).join(', ')}`);
                        return id;
                    });
                }
                let subject;
                if (flags.subject) {
                    const refs = loopRefs(flags.subject);
                    if (refs.length !== 1)
                        throw new CommandError('--subject is one document:<id> or artifact:<id>; more links go in --refs.');
                    const [type, id] = refs[0].split(':');
                    subject = { type, id };
                }
                // With its offset, so a due time never takes this machine's zone for the member's.
                if (flags.due && (!ISO_WITH_OFFSET.test(flags.due) || Number.isNaN(Date.parse(flags.due))))
                    throw new CommandError('--due is a time in ISO 8601, e.g. 2026-12-20T18:00:00+08:00.');
                input = { kind, title: need(flags, 'title'), body, to, everyone, refs: loopRefs(flags.refs), dueAt: flags.due ? new Date(flags.due).toISOString() : null, ...(subject ? { subject } : {}) };
            }
            const drafts = `teams/${path(team)}/loop-drafts`;
            const draft = await (flags.draft ? api.call('PUT', `${drafts}/${path(flags.draft)}`, input) : api.call('POST', drafts, input));
            const url = loopDraftUrl(api.server, team, draft.id);
            return done({ ...draft, teamId: team, url, sent: false }, draftLines(draft, url));
        }
        default:
            throw new CommandError(`Unknown command: ${command}`);
    }
}
//# sourceMappingURL=team-commands.js.map