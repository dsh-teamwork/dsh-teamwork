import { createHash } from 'node:crypto';
import { lstat, mkdir, open, readFile, rename } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { z } from 'zod';

/** Hash the complete, canonical operation, including target, base version and any attachment digests. */
export function skillPayloadHash(payload: string | Uint8Array): string {
  return createHash('sha256').update(payload).digest('hex');
}

const digest = z.string().regex(/^[a-f0-9]{64}$/);
const identifier = z.string().min(1).max(512).refine(value => value.trim() === value);
const keySchema = z.object({
  accountId: identifier, teamId: identifier, sessionId: identifier,
  requestId: identifier, stepId: identifier, payloadHash: digest,
}).strict();
export type SkillReceiptKey = z.infer<typeof keySchema>;

const reference = z.object({
  kind: z.enum(['folder', 'document', 'proposal', 'artifact', 'loopDraft', 'admin']),
  id: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),
  version: z.number().int().positive().safe().optional(),
}).strict();
export type SkillResourceRef = z.infer<typeof reference>;
export type SkillReceipt = { state: 'unknown' } | { state: 'succeeded'; ref: SkillResourceRef };

const record = z.object({
  format: z.literal(1), scope: digest, payloadHash: digest, ref: reference.optional(),
}).strict();

function hasCode(error: unknown, code: string): boolean {
  return (error as NodeJS.ErrnoException | null)?.code === code;
}

async function directoryExists(path: string): Promise<boolean> {
  try {
    if (!(await lstat(path)).isDirectory()) throw new Error('Invalid skill receipt directory');
    return true;
  } catch (error) {
    if (hasCode(error, 'ENOENT')) return false;
    throw error;
  }
}

// Node cannot open a Windows directory for fsync. Files are flushed on both platforms.
async function syncDirectory(path: string): Promise<void> {
  if (process.platform === 'win32') return;
  const handle = await open(path, 'r');
  try { await handle.sync(); } finally { await handle.close(); }
}

async function store(path: string, entry: z.infer<typeof record>): Promise<void> {
  const temp = join(path, 'writing');
  const handle = await open(temp, 'wx', 0o600);
  try {
    await handle.writeFile(JSON.stringify(entry));
    await handle.sync();
  } finally { await handle.close(); }
  await rename(temp, join(path, 'receipt'));
  await syncDirectory(path);
}

function locate(root: string, input: SkillReceiptKey) {
  const { accountId, teamId, sessionId, requestId, stepId, payloadHash } = keySchema.parse(input);
  // Do not put payloadHash in the filename: changed arguments must collide with the original claim.
  const scope = skillPayloadHash(JSON.stringify([accountId, teamId, sessionId, requestId, stepId]));
  return { path: join(root, scope), scope, payloadHash };
}

async function existing({ path, scope, payloadHash }: ReturnType<typeof locate>): Promise<SkillReceipt> {
  const file = join(path, 'receipt');
  let raw: string;
  try {
    const info = await lstat(file);
    if (!info.isFile() || info.size > 4096) throw new Error('Invalid skill receipt');
    raw = await readFile(file, 'utf8');
  } catch (error) {
    // mkdir won the claim but the owner may not have committed the first record yet.
    if (hasCode(error, 'ENOENT')) return { state: 'unknown' };
    throw error;
  }
  const parsed = record.safeParse(JSON.parse(raw));
  if (!parsed.success || parsed.data.scope !== scope) throw new Error('Invalid skill receipt');
  if (parsed.data.payloadHash !== payloadHash) throw new Error('request_conflict');
  return parsed.data.ref ? { state: 'succeeded', ref: parsed.data.ref } : { state: 'unknown' };
}

/**
 * Host-local at-most-once gate. Use a private persistent directory outside the workspace, scoped to one
 * server/profile. Authorize the current user before both calls. Only the process winning mkdir may dispatch;
 * a crash, timeout or missing acknowledgement never releases its claim. No TTL or automatic replay: this
 * cannot prove whether the remote server committed. Only server-side receipts could resolve that ambiguity.
 */
export class SkillReceipts {
  private readonly root: string;

  constructor(directory: string) {
    if (!directory.trim()) throw new Error('Missing skill receipt directory');
    this.root = resolve(directory);
  }

  async status(key: SkillReceiptKey): Promise<SkillReceipt | undefined> {
    const slot = locate(this.root, key);
    if (!await directoryExists(this.root) || !await directoryExists(slot.path)) return undefined;
    return existing(slot);
  }

  async run(key: SkillReceiptKey, write: () => Promise<SkillResourceRef>): Promise<SkillReceipt> {
    const slot = locate(this.root, key);
    const created = await mkdir(this.root, { recursive: true, mode: 0o700 });
    if (!await directoryExists(this.root)) throw new Error('Missing skill receipt directory');
    if (created) await syncDirectory(dirname(this.root));
    try {
      await mkdir(slot.path, { mode: 0o700 });
    } catch (error) {
      if (!hasCode(error, 'EEXIST') || !await directoryExists(slot.path)) throw error;
      return existing(slot);
    }
    await syncDirectory(this.root);
    const pending = { format: 1 as const, scope: slot.scope, payloadHash: slot.payloadHash };
    await store(slot.path, pending);
    try {
      const ref = reference.parse(await write());
      await store(slot.path, { ...pending, ref });
      return { state: 'succeeded', ref };
    } catch {
      // Includes a lost response, malformed server reply or local failure after the side effect.
      return { state: 'unknown' };
    }
  }
}
