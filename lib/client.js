import { accountImage } from './team-icon.js';
import { createHash, randomBytes } from 'node:crypto';
import { hostname } from 'node:os';
import { renameSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile, rm } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { workspaceLocation } from './team-workspaces.js';
import { z } from 'zod';
import { say } from './messages.js';
import { archiveDirectory, recordDownload } from './package-archives.js';
const common = { builtin: z.literal('team-assistant').optional(), id: z.string().min(1), name: z.string(), version: z.number().int().positive(), updatedAt: z.string().optional() };
const route = { provider: z.string().min(1), model: z.string().min(1), contextWindow: z.number().int().positive().max(10000000).optional(), maxTokens: z.number().int().positive().max(10000000).optional() };
/**
 * A plugin's, skill's or MCP server's icon as the platform reads it from its source (platform ADR 0104): an image data
 * URL, drawn as an image; anything else is dropped.
 */
export const itemIcon = /^data:image\/(?:svg\+xml|png|jpeg|webp|x-icon);base64,[A-Za-z0-9+/]+={0,2}$/;
const icon = z.string().regex(itemIcon).optional().catch(undefined);
const pluginDataSchema = z.object({ packageId: z.string().regex(/^[A-Za-z0-9_-]{1,32}$/).optional(), sha256: z.string().regex(/^[a-f0-9]{64}$/).optional(), package: z.string().regex(/^(?:@[a-z0-9-]+\/)?[a-z0-9][a-z0-9._-]*$/), version: z.string().regex(/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/), providesTools: z.array(z.string().min(1)).optional(), description: z.string().default(''), icon });
// `teamIcon` is not in `GET /api/configs`: sync reads it from `GET /api/teams` (platform ADR 0086) and keeps it here,
// so the cached snapshot draws each team as the web console does. Absent or null is the background its id picks.
const teamSchema = z.object({ teamId: z.string().min(1), teamName: z.string(), teamIcon: z.string().nullable().optional(), role: z.enum(['admin', 'member']), configs: z.array(z.discriminatedUnion('kind', [
        // `offline`: a hosted model its service took out of service; it stays in the team and comes back with it.
        // `modelId`: what DSH calls the model and the gateway takes as `model`, unique in its team (platform ADR 0080).
        z.object({ ...common, kind: z.literal('model'), modelId: z.string().min(1), data: z.object({ ...route, vision: z.boolean().optional(), reasoningEfforts: z.array(z.enum(['minimal', 'low', 'medium', 'high', 'xhigh', 'max'])).optional(), offline: z.boolean().optional() }) }),
        // A preset names no model, as DSH's own agent presets do (platform ADR 0079): the session chooses its model.
        z.object({ ...common, kind: z.literal('preset'), data: z.object({
                avatar: z.string().optional(), description: z.string().optional(), instructions: z.string().optional(), outputDescription: z.string().optional(),
                requiredTools: z.array(z.string().min(1)).optional(), optionalTools: z.array(z.string().min(1)).optional(),
                systemPrompt: z.string().default(''),
                // A preset may start its sessions in DSH's read-only sandbox; a mode this plugin does not know is dropped.
                sandbox: z.enum(['read-only']).optional().catch(undefined),
            }) }),
        z.object({ ...common, kind: z.literal('plugin'), data: pluginDataSchema }),
        // A skill published from an uploaded archive (platform docs/tech/team-catalogue.md); src/team-skills.ts installs it.
        z.object({ ...common, kind: z.literal('skill'), data: z.object({
                archiveId: z.string().regex(/^[A-Za-z0-9_-]{1,32}$/), sha256: z.string().regex(/^[a-f0-9]{64}$/),
                name: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(64), description: z.string().min(1), files: z.array(z.string()).default([]), icon,
            }) }),
        // A remote MCP server as a template (platform ADR 0100): its headers name credentials; src/team-mcp.ts registers it.
        z.object({ ...common, kind: z.literal('mcp'), data: z.object({
                serverName: z.string().regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/).max(64), transport: z.literal('streamable-http'), url: z.string().url(),
                headers: z.record(z.string(), z.string()).default({}),
                credentials: z.array(z.object({ ref: z.string().regex(/^[A-Za-z_][A-Za-z0-9_]{0,63}$/), label: z.string(), help: z.string().optional() })).default([]),
                description: z.string().default(''), icon,
            }) }),
    ])) });
/**
 * What this sign-in runs on, for the account's devices page (platform `POST /api/auth/plugin/token`, `device`): the
 * computer's name, as the server keeps it (control characters dropped, trimmed, at most 64 characters), or nothing
 * when it has none. A server from before the field ignores it.
 */
export function deviceName(computer) {
    const name = [...computer.replace(/\p{Cc}/gu, '').trim()].slice(0, 64).join('').trim();
    return name || undefined;
}
/** `GET /api/teams`, as far as sync reads it: each team's id and icon. */
const connectorSchema = z.object({ id: z.string().regex(/^[A-Za-z0-9_-]{1,32}$/), name: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,31}$/), owner: z.enum(['team', 'me']), url: z.string().url(), connectedAt: z.string() });
const connectorsSchema = z.object({ teams: z.record(z.string(), z.array(connectorSchema)) });
const teamIconsSchema = z.array(z.object({ id: z.string(), icon: z.string().nullable().optional() }));
/** `GET /api/configs`: every team the member is in, each with its configuration (platform ADR 0013). */
export const snapshotSchema = z.object({ teams: z.array(teamSchema) });
/** Every team's configuration in one list. Ids are the server's primary keys, so they are unique across teams. */
export const allConfigs = (snapshot) => (snapshot?.teams ?? []).flatMap(team => team.configs);
export const findConfig = (snapshot, id) => allConfigs(snapshot).find(c => c.id === id);
/** The team a configuration belongs to. */
/** A team's model by the id DSH selects it by. */
export const teamModel = (snapshot, teamId, modelId) => snapshot?.teams.find(team => team.teamId === teamId)?.configs.find((c) => c.kind === 'model' && c.modelId === modelId);
export const teamOf = (snapshot, configId) => snapshot?.teams.find(team => team.configs.some(c => c.id === configId));
/**
 * A server address as the plugin stores and calls it: https anywhere, plain http only on
 * this machine, no query or fragment, no trailing slash. Throws a message for the member.
 */
export function serverAddress(input) {
    let url;
    try {
        url = new URL(input.trim());
    }
    catch {
        throw new Error(say('server.invalid'));
    }
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback))
        throw new Error(say('server.https'));
    if (url.search || url.hash || url.username || url.password)
        throw new Error(say('server.extra'));
    return `${url.origin}${url.pathname.replace(/\/+$/, '')}`;
}
/** An artifact the server refused: its status, code (`artifact_stale`, `artifact_too_large`, …) and what it said was wrong. */
export class ArtifactError extends Error {
    status;
    code;
    detail;
    constructor(status, code, detail) {
        super(`Artifact refused (${status}${code ? ` ${code}` : ''})${detail ? `: ${detail}` : ''}`);
        this.status = status;
        this.code = code;
        this.detail = detail;
    }
}
/** A knowledge request the server refused: its status and code (`knowledge_stale`, `knowledge_not_found`, …). */
export class KnowledgeError extends Error {
    status;
    code;
    detail;
    constructor(status, code, detail) {
        super(`Knowledge request refused (${status}${code ? ` ${code}` : ''})${detail ? `: ${detail}` : ''}`);
        this.status = status;
        this.code = code;
        this.detail = detail;
    }
}
/** `GET /api/knowledge` (platform docs/tech/knowledge.md, "The sync manifest"): every document the member reads, per team and space. */
export const knowledgeManifestSchema = z.object({ teams: z.array(z.object({ teamId: z.string().min(1), teamName: z.string(), spaces: z.array(z.object({
            id: z.string().min(1), name: z.string(),
            documents: z.array(z.object({ id: z.string().regex(/^[A-Za-z0-9_-]{1,32}$/), folders: z.array(z.string()), title: z.string(), version: z.number().int().positive(),
                // When it is due for review (ADR 0088 in the platform repository), or empty; a server before review dates sends none.
                reviewBy: z.string().default(''),
                attachments: z.array(z.object({ name: z.string().min(1), size: z.number().int().nonnegative(), digest: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/) })) })),
        })) })) });
