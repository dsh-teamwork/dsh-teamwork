/**
 * A knowledge document's attachments, shown in the panel as the console shows them: an image in the text, a PDF or
 * any other file opened from its link. The platform serves them only with the member's token, which never reaches the
 * browser, so this DSH's web server serves them at `/teamwork-k/{key}/{name}`: from the knowledge copy when it holds
 * the file (src/knowledge-sync.ts), else from the platform as the member. The key names one document, holds for an
 * hour, and the newest 200 are kept; the platform's headers go with every file, so none runs anything here: every type
 * but a PDF under a sandbox, and only an image or a PDF shown rather than downloaded.
 */

import { randomBytes } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { Readable } from 'node:stream';

export interface KnowledgeFileSource {
  allowed(teamId: string): boolean;
  /** Where the copy holds attachment `name` of document `documentId`, with its digest, or nothing. */
  local(teamId: string, documentId: string, name: string): { path: string; digest: string } | undefined;
  /** The platform's answer for the attachment, fetched as the member. */
  fetch(teamId: string, documentId: string, name: string, init: { headers: Record<string, string>; signal: AbortSignal }): Promise<Response>;
}

/** Where documents' attachments are served on this DSH's web server. */
export const FILES_PREFIX = '/teamwork-k';
const KEPT = 60 * 60 * 1000;
const MOST = 200;
const SANDBOX = "sandbox; default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'";

/** The types a file of the copy is served as, by its extension, as the platform types them; anything else is downloaded. */
const TYPES: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif',
  svg: 'image/svg+xml', bmp: 'image/bmp', ico: 'image/x-icon', pdf: 'application/pdf',
};

interface Held { teamId: string; documentId: string; until: number }

export class KnowledgeFiles {
  private lifetime = new AbortController();
  private held = new Map<string, Held>();
  constructor(private source: KnowledgeFileSource, private now = () => Date.now()) {}

  /** A key for a document's attachments; the platform says on each file whether the member reads it. */
  open(teamId: string, documentId: string) {
    if (!this.source.allowed(teamId)) throw new Error('Files unavailable');
    const now = this.now();
    for (const [key, held] of this.held) if (held.until <= now) this.held.delete(key);
    const key = randomBytes(32).toString('base64url');
    const until = now + KEPT;
    this.held.set(key, { teamId, documentId, until });
    while (this.held.size > MOST) this.held.delete(this.held.keys().next().value!);
    return { path: `${FILES_PREFIX}/${key}/`, expiresAt: new Date(until).toISOString() };
  }

  /** Forgets every key, as signing out does. */
  clear() { this.held.clear(); this.lifetime.abort(); this.lifetime = new AbortController(); }

  /** Answers `GET /teamwork-k/{key}/{name}`: the file, or a 404 that says nothing. */
  async serve(request: Request): Promise<Response> {
    const rest = new URL(request.url).pathname.slice(FILES_PREFIX.length + 1);
    const slash = rest.indexOf('/');
    if (slash < 0) return gone();
    const key = rest.slice(0, slash), held = this.held.get(key);
    const active = () => !!held && this.held.get(key) === held && this.now() < held.until && this.source.allowed(held.teamId);
    if (!held || !active()) return gone();
    const signal = AbortSignal.any([this.lifetime.signal, request.signal, AbortSignal.timeout(60000)]);
    let name: string;
    try { name = decodeURIComponent(rest.slice(slash + 1)); } catch { return gone(); }
    // An attachment's name is one segment of the platform's route.
    if (!name || name.length > 255 || /[/\\\u0000-\u001f]/.test(name) || name === '.' || name === '..') return gone();
    const head = request.method === 'HEAD';
    const tag = request.headers.get('if-none-match');
    try {
      const local = this.source.local(held.teamId, held.documentId, name);
      if (local) {
        const info = await stat(local.path).catch(() => undefined);
        if (!active()) return gone();
        if (info?.isFile()) return this.fromCopy(local.path, local.digest, info.size, name, tag, head, signal);
      }
      const ask: Record<string, string> = {};
      if (tag) ask['if-none-match'] = tag;
      const got = await this.source.fetch(held.teamId, held.documentId, name, { headers: ask, signal });
      if (!active() || (got.status !== 200 && got.status !== 304)) { await got.body?.cancel(); return gone(); }
      const headers = new Headers();
      for (const header of ['content-type', 'content-length', 'content-disposition', 'etag', 'content-security-policy']) {
        const value = got.headers.get(header);
        if (value) headers.set(header, value);
      }
      fence(headers, got.status === 304);
      if (head || got.status === 304) { await got.body?.cancel(); return new Response(null, { status: got.status, headers }); }
      return new Response(got.body, { status: 200, headers });
    } catch {
      return gone();
    }
  }

  private fromCopy(path: string, digest: string, size: number, name: string, tag: string | null, head: boolean, signal: AbortSignal) {
    const type = TYPES[/\.([A-Za-z0-9]+)$/.exec(name)?.[1]?.toLowerCase() ?? ''] ?? 'application/octet-stream';
    const etag = `"${digest}"`;
    const headers = new Headers({ etag, 'content-type': type, 'content-length': String(size) });
    if (type !== 'application/pdf') headers.set('content-security-policy', SANDBOX);
    const inline = type.startsWith('image/') || type === 'application/pdf';
    headers.set('content-disposition', `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(name)}`);
    fence(headers);
    if (tag === etag) { headers.delete('content-length'); return new Response(null, { status: 304, headers }); }
    if (head) return new Response(null, { status: 200, headers });
    return new Response(Readable.toWeb(createReadStream(path, { signal })) as ReadableStream, { status: 200, headers });
  }
}

/**
 * What every file served here carries: no sniffing, no referrer, revalidated, and a sandbox unless it is a PDF. A 304
 * carries no type or disposition of its own, since a browser lays its headers over the file it kept.
 */
function fence(headers: Headers, revalidated = false) {
  headers.set('x-content-type-options', 'nosniff');
  headers.set('referrer-policy', 'no-referrer');
  headers.set('cache-control', 'private, no-cache');
  headers.set('x-robots-tag', 'noindex');
  if (revalidated) return;
  if (!headers.get('content-type')) headers.set('content-type', 'application/octet-stream');
  if (headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/pdf' && !/\bsandbox\b/i.test(headers.get('content-security-policy') ?? '')) {
    headers.set('content-security-policy', SANDBOX);
  }
  const inline = /^(image\/|application\/pdf)/i.test(headers.get('content-type')!);
  const disposition = headers.get('content-disposition') ?? '';
  if (!inline && !/^attachment\b/i.test(disposition)) headers.set('content-disposition', 'attachment');
  else if (inline && !disposition) headers.set('content-disposition', 'inline');
}

const gone = () => new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
