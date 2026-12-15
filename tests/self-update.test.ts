import { createRequire } from 'node:module';
import { expect, it, vi } from 'vitest';
import { selfUpdater } from '../src/self-update.js';

const { name, version } = createRequire(import.meta.url)('../package.json');
const target = '99.0.0';
function setup() {
  const latest = { version: target, tags: ['latest'], bundle: true, prerelease: false };
  const list = { status: 'listed', installed: version, registry: 'https://registry.npmjs.org/', versions: [latest] };
  const listVersions = vi.fn().mockResolvedValue(list);
  const updateBundle = vi.fn().mockResolvedValue({ step: 'install', result: { application: 'restart-required' } });
  return { check: selfUpdater(() => ({ listVersions, updateBundle })), listVersions, updateBundle, list, latest };
}

it('caches checks but revalidates the confirmed latest version and registry before updating', async () => {
  const { check, listVersions, updateBundle, list } = setup();
  expect(await check()).toEqual({ current: version, status: 'available', target });
  await check();
  expect(listVersions).toHaveBeenCalledTimes(1);
  await check('1.0.0');
  expect(updateBundle).not.toHaveBeenCalled();
  expect((await check(target)).status).toBe('restart');
  expect(listVersions).toHaveBeenCalledTimes(3);
  expect(updateBundle).toHaveBeenCalledWith(name, target, { registry: list.registry });
});

it('never upgrades incompatible versions, prereleases or linked installations', async () => {
  const { check, listVersions, updateBundle, list, latest } = setup();
  listVersions.mockResolvedValueOnce({ ...list, versions: [{ ...latest, incompatible: {} }] });
  expect((await check(target)).status).toBe('incompatible');
  latest.prerelease = true;
  expect((await check(target)).status).toBe('current');
  listVersions.mockResolvedValueOnce({ status: 'refused', problem: 'not-updatable' });
  expect((await check(target)).status).toBe('unsupported');
  expect(updateBundle).not.toHaveBeenCalled();
});

it('runs only one upgrade and does not report a failed install as applied', async () => {
  const { check, updateBundle } = setup();
  updateBundle.mockResolvedValueOnce({ step: 'install', result: { application: 'failed' } });
  const results = await Promise.all([check(target), check(target)]);
  expect(updateBundle).toHaveBeenCalledTimes(1);
  expect(results[0].status).toBe('upgradeFailed');
});
