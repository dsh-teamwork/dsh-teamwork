import { createRequire } from 'node:module';
import type { PluginManager } from '@deepseek-ai/dsh-plugin-manager';

const { name, version } = createRequire(import.meta.url)('../package.json') as { name: string; version: string };
type Manager = Pick<PluginManager, 'listVersions' | 'updateBundle'>;
import type { UpdateState } from './panel.js';

export function selfUpdater(manager: () => Manager | undefined) {
  let running: Promise<UpdateState> | undefined;
  let cached: { until: number; value: UpdateState } | undefined;
  async function check(target?: string): Promise<UpdateState> {
    const host = manager();
    if (!host?.listVersions || !host.updateBundle) return { current: version, status: 'unsupported' };
    const list = await host.listVersions(name);
    if (list.status !== 'listed') return { current: version, status: list.problem === 'not-updatable' ? 'unsupported' : 'failed' };
    if (list.installed !== version) return { current: version, status: 'restart' };
    const latest = list.versions.find(v => v.tags.includes('latest') && !v.prerelease && !v.deprecated && v.bundle);
    if (!latest) return { current: version, status: 'current' };
    if (latest.incompatible) return { current: version, status: 'incompatible', target: latest.version };
    // Never accept a package, registry, or unverified version from the browser.
    if (target !== latest.version) return { current: version, status: 'available', target: latest.version };
    const { step, result } = await host.updateBundle(name, target, { registry: list.registry });
    if (step === 'install' && result.application === 'applied') return { current: target, status: 'applied' };
    if (result.application === 'restart-required') return { current: version, target, status: 'restart' };
    return { current: version, status: 'upgradeFailed' };
  }
  return (target?: string, refresh = false): Promise<UpdateState> => {
    if (running) return running;
    if (!target && !refresh && cached && cached.until > Date.now()) return Promise.resolve(cached.value);
    running = check(target).catch((): UpdateState => ({ current: version, status: target ? 'upgradeFailed' : 'failed' })).then(value => {
      cached = { value, until: Date.now() + (value.status === 'failed' ? 60_000 : 3600_000) };
      return value;
    }).finally(() => { running = undefined; });
    return running;
  };
}
