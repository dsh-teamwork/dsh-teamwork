/**
 * The Teamwork page runtime's side of the panel's artifact frame (protocol `dsh/1`).
 *
 * A data-backed page asks its parent for capabilities on a private MessagePort. The web console
 * answers by calling the platform as the viewer. The panel does the same here: check every message
 * from the page, pin it to the version being shown, and send only the state routes this host admits.
 * Cloud collaboration (selection, live presence and who) remains a console feature.
 */

export const ARTIFACT_PROTOCOL = 'dsh/1';

export interface ArtifactRuntime {
  level: string | null;
  capabilities: string[];
  version: number;
}

export interface ArtifactPerson {
  id: string;
  name: string | null;
  handle: string;
  image: string | null;
}

export interface ArtifactInitializeResult {
  protocolVersion: string;
  version: number;
  capabilities: string[];
  words: Record<string, never>;
  me: ArtifactPerson | null;
  level: string | null;
}

export type ArtifactCondition = { field: string; op: '==' | '!=' | '<' | '<=' | '>' | '>='; value: unknown };
export type ArtifactOrder = { field: string; dir?: 'asc' | 'desc' };

export type ArtifactStateCall =
  | { op: 'get'; path: string }
  | { op: 'set'; path: string; data: unknown; rev?: number }
  | { op: 'delete'; path: string; rev?: number }
  | { op: 'query'; collection: string; where?: ArtifactCondition[]; orderBy?: ArtifactOrder[]; limit?: number };

export interface ArtifactInitialize {
  jsonrpc: '2.0';
  id: number;
  method: 'ui/initialize';
  params: { protocolVersion: string };
}

export type ArtifactPageRequest = { jsonrpc: '2.0'; id: number; method: 'dsh/state'; params: ArtifactStateCall };

export type ArtifactStateRoute =
  | { path: string; query: { version: string }; method: 'GET'; body?: undefined }
  | { path: string; query: { version: string; rev?: string }; method: 'PUT'; body: { data: unknown; rev?: number } }
  | { path: string; query: { version: string; rev?: string }; method: 'DELETE'; body?: undefined }
  | { path: string; query: { version: string }; method: 'POST'; body: { collection: string; where: ArtifactCondition[]; orderBy: ArtifactOrder[]; limit?: number } };

/** A page's first message, or null. A different protocol does not receive this shell's capabilities. */
export function artifactInitialize(data: unknown): ArtifactInitialize | null {
  if (!data || typeof data !== 'object') return null;
  const value = data as Record<string, unknown>;
  const params = value.params as Record<string, unknown> | undefined;
  if (value.jsonrpc !== '2.0' || value.method !== 'ui/initialize' || !Number.isInteger(value.id)
    || params?.protocolVersion !== ARTIFACT_PROTOCOL) return null;
  return { jsonrpc: '2.0', id: value.id as number, method: 'ui/initialize', params: { protocolVersion: ARTIFACT_PROTOCOL } };
}

/** The runtime's answer to GET …/runtime, or null when an older server or another route did not give one. */
export function artifactRuntime(value: unknown): ArtifactRuntime | null {
  if (!value || typeof value !== 'object') return null;
  const got = value as Record<string, unknown>;
  if (!Array.isArray(got.capabilities) || !got.capabilities.every(name => typeof name === 'string')
    || typeof got.version !== 'number' || !Number.isInteger(got.version)) return null;
  return {
    level: typeof got.level === 'string' ? got.level : null,
    capabilities: [...got.capabilities],
    version: got.version,
  };
}

/** Only shared state is bridged here, and only for the version the panel is actually showing. */
export function artifactCapabilities(runtime: ArtifactRuntime | null, shown: number): string[] {
  return runtime?.version === shown && runtime.capabilities.includes('state') ? ['state'] : [];
}

export function artifactInitialization(runtime: ArtifactRuntime | null, shown: number): ArtifactInitializeResult {
  return {
    protocolVersion: ARTIFACT_PROTOCOL,
    version: shown,
    capabilities: artifactCapabilities(runtime, shown),
    words: {},
    me: null,
    level: runtime?.level ?? null,
  };
}

