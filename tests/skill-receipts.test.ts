import { mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SkillReceipts, skillPayloadHash } from '../src/skill-receipts.js';

const key = {
  accountId: 'account-private', teamId: 'team-private', sessionId: 'session-private',
  requestId: 'request-private', stepId: 'step-private', payloadHash: skillPayloadHash('private body'),
};
const ref = { kind: 'document', id: 'doc_1', version: 2 } as const;
const done = { state: 'succeeded', ref };
const unknown = { state: 'unknown' };

describe('Host skill write receipts', () => {
  let temp: string, root: string, receipts: SkillReceipts;
  beforeEach(async () => {
    temp = await mkdtemp(join(tmpdir(), 'skill-receipts-'));
    root = join(temp, 'receipts');
    receipts = new SkillReceipts(root);
  });
  afterEach(async () => { await rm(temp, { recursive: true, force: true }); });
  const slot = async () => join(root, (await readdir(root))[0]!);

  it('persists the minimal result, not identifiers, text or credentials', async () => {
    expect(await receipts.status(key)).toBeUndefined();
    const write = vi.fn(async () => ref);
    expect(await receipts.run(key, write)).toEqual(done);
    expect(await new SkillReceipts(root).run(key, write)).toEqual(done);
    expect(await new SkillReceipts(root).status(key)).toEqual(done);
    expect(write).toHaveBeenCalledTimes(1);
    const file = join(await slot(), 'receipt');
    expect(await readFile(file, 'utf8')).not.toContain('private');
    if (process.platform !== 'win32') {
      expect((await stat(file)).mode & 0o077).toBe(0);
      expect((await stat(root)).mode & 0o077).toBe(0);
    }
  });

  it('claims before dispatch; competing instances and a concurrent status see unknown', async () => {
    const write = vi.fn(async () => {
      const other = new SkillReceipts(root);
      expect(await other.status(key)).toEqual(unknown);
      expect(await other.run(key, async () => ref)).toEqual(unknown);
      return ref;
    });
    const results = await Promise.all(Array.from({ length: 12 }, () => new SkillReceipts(root).run(key, write)));
    expect(results).toContainEqual(done);
    expect(write).toHaveBeenCalledTimes(1);
    expect(await receipts.status(key)).toEqual(done);
  });

  it('does not replay a lost response after restart or accept changed parameters', async () => {
    const write = vi.fn(async () => { throw new Error('lost reply containing private data'); });
    expect(await receipts.run(key, write)).toEqual(unknown);
    expect(await new SkillReceipts(root).run(key, write)).toEqual(unknown);
    const changed = { ...key, payloadHash: skillPayloadHash('another target') };
    await expect(receipts.run(changed, write)).rejects.toThrow('request_conflict');
    await expect(receipts.status(changed)).rejects.toThrow('request_conflict');
    expect(write).toHaveBeenCalledTimes(1);
  });

  it('separates accounts, teams, sessions, requests and logical steps', async () => {
    const write = vi.fn(async () => ref);
    await receipts.run(key, write);
    for (const field of ['accountId', 'teamId', 'sessionId', 'requestId', 'stepId']) {
      const changed = { ...key, [field]: '../other' };
      expect(await receipts.status(changed)).toBeUndefined();
      expect(await receipts.run(changed, write)).toEqual(done);
    }
    expect(write).toHaveBeenCalledTimes(6);
    expect(await readdir(root)).toHaveLength(6);
  });

  it('does not persist arbitrary reply data or allow resubmission after a malformed reply', async () => {
    const write = vi.fn(async () => ({ ...ref, token: 'private' }));
    expect(await receipts.run(key, write)).toEqual(unknown);
    expect(await receipts.run(key, write)).toEqual(unknown);
    expect(write).toHaveBeenCalledTimes(1);
    expect(await readFile(join(await slot(), 'receipt'), 'utf8')).not.toContain('private');
  });

  it('fails closed on corruption or an empty claim and never discards an existing claim', async () => {
    const write = vi.fn(async () => ref);
    await receipts.run(key, write);
    const file = join(await slot(), 'receipt');
    await writeFile(file, '{}');
    await expect(receipts.run(key, write)).rejects.toThrow('Invalid skill receipt');
    await rm(file);
    expect(await receipts.run(key, write)).toEqual(unknown);
    expect(write).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid input and unavailable storage before the side effect', async () => {
    const write = vi.fn(async () => ref);
    await expect(receipts.run({ ...key, payloadHash: 'raw text' }, write)).rejects.toThrow();
    await expect(receipts.run({ ...key, sessionId: '' }, write)).rejects.toThrow();
    await writeFile(root, 'not a directory');
    await expect(receipts.run(key, write)).rejects.toThrow();
    expect(write).not.toHaveBeenCalled();
  });
});
