/**
 * `teamwork_knowledge`: the agent changes a team knowledge document (docs/tech/knowledge.md in the platform
 * repository). Reading needs no tool, since the agent searches the synced copy (src/knowledge-sync.ts) with its own
 * file tools. The one action is `propose`, recorded as the agent's: in a space that takes an editor's agent's changes
 * directly, and for a member who edits it, the server saves it as the next version at once and tells the space's
 * owner (platform ADR 0081); otherwise it is a proposal an editor accepts or declines. Nothing here changes access.
 * Files the proposal's text names as `![[name]]` or `[[name]]` are uploaded first, as attachments of the document.
 *
 * The agent also does to a document what its member may, recorded as the agent's (platform ADR 0090): `comment` on it
 * (on words of its text, or in reply to a thread), `rename` and `move` it, `restore` an earlier version as the next one
 * (which undoes a change and keeps every version), `delete` it to the archive, which waits for the member's
 * approval in DSH whatever else the policy allows (`knowledgeNeedsApproval`), and `undelete` it from there; it `resolve`s
 * a comment thread and `decide`s a proposal, accepting it or declining it with a reason, as an editor of its space would.
 * In a space it makes, renames and deletes (empty) folders, and changes who reads and edits it (`access`); letting more
 * people in waits for the member's approval, as deleting does.
 */
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import { readFile, realpath, stat } from 'node:fs/promises';
import { hostname } from 'node:os';
import { basename, isAbsolute, resolve, sep } from 'node:path';
import { z } from 'zod';
import { KnowledgeError, MAX_ATTACHMENT, type TeamworkClient } from './client.js';
import { stripFrontMatter, withFrontMatter, type KnowledgeSync } from './knowledge-sync.js';
import { artifactTeam } from './artifact-tool.js';
import { knowledgeDocumentUrl, knowledgeProposalUrl } from './console-links.js';
import type { PresetContext } from './preset-context.js';
import { registerAgentTool } from './agent-tool.js';

/** The server's limit on a document's text, checked here so a text too large is not read or sent at all. */
export const MAX_TEXT = 1 << 20;

/** `search` and `read` reach the server, for documents in a space the member does not sync to this computer. */
const search = z.object({ action: z.literal('search'), query: z.string().trim().min(1).max(100), teamId: z.string().min(1).optional() }).strict();
const read = z.object({ action: z.literal('read'), documentId: z.string().regex(/^[A-Za-z0-9_-]{1,32}$/), version: z.number().int().positive().optional(), teamId: z.string().min(1).optional() }).strict();
/** `create` proposes a new document in a space and folders the copy holds, by name (platform ADR 0092). */
const create = z
  .object({
    action: z.literal('create'),
    space: z.string().trim().min(1),
    folders: z.array(z.string().trim().min(1)).max(32).default([]),
    title: z.string().trim().min(1).max(120).refine(v => !/[/\\]/.test(v), 'A title has no slash'),
    note: z.string().trim().min(1).max(200),
    content: z.string().optional(),
    path: z.string().min(1).optional(),
    teamId: z.string().min(1).optional(),
  })
  .strict()
  .refine((v) => (v.content === undefined) !== (v.path === undefined), 'create takes either content or path');
const documentId = z.string().regex(/^[A-Za-z0-9_-]{1,32}$/);
const teamId = z.string().min(1).optional();
/** The actions that change a document already there, as its member could in the console. */
const manage = z.discriminatedUnion('action', [
  z.object({ action: z.literal('comment'), documentId, body: z.string().trim().min(1).max(4000), quote: z.string().trim().min(1).max(500).optional(), replyTo: z.string().min(1).max(64).optional(), teamId }).strict(),
  z.object({ action: z.literal('rename'), documentId, title: z.string().trim().min(1).max(120).refine(v => !/[/\\]/.test(v), 'A title has no slash'), teamId }).strict(),
  z.object({ action: z.literal('move'), documentId, folders: z.array(z.string().trim().min(1)).max(32), teamId }).strict(),
  z.object({ action: z.literal('restore'), documentId, version: z.number().int().positive(), teamId }).strict(),
  z.object({ action: z.literal('delete'), documentId, teamId }).strict(),
  z.object({ action: z.literal('resolve'), documentId, commentId: z.string().min(1).max(64), resolved: z.boolean().default(true), teamId }).strict(),
]);
const MANAGING = new Set(['comment', 'rename', 'move', 'restore', 'delete', 'resolve']);
/** `undelete` brings a document back from the archive; `decide` accepts or declines a proposal. Neither reads the document first. */
const undelete = z.object({ action: z.literal('undelete'), documentId, teamId }).strict();
const decide = z.object({
  action: z.literal('decide'), proposalId: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/), decision: z.enum(['accept', 'decline']),
  reason: z.string().trim().max(500).optional(), teamId,
}).strict().refine(v => v.decision === 'decline' || v.reason === undefined, 'Only declining takes a reason');
const folderName = z.string().trim().min(1).max(120).refine(v => !/[/\\]/.test(v), 'A folder name has no slash');
/** `folder` makes, renames or deletes (when empty) a folder in a space, the folder named by its path from the space's root. */
const folder = z.object({
  action: z.literal('folder'), space: z.string().trim().min(1), op: z.enum(['create', 'rename', 'delete']),
  folders: z.array(folderName).min(1).max(32), name: folderName.optional(), teamId,
}).strict().refine(v => (v.op === 'rename') === (v.name !== undefined), 'rename, and only rename, takes the new name');
const handle = z.string().trim().min(1).max(64).transform(v => v.replace(/^@/, ''));
/** `access` changes who reads and edits a space: the whole team or named members, members added or removed, by handle. */
const access = z.object({
  action: z.literal('access'), space: z.string().trim().min(1), reading: z.enum(['team', 'members']).optional(),
  readers: z.array(handle).max(100).optional(), editors: z.array(handle).max(100).optional(), remove: z.array(handle).max(100).optional(), teamId,
}).strict().refine(v => v.reading !== undefined || !!v.readers?.length || !!v.editors?.length || !!v.remove?.length, 'access needs reading, readers, editors or remove');