/** The server's limit on one knowledge attachment, which the copy and the tool hold too. */
export const MAX_ATTACHMENT = 20 << 20;
/** An attachment's digest as the manifest names it: the first 24 bytes of its SHA-256, base64url. */
export const attachmentDigest = (bytes) => createHash('sha256').update(bytes).digest().subarray(0, 24).toString('base64url');
const pointsSchema = z.string().regex(/^\d+(?:\.\d{1,9})?$/);
const budgetSchema = z.object({
    remaining: pointsSchema.nullable(),
    state: z.enum(['known', 'unlimited', 'unconfirmed']), resetAt: z.string().nullable(),
    tokenLimited: z.boolean(), exhausted: z.boolean(),
});
/** A member as the platform names one; a name the member never set is null, and so is a picture they have none of. */
const personSchema = z.object({ id: z.string(), name: z.string().nullable().default(null), handle: z.string().nullable().default(null), image: z.string().nullable().default(null) })
    .transform(({ id, name, handle, image }) => ({ id, name, handle, image }));
/** A document the server found: by a search, or for mentioning the member. */
const foundSchema = z.object({ id: z.string(), title: z.string(), spaceId: z.string(), version: z.number().int(), heading: z.string().default(''), snippet: z.string().default(''), updatedAt: z.string().default('') });
/** The headers an acting request carries. A header holds printable ASCII only, so a name outside it is left to the relay's. */
export function actingHeaders(acting) {
    if (!acting)
        return {};
    const printable = (value) => value && /^[\x20-\x7e]+$/.test(value) ? value.trim().slice(0, 128) : '';
    const headers = { 'Teamwork-Actor': acting.actor ?? 'agent' };
    const session = printable(acting.sessionId), computer = printable(acting.computer?.slice(0, 64));
    if (session && acting.actor !== 'person')
        headers['Teamwork-Session'] = session;
    if (computer)
        headers['Teamwork-Computer'] = computer;
    return headers;
}
export class TeamworkClient {
    cachePath;
    request;
    localAccess;
    token;
    verifier;
    snapshot;
    epoch = 0;
    operations = Promise.resolve();
    enqueue(operation) {
        const next = this.operations.then(operation, operation);
        this.operations = next.catch(() => { });
        return next;
    }
    server;
    constructor(endpoint, cachePath, request = fetch, localAccess) {
        this.cachePath = cachePath;
        this.request = request;
        this.localAccess = localAccess;
        this.server = serverAddress(endpoint);
        if (localAccess) {
            const transport = this.request;
            this.request = (input, init) => {
                const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
                const prefix = `${this.endpoint}/api/teams/`;
                if (url.href.startsWith(prefix)) {
                    const id = decodeURIComponent(url.href.slice(prefix.length).split(/[/?#]/)[0]);
                    const raw = this.rawCurrent();
                    if (!raw || !this.current()?.teams.some(t => t.teamId === id))
                        throw Error(say('summary.team'));
                    const signal = localAccess.signal(raw, id);
                    const inputSignal = init?.signal ?? (typeof Request !== 'undefined' && input instanceof Request ? input.signal : undefined);
                    const lifetime = inputSignal ? AbortSignal.any([signal, inputSignal]) : signal;
                    const response = transport(input, { ...init, signal: lifetime });
                    if (!this.provided)
                        return response;
                    const verify = async () => {
                        if (!await this.awaitTeamVerification(lifetime) || lifetime.aborted || !this.current()?.teams.some(t => t.teamId === id))
                            throw Error(say('summary.team'));
                    };
                    return response.then(async (received) => {
                        try {
                            await verify();
                        }
                        catch (error) {
                            await received.body?.cancel().catch(() => { });
                            throw error;
                        }
                        if (!received.body)
                            return received;
                        const reader = received.body.getReader();
                        const body = new ReadableStream({
                            async pull(controller) {
                                try {
                                    const chunk = await reader.read();
                                    await verify();
                                    if (chunk.done)
                                        controller.close();
                                    else
                                        controller.enqueue(chunk.value);
                                }
                                catch (error) {
                                    controller.error(error);
                                    await reader.cancel().catch(() => { });
                                }
                            }, cancel: reason => reader.cancel(reason),
                        }, { highWaterMark: 0 });
                        return new Response(body, { status: received.status, statusText: received.statusText, headers: received.headers });
                    });
                }
                return transport(input, init);
            };
        }
    }
    identity;
    credentialKey() { return createHash('sha256').update(this.token ?? '').digest('hex'); }
    /** The DSH Teamwork server this client signs in to and syncs from. */
    get endpoint() { return this.server; }
    /**
     * Points the client at another server. A token and a team belong to one server, so
     * this signs out and drops the cached configuration, as `logout` does.
     */
    setEndpoint(endpoint) {
        const next = serverAddress(endpoint);
        if (next === this.server)
            return Promise.resolve();
        const out = this.logout(); // revokes the token at the server that issued it
        this.server = next;
        return out;
    }
    /**
     * Where the sign-in is kept across restarts (platform ADR 0060): the token and the server it belongs to, beside the
     * cache and readable by this user alone. The server can revoke it, and it lapses after 30 days unused.
     */
    get tokenPath() { return this.cachePath.replace(/\.json$/, '') + '.token.json'; }
    async saveToken(token) {
        await mkdir(dirname(this.tokenPath), { recursive: true, mode: 0o700 });
        const temporary = `${this.tokenPath}.${randomBytes(8).toString('hex')}.tmp`;
        try {
            await writeFile(temporary, JSON.stringify({ server: this.server, token }), { mode: 0o600 });
            await rename(temporary, this.tokenPath);
        }
        finally {
            await rm(temporary, { force: true });
        }
    }
    forgetToken() { return rm(this.tokenPath, { force: true }); }
    /** Best effort: a token the server is not told about still lapses after 30 days unused. */
    async revoke(server, token) {
        try {
            await this.request(`${server}/api/auth/plugin/token`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(5000), redirect: 'error' });
        }
        catch { /* offline: the grant lapses on its own */ }
    }
    /** The sign-in page's address; with `redirectUri`, the page sends the code there instead of showing it. */
    beginLogin(redirectUri) {
        this.epoch++;
        this.verifier = randomBytes(32).toString('base64url');
        const challenge = createHash('sha256').update(this.verifier).digest('base64url');
        return `${this.endpoint}/plugin?${new URLSearchParams({ challenge, ...(redirectUri ? { redirect_uri: redirectUri } : {}) })}`;
    }
    /** Takes the code alone, or a whole `teamwork dsh authorize <code>` line (or an older page's `/teamwork authorize <code>`), as pasted. */
    completeLogin(pasted) {
        const code = pasted.trim().replace(/^\/?teamwork\s+(?:dsh\s+)?authorize\s+/i, '');
        const verifier = this.verifier, epoch = this.epoch;
        return this.enqueue(async () => {
            if (!verifier || epoch !== this.epoch)
                throw new Error('Begin login first');
            const device = deviceName(hostname());
            const result = z.object({ token: z.string().min(1) }).parse(await this.api('auth/plugin/token', 'POST', { code, verifier, ...(device ? { device } : {}) }));
            if (epoch !== this.epoch) {
                await this.revoke(this.server, result.token);
                throw new Error('Login cancelled');
            }
            await this.clear();
            this.epoch++;
            this.verifier = undefined;
            this.token = result.token;
            await this.saveToken(result.token);
        });
    }
    async api(path, method = 'GET', body, token = this.token) {
        const generation = this.supervisorGeneration;
        const response = await this.request(`${this.endpoint}/api/${path}`, {
            method, headers: { 'Content-Type': 'application/json', Origin: new URL(this.endpoint).origin, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
            body: body === undefined ? undefined : JSON.stringify(body), signal: path === 'configs' && this.provided ? AbortSignal.any([this.computerLifetime.signal, AbortSignal.timeout(15000)]) : AbortSignal.timeout(15000),
        });
        if (!response.ok) {
            if (path === 'configs' && [401, 403].includes(response.status) && token === this.token && generation === this.supervisorGeneration && generation === this.appliedGeneration) {
                this.token = undefined;
                await this.clear();
                await this.forgetToken();
            }
            throw new Error(`Teamwork request failed (${response.status})`);
        }
        return response.json();
    }
    async downloadPackage(teamId, id, digest) {
        if (!this.token || !/^[A-Za-z0-9_-]{1,32}$/.test(id) || !/^[a-f0-9]{64}$/.test(digest))
            throw new Error('Invalid package');
        const epoch = this.epoch;
        const response = await this.request(`${this.endpoint}/api/teams/${encodeURIComponent(teamId)}/packages/${id}/download`, { headers: { Authorization: `Bearer ${this.token}` }, signal: AbortSignal.timeout(30000), redirect: 'error' });
        if (!response.ok)
            throw new Error(`Package download failed (${response.status})`);
        const reader = response.body?.getReader();
        if (!reader)
            throw new Error('Missing package body');
        const chunks = [];
        let size = 0;
        try {
            for (;;) {
                const part = await reader.read();
                if (part.done)
                    break;
                size += part.value.length;
                if (size > 10 * 1024 * 1024)
                    throw new Error('Package exceeds 10 MiB');
                chunks.push(part.value);
            }
        }
        finally {
            await reader.cancel();
        }
        const bytes = Buffer.concat(chunks);
        if (createHash('sha256').update(bytes).digest('hex') !== digest)
            throw new Error('Package digest mismatch');
        if (epoch !== this.epoch)
            throw new Error('Account changed during download');
        const directory = archiveDirectory(this.cachePath);
        await mkdir(directory, { recursive: true, mode: 0o700 });
        const path = join(directory, `${digest}.tgz`), temporary = `${path}.${randomBytes(8).toString('hex')}.tmp`;
        try {
            await writeFile(temporary, bytes, { mode: 0o600 });
            await rename(temporary, path);
        }
        finally {
            await rm(temporary, { force: true });
        }
        // Signing out removes only what this profile downloaded (src/package-archives.ts); a failed record keeps the file.
        await recordDownload(this.cachePath, `${digest}.tgz`).catch(() => { });
        return path;
    }
    /** A team skill's archive, held to its published digest (src/team-skills.ts unpacks it). */
    async downloadSkill(teamId, archiveId, digest) {
        if (!this.token || !/^[A-Za-z0-9_-]{1,32}$/.test(archiveId) || !/^[a-f0-9]{64}$/.test(digest))
            throw new Error('Invalid skill');
        const response = await this.request(`${this.endpoint}/api/teams/${encodeURIComponent(teamId)}/skill-archives/${archiveId}/download`, { headers: { Authorization: `Bearer ${this.token}` }, signal: AbortSignal.timeout(30000), redirect: 'error' });
        if (!response.ok)
            throw new Error(`Skill download failed (${response.status})`);
        const bytes = Buffer.from(await response.arrayBuffer());
        if (bytes.length > 5 * 1024 * 1024 || createHash('sha256').update(bytes).digest('hex') !== digest)
            throw new Error('Skill digest mismatch');
        return bytes;
    }
    /**
     * Uploads a packed skill (src/skill-archive.ts) as the member's archive, unpublished until a configuration names it;
     * the server reads it again and answers with what it found, held here to the digest packed.
     */
    async uploadSkill(teamId, bytes, signal) {
        if (!this.token)
            throw new Error('Sign in first');
        const sha256 = createHash('sha256').update(bytes).digest('hex');
        const response = await this.request(`${this.endpoint}/api/teams/${encodeURIComponent(teamId)}/skill-archives`, { method: 'POST', headers: { Authorization: `Bearer ${this.token}`, Origin: new URL(this.endpoint).origin, 'Content-Type': 'application/gzip' }, body: new Uint8Array(bytes), signal, redirect: 'error' });
        if (!response.ok)
            throw new Error(`Skill upload failed (${response.status}): ${failure(await response.json().catch(() => ({})))}`);
        const uploaded = z.object({ id: z.string().min(1), name: z.string(), description: z.string(), sha256: z.string() }).parse(await response.json());
        if (uploaded.sha256 !== sha256)
            throw new Error('Uploaded skill digest mismatch');
        return uploaded;
    }
    /**
     * Publishes an artifact (docs/tech/artifacts.md in the platform repository): a new one, or a version on top of
     * `baseVersion`. `files` are paths within the artifact and their bytes; the server holds every rule and limit, and says which broke.
     */
    async publishArtifact(teamId, input, files, signal) {
        if (!this.token)
            throw new Error('Sign in to Teamwork first');
        const epoch = this.epoch, form = new FormData();
        const { artifactId, sessionId, computer, ...meta } = input;
        form.append('meta', JSON.stringify(meta));
        for (const file of files)
            form.append(file.path, new Blob([new Uint8Array(file.bytes)]), file.path.split('/').pop());
        const path = artifactId ? `artifacts/${encodeURIComponent(artifactId)}/versions` : 'artifacts';
        const response = await this.request(`${this.endpoint}/api/teams/${encodeURIComponent(teamId)}/${path}`, { method: 'POST', headers: { Authorization: `Bearer ${this.token}`, Origin: new URL(this.endpoint).origin, ...actingHeaders({ sessionId, computer }) }, body: form, signal, redirect: 'error' });
        const body = await response.json().catch(() => ({}));
        if (!response.ok)
            throw new ArtifactError(response.status, String(body.error ?? ''), (body.issues ?? []).map(i => i.message).join('; '));
        const artifact = z.object({ id: z.string().min(1), teamId: z.string(), version: z.number().int().positive(), title: z.string(), kind: z.enum(['html', 'svg']) }).parse(body);
        if (epoch !== this.epoch)
            throw new Error('Account changed during upload');
        return artifact;
    }
    /**
     * Whether the signed-in server searches the web for its members (the hosted service does, on its own key; a
     * self-hosted server has no such route): true, false, or undefined when the server could not be asked.
     */
    async webSearchOffered(signal) {
        if (!this.token)
            return false;
        try {
            const response = await this.request(`${this.endpoint}/api/web/search`, { headers: { Authorization: `Bearer ${this.token}` }, signal: signal ?? AbortSignal.timeout(10000), redirect: 'error' });
            if (response.status === 404 || response.status === 401 || response.status === 403)
                return false;
            if (!response.ok)
                return undefined;
            return (await response.json()).available === true;
        }
        catch {
            return undefined;
        }
    }
    /**
     * The team connectors this member connected, by team (premium docs/tech/connectors.md): each with the address the
     * server proxies it at, and when it was last connected. An empty record where the server has no connectors (a
     * self-hosted one answers 404) or the sign-in is refused; undefined when the server could not be asked.
     */
    async connectors(signal) {
        if (!this.token)
            return {};
        try {
            const response = await this.request(`${this.endpoint}/api/connectors`, { headers: { Authorization: `Bearer ${this.token}` }, signal: signal ?? AbortSignal.timeout(10000), redirect: 'error' });
            if (response.status === 404 || response.status === 401 || response.status === 403)
                return {};
            if (!response.ok)
                return undefined;
            return connectorsSchema.parse(await response.json()).teams;
        }
        catch {
            return undefined;
        }
    }
    /** One web search through the signed-in server; only the query and the count leave this computer. */
    async webSearch(query, count, signal) {
        if (!this.token)
            throw new Error('Teamwork search needs a Teamwork sign-in: sign in in the Teamwork panel, or choose another search provider in DSH settings.');
        const response = await this.request(`${this.endpoint}/api/web/search`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.token}`, Origin: new URL(this.endpoint).origin }, body: JSON.stringify({ query, ...(count ? { count: Math.min(count, 20) } : {}) }), signal: signal ?? AbortSignal.timeout(30000), redirect: 'error' });
        const body = await response.json().catch(() => ({}));
        if (!response.ok)
            throw new Error(response.status === 429 ? 'Today’s Teamwork search allowance is used up; it renews at 00:00 UTC. Choose another search provider in DSH settings to keep searching.'
                : response.status === 401 ? 'The Teamwork sign-in has lapsed: sign in again in the Teamwork panel, then search again.'
                    : `Teamwork search failed (${response.status}${body.error ? ` ${body.error}` : ''}); try again shortly.`);
        return z.object({ sources: z.array(z.object({ url: z.string(), title: z.string().optional(), snippet: z.string().optional(), summary: z.string().optional(), publishedAt: z.string().optional() })) }).parse(body).sources;
    }
    /** The knowledge copy beside the cache (src/knowledge-sync.ts), as `teamwork-packages` is beside it. */
    get knowledgePath() { return join(dirname(this.cachePath), 'teamwork-knowledge'); }
    /** Which version of each document the copy holds, and where. */
    get knowledgeStatePath() { return this.cachePath.replace(/\.json$/, '') + '.knowledge.json'; }
    async knowledgeRequest(path, init, signal, acting) {
        if (!this.token)
            throw new Error('Sign in to Teamwork first');
        const response = await this.request(`${this.endpoint}/api/${path}`, { ...init, headers: { Authorization: `Bearer ${this.token}`, Origin: new URL(this.endpoint).origin, ...(typeof init.body === 'string' ? { 'Content-Type': 'application/json' } : {}), ...actingHeaders(acting) }, signal: signal ?? AbortSignal.timeout(15000), redirect: 'error' });
        const body = await response.json().catch(() => ({}));
        if (!response.ok)
            throw new KnowledgeError(response.status, String(body.error ?? ''), (body.issues ?? []).map(i => i.message).join('; '));
        return body;
    }
    /** What the member reads of every team's knowledge; a server without knowledge (404) holds none. */
    async knowledgeManifest(signal) {
        const epoch = this.epoch;
        if (this.teamVerificationPending())
            throw Error('Computer credential verification pending');
        let manifest;
        try {
            manifest = knowledgeManifestSchema.parse(await this.knowledgeRequest('knowledge', {}, signal));
        }
        catch (error) {
            if (!(error instanceof KnowledgeError && error.status === 404))
                throw error;
            manifest = { teams: [] };
        }
        if (!await this.awaitTeamVerification(signal) || epoch !== this.epoch)
            throw Error('Knowledge identity changed');
        return this.localAccess ? { teams: manifest.teams.filter(t => this.current()?.teams.some(team => team.teamId === t.teamId)) } : manifest;
    }
    /** One document's text at `version`, or at its current version when none is named. */
    async readKnowledge(teamId, documentId, version, signal) {
        const query = version ? `?version=${version}` : '';
        return z.object({ id: z.string(), title: z.string(), version: z.number().int().positive(), text: z.string(), reviewBy: z.string().default('') })
            .parse(await this.knowledgeRequest(`teams/${encodeURIComponent(teamId)}/knowledge/documents/${encodeURIComponent(documentId)}${query}`, {}, signal));
    }
    attachmentPath(teamId, documentId) { return `teams/${encodeURIComponent(teamId)}/knowledge/documents/${encodeURIComponent(documentId)}/attachments`; }
    /** An attachment as the platform serves it to the member, its headers and all, for the panel (`KnowledgeFiles`). */
    knowledgeAttachment(teamId, documentId, name, init) {
        if (!this.token)
            throw new Error('Sign in to Teamwork first');
        return this.request(`${this.endpoint}/api/${this.attachmentPath(teamId, documentId)}/${encodeURIComponent(name)}`, { headers: { ...init.headers, Authorization: `Bearer ${this.token}` }, signal: init.signal, redirect: 'error' });
    }
    /** One attachment's bytes, held to the manifest's `digest` and to the size limit, so a cut-off body never lands in the copy. */
    async readKnowledgeAttachment(teamId, documentId, name, digest, signal) {
        if (!this.token)
            throw new Error('Sign in to Teamwork first');
        const epoch = this.epoch;
        const response = await this.request(`${this.endpoint}/api/${this.attachmentPath(teamId, documentId)}/${encodeURIComponent(name)}`, { headers: { Authorization: `Bearer ${this.token}` }, signal: signal ?? AbortSignal.timeout(60000), redirect: 'error' });
        if (!response.ok) {
            const body = await response.json().catch(() => ({}));
            throw new KnowledgeError(response.status, String(body.error ?? ''), '');
        }
        const reader = response.body?.getReader();
        if (!reader)
            throw new KnowledgeError(response.status, '', 'no body');
        const chunks = [];
        let size = 0;
        try {
            for (;;) {
                const part = await reader.read();
                if (part.done)
                    break;
                size += part.value.length;
                if (size > MAX_ATTACHMENT)
                    throw new KnowledgeError(response.status, '', 'attachment exceeds 20 MiB');
                chunks.push(part.value);
            }
        }
        finally {
            await reader.cancel();
        }
        const bytes = Buffer.concat(chunks);
        if (attachmentDigest(bytes) !== digest)
            throw new KnowledgeError(response.status, '', 'attachment digest mismatch');
        if (epoch !== this.epoch)
            throw new Error('Account changed during download');
        return bytes;
    }
    /**
     * Uploads `bytes` as the attachment `name` of a document the member reads. The same name with the same bytes is
     * the same attachment (200); other bytes are `knowledge_name_taken`, since a name keeps its bytes for the document's life.
     */
    async attachKnowledge(teamId, documentId, name, bytes, signal, acting) {
        const epoch = this.epoch, form = new FormData();
        form.append('file', new Blob([new Uint8Array(bytes)]), name);
        const attached = z.object({ name: z.string(), contentType: z.string(), size: z.number().int() })
            .parse(await this.knowledgeRequest(this.attachmentPath(teamId, documentId), { method: 'POST', body: form }, signal, acting));
        if (epoch !== this.epoch)
            throw new Error('Account changed during upload');
        return attached;
    }
    /**
     * Proposes `text` as a document's next version on `baseVersion`, as the session's agent. In a space that takes an
     * editor's agent's changes, and for a member who edits it, the server saves it at once (platform ADR 0081).
     */
    async proposeKnowledge(teamId, documentId, input, signal) {
        const epoch = this.epoch;
        const { computer, sessionId, ...body } = input;
        const proposal = z.object({ id: z.string().min(1), documentId: z.string(), documentTitle: z.string(), baseVersion: z.number().int(), state: z.string(), version: z.number().int() })
            .parse(await this.knowledgeRequest(`teams/${encodeURIComponent(teamId)}/knowledge/documents/${encodeURIComponent(documentId)}/proposals`, { method: 'POST', body: JSON.stringify(body) }, signal, { computer, sessionId }));
        if (epoch !== this.epoch)
            throw new Error('Account changed during the proposal');
        return proposal;
    }
    /** The server's search of team `teamId`'s documents the member reads, synced here or not (at most 30, query ≤100 characters). */
    async searchKnowledgeOnline(teamId, query, signal) {
        const epoch = this.epoch;
        const found = z.object({ results: z.array(foundSchema) })
            .parse(await this.knowledgeRequest(`teams/${encodeURIComponent(teamId)}/knowledge/search?${new URLSearchParams({ q: query })}`, {}, signal)).results;
        if (epoch !== this.epoch)
            throw new Error(say('auth.changed'));
        return found;
    }
    /**
     * What waits for the member in team `teamId`'s knowledge: documents mentioning them, their own proposals pending or
     * decided in the last 14 days, and other members' changes; each at most 10, newest first.
     */
    async teamInbox(teamId, signal, now = Date.now()) {
        const epoch = this.epoch, team = `teams/${encodeURIComponent(teamId)}/knowledge`;
        // A server without knowledge (404) has nothing waiting, as knowledgeManifest reads it.
        const none = (error) => { if (error instanceof KnowledgeError && error.status === 404 && !error.code)
            return []; throw error; };
        const [me, mentions, proposals, changes] = await Promise.all([
            this.knowledgeRequest('profile', {}, signal).then(body => z.object({ id: z.string().min(1) }).parse(body).id),
            this.knowledgeRequest(`${team}/mentions`, {}, signal).then(body => z.object({ documents: z.array(foundSchema) }).parse(body).documents).catch((none)),
            this.knowledgeRequest(`${team}/proposals`, {}, signal).then(body => z.object({ proposals: z.array(z.object({
                    id: z.string(), documentId: z.string(), documentTitle: z.string(), author: personSchema, source: z.string().default(''), note: z.string().default(''),
                    state: z.enum(['pending', 'accepted', 'declined', 'withdrawn']), stale: z.boolean().default(false), reason: z.string().default(''),
                    createdAt: z.string(), decidedAt: z.string().nullable().default(null),
                })) }).parse(body).proposals).catch((none)),
            this.knowledgeRequest(`${team}/changes`, {}, signal).then(body => z.object({ changes: z.array(z.object({
                    documentId: z.string(), title: z.string(), number: z.number().int(), author: personSchema, source: z.string().default(''), note: z.string().default(''), createdAt: z.string(),
                })) }).parse(body).changes).catch((none)),
        ]);
        if (epoch !== this.epoch)
            throw new Error(say('auth.changed'));
        const recent = now - 14 * 86400_000;
        const direct = (p) => p.state === 'accepted' && p.decidedAt !== null && Date.parse(p.decidedAt) - Date.parse(p.createdAt) < 5000;
        return {
            mentions: mentions.slice(0, 10).map(m => ({ documentId: m.id, title: m.title, version: m.version, heading: m.heading, snippet: m.snippet, updatedAt: m.updatedAt })),
            // The list holds others' proposals only to spaces the member edits: the pending ones are theirs to decide.
            toReview: proposals.filter(p => p.author.id !== me && p.state === 'pending').slice(0, 10)
                .map(p => ({ id: p.id, documentId: p.documentId, title: p.documentTitle, author: this.person(p.author), source: p.source, note: p.note, stale: p.stale, createdAt: p.createdAt })),
            // An editor's agent's direct save is a proposal its author accepted as it was made (platform ADR 0081): a change, not a decision.
            proposals: proposals.filter(p => p.author.id === me && (p.state === 'pending' || (p.decidedAt !== null && Date.parse(p.decidedAt) >= recent && !direct(p)))).slice(0, 10)
                .map(p => ({ id: p.id, documentId: p.documentId, title: p.documentTitle, state: p.state, stale: p.stale, reason: p.reason, createdAt: p.createdAt, decidedAt: p.decidedAt })),
            changes: changes.filter(c => c.author.id !== me).slice(0, 10)
                .map(c => ({ documentId: c.documentId, title: c.title, version: c.number, author: this.person(c.author), source: c.source, note: c.note, createdAt: c.createdAt })),
        };
    }
    /** One page of team `teamId`'s artifacts: the member's own, those shared with them, or an administrator's all. */
    async listArtifacts(teamId, list, before, signal) {
        const epoch = this.epoch;
        const page = z.object({
            artifacts: z.array(z.object({ id: z.string(), title: z.string(), kind: z.string(), sharing: z.string(), owner: personSchema, currentVersion: z.number().int(), updatedAt: z.string(), updatedBy: personSchema.optional(), via: z.enum(['you', 'team']).nullable().default(null) })),
            next: z.string().nullable().default(null),
            counts: z.object({ mine: z.number().int(), shared: z.number().int(), all: z.number().int().nullable().default(null) }),
        }).parse(await this.knowledgeRequest(`teams/${encodeURIComponent(teamId)}/artifacts?${new URLSearchParams({ list, ...(before ? { before } : {}) })}`, {}, signal));
        if (epoch !== this.epoch)
            throw new Error(say('auth.changed'));
        return { ...page, artifacts: page.artifacts.map(a => ({ ...a, owner: this.person(a.owner), updatedBy: a.updatedBy ? this.person(a.updatedBy) : undefined })) };
    }
    /** A person with their picture as an address the panel can load from anywhere (`accountImage`). */
    person(p) { return { ...p, image: accountImage(p.image, this.endpoint) }; }
    /**
     * Proposes a new document in a space the member reads, in folders that exist there by name (platform ADR 0092). In a
     * space that takes an editor's agent's changes directly, and for a member who edits it, the server makes it at once.
     */
    async proposeNewKnowledge(teamId, input, signal) {
        const epoch = this.epoch;
        const { computer, sessionId, ...body } = input;
        const proposal = z.object({ id: z.string().min(1), documentId: z.string(), documentTitle: z.string(), state: z.string(), version: z.number().int() })
            .parse(await this.knowledgeRequest(`teams/${encodeURIComponent(teamId)}/knowledge/proposals`, { method: 'POST', body: JSON.stringify(body) }, signal, { computer, sessionId }));
        if (epoch !== this.epoch)
            throw new Error('Account changed during the proposal');
        return proposal;
    }
    /**
     * A request the panel makes as the member themself (src/team-api.ts says which may pass): the platform's status and
     * JSON, whatever the status, so the panel can tell a refusal's code. It throws only when the platform was not reached.
     * A FormData body goes as multipart (an artifact's files, from `/teamwork artifact`); any other as JSON.
     */
    async teamApi(method, path, query, body, acting, signal) {
        if (!this.token)
            throw new Error('Sign in to Teamwork first');
        const epoch = this.epoch, form = body instanceof FormData;
        const response = await this.request(`${this.endpoint}/api/${path}${query ? `?${query}` : ''}`, { method, headers: { Authorization: `Bearer ${this.token}`, Origin: new URL(this.endpoint).origin, ...(body === undefined || form ? {} : { 'Content-Type': 'application/json' }), ...actingHeaders(acting) },
            body: body === undefined ? undefined : form ? body : JSON.stringify(body), signal: signal ?? AbortSignal.timeout(15000), redirect: 'error' });
        const text = await response.text();
        if (epoch !== this.epoch)
            throw new Error(say('auth.changed'));
        let parsed = {};
        try {
            if (text)
                parsed = JSON.parse(text);
        }
        catch {
            parsed = {};
        }
        return { status: response.status, body: parsed };
    }
    /** A version's view address, minted for this member (`ArtifactViews` serves it here). */
    async artifactView(teamId, artifactId, version, acting, signal) {
        const body = await this.knowledgeRequest(`teams/${encodeURIComponent(teamId)}/artifacts/${encodeURIComponent(artifactId)}/versions/${version}/view`, { method: 'POST' }, signal, acting).catch(error => {
            if (error instanceof KnowledgeError)
                throw new ArtifactError(error.status, error.code, error.detail);
            throw error;
        });
        return z.object({ url: z.string().url(), expiresAt: z.string() }).parse(body);
    }
    /** A file of a view address; the address is the capability, so no token goes with it. */
    artifactFile(url, init) {
        return this.request(url, { headers: init.headers, signal: init.signal, redirect: 'error' });
    }
    /** The files of an artifact's version, fetched through a view address minted for this member, as the console's frame fetches them. */
    async readArtifact(teamId, artifactId, version, signal) {
        if (!this.token)
            throw new Error('Sign in to Teamwork first');
        const epoch = this.epoch;
        const response = await this.request(`${this.endpoint}/api/teams/${encodeURIComponent(teamId)}/artifacts/${encodeURIComponent(artifactId)}/versions/${version}/view`, { method: 'POST', headers: { Authorization: `Bearer ${this.token}`, Origin: new URL(this.endpoint).origin }, signal, redirect: 'error' });
        const body = await response.json().catch(() => ({}));
        if (!response.ok)
            throw new ArtifactError(response.status, String(body.error ?? ''), '');
        const view = z.object({ url: z.string().url(), files: z.array(z.object({ path: z.string(), size: z.number() })) }).parse(body);
        const files = [];
        for (const file of view.files) {
            const got = await this.request(view.url + file.path.split('/').map(encodeURIComponent).join('/'), { signal, redirect: 'error' });
            if (!got.ok)
                throw new Error(`Could not read ${file.path} (${got.status})`);
            files.push({ path: file.path, bytes: new Uint8Array(await got.arrayBuffer()) });
        }
        if (epoch !== this.epoch)
            throw new Error('Account changed during download');
        return files;
    }
    async publishPlugin(teamId, bytes, sha256, input, signal) {
        if (!this.token || createHash('sha256').update(bytes).digest('hex') !== sha256)
            throw new Error('Prepared archive changed');
        const epoch = this.epoch;
        const response = await this.request(`${this.endpoint}/api/teams/${encodeURIComponent(teamId)}/packages`, { method: 'POST', headers: { Authorization: `Bearer ${this.token}`, Origin: new URL(this.endpoint).origin, 'Content-Type': 'application/octet-stream' }, body: new Uint8Array(bytes), signal, redirect: 'error' });
        if (!response.ok)
            throw new Error(`Upload failed (${response.status}): ${String((await response.json().catch(() => ({}))).error ?? '')}`);
        const uploaded = z.object({ id: z.string().min(1), package: z.string(), version: z.string(), sha256: z.string() }).parse(await response.json());
        if (epoch !== this.epoch)
            throw new Error('Account changed during upload');
        if (uploaded.sha256 !== sha256)
            throw new Error('Uploaded archive digest mismatch');
        const { name, description, configId, baseVersion } = input;
        const config = {
            kind: 'plugin',
            name,
            memberAsset: true,
            data: { package: uploaded.package, version: uploaded.version, packageId: uploaded.id, sha256, description },
        };
        try {
            return await this.assistantChange(teamId, configId ? 'updateConfig' : 'createConfig', configId ? { ...config, id: configId, version: baseVersion } : config, signal);
        }
        catch (error) {
            if (epoch !== this.epoch)
                throw error;
            // A lost acknowledgement can follow a committed config write. Only the exact
            // immutable package id and digest prove that this publication actually landed.
            try {
                const current = await this.catalog(teamId);
                const landed = current.configs.find(item => item.kind === 'plugin' && (!configId || item.id === configId) && item.data.packageId === uploaded.id && item.data.sha256 === sha256);
                if (landed)
                    return landed;
            }
            catch { /* Keep the original publication failure when reconciliation cannot read it. */ }
            throw error;
        }
    }
    async assistantChange(teamId, action, input, signal) {
        if (!this.token)
            throw new Error('Sign in first');
        const epoch = this.epoch;
        const id = typeof input.id === 'string' ? encodeURIComponent(input.id) : '';
        const { id: _id, ...payload } = input;
        const routes = {
            createConfig: { path: 'configs', method: 'POST', body: payload },
            updateConfig: { path: `configs/${id}`, method: 'PATCH', body: payload },
            deleteConfig: { path: `configs/${id}`, method: 'DELETE', body: undefined },
            setBudget: { path: 'budgets', method: 'PUT', body: payload },
            removeMember: { path: `members/${id}`, method: 'DELETE', body: undefined },
            restore: { path: `history/${id}/restore`, method: 'POST', body: payload },
        };
        const route = routes[action];
        if (!route)
            throw new Error('Unsupported operation');
        const response = await this.request(`${this.endpoint}/api/teams/${encodeURIComponent(teamId)}/${route.path}`, { method: route.method, headers: { Authorization: `Bearer ${this.token}`, Origin: new URL(this.endpoint).origin, 'Content-Type': 'application/json' }, body: JSON.stringify(route.body), signal, redirect: 'error' });
        if (!response.ok)
            throw new Error(`Teamwork operation failed (${response.status}): ${failure(await response.json().catch(() => ({})))}`);
        const result = response.status === 204 ? null : await response.json();
        if (epoch !== this.epoch)
            throw new Error('Account changed during operation');
        return result;
    }
    async exportUsage(teamId, filters, signal) {
        if (!this.token)
            throw Error('Sign in first');
        const epoch = this.epoch;
        const response = await this.request(`${this.endpoint}/api/teams/${encodeURIComponent(teamId)}/usage/export?${new URLSearchParams(filters)}`, { headers: { Authorization: `Bearer ${this.token}` }, signal, redirect: 'error' });
        if (!response.ok)
            throw Error(`Usage export failed (${response.status})`);
        const bytes = Buffer.from(await response.arrayBuffer());
        if (bytes.length > 10 * 1024 * 1024)
            throw Error('Export exceeds local size limit');
        if (epoch !== this.epoch)
            throw Error('Account changed');
        const directory = join(dirname(this.cachePath), 'teamwork-exports');
        await mkdir(directory, { recursive: true, mode: 0o700 });
        const path = join(directory, `usage-${randomBytes(8).toString('hex')}.csv`);
        await writeFile(path, bytes, { mode: 0o600 });
        return path;
    }
    /**
     * Everything a team shares, for the panel to browse beyond what syncs here: its presets and plugins with their
     * recommendations, which computer this is and what each of the member's computers has (the server's ADR 0098), and
     * its members' names. Read with the plugin's own sign-in.
     */
    async catalog(teamId) {
        if (!this.token)
            throw new Error('Sign in first');
        const epoch = this.epoch, token = this.token;
        const get = async (path) => {
            const response = await this.request(`${this.endpoint}/api/teams/${encodeURIComponent(teamId)}${path}`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10000), redirect: 'error' });
            if (!response.ok)
                throw new Error(`Team catalog read failed (${response.status}): ${failure(await response.json().catch(() => ({})))}`);
            return response.json();
        };
        const [configs, catalogue, team] = await Promise.all([get('/configs'), get('/catalogue'), get('')]);
        if (epoch !== this.epoch)
            throw new Error('Account changed during the catalog read');
        const config = z.object({
            id: z.string(), kind: z.string(), name: z.string(), version: z.number(), updatedAt: z.string().optional(), builtin: z.string().optional(),
            assetOwnerId: z.string().optional(), assetArchived: z.boolean().optional(), recommendedVersion: z.number().optional(), data: z.record(z.string(), z.unknown()),
        });
        return {
            configs: z.array(config).parse(configs),
            catalogue: z.object({
                host: z.string().optional(),
                users: z.record(z.string(), z.number()),
                installs: z.array(z.object({ configId: z.string(), hostId: z.string(), mode: z.enum(['latest', 'pinned']), version: z.number().optional() })),
                archived: z.array(config),
            }).parse(catalogue),
            // A teammate is named by name and handle; the server gives their email to the team's admin alone (platform ADR 0088).
            members: z.object({ members: z.array(z.object({ userId: z.string(), handle: z.string().optional(), name: z.string().nullable().optional(), image: z.string().nullable().optional() })) }).parse(team).members,
        };
    }
    /**
     * Installs a team preset or plugin on this computer alone, following its latest version or pinned to one, or takes it
     * off this computer with null (`PUT` and `DELETE …/installs/{id}`).
     */
    async setHere(teamId, id, keep) {
        if (!this.token)
            throw new Error('Sign in first');
        const epoch = this.epoch;
        const response = await this.request(`${this.endpoint}/api/teams/${encodeURIComponent(teamId)}/installs/${encodeURIComponent(id)}`, {
            method: keep ? 'PUT' : 'DELETE',
            headers: { Authorization: `Bearer ${this.token}`, Origin: new URL(this.endpoint).origin, 'Content-Type': 'application/json' },
            ...(keep ? { body: JSON.stringify(keep) } : {}), signal: AbortSignal.timeout(10000), redirect: 'error',
        });
        if (!response.ok)
            throw new Error(`Teamwork operation failed (${response.status}): ${failure(await response.json().catch(() => ({})))}`);
        if (epoch !== this.epoch)
            throw new Error('Account changed during the operation');
    }
    /**
     * Withdraws one of the member's own items from the team (`DELETE …/configs/{id}`, which the server takes from its
     * owner as a withdrawal): it stays where it is installed and installs nowhere new.
     */
    async withdraw(teamId, id) {
        if (!this.token)
            throw new Error('Sign in first');
        const epoch = this.epoch;
        const response = await this.request(`${this.endpoint}/api/teams/${encodeURIComponent(teamId)}/configs/${encodeURIComponent(id)}`, {
            method: 'DELETE', headers: { Authorization: `Bearer ${this.token}`, Origin: new URL(this.endpoint).origin },
            signal: AbortSignal.timeout(10000), redirect: 'error',
        });
        if (!response.ok)
            throw new Error(`Teamwork operation failed (${response.status}): ${failure(await response.json().catch(() => ({})))}`);
        if (epoch !== this.epoch)
            throw new Error('Account changed during the operation');
    }
    /** Narrow team operations; credentials never enter model-visible results. */
    async assistantRead(teamId, action, signal, filters = {}) {
        if (!this.token)
            throw new Error('Sign in first');
        const epoch = this.epoch;
        const path = action === 'members' ? '' : `/${action}`;
        const response = await this.request(`${this.endpoint}/api/teams/${encodeURIComponent(teamId)}${path}?${new URLSearchParams(filters)}`, {
            headers: { Authorization: `Bearer ${this.token}` }, signal, redirect: 'error',
        });
        if (!response.ok)
            throw new Error(`Teamwork request failed (${response.status}): ${failure(await response.json().catch(() => ({})))}`);
        const data = await response.json();
        if (epoch !== this.epoch)
            throw new Error('Session changed during operation');
        return data;
    }
    // Transport failures do not establish a change of identity. Keep the old principal sealed until
    // the platform identifies the new computer credential or explicitly rejects it with 401/403.
    sync() { return this.enqueue(() => this.syncOnce(this.supervisorGeneration)); }
    async syncOnce(generation) {
        if (!this.token)
            throw new Error('Sign in first');
        const epoch = this.epoch;
        const currentGeneration = () => {
            if (epoch !== this.epoch)
                throw Error('Session changed during synchronization');
            if (generation !== this.supervisorGeneration || generation !== this.appliedGeneration || (this.provided && this.computerLifetime.signal.aborted))
                throw Error('Credential changed during synchronization');
        };
        const response = await this.api('configs');
        currentGeneration();
        const next = snapshotSchema.parse(response);
        if (epoch !== this.epoch)
            throw new Error('Session changed during synchronization');
        const ids = allConfigs(next).map(c => c.id);
        if (new Set(ids).size !== ids.length)
            throw new Error('Duplicate configuration ID');
        // Each team's icon, from the member's teams. Best effort: a token the host provides is a computer's, which cannot
        // list teams, and an older server sends no icons, so a team keeps the icon it last had, or none, and the
        // configuration syncs either way.
        const icons = this.token === this.provided ? undefined : await this.api('teams').then(list => new Map(teamIconsSchema.parse(list).map(team => [team.id, team.icon ?? null]))).catch(() => undefined);
        if (epoch !== this.epoch)
            throw new Error('Session changed during synchronization');
        for (const team of next.teams) {
            const icon = icons ? icons.get(team.teamId) : this.snapshot?.teams.find(kept => kept.teamId === team.teamId)?.teamIcon;
            if (icon !== undefined)
                team.teamIcon = icon;
        }
        let identity = this.identity;
        if (this.localAccess) {
            const credential = this.credentialKey(), server = this.endpoint;
            if (identity?.credential !== credential || identity.server !== server || (this.provided === this.token && identity.account !== this.computerScope)) {
                // Supervisor credentials rotate for the same dedicated computer; they are never a member login.
                const account = this.provided === this.token ? this.computerScope : `member:${z.string().min(1).optional().parse(response.accountId) ?? z.string().min(1).parse((await this.profile()).id)}`;
                if (epoch !== this.epoch)
                    throw Error('Session changed during synchronization');
                identity = { server, credential, account };
            }
            this.localAccess.bind(next, server, identity.account, this.provided === this.token);
        }
        await mkdir(dirname(this.cachePath), { recursive: true, mode: 0o700 });
        const temporary = `${this.cachePath}.${randomBytes(8).toString('hex')}.tmp`;
        try {
            await writeFile(temporary, JSON.stringify({ ...next, ...(identity ? { identity } : {}) }), { mode: 0o600 });
            currentGeneration();
            // The identity check and rename form one commit: no watcher callback can overtake the final replacement.
            renameSync(temporary, this.cachePath);
        }
        finally {
            await rm(temporary, { force: true });
        }
        currentGeneration();
        const old = this.verification;
        this.identity = identity;
        this.snapshot = next;
        this.liveComputer = this.provided && this.provided === this.token ? next : undefined;
        if (old)
            this.finishVerification(old.owner !== undefined && old.owner === identity?.account && next.teams.length === 1 && old.team === next.teams[0].teamId);
        return this.current();
    }
    /** The cached configuration, and the sign-in kept for this server, as the last run left them. */
    async restore(computerOnly = false) {
        if (!this.token && !computerOnly) {
            try {
                const kept = z.object({ server: z.string(), token: z.string().min(1) }).parse(JSON.parse(await readFile(this.tokenPath, 'utf8')));
                if (kept.server === this.server && !this.token) {
                    this.epoch++;
                    this.token = kept.token;
                }
            }
            catch { /* none kept, or unreadable: sign in again */ }
        }
        try {
            const raw = JSON.parse(await readFile(this.cachePath, 'utf8'));
            if (this.localAccess) {
                this.snapshot = undefined;
                this.identity = undefined;
                const id = z.object({ server: z.string(), credential: z.string(), account: z.string().min(1) }).safeParse(raw.identity);
                // Unbound legacy cache or another login/server: wait for authenticated synchronization.
                if (!this.token || !id.success || id.data.server !== this.endpoint || id.data.credential !== this.credentialKey())
                    return undefined;
                this.identity = id.data;
            }
            this.snapshot = snapshotSchema.parse(raw);
            if (this.localAccess && this.identity)
                this.localAccess.bind(this.snapshot, this.endpoint, this.identity.account);
        }
        catch (error) {
            if (error.code !== 'ENOENT')
                throw error;
            this.snapshot = undefined;
        }
        return this.current();
    }
    platformCredential() { if (!this.token)
        throw new Error('Sign in to platform first'); return this.token; }
    sessionRevision() { return this.epoch; }
    authenticated() { return !!this.token; }
    /** Independent of configuration sync: only the member's own budget leaves the host. */
    async summary(teamId) {
        if (!this.token || !this.current()?.teams.some(team => team.teamId === teamId))
            throw new Error(say('summary.team'));
        const epoch = this.epoch, endpoint = this.endpoint, token = this.token;
        const response = await this.request(`${endpoint}/api/teams/${encodeURIComponent(teamId)}/summary`, {
            headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(3000),
        });
        if (!response.ok)
            throw new Error(say('summary.unavailable'));
        const result = z.object({ points: pointsSchema, budget: budgetSchema }).parse(await response.json());
        if (epoch !== this.epoch || endpoint !== this.endpoint || this.token !== token)
            throw new Error(say('auth.changed'));
        return result;
    }
    /** The member's own selected rolling period; current quota is read independently, and stale accounts are dropped. */
    async teamUsage(teamId, days = 30) {
        if (![7, 30, 90].includes(days))
            throw new Error("Invalid usage period");
        const until = new Date().toISOString(), since = new Date(Date.now() - days * 86400000).toISOString();
        if (!this.token || !this.current()?.teams.some(team => team.teamId === teamId))
            throw new Error(say('summary.team'));
        const epoch = this.epoch, endpoint = this.endpoint, token = this.token;
        /** One read, its failure named by the route and what went wrong, so the panel can say why it has nothing. */
        const read = async (path, schema) => {
            const response = await this.request(`${endpoint}/api/${path}`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(8000) });
            if (!response.ok)
                throw new Error(`${say('summary.unavailable')} (${path}: HTTP ${response.status})`);
            const parsed = schema.safeParse(await response.json());
            if (!parsed.success) {
                const issue = parsed.error.issues[0];
                throw new Error(`${say('summary.unavailable')} (${path}: ${issue?.path.join('.') || 'answer'} ${issue?.message ?? ''})`.trim());
            }
            return parsed.data;
        };
        const team = `teams/${encodeURIComponent(teamId)}`;
        const [own, me] = await Promise.all([
            read(`${team}/summary`, z.object({
                since: z.string(), budget: budgetSchema,
                nearLimit: z.array(z.object({ scope: z.enum(['team', 'member', 'provider']), period: z.enum(['day', 'month']), threshold: z.number().int() })),
            })),
            read('profile', z.object({ id: z.string().min(1) })),
        ]);
        // An admin's stats are the whole team's unless they name a member: these are the caller's own. Days are this
        // computer's calendar days, as the web console counts them in the browser's.
        const count = z.number().int().nonnegative();
        const query = new URLSearchParams({ userId: me.id, since, until, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' });
        const { totals, days: daily, sources, computers, timezone } = await read(`${team}/usage/stats?${query}`, z.object({
            timezone: z.string().default(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"),
            computers: z.array(z.object({ id: z.string(), name: z.string(), calls: count, points: pointsSchema, input: count, output: count })).optional(),
            totals: z.object({ calls: count, points: pointsSchema, unpriced: count, input: count, cacheRead: count, output: count, reasoning: count }),
            days: z.array(z.object({ day: z.string(), calls: count, points: pointsSchema })),
            sources: z.array(z.object({
                kind: z.enum(['model', 'meter']), name: z.string(), labels: z.record(z.string(), z.string()).nullable().default({}).transform(labels => labels ?? {}),
                calls: count, points: pointsSchema, input: count.optional(), output: count.optional(),
            })),
        }));
        if (epoch !== this.epoch || endpoint !== this.endpoint || this.token !== token)
            throw new Error(say('auth.changed'));
        return { since, until, timezone, computers, totals, days: daily, sources, budget: own.budget, nearLimit: own.nearLimit.map(({ scope, period, threshold }) => ({ scope, period, threshold })) };
    }
    profile() {
        if (!this.token)
            return Promise.reject(new Error(say('auth.signedOut')));
        return this.api('profile').then(profile => this.withImage(profile));
    }
    updateProfile(input) {
        if (!this.token)
            return Promise.reject(new Error(say('auth.signedOut')));
        return this.api('profile', 'PATCH', input).then(profile => this.withImage(profile));
    }
    /** The profile with its picture as an address the panel can load from anywhere (`accountImage`). */
    withImage(profile) { return { ...profile, image: accountImage(profile.image, this.endpoint) }; }
    rawCurrent() { return this.localAccess && (this.teamVerificationPending() || (this.provided && this.computerLifetime.signal.aborted) || this.tokenChanges > 0 || !this.token || this.identity?.server !== this.endpoint || this.identity.credential !== this.credentialKey()) ? undefined : this.snapshot; }
    current() { const raw = this.rawCurrent(); return raw && this.localAccess ? this.localAccess.filter(raw) : raw; }
    /** The token `useToken` last took, a computer's: sync does not ask it for what only a member may read. */
    provided;
    computerScope;
    tokenChanges = 0;
    liveComputer;
    computerLifetime = new AbortController();
    computerVerificationSignal() { return this.computerLifetime.signal; }
    stopComputerVerification() { this.computerLifetime.abort(); this.finishVerification(false); this.liveComputer = undefined; }
    /** Only account-bound member caches or a live singleton computer snapshot can claim a knowledge copy. */
    knowledgeOwner() {
        const raw = this.rawCurrent(), id = this.identity;
        if (!raw || !id)
            return undefined;
        const member = !this.provided && id.account.startsWith('member:');
        const team = this.provided && this.liveComputer === raw && id.account === this.computerScope && raw.teams.length === 1 ? raw.teams[0].teamId : undefined;
        if (!member && !team)
            return undefined;
        return createHash('sha256').update(JSON.stringify([id.server, id.account, team ?? null])).digest('hex');
    }
    supervisorGeneration = 0;
    appliedGeneration = 0;
    verification;
    teamVerificationPending() { return !!this.verification; }
    async awaitTeamVerification(signal) {
        while (this.verification && !signal?.aborted) {
            const gate = this.verification;
            const same = await new Promise(resolve => {
                const abort = () => done(false);
                const done = (result) => { gate.waiters.delete(done); signal?.removeEventListener('abort', abort); resolve(result); };
                gate.waiters.add(done);
                signal?.addEventListener('abort', abort, { once: true });
            });
            if (!same)
                return false;
        }
        return !signal?.aborted;
    }
    finishVerification(same) {
        const state = this.verification;
        if (!state)
            return;
        this.verification = undefined;
        if (!same && state.old) {
            this.localAccess?.invalidate(state.old);
            this.epoch++;
        }
        for (const done of state.waiters)
            done(same);
    }
    /**
     * Takes a token the host's supervisor provides instead of a browser sign-in (`tokenFile`, docs/development.md).
     * Replacing one token with another keeps the session revision, since short-lived tokens are renewed for the
     * same computer; signing in from none, or out to none, moves it and drops the cached configuration on the way out.
     */
    useToken(token, tokenFile = this.cachePath) {
        // A trusted local supervisor slot identifies a computer on this device, not the bytes it rotates.
        // Include both slots: distinct plugin instances may keep their caches in the same directory.
        const slot = (file) => join(workspaceLocation(dirname(file)), basename(file));
        const scope = `computer:${createHash('sha256').update(JSON.stringify([slot(this.cachePath), slot(tokenFile)])).digest('hex')}`;
        if (this.tokenChanges === 0 && token === this.provided && token === this.token && scope === this.computerScope)
            return Promise.resolve();
        this.computerLifetime.abort();
        this.computerLifetime = new AbortController();
        this.tokenChanges++;
        const generation = ++this.supervisorGeneration;
        if (this.localAccess && token && !this.verification) {
            const old = this.liveComputer;
            this.verification = { old, owner: old ? this.identity?.account : undefined, team: old?.teams.length === 1 ? old.teams[0].teamId : undefined, waiters: new Set() };
        }
        if (!token)
            this.finishVerification(false);
        return this.enqueue(async () => {
            this.appliedGeneration = generation;
            this.provided = token;
            this.computerScope = scope;
            if (token === this.token)
                return;
            this.verifier = undefined;
            if (!token) {
                this.epoch++;
                this.token = undefined;
                await this.clear();
                return;
            }
            if (!this.token)
                this.epoch++;
            this.token = token;
        }).finally(() => { this.tokenChanges--; });
    }
    /** Drops the configuration and the knowledge copy, which belong to the account that synced them. */
    async clear() {
        this.finishVerification(false); // Release old requests before waiting for knowledge-copy cleanup.
        if (this.snapshot)
            this.localAccess?.invalidate(this.snapshot);
        this.snapshot = undefined;
        this.liveComputer = undefined;
        this.identity = undefined;
        await rm(this.cachePath, { force: true });
        const { clearKnowledgeCopy } = await import('./knowledge-sync.js');
        await clearKnowledgeCopy(this.knowledgePath, this.knowledgeStatePath);
    }
    logout() { this.stopComputerVerification(); this.epoch++; const server = this.server; return this.enqueue(() => this.logoutOnce(server)); }
    /** Forgets the token here and revokes it at the server that issued it, so a copy of it opens nothing either. */
    async logoutOnce(server) {
        const token = this.token;
        this.token = undefined;
        this.verifier = undefined;
        await this.clear();
        await this.forgetToken();
        if (token)
            await this.revoke(server, token);
    }
}
/**
 * Reconcile only registrations owned by this plugin, for every team at once. The host's local registry is never
 * enumerated or mutated. A registration is `team:<teamId>:<configId>`, and a team's new name re-registers its entries.
 * Only presets are registered: a team model is already in the model picker through `platformAdapter`, and an
 * empty preset that only selected it listed every model a second time in the mode menu.
 */
export class TeamOverlay {
    register;
    teams;
    owned = new Map();
    /** `teams` runs first on every apply, with the teams as synced: the plugin keeps one model provider per team there. */
    constructor(register, teams) {
        this.register = register;
        this.teams = teams;
    }
    operations = Promise.resolve();
    apply(snapshot) { const next = this.operations.then(() => this.reconcile(snapshot)); this.operations = next.catch(() => { }); return next; }
    async reconcile(snapshot) {
        await this.teams();
        const desired = new Map((snapshot?.teams ?? []).flatMap(team => team.configs.filter((c) => c.kind === 'preset')
            .map(config => [`team:${team.teamId}:${config.id}`, { config, team, signature: JSON.stringify([team.teamName, config]) }])));
        for (const [id, old] of this.owned)
            if (old.signature !== desired.get(id)?.signature) {
                await old.dispose();
                this.owned.delete(id);
            }
        for (const [id, { config, team, signature }] of desired)
            if (!this.owned.has(id)) {
                const dispose = await this.register(id, config, team);
                this.owned.set(id, { signature, dispose });
            }
    }
}
/** A team plugin while it is still pinned at the version the member confirmed; a sync that moved the pin finds none. */
export function pinnedPlugin(snapshot, id, version) {
    const current = snapshot?.teams.flatMap(t => t.configs).find(c => c.id === id && c.kind === 'plugin');
    return current?.kind === 'plugin' && current.data.version === version ? current : undefined;
}
/**
 * The name of the team model that cannot run here for want of its `contextWindow`. Without it the adapter cannot
 * size it: a guessed window either overstates the model or leaves the host's compaction, which reserves its headroom
 * out of the window, no room at all. Nothing is guessed; the model stays unusable until the team configures the real
 * window.
 */
export function unsizedModel(config) {
    return config.kind === 'model' && config.data.contextWindow === undefined ? config.name : undefined;
}
/**
 * The name of the hosted model its service has taken out of service (`offline`): offered to no session until it is
 * back, when the team's configuration still names it.
 */
export function offlineModel(config) {
    return config.kind === 'model' && config.data.offline ? config.name : undefined;
}
/** Why a team model cannot run here, as the member reads it; the panel words its own. */
export function modelLimitProblem(config) {
    const offline = offlineModel(config);
    if (offline !== undefined)
        return say('model.offline', { name: offline });
    const name = unsizedModel(config);
    return name === undefined ? undefined : say('model.noContextWindow', { name });
}
/**
 * A refusal as the model can act on it: the server's error code and, for a request it could not accept, which field
 * and why (`issues`, never a value the caller did not send).
 */
function failure(body) {
    const issues = Array.isArray(body.issues) ? body.issues.slice(0, 5).map((i) => `${Array.isArray(i.path) ? i.path.join('.') : ''}: ${String(i.message ?? '')}`) : [];
    return [String(body.error ?? ''), ...issues].join('; ');
}
/**
 * The server the member picked in the panel, kept beside the configuration cache
 * (`teamwork-cache.json` → `teamwork-cache.server.json`). Absent, the profile's
 * `apiEndpoint` applies, which defaults to the hosted service.
 */
export class ServerChoice {
    path;
    constructor(path) {
        this.path = path;
    }
    static beside(cachePath) { return new ServerChoice(cachePath.replace(/(\.json)?$/, '.server.json')); }
    async read() {
        try {
            return serverAddress(z.object({ server: z.string() }).parse(JSON.parse(await readFile(this.path, 'utf8'))).server);
        }
        catch {
            return undefined;
        }
    }
    async write(server) {
        if (server === undefined) {
            await rm(this.path, { force: true });
            return;
        }
        await mkdir(dirname(this.path), { recursive: true, mode: 0o700 });
        const temporary = `${this.path}.${randomBytes(8).toString('hex')}.tmp`;
        try {
            await writeFile(temporary, JSON.stringify({ server }), { mode: 0o600 });
            await rename(temporary, this.path);
        }
        finally {
            await rm(temporary, { force: true });
        }
    }
}
//# sourceMappingURL=client.js.map