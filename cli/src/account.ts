/**
 * The CLI's sign-in and its requests (platform docs/adr/0097-what-the-cli-opens.md).
 *
 * The CLI signs in through the plugin's flow, asking for a code for the CLI (`client=cli`), and keeps the token and
 * the server it belongs to in `account.json` in its directory, readable by this user alone. The token opens an
 * allow-list of routes and never the gateway: a harness's model calls take one of the team's gateway keys, which a team
 * admin issues in the browser and the user puts in the environment, and which the CLI never reads.
 */
import { createHash, randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { homedir, hostname } from 'node:os';
import { join } from 'node:path';
import { parseTeamJSON } from '../../src/team-json.js';

export const DEFAULT_SERVER = 'https://www.dshteamwork.com';

/** Where the CLI keeps its files: `$DSH_TEAMWORK_HOME`, else `dsh-teamwork` in the XDG configuration directory. */
export function cliHome(env: NodeJS.ProcessEnv = process.env) {
  if (env.DSH_TEAMWORK_HOME?.trim()) return env.DSH_TEAMWORK_HOME;
  return join(env.XDG_CONFIG_HOME?.trim() || join(homedir(), '.config'), 'dsh-teamwork');
}

/** A server's address as the CLI keeps it: https, or http on loopback, with no query, fragment or credentials. */
export function serverAddress(input: string) {
  let url: URL;
  try { url = new URL(input.trim()); } catch { throw new CliError(`Not a server address: ${input}`); }
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) throw new CliError('The server must use https (or http on this machine).');
  if (url.search || url.hash || url.username || url.password) throw new CliError('Give the server address alone, without a query or credentials.');
  return `${url.origin}${url.pathname.replace(/\/+$/, '')}`;
}

/** A failure to print as it is, without a stack: the team commands' own (src/team-commands.ts). */
export { CommandError as CliError } from '../../src/team-commands.js';
import { CommandError as CliError } from '../../src/team-commands.js';

/** A refusal from the server: its status and code (`cli_forbidden`, `knowledge_stale`, …). */
export class ServerError extends CliError {
  constructor(readonly status: number, readonly code: string, detail = '', readonly current?: unknown) {
    super(`The server refused (${status}${code ? ` ${code}` : ''})${detail ? `: ${detail}` : ''}`);
  }
}

function refusal(status: number, signedIn: boolean, answer: unknown): ServerError {
  const body = (answer ?? {}) as { error?: unknown; issues?: { message?: unknown }[]; current?: unknown };
  const code = typeof body.error === 'string' ? body.error : '';
  if (code === 'cli_forbidden') return new ServerError(status, code, 'This sign-in does not cover that team or action. Check teamwork team status for your teams and access.');
  if (status === 401 && signedIn) return new ServerError(status, 'signed_out', 'this sign-in was revoked or has lapsed; run teamwork login');
  const detail = Array.isArray(body.issues) ? body.issues.map((i) => String(i.message ?? '')).filter(Boolean).join('; ') : '';
  return new ServerError(status, code, detail, status === 409 ? body.current : undefined);
}

export interface Account { server: string; token: string }

const accountPath = (home: string) => join(home, 'account.json');