/** What waits for the member's approval: deleting a document, or opening a space to more people (the whole team, or anyone added). */
export type KnowledgeApproval =
  | { action: 'delete'; documentId: string }
  | { action: 'access'; space: string; teamId?: string; team: boolean; readers: string[]; editors: string[] };

/** Whether a call waits for the member's approval, and what for; removing people or narrowing reading does not. */
export function knowledgeNeedsApproval(raw: unknown): KnowledgeApproval | null {
  const v = manage.safeParse(raw);
  if (v.success && v.data.action === 'delete') return { action: 'delete', documentId: v.data.documentId };
  const a = access.safeParse(raw);
  if (!a.success) return null;
  const { space, teamId, reading, readers = [], editors = [] } = a.data;
  return reading === 'team' || readers.length || editors.length ? { action: 'access', space, teamId, team: reading === 'team', readers, editors } : null;
}

/** The approval's words for opening a space: to the whole team, and whom it adds as a reader or an editor. */
export function knowledgeAccessApprovalText(space: string, change: { team: boolean; readers: string[]; editors: string[] }) {
  const at = (names: string[]) => names.map(n => `@${n}`).join(', ');
  const en = [change.team && 'the whole team will read it', change.readers.length && `${at(change.readers)} will read it`, change.editors.length && `${at(change.editors)} will edit it`].filter(Boolean).join('; ');
  const zh = [change.team && '全队都能读', change.readers.length && `${at(change.readers)} 能读`, change.editors.length && `${at(change.editors)} 能编辑`].filter(Boolean).join('；');
  return {
    en: `Let the agent open the knowledge space "${space}" to more people? After this, ${en}.`,
    zh: `允许智能体扩大知识空间“${space}”的访问范围？之后${zh}。`,
  };
}

/** The words of the approval DSH shows the member, in English and Chinese, keyed as approvalText's (artifact-tool.ts). */
export function knowledgeApprovalText(title: string) {
  return {
    en: `Let the agent delete the document "${title}"? It moves to the archive: its readers can still open it, read-only, and an editor of its space can restore it any time.`,
    zh: `允许智能体删除文档“${title}”？它会移到归档：读者仍可只读打开，空间的编辑者随时可以恢复。`,
  };
}

/** The folder a path of names leads to from a space's root: its id, '' for the root; an unknown name is refused with the choices. */
export function folderByNames(folders: { id: string; parentId: string; name: string }[], names: string[]) {
  let parent = '';
  for (const name of names) {
    const next = folders.find(f => f.parentId === parent && f.name === name);
    if (!next) {
      const here = folders.filter(f => f.parentId === parent).map(f => f.name);
      throw new Error(`No folder ${name} ${parent ? 'in that folder' : "at the space's root"}; the folders there: ${here.join(', ') || 'none'}. Make one with the folder action only if the member asks`);
    }
    parent = next.id;
  }
  return parent;
}

const input = z
  .object({
    action: z.literal('propose'),
    documentId: z.string().regex(/^[A-Za-z0-9_-]{1,32}$/),
    baseVersion: z.number().int().positive(),
    note: z.string().trim().min(1).max(200),
    content: z.string().optional(),
    path: z.string().min(1).optional(),
    attachments: z.array(z.string().min(1)).max(20).optional(),
  })
  .strict()
  .refine((v) => (v.content === undefined) !== (v.path === undefined), 'propose takes either content or path');

/**
 * The text of a new document: `content`, or the file at `path` inside the session's folder. A text carrying a synced
 * document's `knowledge:` line is that document's copy, so it is refused: a change to it is proposed, not created.
 */
export async function newDocumentText(cwd: string | undefined, content: string | undefined, path: string | undefined) {
  let text = content;
  if (text === undefined) {
    const { file, size } = await workspaceFile(cwd, path!);
    if (size > MAX_TEXT + 256) throw new Error('A document is at most 1 MiB');
    text = await readFile(file, 'utf8');
  }
  const stripped = stripFrontMatter(text);
  if (stripped.documentId !== undefined)
    throw new Error(`This text is a copy of document ${stripped.documentId}; to change it, use propose with that documentId`);
  if (Buffer.byteLength(stripped.text) > MAX_TEXT) throw new Error('A document is at most 1 MiB');
  return stripped.text;
}

/**
 * The space a new document goes to: one the member reads whose id or name is `space`, in the session's team preset's
 * team, else the named team, else the only team holding such a space. None, or several to choose from, is refused
 * with the choices.
 */
export function spaceFor(spaces: { teamId: string; id: string; name: string }[], space: string, presetTeam: string | undefined, teamId: string | undefined, teamName: (id: string) => string) {
  const team = presetTeam ?? teamId;
  if (presetTeam && teamId && teamId !== presetTeam) throw new Error(`This session's preset belongs to team ${teamName(presetTeam)}`);
  const found = spaces.filter(s => (s.id === space || s.name === space) && (!team || s.teamId === team));
  if (found.length === 1) return found[0];
  const known = spaces.filter(s => !team || s.teamId === team).map(s => `${s.name} (${teamName(s.teamId)}, ${s.id})`).join(', ');
  if (!found.length) throw new Error(`No space ${space} that this member reads${team ? ` in team ${teamName(team)}` : ''}. The spaces: ${known || 'none'}`);
  throw new Error(`Several spaces are named ${space}; give the space's id, or teamId: ${found.map(s => `${s.name} (${teamName(s.teamId)}, ${s.id})`).join(', ')}`);
}

