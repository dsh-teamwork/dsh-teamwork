/**
 * `teamwork_artifact`: the agent publishes an artifact it made (a report, a deck, a dashboard, a diagram) to its
 * team's server, private to the member whose session made it (docs/tech/artifacts.md in the platform repository). The
 * tool never shares: only a person does, in the console or the app, so nothing an agent reads can get an artifact
 * shared. Its result carries no content, only the console link the agent gives the member; clients find the artifact
 * through `presentationMeta`, which DSH keeps in the session beside the model's text.
 */
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import { lstat, mkdir, readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { hostname } from 'node:os';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { z } from 'zod';
import { ArtifactError, type Snapshot, type TeamworkClient } from './client.js';
import type { PresetContext } from './preset-context.js';

/** The server's limits, checked here only so an artifact too large is not read and sent at all. */
export const LIMITS = { files: 255, fileBytes: 5 << 20, versionBytes: 16 << 20 };

const kinds = ['html', 'svg'] as const;
type Kind = (typeof kinds)[number];
const entries: Record<Kind, string> = { html: 'index.html', svg: 'index.svg' };

const input = z
  .object({
    action: z.enum(['create', 'update', 'open', 'list']),
    list: z.enum(['mine', 'shared', 'all']).optional(),
    before: z.string().min(1).max(100).optional(),
    artifactId: z.string().regex(/^[A-Za-z0-9_-]{1,32}$/).optional(),
    baseVersion: z.number().int().positive().optional(),
    version: z.number().int().positive().optional(),
    teamId: z.string().min(1).optional(),
    title: z.string().trim().max(120).optional(),
    kind: z.enum(kinds).optional(),
    note: z.string().trim().max(200).default(''),
    content: z.string().optional(),
    directory: z.string().min(1).optional(),
  })
  .strict()
  .refine((v) => v.action === 'list' ? v.kind === undefined && v.content === undefined && v.directory === undefined && v.artifactId === undefined : v.list === undefined && v.before === undefined, 'list takes only list, before and teamId')
  .refine((v) => v.action === 'list' || (v.action === 'open' ? !!v.artifactId && !!v.version && !!v.directory && v.content === undefined : !!v.kind && (v.content === undefined) !== (v.directory === undefined)), 'create and update take a kind and either content or directory; open takes artifactId, version and directory')
  .refine((v) => v.action !== 'create' || (!!v.title && !v.artifactId), 'create needs a title')
  .refine((v) => v.action !== 'update' || (!!v.artifactId && v.baseVersion !== undefined), 'update needs artifactId and baseVersion');
export type ArtifactInput = z.infer<typeof input>;

/**
 * The team an artifact goes to: the session's team preset's, else the member's only team, else the one the agent
 * names among the member's teams. A name outside them, or none where there is a choice, is refused with the choices.
 */
export function artifactTeam(snapshot: Snapshot | undefined, presetTeam: string | undefined, requested: string | undefined) {
  const teams = snapshot?.teams ?? [];
  const names = () => teams.map((t) => `${t.teamName} (${t.teamId})`).join(', ');
  if (requested) {
    if (!teams.some((t) => t.teamId === requested)) throw new Error(`teamId must be one of your teams: ${names()}`);
    if (presetTeam && presetTeam !== requested) throw new Error(`This session's preset belongs to team ${presetTeam}`);
    return requested;
  }
  if (presetTeam) return presetTeam;
  if (teams.length === 1) return teams[0].teamId;
  if (!teams.length) throw new Error('Sign in to Teamwork and join a team first');
  throw new Error(`Name the team with teamId: ${names()}`);
}

/** Where a member opens an artifact in the console: the team's Artifacts, the artifact selected. Only who may read it can. */
export function artifactUrl(server: string, teamId: string, artifactId: string) {
  return `${server}/teams/${encodeURIComponent(teamId)}/artifacts/${encodeURIComponent(artifactId)}`;
}

/**
 * The files an artifact holds: `content` as the kind's one entry file, or every file under `directory`, which must
 * resolve inside the session's folder after following links. Hidden files and anything past the limits are refused
 * before a byte is sent, naming the rule.
 */
export async function artifactFiles(cwd: string, kind: Kind, content: string | undefined, directory: string | undefined) {
  if (content !== undefined) {
    const bytes = new TextEncoder().encode(content);
    if (bytes.length > LIMITS.fileBytes) throw new Error('An artifact file is at most 5 MiB');
    return [{ path: entries[kind], bytes }];
  }
  const root = await realpath(cwd);
  const dir = await realpath(isAbsolute(directory!) ? directory! : resolve(cwd, directory!)).catch(() => {
    throw new Error(`No folder ${directory} in this session's workspace`);
  });
  if (dir !== root && !dir.startsWith(root + sep)) throw new Error('The artifact folder must be inside this session\'s workspace');
  const files: { path: string; bytes: Uint8Array }[] = [];
  let total = 0;
  const walk = async (at: string): Promise<void> => {
    for (const entry of (await readdir(at, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = resolve(at, entry.name);
      const path = relative(dir, full).split(sep).join('/');
      if (entry.name.startsWith('.')) throw new Error(`Hidden files are not published: ${path}`);
      const stat = await lstat(full);
      if (stat.isSymbolicLink()) throw new Error(`Links are not published: ${path}`);
      if (stat.isDirectory()) { await walk(full); continue; }
      if (!stat.isFile()) continue;
      if (files.length === LIMITS.files) throw new Error(`An artifact holds at most ${LIMITS.files} files`);
      if (stat.size > LIMITS.fileBytes) throw new Error(`An artifact file is at most 5 MiB: ${path}`);
      if ((total += stat.size) > LIMITS.versionBytes) throw new Error('An artifact is at most 16 MiB');
      files.push({ path, bytes: await readFile(full) });
    }
  };
  await walk(dir);
  if (!files.some((f) => f.path === entries[kind])) throw new Error(`An ${kind} artifact needs ${entries[kind]} at the top of the folder`);
  return files;
}

/**
 * Writes an artifact's files into `directory`, a folder inside the session's workspace that is new or empty, so an
 * agent can change an artifact it did not make and publish the change with `update`.
 */
export async function writeArtifact(cwd: string, directory: string, files: { path: string; bytes: Uint8Array }[]) {
  const root = await realpath(cwd);
  const target = isAbsolute(directory) ? directory : resolve(cwd, directory);
  const parent = await realpath(dirname(target)).catch(() => {
    throw new Error(`No folder ${dirname(directory)} in this session's workspace`);
  });
  if (parent !== root && !parent.startsWith(root + sep)) throw new Error("The artifact folder must be inside this session's workspace");
  const dir = resolve(parent, target.split(sep).pop()!);
  const existing = await readdir(dir).catch(() => null);
  if (existing && existing.length) throw new Error(`${directory} is not empty; open the artifact into a new folder`);
  for (const file of files) {
    const path = resolve(dir, ...file.path.split('/'));
    if (!path.startsWith(dir + sep)) throw new Error(`Refused a file outside the artifact: ${file.path}`);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, file.bytes);
  }
  return files.map((f) => f.path);
}

/** One artifact as `list` gives it to the agent. */
interface ArtifactListed { artifactId: string; title: string; kind: string; version: number; owner: string; updatedAt: string; sharing: string; url: string }
/** A page of artifacts as text: each with what `open` and `update` take. */
export function listText(artifacts: ArtifactListed[], next: string | null) {
  if (!artifacts.length) return 'No artifacts in this list.';
  return [
    ...artifacts.map(a => `- "${a.title}" (${a.kind}) artifactId ${a.artifactId}, version ${a.version}, by ${a.owner}, changed ${a.updatedAt}, ${a.sharing}: ${a.url}`),
    'To change one, open its version into a new folder, then update with that version as baseVersion.',
    ...(next ? [`More: list again with before ${next}.`] : []),
  ].join('\n');
}

export interface ArtifactToolOptions {
  client: TeamworkClient;
  preset: (agent: Agent) => PresetContext | undefined;
}

export function registerArtifactTool(ctx: Context, options: ArtifactToolOptions) {
  const { client, preset } = options;
  ctx.effect(() =>
    ctx.tools.register({
      name: 'teamwork_artifact',
      description:
        'Publish an artifact you made for the member to see (a report, a deck, a dashboard, a diagram) to their Teamwork team, where they can open it on any device. Not for agent presets or plugin packages. ' +
        'kind html: an index.html and the files it loads (relative paths; scripts and styles may also come from cdnjs, jsdelivr or unpkg); svg: one index.svg. ' +
        'Give content for a single file, or directory for a folder in this workspace. create makes a new artifact, private to the member; update adds a version on top of baseVersion; ' +
        'list finds artifacts to change: the member\'s own (the default), those shared with them, or with all every one of the team for its administrator, newest change first; continue with before. ' +
        'open writes a version of an artifact the member may read into a new folder of this workspace, to change it and update it. ' +
        'You cannot share an artifact: the member shares it themselves.',
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['create', 'update', 'open', 'list'] },
          list: { type: 'string', enum: ['mine', 'shared', 'all'], description: 'list: whose artifacts' },
          before: { type: 'string', description: "list: the previous page's next" },
          artifactId: { type: 'string', description: 'update and open: the artifact' },
          version: { type: 'integer', minimum: 1, description: 'open: the version to open' },
          baseVersion: { type: 'integer', minimum: 1, description: 'update: the version your change starts from' },
          teamId: { type: 'string', description: "Only when asked to choose: one of the member's teams" },
          title: { type: 'string', maxLength: 120 },
          kind: { type: 'string', enum: [...kinds] },
          note: { type: 'string', maxLength: 200, description: 'One line on what this version is' },
          content: { type: 'string', description: "The entry file's text" },
          directory: { type: 'string', description: 'create and update: a folder in this workspace holding the entry file and its files; open: a new folder to write the artifact into' },
        },
        required: ['action'],
        additionalProperties: false,
      },
      output: {
        schema: {
          type: 'object',
          properties: {
            teamId: { type: 'string' }, artifactId: { type: 'string' }, version: { type: 'integer' }, title: { type: 'string' }, kind: { type: 'string' }, url: { type: 'string' },
            directory: { type: 'string' }, files: { type: 'array', items: { type: 'string' } },
            artifacts: { type: 'array', items: { type: 'object', additionalProperties: true } }, next: { type: 'string' },
          },
          required: ['teamId'],
          additionalProperties: false,
        },
        render: (_args, value) => {
          const v = value as unknown as { artifactId: string; version: number; title?: string; url?: string; directory?: string; files?: string[]; artifacts?: ArtifactListed[]; next?: string | null };
          if (v.artifacts) return [{ type: 'text', text: listText(v.artifacts, v.next ?? null) }];
          const text = v.files
            ? `Opened artifact ${v.artifactId}, version ${v.version}, into ${v.directory}: ${v.files.join(', ')}. Change it there, then publish with action update, artifactId ${v.artifactId} and baseVersion ${v.version}.`
            : `Published "${v.title}" as artifact ${v.artifactId}, version ${v.version}, at ${v.url} — give the member this link to open it. It is private to them until they share it there.`;
          return [{ type: 'text', text }];
        },
        // Only a published artifact is a card in the conversation; an opened one is the agent's working copy.
        presentationMeta: (_args, value) => ((value as { files?: unknown; artifacts?: unknown }).files || (value as { artifacts?: unknown }).artifacts ? null : { teamworkArtifact: value }),
      },
      async execute(raw, exec) {
        const args = input.parse(raw);
        const agent = exec.agent;
        const sessionId = agent ? String(agent.session.header.id) : '';
        const cwd = agent?.session.header.cwd;
        if (!cwd && args.directory) throw new Error("This session has no workspace to publish a folder from");
        const teamId = artifactTeam(client.current(), agent ? preset(agent)?.teamId : undefined, args.teamId);
        if (args.action === 'list') {
          const page = await client.listArtifacts(teamId, args.list ?? 'mine', args.before, exec.signal);
          return {
            teamId, ...(page.next ? { next: page.next } : {}),
            artifacts: page.artifacts.map(a => ({ artifactId: a.id, title: a.title, kind: a.kind, version: a.currentVersion, owner: a.owner.name ?? a.owner.id, updatedAt: a.updatedAt, sharing: a.sharing, url: artifactUrl(client.endpoint, teamId, a.id) })),
          };
        }
        if (args.action === 'open') {
          if (!cwd) throw new Error('This session has no workspace to open an artifact into');
          const opened = await client.readArtifact(teamId, args.artifactId!, args.version!, exec.signal).catch((error) => {
            if (error instanceof ArtifactError && error.status === 404) throw new Error(`Artifact ${args.artifactId} version ${args.version} is not one this member may read`);
            throw error;
          });
          return { teamId, artifactId: args.artifactId!, version: args.version!, directory: args.directory!, files: await writeArtifact(cwd, args.directory!, opened) };
        }
        const files = await artifactFiles(cwd ?? '', args.kind!, args.content, args.directory);
        try {
          const artifact = await client.publishArtifact(teamId, {
            artifactId: args.artifactId, title: args.title, kind: args.kind!, note: args.note, sessionId, computer: hostname(),
            baseVersion: args.action === 'update' ? args.baseVersion : undefined,
          }, files, exec.signal);
          return { teamId, artifactId: artifact.id, version: artifact.version, title: artifact.title, kind: artifact.kind, url: artifactUrl(client.endpoint, teamId, artifact.id) };
        } catch (error) {
          if (error instanceof ArtifactError && error.code === 'artifact_stale')
            throw new Error(`Version ${args.baseVersion} is no longer the newest: someone added a version since. Ask the member before replacing their change.`);
          throw error;
        }
      },
    }),
  );
}