export async function readAccount(home: string): Promise<Account | undefined> {
  try {
    const saved = JSON.parse(await readFile(accountPath(home), 'utf8')) as Partial<Account>;
    return typeof saved.server === 'string' && typeof saved.token === 'string' ? { server: saved.server, token: saved.token } : undefined;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}

/** Writes a file readable by this user alone, whole or not at all. */
export async function writePrivate(path: string, text: string, dir: string) {
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const temporary = `${path}.${randomBytes(8).toString('hex')}.tmp`;
  try {
    await writeFile(temporary, text, { mode: 0o600 });
    await rename(temporary, path);
  } finally { await rm(temporary, { force: true }); }
}

export const saveAccount = (home: string, account: Account) => writePrivate(accountPath(home), JSON.stringify(account), home);
export const forgetAccount = (home: string) => rm(accountPath(home), { force: true });

/** The computer this runs on, as the server takes a device's name: no control characters, at most 64 characters. */
export function computerName(name = hostname()) {
  return [...name.replace(/\p{Cc}/gu, '').trim()].slice(0, 64).join('').trim();
}

/** A PKCE pair (RFC 7636, S256). */
export function pkce() {
  const verifier = randomBytes(32).toString('base64url');
  return { verifier, challenge: createHash('sha256').update(verifier).digest('base64url') };
}

/**
 * What the sign-in page starts with selected (platform ADR 0108): read only, and the teams to reach. The person
 * still chooses on the page, and the server holds the token to what they chose.
 */
export type Scope = { readOnly?: boolean; teams?: string[] };

/** The sign-in page's address for the CLI; with `redirectUri`, the page sends the code there. */
export function signInLink(server: string, challenge: string, redirectUri?: string, scope: Scope = {}) {
  return `${server}/plugin?${new URLSearchParams({
    challenge, client: 'cli', ...(redirectUri ? { redirect_uri: redirectUri } : {}),
    ...(scope.readOnly ? { access: 'read' } : {}), ...(scope.teams?.length ? { teams: scope.teams.join(',') } : {}),
  })}`;
}

/** Trades a code and its verifier for the CLI's token. */
export async function redeem(server: string, code: string, verifier: string): Promise<string> {
  const device = computerName();
  const body = await call({ server, token: '' }, 'POST', 'auth/plugin/token', { code: code.trim(), verifier, ...(device ? { device } : {}) }) as { token?: unknown };
  if (typeof body.token !== 'string' || !body.token) throw new CliError('The server answered without a token.');
  return body.token;
}

/** Best effort: a token the server is not told about still lapses after 30 days unused. */
export async function revoke(account: Account) {
  try {
    await fetch(`${account.server}/api/auth/plugin/token`, { method: 'DELETE', headers: { Authorization: `Bearer ${account.token}` }, signal: AbortSignal.timeout(5000), redirect: 'error' });
  } catch { /* offline: the grant lapses on its own */ }
}

/**
 * One request to the server's API: its JSON answer, or a ServerError with its code. A body that is FormData goes as
 * multipart; any other as JSON. Writes name this computer, as the plugin's do (platform ADR 0090).
 */
export async function call(account: Account, method: string, path: string, body?: unknown): Promise<unknown> {
  const headers: Record<string, string> = { Origin: new URL(account.server).origin };
  if (account.token) headers.Authorization = `Bearer ${account.token}`;
  const computer = computerName();
  if (method !== 'GET' && computer && /^[\x20-\x7e]+$/.test(computer)) headers['Teamwork-Computer'] = computer;
  let payload: BodyInit | undefined;
  if (body instanceof FormData) payload = body;
  else if (body instanceof Uint8Array) { payload = new Uint8Array(body); headers['Content-Type'] = 'application/octet-stream'; }
  else if (body !== undefined) { payload = JSON.stringify(body); headers['Content-Type'] = 'application/json'; }
  let response: Response;
  try {
    response = await fetch(`${account.server}/api/${path}`, { method, headers, body: payload, signal: AbortSignal.timeout(60_000), redirect: 'error' });
  } catch (error) {
    throw new CliError(`Could not reach ${account.server}: ${(error as Error).message}`);
  }
  const text = await response.text();
  let answer: unknown = null;
  try { if (text) answer = parseTeamJSON(text); } catch (error) {
    if (error instanceof RangeError) throw new CliError(error.message);
    if (response.ok) throw new CliError('The server returned invalid JSON. Check the result before repeating a write.');
  }
  if (!response.ok) throw refusal(response.status, !!account.token, answer);
  return answer;
}

/** The bytes a route answers, such as a skill's archive; a refusal is a ServerError as `call`'s is. */
export async function download(account: Account, path: string): Promise<Buffer> {
  let response: Response;
  try {
    response = await fetch(`${account.server}/api/${path}`, { headers: { Authorization: `Bearer ${account.token}` }, signal: AbortSignal.timeout(60_000), redirect: 'error' });
  } catch (error) {
    throw new CliError(`Could not reach ${account.server}: ${(error as Error).message}`);
  }
  if (!response.ok) throw refusal(response.status, !!account.token, await response.json().catch(() => ({})));
  return Buffer.from(await response.arrayBuffer());
}