/** The file at `path`, which must resolve inside the session's folder `cwd` after following links: its real path and size. */
async function workspaceFile(cwd: string | undefined, path: string) {
  if (!cwd) throw new Error('This session has no workspace to read a file from; give the text as content');
  const root = await realpath(cwd);
  const file = await realpath(isAbsolute(path) ? path : resolve(cwd, path)).catch(() => {
    throw new Error(`No file ${path} in this session's workspace`);
  });
  if (file !== root && !file.startsWith(root + sep)) throw new Error("The file must be inside this session's workspace; copy a synced document there to change it");
  const info = await stat(file);
  if (!info.isFile()) throw new Error(`${path} is not a file`);
  return { file, size: info.size };
}

/**
 * The files a proposal attaches: each inside the session's folder, as `path` is, at most 20 MiB, and named by its base
 * name, which must differ from every other one's.
 */
export async function proposalAttachments(cwd: string | undefined, paths: string[]) {
  const out: { name: string; bytes: Uint8Array }[] = [];
  for (const path of paths) {
    const { file, size } = await workspaceFile(cwd, path);
    if (size > MAX_ATTACHMENT) throw new Error(`${path} is larger than 20 MiB, the most an attachment may be`);
    const name = basename(path);
    if (out.some(other => other.name === name)) throw new Error(`Two attachments are named ${name}; an attachment is named by its file's name, so rename one`);
    out.push({ name, bytes: await readFile(file) });
  }
  return out;
}

/**
 * The text a proposal sends: `content`, or the file at `path`, which must resolve inside the session's folder after
 * following links. The copy's `knowledge:` front matter line is removed; one naming another document, or a version
 * other than `baseVersion`, is refused, since the change would then not be the one the agent meant.
 */
export async function proposalText(cwd: string | undefined, documentId: string, baseVersion: number, content: string | undefined, path: string | undefined) {
  let text = content;
  if (text === undefined) {
    const { file, size } = await workspaceFile(cwd, path!);
    if (size > MAX_TEXT + 256) throw new Error('A document is at most 1 MiB');
    text = await readFile(file, 'utf8');
  }
  const stripped = stripFrontMatter(text);
  if (stripped.documentId !== undefined && stripped.documentId !== documentId)
    throw new Error(`This text is a copy of document ${stripped.documentId}, not ${documentId}`);
  if (stripped.version !== undefined && stripped.version !== baseVersion)
    throw new Error(`This text starts from version ${stripped.version}; give that as baseVersion, or the text of version ${baseVersion}`);
  if (Buffer.byteLength(stripped.text) > MAX_TEXT) throw new Error('A document is at most 1 MiB');
  return stripped.text;
}

export interface KnowledgeToolOptions {
  client: TeamworkClient;
  knowledge: KnowledgeSync;
  /** The session's team preset: its session changes only its own team's documents. */
  preset?: (agent: Agent) => PresetContext | undefined;
}

/** What the tool's result says to the agent, before the link it adds. */
function knowledgeText(value: unknown): string {
  const found = (value as { results?: { documentId: string; version: number; title: string; heading: string; snippet: string; synced: boolean }[] }).results;
  if (found) return (found.length
    ? found.map(r => `- "${r.title}" document ${r.documentId}, version ${r.version}${r.synced ? ', in the synced copy' : ''}${r.heading ? ` › ${r.heading}` : ''}: ${r.snippet}`).join('\n')
    : 'No document matches.');
  if ((value as { read?: boolean }).read) return ((value as { text: string }).text);
  const managed = value as { done?: string; title?: string; documentId: string; version?: number; commentId?: string; space?: string; folder?: string; reading?: string; readers?: string[]; editors?: string[] };
  if (managed.done === 'access') return (
    `Space ${managed.space} is now read by ${managed.reading === 'team' ? 'the whole team' : `its members only${managed.readers?.length ? `, readers ${managed.readers.join(', ')}` : ''}`}; its editors: ${managed.editors?.join(', ') || 'none named'}. Tell the member so.`);
  if (managed.done?.startsWith('folder-')) return ({
    'folder-create': `Made the folder ${managed.folder} in space ${managed.space}. Tell the member so.`,
    'folder-rename': `Renamed the folder; it is now ${managed.folder} in space ${managed.space}. Tell the member so.`,
    'folder-delete': `Deleted the empty folder ${managed.folder} in space ${managed.space}. Tell the member so.`,
  }[managed.done] ?? `Done: ${managed.done}.`);
  if (managed.done) return ({
    comment: `Commented on "${managed.title}" (document ${managed.documentId}) as comment ${managed.commentId}. Tell the member so.`,
    rename: `Renamed document ${managed.documentId} to "${managed.title}". Tell the member so.`,
    move: `Moved "${managed.title}" (document ${managed.documentId}). Tell the member so.`,
    restore: `Restored "${managed.title}" (document ${managed.documentId}): its text is now that of the version you named, as version ${managed.version}; every version is kept. Tell the member so.`,
    delete: `Deleted "${managed.title}" (document ${managed.documentId}): it is archived, still readable to its readers, and an editor of its space can restore it any time. Tell the member so.`,
    resolve: `Resolved comment ${managed.commentId} on "${managed.title}" (document ${managed.documentId}). Tell the member so.`,
    reopen: `Reopened comment ${managed.commentId} on "${managed.title}" (document ${managed.documentId}). Tell the member so.`,
    undelete: `Restored "${managed.title}" (document ${managed.documentId}) from the archive, back where it was. Tell the member so.`,
    accept: `Accepted proposal ${(value as { proposalId?: string }).proposalId}: its text is now version ${managed.version} of "${managed.title}" (document ${managed.documentId}). Tell the member so.`,
    decline: `Declined proposal ${(value as { proposalId?: string }).proposalId} to "${managed.title}" (document ${managed.documentId}); its author is told why. Tell the member so.`,
  }[managed.done] ?? `Done: ${managed.done}.`);
  const made = value as { created?: boolean; saved?: boolean; title: string; documentId: string; proposalId: string };
  if (made.created) return (made.saved
    ? `Made the document "${made.title}" (document ${made.documentId}, version 1). The space takes an editor's agent's changes directly, so it exists now, and the space's owner is told and can undo it. It reaches the synced copy on the next sync. Tell the member so.`
    : `Proposed the new document "${made.title}" as proposal ${made.proposalId}. It does not exist yet: an editor of its space accepts or declines it. Tell the member so.`);
  const v = value as { documentId: string; title?: string; proposalId?: string; baseVersion?: number; saved?: boolean; stale?: boolean; version?: number; text?: string; attachments?: string[] };
  const attached = v.attachments?.length ? ` Attached ${v.attachments.join(', ')}.` : '';
  const text = v.stale
    ? `Not proposed: document ${v.documentId} is at version ${v.version} now, not the version your change started from. Its current text follows. Reapply your change to it, then propose again with baseVersion ${v.version}.\n\n${v.text}`
    : v.saved
      ? `Saved your change to "${v.title}" (document ${v.documentId}) as version ${v.version}.${attached} The space takes an editor's agent's changes directly, so it is in the document now, and the space's owner is told and can undo it. Tell the member so.`
      : `Proposed a change to "${v.title}" (document ${v.documentId}, on version ${v.baseVersion}) as proposal ${v.proposalId}.${attached} It is not in the document yet: an editor of its space reviews the difference and accepts or declines it. Tell the member so.`;
  return text;
}