const OPS = new Set(['==', '!=', '<', '<=', '>', '>=']);

function isPath(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 255) return false;
  const parts = value.split('/');
  return parts.length <= 8 && parts.every(part => /^[A-Za-z0-9_.-]{1,64}$/.test(part) && part !== '.' && part !== '..');
}

const isRev = (value: unknown) => value === undefined || (Number.isInteger(value) && (value as number) >= 0);

/** A page request checked field by field and rebuilt from what was checked. Anything else is null. */
export function artifactPageRequest(value: unknown): ArtifactPageRequest | null {
  if (!value || typeof value !== 'object') return null;
  const { jsonrpc, id, method, params } = value as {
    jsonrpc?: unknown; id?: unknown; method?: unknown; params?: Record<string, unknown>;
  };
  if (jsonrpc !== '2.0' || !Number.isInteger(id) || method !== 'dsh/state' || !params || typeof params !== 'object') return null;
  const head = { jsonrpc: '2.0' as const, id: id as number, method: 'dsh/state' as const };
  const { op, path, data, rev, collection, where, orderBy, limit } = params;
  if (op === 'get' && isPath(path)) return { ...head, params: { op, path } };
  if (op === 'set' && isPath(path) && data !== undefined && isRev(rev)) {
    return { ...head, params: { op, path, data, ...(rev === undefined ? {} : { rev: rev as number }) } };
  }
  if (op === 'delete' && isPath(path) && isRev(rev)) {
    return { ...head, params: { op, path, ...(rev === undefined ? {} : { rev: rev as number }) } };
  }
  if (op !== 'query' || !isPath(collection)) return null;
  const conditions = where ?? [];
  const orders = orderBy ?? [];
  if (!Array.isArray(conditions) || conditions.length > 8 || !Array.isArray(orders) || orders.length > 2
    || (limit !== undefined && !Number.isInteger(limit))) return null;
  const checked: ArtifactCondition[] = [];
  for (const entry of conditions as Record<string, unknown>[]) {
    if (!entry || typeof entry.field !== 'string' || typeof entry.op !== 'string' || !OPS.has(entry.op)) return null;
    checked.push({ field: entry.field, op: entry.op as ArtifactCondition['op'], value: entry.value ?? null });
  }
  const ordered: ArtifactOrder[] = [];
  for (const entry of orders as Record<string, unknown>[]) {
    if (!entry || typeof entry.field !== 'string' || (entry.dir !== undefined && entry.dir !== 'asc' && entry.dir !== 'desc')) return null;
    ordered.push({ field: entry.field, dir: entry.dir === 'desc' ? 'desc' : 'asc' });
  }
  return { ...head, params: { op, collection, where: checked, orderBy: ordered, ...(limit === undefined ? {} : { limit: limit as number }) } };
}

/**
 * The host route of a state call under the artifact's base, pinned to the displayed version. The page never supplies
 * the version or the artifact path.
 */
export function artifactStateRoute(base: string, call: ArtifactStateCall, version: number): ArtifactStateRoute {
  const at = (path: string) => `${base}/state/${path.split('/').map(encodeURIComponent).join('/')}`;
  const query = { version: String(version) };
  switch (call.op) {
    case 'get':
      return { path: at(call.path), query, method: 'GET' };
    case 'set':
      return {
        path: at(call.path),
        query: { ...query, ...(call.rev === undefined ? {} : { rev: String(call.rev) }) },
        method: 'PUT',
        body: { data: call.data, ...(call.rev === undefined ? {} : { rev: call.rev }) },
      };
    case 'delete':
      return {
        path: at(call.path),
        query: { ...query, ...(call.rev === undefined ? {} : { rev: String(call.rev) }) },
        method: 'DELETE',
      };
    case 'query':
      return {
        path: `${base}/state:query`,
        query,
        method: 'POST',
        body: {
          collection: call.collection,
          where: call.where ?? [],
          orderBy: call.orderBy ?? [],
          ...(call.limit === undefined ? {} : { limit: call.limit }),
        },
      };
  }
}
