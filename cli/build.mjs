// Bundles the Teamwork CLI (src/bin.ts, with the plugin's loopback listener)
// into one dependency-free file, dist/teamwork.js, so `npx @dsh-teamwork/cli`
// installs nothing else: none of the plugin's DSH packages, which an OpenCode
// user does not have.
import { build } from 'esbuild';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const { version } = JSON.parse(readFileSync(join(here, 'package.json'), 'utf8'));

await build({
  entryPoints: [join(here, 'src/bin.ts')],
  outfile: join(here, 'dist/teamwork.js'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  banner: { js: '#!/usr/bin/env node' },
  define: { CLI_VERSION: JSON.stringify(version) },
  logLevel: 'warning',
});