export function registerKnowledgeTool(ctx: Context, options: KnowledgeToolOptions) {
  const { client, knowledge, preset } = options;

  /** The team a document is in: the copy's, else the session's or the named one; a session's team preset holds it to its team. */
  const teamOf = (agent: Agent | undefined, id: string, requested: string | undefined) => {
    const team = artifactTeam(client.current(), agent ? preset?.(agent)?.teamId : undefined, requested);
    const synced = knowledge.find(id);
    if (synced) {
      if (team && synced.teamId !== team) throw new Error(`Document ${id} belongs to another team than this session's; change it from a session of that team`);
      return synced.teamId;
    }
    return team;
  };
  const acting = (agent: Agent | undefined) => ({ actor: 'agent' as const, computer: hostname().slice(0, 64), sessionId: agent ? String(agent.session.header.id) : '' });
  /** A request as the member's agent; a refusal is an error the agent can act on. */
  const ask = async <T>(agent: Agent | undefined, method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE', path: string, body: unknown, signal: AbortSignal | undefined, about: string): Promise<T> => {
    const got = await client.teamApi(method, path, '', body, acting(agent), signal);
    if (got.status < 400) return got.body as T;
    const code = (got.body as { error?: string }).error ?? '';
    const words: Record<string, string> = {
      knowledge_not_found: `${about} is not one this member may read in this team`,
      knowledge_not_editor: about.includes('space ')
        ? `The member does not edit ${about.slice(about.indexOf('space '))}, so their agent cannot change it; an editor of the space can`
        : `The member does not edit the space of ${about}, so their agent cannot change it; a reader proposes a change instead`,
      knowledge_space_reviews: `The space of ${about} reviews its agents' changes, so an agent cannot do this there; ask the member to do it`,
      knowledge_name_taken: 'That name is already taken in that folder',
      knowledge_folder_not_empty: 'The folder still holds documents or folders; only an empty folder is deleted',
      knowledge_member_not_in_team: 'Someone named is not a member of the team',
      knowledge_comment_reply: 'That comment is a reply; answer the thread by its first comment\'s id',
    };
    throw new Error(`Not done: ${words[code] ?? `the server refused (${got.status}${code ? ` ${code}` : ''})`}`);
  };
  async function manageDocument(args: z.infer<typeof manage>, agent: Agent | undefined, signal: AbortSignal | undefined) {
    const team = teamOf(agent, args.documentId, args.teamId);
    const base = `teams/${encodeURIComponent(team)}/knowledge`;
    const path = `${base}/documents/${encodeURIComponent(args.documentId)}`;
    const about = `document ${args.documentId}`;
    const doc = await ask<{ title: string; spaceId: string; version: number }>(agent, 'GET', path, undefined, signal, about);
    const out = { teamId: team, documentId: args.documentId, title: doc.title, done: args.action, url: knowledgeDocumentUrl(client.endpoint, team, args.documentId) };
    switch (args.action) {
      case 'comment': {
        const made = await ask<{ id: string }>(agent, 'POST', `${path}/comments`, { parentId: args.replyTo ?? '', version: doc.version, quote: args.replyTo ? '' : args.quote ?? '', anchor: '', body: args.body }, signal, about);
        return { ...out, commentId: made.id };
      }
      case 'rename':
        await ask(agent, 'PATCH', path, { title: args.title }, signal, about);
        return { ...out, title: args.title };
      case 'move': {
        const tree = await ask<{ spaces: { id: string; folders: { id: string; parentId: string; name: string }[] }[] }>(agent, 'GET', base, undefined, signal, about);
        const folderId = folderByNames(tree.spaces.find(s => s.id === doc.spaceId)?.folders ?? [], args.folders);
        await ask(agent, 'PATCH', path, { folderId }, signal, about);
        return out;
      }
      case 'restore': {
        const restored = await ask<{ currentVersion: number }>(agent, 'POST', `${path}/versions/${args.version}/restore`, {}, signal, `version ${args.version} of ${about}`);
        return { ...out, version: restored.currentVersion };
      }
      case 'delete':
        await ask(agent, 'DELETE', path, undefined, signal, about);
        return out;
      case 'resolve':
        await ask(agent, 'PATCH', `${base}/comments/${encodeURIComponent(args.commentId)}`, { resolved: args.resolved }, signal, `comment ${args.commentId} on ${about}`);
        return { ...out, commentId: args.commentId, ...(args.resolved ? {} : { done: 'reopen' }) };
    }
  }

  /** Brings a document back from the archive, where an editor of its space finds it until it is deleted for good. */
  async function undeleteDocument(args: z.infer<typeof undelete>, agent: Agent | undefined, signal: AbortSignal | undefined) {
    const team = teamOf(agent, args.documentId, args.teamId);
    const about = `deleted document ${args.documentId}`;
    const doc = await ask<{ title: string }>(agent, 'POST', `teams/${encodeURIComponent(team)}/knowledge/deleted/${encodeURIComponent(args.documentId)}/restore`, {}, signal, about);
    return { teamId: team, documentId: args.documentId, title: doc.title, done: 'undelete', url: knowledgeDocumentUrl(client.endpoint, team, args.documentId) };
  }

  /** A space the member reads, by name or id, with its team; and the team's knowledge path. */
  const spaceNamed = (agent: Agent | undefined, name: string, teamId: string | undefined) => {
    const teams = client.current()?.teams ?? [];
    const space = spaceFor(knowledge.status().spaces, name, agent ? preset?.(agent)?.teamId : undefined, teamId, id => teams.find(t => t.teamId === id)?.teamName ?? id);
    return { ...space, base: `teams/${encodeURIComponent(space.teamId)}/knowledge` };
  };

  /** Makes a folder under the path's others, or renames or deletes the folder the path leads to. */
  async function manageFolder(args: z.infer<typeof folder>, agent: Agent | undefined, signal: AbortSignal | undefined) {
    const space = spaceNamed(agent, args.space, args.teamId);
    const about = `the folder ${args.folders.join(' / ')} in space ${space.name}`;
    const tree = await ask<{ spaces: { id: string; folders: { id: string; parentId: string; name: string }[] }[] }>(agent, 'GET', space.base, undefined, signal, `space ${space.name}`);
    const folders = tree.spaces.find(s => s.id === space.id)?.folders;
    if (!folders) throw new Error(`Space ${space.name} is not one this member reads any more`);
    const out = { teamId: space.teamId, space: space.name, folder: args.folders.join(' / '), done: `folder-${args.op}` };
    if (args.op === 'create') {
      const parentId = folderByNames(folders, args.folders.slice(0, -1));
      await ask(agent, 'POST', `${space.base}/folders`, { spaceId: space.id, parentId, name: args.folders.at(-1) }, signal, about);
      return out;
    }
    const id = folderByNames(folders, args.folders);
    if (args.op === 'rename') {
      await ask(agent, 'PATCH', `${space.base}/folders/${encodeURIComponent(id)}`, { name: args.name }, signal, about);
      return { ...out, folder: [...args.folders.slice(0, -1), args.name].join(' / ') };
    }
    await ask(agent, 'DELETE', `${space.base}/folders/${encodeURIComponent(id)}`, undefined, signal, about);
    return out;
  }

  /** Changes who reads and edits a space from what it is now: its reading, then members added and removed, by handle. */
  async function setAccess(args: z.infer<typeof access>, agent: Agent | undefined, signal: AbortSignal | undefined) {
    const space = spaceNamed(agent, args.space, args.teamId);
    const about = `space ${space.name}`;
    const path = `${space.base}/spaces/${encodeURIComponent(space.id)}/access`;
    const [now, team] = await Promise.all([
      ask<{ reading: 'team' | 'members'; readers: string[]; editors: string[] }>(agent, 'GET', path, undefined, signal, about),
      ask<{ members: { userId: string; handle: string; name?: string }[] }>(agent, 'GET', `teams/${encodeURIComponent(space.teamId)}`, undefined, signal, `team ${space.teamId}`),
    ]);
    const byHandle = new Map(team.members.map(m => [m.handle.toLowerCase(), m.userId]));
    const handleOf = new Map(team.members.map(m => [m.userId, m.handle]));
    const idOf = (h: string) => {
      const id = byHandle.get(h.toLowerCase());
      if (!id) throw new Error(`No member @${h} in the team; the members: ${team.members.map(m => `@${m.handle}`).join(', ')}`);
      return id;
    };
    const readers = new Set(now.readers), editors = new Set(now.editors);
    for (const h of args.remove ?? []) { const id = idOf(h); readers.delete(id); editors.delete(id); }
    for (const h of args.readers ?? []) { const id = idOf(h); editors.delete(id); readers.add(id); }
    for (const h of args.editors ?? []) { const id = idOf(h); readers.delete(id); editors.add(id); }
    const reading = args.reading ?? now.reading;
    const got = await ask<{ reading: string; readers: string[]; editors: string[] }>(agent, 'PUT', path,
      { reading, readers: reading === 'members' ? [...readers] : [], editors: [...editors] }, signal, about);
    const named = (ids: string[]) => ids.map(id => `@${handleOf.get(id) ?? id}`);
    return { teamId: space.teamId, space: space.name, done: 'access', reading: got.reading, readers: named(got.readers), editors: named(got.editors) };
  }

  /** Accepts a proposal as the document's next version, or declines it with a reason its author reads. */
  async function decideProposal(args: z.infer<typeof decide>, agent: Agent | undefined, signal: AbortSignal | undefined) {
    const team = artifactTeam(client.current(), agent ? preset?.(agent)?.teamId : undefined, args.teamId);
    const path = `teams/${encodeURIComponent(team)}/knowledge/proposals/${encodeURIComponent(args.proposalId)}/${args.decision}`;
    const about = `proposal ${args.proposalId}`;
    try {
      const got = await ask<{ documentId: string; documentTitle: string; version: number }>(agent, 'POST', path, args.decision === 'decline' ? { reason: args.reason ?? '' } : {}, signal, about);
      return { teamId: team, documentId: got.documentId, title: got.documentTitle, proposalId: args.proposalId, done: args.decision, url: knowledgeDocumentUrl(client.endpoint, team, got.documentId), ...(args.decision === 'accept' ? { version: got.version } : {}) };
    } catch (error) {
      if (error instanceof Error && /\(409 knowledge_stale\)/.test(error.message))
        throw new Error(`Not accepted: ${about} starts from a version that is no longer current, so it cannot be accepted as it is. Decline it with a reason, or tell the member`);
      if (error instanceof Error && /\(409/.test(error.message)) throw new Error(`Not done: ${about} was already decided or withdrawn`);
      throw error;
    }
  }

  // Deleting a document, or opening a space to more people, waits for the member, whatever any other policy allows; a refusal stands.
  ctx.on('tools/pre-execute', async (exec, next) => {
    if (exec.name !== 'teamwork_knowledge') return next();
    try { artifactTeam(client.current(), exec.agent ? preset?.(exec.agent)?.teamId : undefined, (exec.arguments as { teamId?: string } | null)?.teamId); }
    catch (error) { return { kind: 'deny' as const, reason: (error as Error).message }; }
    const wanted = knowledgeNeedsApproval(exec.arguments);
    const policy = await next();
    if (!wanted || policy.kind === 'deny' || policy.kind === 'cancel') return policy;
    if (wanted.action === 'access') {
      let name = wanted.space;
      try { name = spaceNamed(exec.agent, wanted.space, wanted.teamId).name; } catch { /* the approval names the space as the agent did */ }
      const words = knowledgeAccessApprovalText(name, wanted);
      return { kind: 'ask' as const, reason: words.en, displayReason: words };
    }
    let title = wanted.documentId;
    try {
      const team = teamOf(exec.agent, wanted.documentId, (exec.arguments as { teamId?: string }).teamId);
      const got = await client.teamApi('GET', `teams/${encodeURIComponent(team)}/knowledge/documents/${encodeURIComponent(wanted.documentId)}`, '', undefined, { actor: 'agent' }, exec.signal);
      if (got.status === 200 && typeof (got.body as { title?: unknown }).title === 'string') title = (got.body as { title: string }).title;
    } catch { /* the approval names the document by its id */ }
    const words = knowledgeApprovalText(title);
    return { kind: 'ask' as const, reason: words.en, displayReason: words };
  });

  registerAgentTool(
    ctx,
    {
      name: 'teamwork_knowledge',
      description:
        "Change one of the team's knowledge documents (pages), which you search and read through this tool. " +
        'Give its documentId and, as baseVersion, the version your change starts from: both are in the copy\'s front matter line knowledge: {documentId}@{version}. ' +
        'Give the complete new Markdown text as content, or as path, a file in this workspace holding it (a copy of the synced file with your change is fine; its knowledge: line is removed). ' +
        'To attach images or files, name each in the text as ![[name]] (an image, shown) or [[name]] (a file, linked) and pass the files as attachments; they are uploaded under their file names before the proposal. ' +
        'create proposes a new document: the space (its name or id), the folders above it by name (they must exist; none for the space\'s root), a title, a note, and content or path, with no knowledge: line. It is made at once where a change would be saved at once, and is otherwise a proposal an editor accepts; it cannot attach files until it exists. ' +
        'A space the member chose not to sync is not in the copy: search finds its documents on the server (query, at most 100 characters) and read gives one\'s text; prefer the copy for the rest. ' +
        'When the member edits the document\'s space and the space takes changes directly, your change is saved as the next version at once and the space\'s owner is told; otherwise it is a proposal that an editor of the space accepts or declines. The result says which. You cannot change who may read a document. ' +
        'Only when the member asks: comment on a document (body; quote, exact words of its current text the comment is about; or replyTo, a comment id, to answer its thread); rename it (title); move it (folders, by name from its space\'s root, none for the root); restore an earlier version (version) as its next one, which undoes later changes and keeps every version; or delete it, which moves it to the archive and waits for the member to approve; resolve a comment thread (commentId, its first comment; resolved false reopens it); undelete a document from the archive (documentId; its folder must still exist); or decide a proposal (proposalId; decision accept or decline, with a reason when declining). In a space (space): make, rename or delete an empty folder (folder; op; folders, the folder\'s path from the root ending with its name; name, its new name for rename); or change who reads and edits it (access; reading team or members; readers and editors to add and remove to take out, by handle), which waits for the member to approve when it lets more people in. Each is recorded as yours, the member\'s agent.',
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['propose', 'create', 'search', 'read', 'comment', 'resolve', 'rename', 'move', 'restore', 'delete', 'undelete', 'decide', 'folder', 'access'] },
          op: { type: 'string', enum: ['create', 'rename', 'delete'], description: 'folder: what to do to the folder' },
          name: { type: 'string', maxLength: 120, description: 'folder, rename: the folder\'s new name' },
          reading: { type: 'string', enum: ['team', 'members'], description: 'access: the whole team reads the space, or only its named members' },
          readers: { type: 'array', items: { type: 'string' }, maxItems: 100, description: 'access: members to add as readers, by handle' },
          editors: { type: 'array', items: { type: 'string' }, maxItems: 100, description: 'access: members to add as editors, by handle' },
          remove: { type: 'array', items: { type: 'string' }, maxItems: 100, description: 'access: members to take out of the space, by handle' },
          body: { type: 'string', maxLength: 4000, description: 'comment: what you say' },
          quote: { type: 'string', maxLength: 500, description: 'comment: the exact words of the document\'s current text the comment is about' },
          replyTo: { type: 'string', description: 'comment: the id of a comment whose thread you answer' },
          commentId: { type: 'string', description: 'resolve: the id of the thread\'s first comment' },
          resolved: { type: 'boolean', description: 'resolve: false to reopen the thread; true when left out' },
          proposalId: { type: 'string', description: 'decide: the proposal' },
          decision: { type: 'string', enum: ['accept', 'decline'], description: 'decide: accept it as the document\'s next version, or decline it' },
          reason: { type: 'string', maxLength: 500, description: 'decide, declining: why, for its author' },
          space: { type: 'string', description: 'create, folder and access: the space, by its name in the copy or its id' },
          folders: { type: 'array', items: { type: 'string' }, maxItems: 32, description: "create and move: the folders above the document by name, from the space's root; folder: the folder's own path from the root, ending with its name" },
          title: { type: 'string', maxLength: 120, description: 'create and rename: the document\'s title, with no slash' },
          query: { type: 'string', maxLength: 100, description: 'search: the words to find' },
          version: { type: 'integer', minimum: 1, description: 'read: a version other than the current one; restore: the version to restore' },
          teamId: { type: 'string', description: "only when asked to choose, one of the member's teams" },
          documentId: { type: 'string', description: 'The document, from its knowledge: line' },
          baseVersion: { type: 'integer', minimum: 1, description: 'The version your change starts from, from its knowledge: line' },
          note: { type: 'string', maxLength: 200, description: 'One line for the editor: what changed and why' },
          content: { type: 'string', description: 'The complete new Markdown text' },
          path: { type: 'string', description: 'A file in this workspace holding the complete new Markdown text' },
          attachments: { type: 'array', items: { type: 'string' }, maxItems: 20, description: 'Files in this workspace to attach, each at most 20 MiB, named in the text by its file name as ![[name]] or [[name]]' },
        },
        required: ['action'],
        additionalProperties: false,
      },
      output: {
        schema: {
          type: 'object',
          properties: {
            teamId: { type: 'string' }, documentId: { type: 'string' }, title: { type: 'string' }, proposalId: { type: 'string' },
            baseVersion: { type: 'integer' }, saved: { type: 'boolean' }, stale: { type: 'boolean' }, version: { type: 'integer' }, text: { type: 'string' },
            attachments: { type: 'array', items: { type: 'string' } },
            results: { type: 'array', items: { type: 'object', additionalProperties: true } }, read: { type: 'boolean' }, created: { type: 'boolean' },
            done: { type: 'string' }, commentId: { type: 'string' }, space: { type: 'string' }, folder: { type: 'string' },
            reading: { type: 'string' }, readers: { type: 'array', items: { type: 'string' } }, editors: { type: 'array', items: { type: 'string' } },
          },
          required: ['teamId'],
          additionalProperties: false,
        },
        render: (_args, value) => {
          const text = knowledgeText(value);
          const url = (value as { url?: string }).url;
          return [{ type: 'text', text: url && !(value as { stale?: boolean }).stale ? `${text} Its link is ${url}: give the member this link to open it.` : text }];
        },
        // Only a sent proposal is a card in the conversation; a stale answer is the agent's to act on.
        presentationMeta: (_args, value) => ((value as { stale?: boolean; results?: unknown; read?: boolean; done?: string }).stale || (value as { results?: unknown }).results || (value as { read?: boolean }).read || (value as { done?: string }).done ? null : { teamworkKnowledgeProposal: value }),
      },
      async execute(raw, exec) {
        const agent = exec.agent;
        const currentTeam = artifactTeam(client.current(), agent ? preset?.(agent)?.teamId : undefined, (raw as { teamId?: string } | null)?.teamId);
        const action = (raw as { action?: unknown } | null)?.action;
        if (action === 'create') {
          const ask = create.parse(raw);
          const teams = client.current()?.teams ?? [];
          const teamName = (id: string) => teams.find(t => t.teamId === id)?.teamName ?? id;
          const space = spaceFor(knowledge.status().spaces, ask.space, agent ? preset?.(agent)?.teamId : undefined, ask.teamId, teamName);
          const text = await newDocumentText(agent?.session.header.cwd, ask.content, ask.path);
          try {
            const proposal = await client.proposeNewKnowledge(space.teamId, {
              spaceId: space.id, folders: ask.folders, title: ask.title, text, note: ask.note, computer: hostname().slice(0, 64), sessionId: agent ? String(agent.session.header.id) : '',
            }, exec.signal);
            const saved = proposal.state === 'accepted';
            const url = saved ? knowledgeDocumentUrl(client.endpoint, space.teamId, proposal.documentId) : knowledgeProposalUrl(client.endpoint, space.teamId, proposal.id);
            return { teamId: space.teamId, documentId: proposal.documentId, title: proposal.documentTitle, proposalId: proposal.id, created: true, url, ...(saved ? { saved, version: proposal.version } : {}) };
          } catch (error) {
            if (!(error instanceof KnowledgeError)) throw error;
            if (error.code === 'knowledge_name_taken') throw new Error(`Not proposed: a document titled "${ask.title}" is already in that folder. Propose a change to it instead, or choose another title`);
            if (error.code === 'knowledge_not_found') throw new Error(`Space ${space.name} is not one this member reads any more`);
            if (error.code === 'knowledge_too_large') throw new Error('A document is at most 1 MiB');
            if (error.status === 400)
              throw new Error(`Not proposed: ${error.detail || 'the request was refused'}${/folder/i.test(error.detail) ? '. Folders must already exist in the space, named from its root; make a missing one with the folder action only if the member asks' : ''}`);
            throw error;
          }
        }
        if (typeof action === 'string' && MANAGING.has(action)) return manageDocument(manage.parse(raw), agent, exec.signal);
        if (action === 'undelete') return undeleteDocument(undelete.parse(raw), agent, exec.signal);
        if (action === 'decide') return decideProposal(decide.parse(raw), agent, exec.signal);
        if (action === 'folder') return manageFolder(folder.parse(raw), agent, exec.signal);
        if (action === 'access') return setAccess(access.parse(raw), agent, exec.signal);
        if (action === 'search' || action === 'read') {
          const ask = action === 'search' ? search.parse(raw) : read.parse(raw);
          const teamId = artifactTeam(client.current(), agent ? preset?.(agent)?.teamId : undefined, ask.teamId);
          if (ask.action === 'search') {
            const results = await client.searchKnowledgeOnline(teamId, ask.query, exec.signal);
            return { teamId, results: results.map(r => ({ documentId: r.id, version: r.version, title: r.title, heading: r.heading, snippet: r.snippet, synced: knowledge.find(r.id)?.teamId === teamId })) };
          }
          const doc = await client.readKnowledge(teamId, ask.documentId, ask.version, exec.signal).catch((error: unknown) => {
            if (error instanceof KnowledgeError && (error.status === 404 || error.code === 'knowledge_not_found')) throw new Error(`Document ${ask.documentId} is not one this member may read in this team`);
            throw error;
          });
          // The same front matter line as the copy's, so a change starts from the version read.
          return { teamId, documentId: doc.id, title: doc.title, version: doc.version, read: true, text: withFrontMatter(doc.id, doc.version, doc.text, doc.reviewBy) };
        }
        const args = input.parse(raw);
        const synced = knowledge.find(args.documentId);
        if (!synced) {
          const skipped = knowledge.status().spaces.filter(space => space.teamId === currentTeam && !space.synced).map(space => space.name);
          throw new Error(`Document ${args.documentId} is not in this member's synced knowledge; check the id in its knowledge: line, or sync in the Teamwork panel` +
            (skipped.length ? `. It may be in a space the member chose not to sync to this computer (${skipped.join(', ')}); they can turn it back on in the Teamwork panel, Settings › Teams` : ''));
        }
        const team = agent && preset?.(agent)?.teamId;
        if (team && synced.teamId !== team) {
          throw new Error(`Document ${args.documentId} is not available in this session`);
        }
        const text = await proposalText(agent?.session.header.cwd, args.documentId, args.baseVersion, args.content, args.path);
        const files = await proposalAttachments(agent?.session.header.cwd, args.attachments ?? []);
        try {
          for (const file of files) {
            try { await client.attachKnowledge(synced.teamId, args.documentId, file.name, file.bytes, exec.signal); }
            catch (error) {
              if (!(error instanceof KnowledgeError)) throw error;
              if (error.code === 'knowledge_name_taken')
                throw new Error(`Not proposed: document ${args.documentId} already has a different file named ${file.name}, and a name keeps its file for the document's life. Give your file another name, refer to it by that name in the text, and propose again.`);
              if (error.code === 'knowledge_team_full') throw new Error('Not proposed: the team\'s knowledge attachments are at their 2 GiB limit; tell the member, since an administrator has to make room');
              if (error.status === 400) throw new Error(`Not proposed: ${file.name} cannot be attached${error.detail ? `: ${error.detail}` : ''}. An attachment is an image, PDF, text, CSV, JSON, Office or zip file whose name holds none of [ ] | # ^`);
              throw error;
            }
          }
          const proposal = await client.proposeKnowledge(synced.teamId, args.documentId, {
            baseVersion: args.baseVersion, text, note: args.note, computer: hostname().slice(0, 64), sessionId: agent ? String(agent.session.header.id) : '',
          }, exec.signal);
          const saved = proposal.state === 'accepted';
          const url = saved ? knowledgeDocumentUrl(client.endpoint, synced.teamId, args.documentId) : knowledgeProposalUrl(client.endpoint, synced.teamId, proposal.id);
          return { teamId: synced.teamId, documentId: args.documentId, title: proposal.documentTitle, proposalId: proposal.id, baseVersion: proposal.baseVersion, url, ...(saved ? { saved, version: proposal.version } : {}), ...(files.length ? { attachments: files.map(file => file.name) } : {}) };
        } catch (error) {
          if (!(error instanceof KnowledgeError)) throw error;
          if (error.code === 'knowledge_stale') {
            const current = await client.readKnowledge(synced.teamId, args.documentId, undefined, exec.signal);
            return { teamId: synced.teamId, documentId: args.documentId, title: current.title, stale: true, version: current.version, text: current.text };
          }
          if (error.code === 'knowledge_not_found') throw new Error(`Document ${args.documentId} is not one this member may read any more`);
          if (error.code === 'knowledge_too_large') throw new Error('A document is at most 1 MiB, and an attachment 20 MiB');
          throw error;
        }
      },
    },
    agent => !!client.current()?.teams.some(team => team.teamId === preset?.(agent)?.teamId),
  );
}
