/**
 * `KnowledgeSync`: the read-only local copy of the team knowledge the member reads (docs/tech/knowledge.md in the
 * platform repository, "The sync manifest"), which agents search with their own file tools. It runs in the
 * configuration sync's flight (`ConfigSync`), so it shares its interval and never overlaps itself.
 *
 * The copy is `teamwork-knowledge/{team}/{space}/{folder…}/{title}.md` beside the cache, each file the document's text
 * under the front matter line `knowledge: {documentId}@{version}` (and `knowledge-review-by: {date}` when its space has
 * a review interval), and read-only. A document's attachments are beside
 * it in `{title}.files/{name}`, read-only too. `<cache>.knowledge.json` records which version of each document and
 * which digest of each attachment is on disk and where, so a sync fetches only new and changed ones, moves a renamed
 * one, and deletes what the member no longer reads. Signing out removes both (`TeamworkClient.clear`).
 */
import { lstatSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { renameSync } from 'node:fs';
import { chmod, link, lstat, mkdir, readdir, readFile, rename, rm, rmdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { z } from 'zod';
import { attachmentDigest, KnowledgeError, MAX_ATTACHMENT } from './client.js';
import { heldKnowledgeFiles, acknowledgeKnowledgeRecovery, currentKnowledgeRecovery, previousKnowledgeRecovery, ownedKnowledgeFile, recoverKnowledgeTree, beginKnowledgeTransfer, cancelKnowledgeTransfer, clearHeldKnowledge, holdKnowledge, hasHeldKnowledge, readableKnowledgeFile, KnowledgeWrites, localKnowledgeFile, pruneKnowledgeRoot, safeKnowledgePath, serializeKnowledge } from './knowledge-storage.js';
const fileSchema = z.object({ digest: z.string().min(1), path: z.string().refine(safeKnowledgePath) });
const spaceSchema = z.object({ teamId: z.string().min(1), id: z.string().min(1), name: z.string(), documents: z.number().int().nonnegative(), path: z.string().refine(v => !v || safeKnowledgePath(v)).default('') });
const stateSchema = z.object({ documents: z.record(z.string(), z.object({
        teamId: z.string().min(1), version: z.number().int().positive(), path: z.string().refine(safeKnowledgePath),
        // A state from before review dates holds none; a document given one is fetched again to put it in its header.
        reviewBy: z.string().default(''),
        // A state from before attachments holds none; they are fetched on the next sync.
        attachments: z.record(z.string(), fileSchema).default({}),
    })),
    // A state from before the member chose spaces syncs them all, and lists them after its next sync.
    spaces: z.array(spaceSchema).default([]),
    excluded: z.array(z.string()).default([]),
    lastSuccess: z.string().optional(),
    committedWrites: z.array(z.string()).optional(),
    ownership: z.record(z.string(), z.string()).optional(),
    // Only a validated login/host identity may claim the copy. Pre-identity indexes are re-authorized online.
    owner: z.string().min(1).optional(),
    quarantined: z.boolean().optional(),
});
/** The manifest without the spaces the member chose not to sync. */
export function withoutSpaces(manifest, excluded) {
    return { teams: manifest.teams.map(team => ({ ...team, spaces: team.spaces.filter(space => !excluded.has(space.id)) })) };
}
const FRONT_LINE = /^(---\r?\n)knowledge:[ \t]*([A-Za-z0-9_-]+)@(\d+)[ \t]*\r?\n(?:knowledge-review-by:[^\r\n]*\r?\n)?/;
/**
 * A document's text as the copy holds it: `knowledge: {documentId}@{version}` first in its front matter, then
 * `knowledge-review-by: {day}` when it has a review date (`reviewBy`, a time; its day in UTC). A text that opens with
 * front matter of its own gets the lines inside it; any other text gets a block of its own.
 */
export function withFrontMatter(documentId, version, text, reviewBy = '') {
    const lines = [`knowledge: ${documentId}@${version}`, ...(reviewBy ? [`knowledge-review-by: ${reviewBy.slice(0, 10)}`] : [])];
    const open = /^---(\r?\n)(?!---(?:\r?\n|$))/.exec(text);
    if (open && /\r?\n---(?:\r?\n|$)/.test(text.slice(open[0].length - open[1].length)))
        return `---${open[1]}${lines.join(open[1])}${open[1]}${text.slice(open[0].length)}`;
    return `---\n${lines.join('\n')}\n---\n${text}`;
}
/** The inverse of `withFrontMatter`: the text without its lines, and the document and version it named. */
export function stripFrontMatter(text) {
    const match = FRONT_LINE.exec(text);
    if (!match)
        return { text };
    let rest = match[1] + text.slice(match[0].length);
    const empty = /^---\r?\n---(?:\r?\n|$)/.exec(rest);
    if (empty)
        rest = rest.slice(empty[0].length);
    return { text: rest, documentId: match[2], version: Number(match[3]) };
}
const RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i;
/** At most this many UTF-8 bytes per name, leaving room for a ` ({id})` suffix and `.md` under the usual 255. */
const SEGMENT_BYTES = 160;
/**
 * A name as one path segment on any file system: no separators, control or reserved characters, no leading dot (a
 * hidden file is one grep and ripgrep skip), no trailing dot or space, no Windows device name, and bounded in length.
 */
export function segment(name) {
    let s = name.normalize('NFC').replace(/\s+/g, ' ').replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/g, '_').trim();
    s = s.replace(/^\./, '_').replace(/[. ]+$/, '');
    if (RESERVED.test(s))
        s = `_${s}`;
    let bytes = 0, out = '';
    for (const char of s) {
        bytes += Buffer.byteLength(char);
        if (bytes > SEGMENT_BYTES)
            break;
        out += char;
    }
    return out.trimEnd() || '_';
}
/**
 * An attachment's name as one path segment, split before its extension: `segment` on the part before it, so the
 * length bound never cuts the extension off, and the extension as it is (letters and digits only).
 */
export function attachmentSegment(name) {
    const extension = /\.[A-Za-z0-9]{1,16}$/.exec(name)?.[0] ?? '';
    return { stem: segment(name.slice(0, name.length - extension.length)), extension };
}
/**
 * Where each document of a manifest goes in the copy, and its attachments in `{title}.files/` beside it. Names that
 * come out the same after `segment`, compared without case as a case-insensitive file system would, are told apart by
 * the id of the later document, or the start of the later attachment's digest. An attachment larger than the server's
 * limit is left out, should a manifest ever list one.
 */
export function knowledgePaths(manifest) {
    const out = new Map(), spaces = new Map();
    const taken = new Set();
    // Two attachments of one document may hold the same bytes, so a suffix that is taken too is counted on.
    const claim = (parent, name, id, extension = '') => {
        for (let n = 0;; n++) {
            const candidate = `${name}${n === 0 ? '' : n === 1 ? ` (${id})` : ` (${id} ${n})`}${extension}`;
            const path = parent ? `${parent}/${candidate}` : candidate;
            if (!taken.has(path.toLowerCase())) {
                taken.add(path.toLowerCase());
                return path;
            }
        }
    };
    for (const team of manifest.teams) {
        const teamPath = claim('', segment(team.teamName), team.teamId);
        for (const space of team.spaces) {
            const spacePath = claim(teamPath, segment(space.name), space.id);
            spaces.set(space.id, spacePath);
            for (const document of space.documents) {
                if (out.has(document.id))
                    continue;
                // A folder never ends in .md or .files, so it cannot be mistaken for a document or its attachments beside it.
                const folders = document.folders.map(name => segment(name).replace(/\.(md|files)$/i, '$&_'));
                const parent = [spacePath, ...folders].join('/');
                const path = claim(parent, segment(document.title), document.id, '.md');
                // The document's path is unique without case, so its .files folder is too.
                const files = `${path.slice(0, -'.md'.length)}.files`;
                const attachments = {};
                for (const attachment of document.attachments) {
                    if (attachment.size > MAX_ATTACHMENT || attachments[attachment.name])
                        continue;
                    const { stem, extension } = attachmentSegment(attachment.name);
                    attachments[attachment.name] = { digest: attachment.digest, path: claim(files, stem, attachment.digest.slice(0, 8), extension) };
                }
                out.set(document.id, { teamId: team.teamId, version: document.version, reviewBy: document.reviewBy, path, attachments });
            }
        }
    }
    return { documents: out, spaces };
}
/** The document layout alone, for callers that do not need the space paths shown by the panel. */
export function knowledgeLayout(manifest) {
    return knowledgePaths(manifest).documents;
}
/**
 * What a sync does to bring the copy from `state` to `wanted`, given the files `present` on disk: keep what holds the
 * wanted version or digest where it should be, move what holds it elsewhere, and fetch the rest. A document's text
 * and its attachments are planned apart, so a renamed document's attachments move with it whether or not its text
 * changed. Whatever is not kept, moved or fetched is left for the sweep to delete.
 */
export function knowledgePlan(state, wanted, present) {
    const keep = [], move = [], fetch = [];
    const files = { keep: [], move: [], fetch: [] };
    for (const [id, entry] of wanted) {
        const had = state[id]?.teamId === entry.teamId ? state[id] : undefined;
        // A new review date rewrites the header, which is part of the file, so the text is fetched again.
        if (!had || had.version !== entry.version || had.reviewBy !== entry.reviewBy || !present.has(had.path))
            fetch.push([id, entry]);
        else if (had.path === entry.path)
            keep.push([id, entry]);
        else
            move.push({ id, from: had.path, to: entry });
        for (const [name, file] of Object.entries(entry.attachments)) {
            const item = { id, teamId: entry.teamId, name, file }, was = had?.attachments[name];
            if (!was || was.digest !== file.digest || !present.has(was.path))
                files.fetch.push(item);
            else if (was.path === file.path)
                files.keep.push(item);
            else
                files.move.push({ item, from: was.path });
        }
    }
    return { keep, move, fetch, files };
}
/** Every regular file under `root`, as `/`-separated paths, and every folder, deepest first. */
async function walk(root) {
    const files = new Set(), folders = [];
    const visit = async (at, prefix) => {
        let entries;
        try {
            entries = await readdir(at, { withFileTypes: true });
        }
        catch (error) {
            if (error.code === 'ENOENT')
                return;
            throw error;
        }
        for (const entry of entries) {
            const path = prefix ? `${prefix}/${entry.name}` : entry.name;
            if (entry.isDirectory()) {
                await visit(join(at, entry.name), path);
                folders.push(path);
            }
            else
                files.add(path);
        }
    };
    const rootInfo = await lstat(root).catch((error) => { if (error.code === 'ENOENT')
        return; throw error; });
    if (rootInfo && !rootInfo.isDirectory())
        throw new SyncFailure('the knowledge copy is not a local directory');
    if (rootInfo)
        await visit(root, '');
    return { files, folders: folders.sort((a, b) => b.split('/').length - a.split('/').length) };
}
/** A failure of the sync's own, worded for the log as it is. */
class SyncFailure extends Error {
}
/** A failure worded without what a transport error can carry: the server's status and code, or the file system's. */
function describe(error) {
    if (error instanceof KnowledgeError || error instanceof SyncFailure)
        return error.message;
    const { code, syscall } = error;
    if (typeof code === 'string' && syscall)
        return `${code} on ${syscall}`;
    if (error instanceof z.ZodError)
        return 'the server answered in an unexpected shape';
    return 'the server could not be reached';
}
function pathsOf(state) {
    return new Set(Object.values(state).flatMap(entry => [entry.path, ...Object.values(entry.attachments).map(file => file.path)]));
}
/** Old indexes have no file stamp. For the first quarantine, verify the recorded document header or attachment digest;
 * once a name has an older copy in quarantine, only a newly installed file's exact identity is sufficient. */
function knowledgeOwnership(root, state, stamps) {
    const legacy = new Map();
    for (const [id, entry] of Object.entries(state)) {
        legacy.set(entry.path, { id, version: entry.version });
        for (const file of Object.values(entry.attachments))
            legacy.set(file.path, { digest: file.digest });
    }
    return async (path, repeated) => {
        if (stamps[path])
            return ownedKnowledgeFile(root, path, stamps[path]);
        const meta = legacy.get(path), at = readableKnowledgeFile(root, path);
        if (repeated || !meta || !at)
            return false;
        const data = await readFile(at);
        if ('digest' in meta)
            return attachmentDigest(data) === meta.digest;
        const header = stripFrontMatter(data.toString('utf8'));
        return header.documentId === meta.id && header.version === meta.version;
    };
}
async function readKnowledgeIndex(path) {
    try {
        if (!(await lstat(path)).isFile())
            return 'invalid';
        return stateSchema.parse(JSON.parse(await readFile(path, 'utf8')));
    }
    catch (error) {
        if (error.code === 'ENOENT')
            return 'absent';
        if (error instanceof SyntaxError || error instanceof z.ZodError)
            return 'invalid';
        throw error;
    }
}
/** Remove only recorded leaves and their now-empty parents. A directory never becomes an owned file. */
async function sweepKnowledge(root, owned, kept = new Set()) {
    const present = await walk(root), folders = new Set();
    for (const path of owned)
        if (!kept.has(path)) {
            if (present.files.has(path))
                await rm(join(root, ...path.split('/')), { force: true });
            const parts = path.split('/');
            while (parts.pop() && parts.length)
                folders.add(parts.join('/'));
        }
    for (const folder of present.folders)
        if (folders.has(folder))
            await rmdir(join(root, ...folder.split('/'))).catch(() => { });
}
const CONCURRENCY = 6;
export class KnowledgeSync {
    client;
    state = {};
    spaces = [];
    excluded = new Set();
    lastSuccess;
    lastError;
    /** The revision only indicates that another operation may have changed the on-disk index. */
    owner;
    revision = -1;
    flight;
    repeat = false;
    held = false;
    ownership = {};
    downloading;
    flightStillGranted;
    enqueue(run) {
        return serializeKnowledge(this.client.knowledgeStatePath, run);
    }
    allowed(team) {
        return this.client.authenticated() && (!this.client.localAccess || !!this.client.current()?.teams.some(t => t.teamId === team));
    }
    constructor(client) {
        this.client = client;
    }
    /** The copy's folder, which the agent is told about. */
    get root() { return this.client.knowledgePath; }
    /** Reads what the last run left on disk, for the account restored with it. */
    async restore() {
        await this.enqueue(async () => { const stored = await this.readState(true); await this.writes().finish(true, stored.committedWrites); this.load(stored); await previousKnowledgeRecovery(this.root); this.held = stored.quarantined === true || (!stored.owner && await hasHeldKnowledge(this.client.knowledgeStatePath)); });
        this.revision = this.client.sessionRevision();
        await this.restrictAccess();
    }
    load(stored) {
        this.owner = stored.owner;
        this.held = stored.quarantined === true;
        this.ownership = stored.ownership ?? {};
        this.state = stored.documents;
        this.spaces = stored.spaces;
        this.excluded = new Set(stored.excluded);
        this.lastSuccess = stored.lastSuccess;
        this.lastError = undefined;
    }
    /** Local-access installations authorize the identity, not the incidental lifetime of a credential. */
    ours() {
        return this.client.localAccess ? !!this.owner && this.owner === this.client.knowledgeOwner()
            : this.revision === this.client.sessionRevision();
    }
    writes() { return new KnowledgeWrites(this.root, this.client.knowledgeStatePath); }
    current() { return !this.held && this.ours() ? this.state : {}; }
    /** Stop in-flight downloads before waiting for earlier writes. Revocation never needs the platform. */
    restrictAccess() {
        if (!this.client.localAccess || this.client.teamVerificationPending())
            return Promise.resolve();
        if (!this.flightStillGranted?.())
            this.downloading?.abort();
        return this.enqueue(() => this.reconcileKnowledgeAccess());
    }
    async reconcileKnowledgeAccess() {
        if (!this.client.localAccess || this.client.teamVerificationPending())
            return;
        const revision = this.client.sessionRevision();
        if (this.revision !== revision) {
            this.load(await this.readState());
            this.revision = revision;
        }
        const snapshot = this.client.current();
        // Until ownership is verified, another account's team IDs (including an empty list) cannot revoke these files.
        if (!snapshot || !this.ours() || this.held) {
            const newlyHeld = !this.held;
            this.held = true;
            if (newlyHeld && pathsOf(this.state).size)
                await this.writeState(this.state);
            await holdKnowledge(this.root, this.client.knowledgeStatePath, pathsOf(this.state), knowledgeOwnership(this.root, this.state, this.ownership));
            return;
        }
        const enabled = new Set(snapshot.teams.map(t => t.teamId));
        if (snapshot) {
            const kept = Object.fromEntries(Object.entries(this.state).filter(([, doc]) => enabled.has(doc.teamId)));
            const spaces = this.spaces.filter(space => enabled.has(space.teamId));
            if (Object.keys(kept).length !== Object.keys(this.state).length || spaces.length !== this.spaces.length) {
                const isOwned = knowledgeOwnership(this.root, this.state, this.ownership), removed = new Set(), retained = pathsOf(kept);
                for (const path of pathsOf(this.state))
                    if (!retained.has(path) && await isOwned(path, false))
                        removed.add(path);
                await sweepKnowledge(this.root, removed);
                this.spaces = spaces;
                await this.writeState(kept);
                this.state = kept;
            }
        }
    }
    acknowledgeRecovery(id) {
        return this.enqueue(async () => {
            await acknowledgeKnowledgeRecovery(this.root, id);
            await previousKnowledgeRecovery(this.root);
        });
    }
    /** How the copy stands for the signed-in account. */
    status() {
        const recovery = currentKnowledgeRecovery(this.root);
        if (this.held || !this.client.authenticated() || !this.ours() || (this.client.localAccess && !this.client.current()))
            return { documents: 0, spaces: [], ...(recovery ? { recovery } : {}) };
        return {
            documents: this.count(), lastSuccess: this.lastSuccess, lastError: this.lastError, ...(recovery ? { recovery } : {}),
            spaces: this.spaces.filter(s => this.allowed(s.teamId)).map(({ path, ...space }) => ({ ...space, synced: !this.excluded.has(space.id),
                ...(path ? { path: join(this.root, ...path.split('/')) } : {}) })),
        };
    }
    /**
     * The documents of team `teamId` in the copy whose title or text holds every word of `query`, ignoring case: those
     * matching in the title first, then by how often the words occur. Reads the copy itself, so it finds only what is
     * synced here.
     */
    async search(teamId, query, limit = 20) {
        const words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean).slice(0, 8);
        if (!words.length || !this.allowed(teamId))
            return [];
        // The first match is found in the text itself, since lower-casing can change a text's length ('İ' is two).
        const first = new RegExp(words.map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'iu');
        const scored = [];
        for (const [documentId, entry] of Object.entries(this.current())) {
            if (!this.allowed(teamId) || !this.ours())
                return [];
            if (entry.teamId !== teamId)
                continue;
            const segments = entry.path.split('/');
            // A name that collided carries ` ({documentId})` or ` ({documentId} n)` (knowledgeLayout), which is not its title.
            const file = segments.at(-1).replace(/\.md$/, ''), suffix = ` (${documentId}`;
            const title = file.includes(suffix) && /\)$/.test(file) ? file.slice(0, file.lastIndexOf(suffix)) : file;
            let text;
            try {
                const path = await localKnowledgeFile(this.root, entry.path);
                if (!path)
                    continue;
                const held = stripFrontMatter(await readFile(path, 'utf8'));
                if (held.documentId !== documentId)
                    continue;
                text = held.text;
            }
            catch {
                continue;
            }
            const lowerTitle = title.toLocaleLowerCase(), lowerText = text.toLocaleLowerCase();
            if (!words.every(word => lowerTitle.includes(word) || lowerText.includes(word)))
                continue;
            const count = words.reduce((n, word) => n + lowerText.split(word).length - 1, 0);
            const at = first.exec(text)?.index;
            const from = at === undefined ? 0 : Math.max(0, at - 60);
            const snippet = text.slice(from, from + 160).replace(/\s+/g, ' ').trim();
            scored.push({ title: words.every(word => lowerTitle.includes(word)), count, hit: {
                    documentId, version: entry.version, title, place: segments.slice(1, -1),
                    snippet: `${from > 0 ? '…' : ''}${snippet}${from + 160 < text.length ? '…' : ''}`,
                } });
        }
        if (!this.allowed(teamId) || !this.ours())
            return [];
        return scored.sort((a, b) => Number(b.title) - Number(a.title) || b.count - a.count || a.hit.title.localeCompare(b.hit.title))
            .slice(0, limit).map(item => item.hit);
    }
    /**
     * Chooses whether the copy holds space `spaceId`; the next sync fetches or deletes its documents. A space the
     * member has not chosen, a new one included, is synced.
     */
    async chooseSpace(spaceId, synced) {
        return this.enqueue(async () => {
            if (!this.client.authenticated())
                throw new Error('Sign in to Teamwork first');
            if (this.held)
                throw new Error('Knowledge awaits verification');
            if (!this.ours()) {
                this.load(await this.readState());
                this.revision = this.client.sessionRevision();
            }
            if (!this.spaces.some(s => s.id === spaceId && this.allowed(s.teamId)))
                throw new Error('Unknown knowledge space');
            if (synced)
                this.excluded.delete(spaceId);
            else
                this.excluded.add(spaceId);
            await this.writeState(this.state);
        });
    }
    summary;
    /** How many documents the copy holds for the signed-in account. */
    count() { return this.teams().reduce((total, team) => total + team.documents, 0); }
    /** The synced document `id`: its team, version and path in the copy. */
    find(id) { const entry = this.current()[id]; return entry && this.allowed(entry.teamId) ? entry : undefined; }
    /** Document `id` as the copy holds it, when it is team `teamId`'s: the version and its text, without the copy's own lines. */
    async read(teamId, id) {
        const entry = this.find(id);
        if (!entry || entry.teamId !== teamId)
            return undefined;
        try {
            const path = await localKnowledgeFile(this.root, entry.path);
            if (!path)
                return;
            const held = stripFrontMatter(await readFile(path, 'utf8'));
            return this.find(id) === entry && held.documentId === id && held.version ? { version: held.version, text: held.text } : undefined;
        }
        catch {
            return undefined;
        }
    }
    /** Where the copy holds attachment `name` of document `id`, and its digest. */
    attachment(id, name, teamId) {
        const entry = this.find(id);
        const held = entry && (!teamId || entry.teamId === teamId) ? entry.attachments : undefined;
        const file = held && Object.hasOwn(held, name) ? held[name] : undefined;
        const path = file && readableKnowledgeFile(this.root, file.path);
        return path && file ? { path, digest: file.digest } : undefined;
    }
    /**
     * Each team the copy holds a document of: its id, its folder (absolute; the first segment of its documents' paths)
     * and how many documents it holds, in the order of the account's teams, then of the knowledge manifest.
     */
    teams() {
        if (this.held || !this.ours() || !this.client.authenticated())
            return [];
        if (this.summary?.state !== this.state) {
            const byTeam = new Map();
            for (const entry of Object.values(this.state)) {
                const row = byTeam.get(entry.teamId);
                if (row)
                    row.documents++;
                else
                    byTeam.set(entry.teamId, { teamId: entry.teamId, folder: join(this.root, entry.path.split('/')[0]), documents: 1 });
            }
            this.summary = { state: this.state, rows: [...byTeam.values()] };
        }
        const order = new Map(this.client.current()?.teams.map((t, i) => [t.teamId, i]));
        return this.summary.rows.filter(row => this.allowed(row.teamId)).sort((a, b) => (order.get(a.teamId) ?? Infinity) - (order.get(b.teamId) ?? Infinity));
    }
    /** Resolve a guide only when handing its directory to a session; never traverse individual documents here. */
    guideFolder(teamId) {
        const folder = this.teams().find(row => row.teamId === teamId)?.folder;
        if (!folder)
            return;
        try {
            if (lstatSync(this.root).isDirectory() && lstatSync(folder).isDirectory())
                return folder;
        }
        catch { /* removed after sync */ }
    }
    async readState(recover = false) {
        const stored = await readKnowledgeIndex(this.client.knowledgeStatePath);
        if (typeof stored !== 'string')
            return stored;
        if (recover)
            await recoverKnowledgeTree(this.root, this.client.knowledgeStatePath, stored === 'invalid');
        return { documents: {}, spaces: [], excluded: [] };
    }
    async writeState(documents) {
        const path = this.client.knowledgeStatePath, temporary = `${path}.${randomBytes(8).toString('hex')}.tmp`;
        const stamps = this.ownership;
        const ownership = Object.fromEntries([...pathsOf(documents)].filter(path => stamps[path]).map(path => [path, stamps[path]]));
        const stored = { documents, owner: this.owner, quarantined: this.held || undefined, ownership, spaces: this.spaces, excluded: [...this.excluded], lastSuccess: this.lastSuccess };
        await mkdir(dirname(path), { recursive: true, mode: 0o700 });
        try {
            await writeFile(temporary, JSON.stringify(stored), { mode: 0o600 });
            await rename(temporary, path);
            this.ownership = ownership;
        }
        finally {
            await rm(temporary, { force: true });
        }
    }
    /** One incremental flight at a time; a save during a run asks for one more delta pass after it. */
    sync(signal) {
        if (this.flight) {
            this.repeat = true;
            return this.flight;
        }
        this.flight = (async () => {
            do {
                this.repeat = false;
                await this.enqueue(async () => {
                    const downloading = this.downloading = new AbortController();
                    const release = beginKnowledgeTransfer(this.client.knowledgeStatePath, downloading);
                    try {
                        await this.run(signal ? AbortSignal.any([downloading.signal, signal]) : downloading.signal);
                    }
                    finally {
                        release();
                        this.downloading = undefined;
                        this.flightStillGranted = undefined;
                    }
                });
            } while (this.repeat);
        })().finally(() => { this.flight = undefined; });
        return this.flight;
    }
    /** Brings the copy in step with the server; a failed item keeps its previous version. */
    async run(signal) {
        if (!this.client.authenticated())
            return;
        const revision = this.client.sessionRevision();
        const local = !!this.client.localAccess, owner = local ? this.client.knowledgeOwner() : undefined;
        // No operation is granted while verifying; an existing flight can wait for the same verified identity.
        const changed = () => local ? !this.client.teamVerificationPending() && this.client.knowledgeOwner() !== owner : this.client.sessionRevision() !== revision;
        const scope = () => this.client.localAccess ? JSON.stringify(this.client.current()?.teams.map(t => t.teamId).sort()) : '';
        const initialScope = scope();
        const assertGrant = () => {
            signal?.throwIfAborted();
            if (changed() || !this.client.authenticated() || this.client.teamVerificationPending() || scope() !== initialScope)
                throw new SyncFailure('the knowledge access changed during the sync');
        };
        this.flightStillGranted = () => !changed() && scope() === initialScope && this.client.authenticated();
        const verified = async () => {
            if (this.client.teamVerificationPending() && !await this.client.awaitTeamVerification(signal))
                throw new SyncFailure('the account changed during the sync');
            assertGrant();
        };
        let committed = false;
        if (this.revision !== revision || (local && owner !== this.owner)) {
            if (this.client.localAccess)
                await this.reconcileKnowledgeAccess();
            else {
                this.load(await this.readState());
                this.revision = revision;
            }
        }
        try {
            if (local && (!owner || !this.client.current()))
                return;
            await this.writes().finish(true, (await this.readState()).committedWrites);
            const raw = this.client.localAccess && !this.client.current()?.teams.length ? { teams: [] } : await this.client.knowledgeManifest(signal);
            await verified();
            const manifest = { teams: raw.teams.filter(t => this.allowed(t.teamId)) };
            if (changed())
                throw new SyncFailure('the account changed during the sync');
            const paths = knowledgePaths(manifest);
            const spaces = manifest.teams.flatMap(team => team.spaces.map(space => ({ teamId: team.teamId, id: space.id, name: space.name, documents: space.documents.length, path: paths.spaces.get(space.id) })));
            const sameOwner = !local || this.owner === owner;
            // A still-bound account with a quarantined copy can avoid downloading unchanged bytes. This is only
            // evaluated after receiving its current manifest: knowledgePlan checks document IDs/versions and attachment digests.
            const archived = this.held && sameOwner ? await heldKnowledgeFiles(this.client.knowledgeStatePath, this.ownership) : new Map();
            const priorState = !sameOwner ? {} : this.held ? Object.fromEntries(Object.entries(this.state).filter(([, entry]) => archived.has(entry.path))) : this.state;
            const excluded = sameOwner ? this.excluded : new Set();
            const wanted = knowledgeLayout(withoutSpaces(manifest, excluded));
            const before = await walk(this.root);
            const owned = this.held ? new Set() : pathsOf(priorState);
            // Never replace an untracked file (or traverse a file/symlink in a parent segment).
            const occupied = new Set([...before.files].map(path => path.toLowerCase()));
            const untracked = new Set([...before.files].filter(path => !owned.has(path)).map(path => path.toLowerCase()));
            for (const path of pathsOf(Object.fromEntries(wanted))) {
                const parts = path.toLowerCase().split('/');
                if (untracked.has(path.toLowerCase()))
                    throw new SyncFailure('a local file already occupies a knowledge path');
                while (parts.pop() && parts.length)
                    if (occupied.has(parts.join('/')))
                        throw new SyncFailure('a local file blocks a knowledge folder');
            }
            const plan = knowledgePlan(priorState, wanted, this.held ? new Set(archived.keys()) : before.files);
            // Documents first, then each one's attachments as they land; a document whose text is not on disk keeps none.
            const next = Object.fromEntries(plan.keep.map(([id, entry]) => [id, { ...entry, attachments: {} }]));
            const landed = new Map();
            const land = (item, file) => {
                const files = landed.get(item.id) ?? {};
                files[item.name] = file;
                landed.set(item.id, files);
            };
            for (const item of plan.files.keep)
                land(item, item.file);
            await mkdir(this.root, { recursive: true, mode: 0o700 });
            // Moves go through a name of their own first, so two files can swap paths.
            const staged = new Map();
            if (this.held) {
                for (const [id, entry] of plan.keep)
                    plan.move.push({ id, from: entry.path, to: entry });
                for (const item of plan.files.keep)
                    plan.files.move.push({ from: item.file.path, item });
            }
            for (const { from, ...move } of [...plan.move.map(({ id, from, to }) => ({ from, to: to.path, done: () => { next[id] = { ...to, attachments: {} }; } })),
                ...plan.files.move.map(({ item, from }) => ({ from, to: item.file.path, done: () => land(item, item.file) }))]) {
                const temporary = await this.writes().stage(move.to);
                await link(archived.get(from) ?? join(this.root, ...from.split('/')), temporary);
                staged.set(move.to, temporary);
                move.done();
            }
            const wantedPaths = new Set([...wanted.values()].flatMap(entry => [entry.path, ...Object.values(entry.attachments).map(file => file.path)]));
            let failed = 0;
            const queue = [...plan.fetch.map(([id, entry]) => ({ kind: 'document', id, entry })), ...plan.files.fetch.map(item => ({ kind: 'attachment', item }))];
            const total = queue.length;
            const worker = async () => {
                for (let job = queue.shift(); job; job = queue.shift()) {
                    if (changed())
                        return;
                    let temporary;
                    try {
                        signal?.throwIfAborted();
                        await verified();
                        temporary = await this.writes().stage(job.kind === 'document' ? job.entry.path : job.item.file.path);
                        if (job.kind === 'document') {
                            const { id, entry } = job;
                            const document = await this.client.readKnowledge(entry.teamId, id, entry.version, signal);
                            if (changed())
                                return;
                            signal?.throwIfAborted();
                            await writeFile(temporary, withFrontMatter(id, document.version, document.text, entry.reviewBy), { mode: 0o600 });
                            await chmod(temporary, 0o444);
                            staged.set(entry.path, temporary);
                            next[id] = { ...entry, version: document.version, attachments: {} };
                        }
                        else {
                            const { item } = job;
                            const bytes = await this.client.readKnowledgeAttachment(item.teamId, item.id, item.name, item.file.digest, signal);
                            if (changed())
                                return;
                            signal?.throwIfAborted();
                            await writeFile(temporary, bytes, { mode: 0o600 });
                            await chmod(temporary, 0o444);
                            staged.set(item.file.path, temporary);
                            land(item, item.file);
                        }
                    }
                    catch {
                        failed++;
                        if (temporary)
                            await rm(temporary, { force: true });
                        // What it had stays where it was, unless something else now goes there.
                        if (job.kind === 'document') {
                            const had = priorState[job.id];
                            if (!this.held && had?.teamId === job.entry.teamId && before.files.has(had.path) && (had.path === job.entry.path || !wantedPaths.has(had.path)))
                                next[job.id] = { ...had, attachments: {} };
                        }
                        else {
                            const had = priorState[job.item.id];
                            const was = had?.teamId === job.item.teamId ? had.attachments[job.item.name] : undefined;
                            if (!this.held && was && before.files.has(was.path) && (was.path === job.item.file.path || !wantedPaths.has(was.path)))
                                land(job.item, was);
                        }
                    }
                }
            };
            const workers = await Promise.allSettled(Array.from({ length: CONCURRENCY }, worker));
            for (const result of workers)
                if (result.status === 'rejected')
                    throw result.reason;
            if (changed())
                throw new SyncFailure('the account changed during the sync');
            // The state lists documents in the manifest's order, not in the order their fetches happened to finish, so what
            // reads it in order (teams()) is the same however the concurrent fetches raced.
            const state = {};
            for (const id of [...wanted.keys(), ...Object.keys(next)])
                if (next[id] && !state[id])
                    state[id] = { ...next[id], attachments: landed.get(id) ?? {} };
            // Nothing in the public copy has moved yet: downloads, renamed inputs and the previous index remain usable
            // while a managed credential is being reverified. Prepare backups for crash recovery, including deletions.
            const writes = this.writes(), keep = pathsOf(state), actualOwner = knowledgeOwnership(this.root, priorState, this.ownership);
            const changes = [];
            for (const [path, data] of staged)
                if (keep.has(path))
                    changes.push(await writes.prepare(path, data, owned.has(path) && await actualOwner(path, false)));
            for (const path of owned)
                if (!keep.has(path) && await actualOwner(path, false))
                    changes.push(await writes.prepare(path, undefined, true));
            const stamps = { ...this.ownership };
            for (const change of changes)
                if (change.proof)
                    stamps[change.path] = change.proof;
            const ownership = Object.fromEntries([...keep].filter(path => stamps[path]).map(path => [path, stamps[path]]));
            const lastSuccess = failed ? (sameOwner ? this.lastSuccess : undefined) : new Date().toISOString(), index = this.client.knowledgeStatePath;
            const record = { documents: state, owner, spaces, ownership, lastSuccess, excluded: [...excluded], committedWrites: await writes.records() };
            const temporary = index + '.' + randomBytes(8).toString('hex') + '.tmp';
            try {
                await mkdir(dirname(index), { recursive: true, mode: 0o700 });
                await writeFile(temporary, JSON.stringify(record), { flag: 'wx', mode: 0o600 });
                await verified();
                // No async boundary between the final grant check, visible file operations and the index commit.
                assertGrant();
                for (const c of changes)
                    c.apply();
                renameSync(temporary, index);
                committed = true;
                this.owner = owner;
                this.revision = this.client.sessionRevision();
                this.excluded = excluded;
                this.state = state;
                this.spaces = spaces;
                this.lastSuccess = lastSuccess;
                this.ownership = ownership;
                this.held = false;
            }
            finally {
                await rm(temporary, { force: true });
            }
            await writes.finish(false);
            // At this point the index no longer names these paths. Only prune empty parents, never newly arrived files.
            const folders = new Set();
            for (const path of owned)
                if (!keep.has(path)) {
                    const parts = path.split('/');
                    while (parts.pop() && parts.length)
                        folders.add(parts.join('/'));
                }
            for (const folder of [...folders].sort((a, b) => b.split('/').length - a.split('/').length))
                await rmdir(join(this.root, folder)).catch(() => { });
            if (!failed)
                await clearHeldKnowledge(this.client.knowledgeStatePath);
            if (failed)
                throw new SyncFailure(`${failed} of ${total} changed documents and attachments could not be fetched; they are tried again on the next sync`);
            this.lastError = undefined;
        }
        catch (error) {
            const message = `Teamwork knowledge sync failed: ${describe(error)}`;
            if (!changed())
                this.lastError = message;
            throw new Error(message);
        }
        finally {
            // An interrupted account only rolls back this flight’s uncommitted file identities.
            if (!committed) {
                await this.writes().finish(true, (await this.readState()).committedWrites);
                if (this.client.localAccess && !this.client.teamVerificationPending() && (changed() || scope() !== initialScope))
                    await this.reconcileKnowledgeAccess();
            }
        }
    }
}
/** Sign-out and endpoint changes never own the complete knowledge directory. */
export async function clearKnowledgeCopy(root, statePath) {
    cancelKnowledgeTransfer(statePath);
    await serializeKnowledge(statePath, async () => {
        const stored = await readKnowledgeIndex(statePath);
        if (typeof stored === 'string') {
            await recoverKnowledgeTree(root, statePath, stored === 'invalid');
        }
        else {
            const isOwned = knowledgeOwnership(root, stored.documents, stored.ownership ?? {}), owned = new Set();
            for (const path of pathsOf(stored.documents))
                if (await isOwned(path, false))
                    owned.add(path);
            await sweepKnowledge(root, owned);
        }
        await new KnowledgeWrites(root, statePath).finish(true);
        await pruneKnowledgeRoot(root);
        await clearHeldKnowledge(statePath);
        // A nonempty tree after a successful clear holds only personal leftovers. Its empty ownership index is
        // the durable distinction from losing an index while managed files might still be exposed.
        const leftover = typeof stored !== 'string' && await walk(root);
        if (leftover && (leftover.files.size || leftover.folders.length)) {
            const tmp = statePath + '.' + randomBytes(8).toString('hex') + '.tmp';
            try {
                await writeFile(tmp, JSON.stringify({ documents: {}, spaces: [], excluded: [] }), { flag: 'wx', mode: 0o600 });
                await rename(tmp, statePath);
            }
            finally {
                await rm(tmp, { force: true });
            }
        }
        else
            await rm(statePath, { force: true });
    });
}
//# sourceMappingURL=knowledge-sync.js.map