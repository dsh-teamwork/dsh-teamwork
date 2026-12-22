import { describe, expect, it } from 'vitest';
import { FullAccessOffers, phonePermissions, PRESET_NAME, type PermissionPresets } from '../src/phone-permission';

const specs: Record<string, { sandbox: string; approval: string }> = {
  'read-only': { sandbox: 'read-only', approval: 'ask' },
  'workspace-write': { sandbox: 'workspace-write', approval: 'ask' },
  'danger-full-access': { sandbox: 'danger-full-access', approval: 'never' },
  auto: { sandbox: 'workspace-write', approval: 'never' },
};
const presets: PermissionPresets = {
  catalog: () => ({ options: Object.keys(specs).map((value) => ({ value, name: value })), defaultPreset: 'workspace-write' }),
  current: () => 'read-only',
  resolve: (name) => { const spec = specs[name]; if (!spec) throw new Error('unknown'); return spec; },
};

describe('a session\'s permission preset from a phone', () => {
  it('marks what leaves the workspace or skips approval as risky, and lets a device pick it', () => {
    const personal = phonePermissions(presets, {});
    expect(personal.current).toBe('read-only');
    expect(personal.options.map((o) => [o.id, o.risky])).toEqual([
      ['read-only', false], ['workspace-write', false], ['danger-full-access', true], ['auto', true],
    ]);
    expect(phonePermissions(presets).current).toBeNull();
  });

  it('takes a preset name as one word', () => {
    expect(PRESET_NAME.test('danger-full-access')).toBe(true);
    for (const name of ['', 'a b', 'read-only\n/x', '-flag']) expect(PRESET_NAME.test(name)).toBe(false);
  });

  it('only switches the exact waiting session once on a distinct repeated escalation', async () => {
    const full = 'danger-full-access';
    let offers = new FullAccessOffers();
    const calls: { type: string; data: unknown }[] = ['a', 'b', 'c', 'd', 'e'].map(callId => ({ type: 'tool/call', data: {
      callId, name: 'pwsh', arguments: JSON.stringify({ sandbox_permissions: callId === 'c' ? 'workspace-write' : full }),
    } }));
    const session = { get seq() { return calls.length; }, readEvents: async (from: number, end: number) => calls.slice(from, end) };
    const other = { ...session };
    const writes: unknown[] = [];
    const service = { ...presets, set: (target: unknown, name: string) => { writes.push([target, name]); } };
    const request = (callId: string) => {
      calls.push({ type: 'approval/asked', data: { id: String(calls.length), callId, toolName: 'pwsh' } });
      return { callId, agent: { session }, toolName: 'pwsh', reason: full };
    };
    const read = () => offers.offer(session, service);
    const none = () => expect(read()).toBeUndefined();
    for (const id of ['missing', 'c', 'a', 'a']) await offers.track(request(id), none);
    offers = new FullAccessOffers(); // Reload with only the persisted audit history.
    const controller = new AbortController();
    let expired = '';
    await offers.track({ ...request('b'), signal: controller.signal }, () => {
      expired = read()!.id;
      controller.abort();
      none();
    });
    await offers.track(request('d'), async () => {
      const offer = read()!;
      expect(offer).toMatchObject({ preset: full, callId: 'd' });
      expect(offers.offer(session, presets)).toBeUndefined();
      expect(offers.offer(session, { ...service, resolve: () => specs.auto! })).toBeUndefined();
      await offers.track(request('c'), none);
      expect(offers.consume(other, service, full, offer.id)).toBe(false);
      expect(offers.consume(session, service, 'auto', offer.id)).toBe(false);
      expect(offers.consume(session, service, full, expired)).toBe(false);
      expect(offers.consume(session, service, full, offer.id)).toBe(true);
      expect(offers.consume(session, service, full, offer.id)).toBe(false);
    });
    await offers.track(request('e'), () => { expired = read()!.id; });
    expect(offers.consume(session, service, full, expired)).toBe(false);
    expect(writes).toEqual([[session, full]]);
  });
});
