import { afterEach, expect, test, vi } from 'vitest';
import { ConfigSync } from '../src/config-sync.js';
import type { TeamworkClient, TeamOverlay } from '../src/client.js';
function fixture() {
  let authenticated = true; const lifetime=new AbortController();
  const client = { computerVerificationSignal:()=>lifetime.signal, stopComputerVerification: vi.fn(()=>lifetime.abort()), teamVerificationPending: () => false, authenticated: () => authenticated, current: () => undefined, sync: vi.fn(async () => {}) };
  const overlay = { apply: vi.fn(async () => {}) };
  const synced = vi.fn();
  const knowledge = vi.fn(async () => {});
  const sync = new ConfigSync(client as unknown as TeamworkClient, overlay as unknown as TeamOverlay, true, 10000, synced, knowledge);
  return { client, overlay, sync, synced, knowledge, revoke: () => { authenticated = false; } };
}
afterEach(() => vi.useRealTimers());
test('polling waits for authentication and stops on disposal', async () => {
  vi.useFakeTimers(); const f = fixture(); f.revoke(); f.sync.start();
  await vi.advanceTimersByTimeAsync(10000); expect(f.client.sync).not.toHaveBeenCalled();
  f.client.authenticated = () => true;
  await vi.advanceTimersByTimeAsync(10000); expect(f.client.sync).toHaveBeenCalledTimes(1);
  expect(f.sync.status().lastSuccess).toBeDefined(); expect(f.synced).toHaveBeenCalledTimes(1); await f.sync.stop();
  await vi.advanceTimersByTimeAsync(30000); expect(f.client.sync).toHaveBeenCalledTimes(1);
});
test('manual and background requests share a flight and never pile up', async () => {
  vi.useFakeTimers(); const f = fixture(); let finish!: () => void;
  f.client.sync.mockImplementation(() => new Promise<void>(resolve => { finish = resolve; }));
  f.sync.start(); const first = f.sync.sync(); expect(f.sync.sync()).toBe(first);
  await vi.advanceTimersByTimeAsync(40000); expect(f.client.sync).toHaveBeenCalledTimes(1);
  const stopping = f.sync.stop(); finish(); await first; await stopping;
  await vi.advanceTimersByTimeAsync(30000); expect(f.client.sync).toHaveBeenCalledTimes(1);
});
test('failure still reconciles permissions, hides transport details, and recovers', async () => {
  const f = fixture(); f.client.sync.mockRejectedValueOnce(new Error('sensitive transport detail'));
  await expect(f.sync.sync()).rejects.toThrow(); expect(f.overlay.apply).toHaveBeenCalledTimes(1);
  expect(f.sync.status().lastError).not.toContain('sensitive');
  await f.sync.sync(); expect(f.sync.status().lastError).toBeUndefined();
  f.revoke(); f.client.sync.mockRejectedValueOnce(new Error('403'));
  await expect(f.sync.sync()).rejects.toThrow(); expect(f.sync.status().lastError).toContain('Sign in again');
  await f.sync.stop();
});
test('post-sync workspace provisioning finishes before knowledge and completes the same flight', async () => {
  const f = fixture(); let finish!: () => void; const order: string[] = [];
  f.synced.mockImplementation(() => new Promise<void>(resolve => { order.push('workspaces'); finish = resolve; }));
  f.knowledge.mockImplementation(async () => { order.push('knowledge'); });
  const syncing = f.sync.sync();
  await vi.waitFor(() => expect(order).toEqual(['workspaces']));
  expect(f.knowledge).not.toHaveBeenCalled();
  expect(f.sync.sync()).toBe(syncing);
  finish(); await syncing;
  expect(order).toEqual(['workspaces', 'knowledge']);
  await f.sync.stop();
});
test('knowledge follows a successful sync in its flight, and its failure is not the configuration\'s', async () => {
  const f = fixture(); let finish!: () => void;
  f.knowledge.mockImplementationOnce(() => new Promise<void>(resolve => { finish = resolve; }));
  const first = f.sync.sync(); await vi.waitFor(() => expect(f.knowledge).toHaveBeenCalledTimes(1));
  expect(f.sync.sync()).toBe(first); expect(f.sync.status().syncing).toBe(true);
  finish(); await first;
  f.knowledge.mockRejectedValueOnce(new Error('knowledge down'));
  await f.sync.sync(); expect(f.sync.status().lastError).toBeUndefined();
  f.client.sync.mockRejectedValueOnce(new Error('offline'));
  await expect(f.sync.sync()).rejects.toThrow(); expect(f.knowledge).toHaveBeenCalledTimes(2);
  await f.sync.stop();
});

test('a superseded flight never treats verification in progress as an empty team list',async()=>{
  const f=fixture(); f.client.teamVerificationPending=()=>true;
  await f.sync.sync(); expect(f.overlay.apply).not.toHaveBeenCalled(); expect(f.synced).not.toHaveBeenCalled(); expect(f.knowledge).not.toHaveBeenCalled();
});

test('verification retries with capped backoff without starting scheduled polling and cancels on replacement or disposal',async()=>{
  vi.useFakeTimers(); const f=fixture(); f.client.teamVerificationPending=()=>true;
  f.client.sync.mockRejectedValue(Error('offline')); const applied=vi.fn(async()=>{});
  await f.sync.verifyComputer(applied); expect(f.client.sync).toHaveBeenCalledTimes(1); expect(f.overlay.apply).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(999); expect(f.client.sync).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1); expect(f.client.sync).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(1999); expect(f.client.sync).toHaveBeenCalledTimes(2);
  const next=new AbortController(); f.client.stopComputerVerification(); f.client.computerVerificationSignal=()=>next.signal;
  await f.sync.verifyComputer(applied); await vi.advanceTimersByTimeAsync(1); expect(f.client.sync).toHaveBeenCalledTimes(3);
  f.client.sync.mockImplementation(async()=>{f.client.teamVerificationPending=()=>false;});
  await vi.advanceTimersByTimeAsync(999); expect(f.client.sync).toHaveBeenCalledTimes(4); expect(applied).toHaveBeenCalledOnce();
  f.client.teamVerificationPending=()=>true; f.client.sync.mockRejectedValue(Error('offline'));
  await f.sync.verifyComputer(applied); await f.sync.stop(); await vi.advanceTimersByTimeAsync(100000);
  expect(f.client.sync).toHaveBeenCalledTimes(5);
});
