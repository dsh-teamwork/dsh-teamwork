import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const dshPeerRange = '>=0.2.2-rc.3 <0.3.0-0 || 0.3.0-alpha.1 || >=0.3.0-rc.1 <0.4.0-0';

test('installing Teamwork cannot bring its own DSH core into a host profile', () => {
  // DSH profiles use hoisted dependencies. A bundled core package can shadow the
  // upgraded host even when the Teamwork bundle itself is disabled.
  for (const field of ['dependencies', 'optionalDependencies']) {
    expect(Object.keys(manifest[field] ?? {}).filter(name => name.startsWith('@deepseek-ai/dsh-'))).toEqual([]);
  }
  expect(manifest.peerDependencies['@deepseek-ai/cordis']).toBe('~4.1.0 || ~4.2.0');
  // rc.3 is the first DSH whose `workspace.picker` the panel's team workspace uses.
  for (const pkg of Object.keys(manifest.peerDependencies).filter(name => name.startsWith('@deepseek-ai/dsh-'))) {
    expect(manifest.peerDependencies[pkg]).toBe(dshPeerRange);
    expect(manifest.devDependencies[pkg]).toBe('0.3.0-rc.1');
  }
  expect(manifest.devDependencies['@deepseek-ai/cordis']).toBe('4.2.0');
});
