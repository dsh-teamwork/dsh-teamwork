// Copies the platform's knowledge editor package (@dsh-teamwork/knowledge-ui, platform packages/knowledge-ui) into
// vendor/knowledge-ui, built, until the platform publishes it to npm: the panel's knowledge chunk bundles it from there
// (scripts/build-web.mjs). Run it after the package changes, then `pnpm build`; it installs the copy's dependencies itself:
//
//   node scripts/sync-knowledge-ui.mjs [path to a dsh-teamwork-platform checkout]
//
// The checkout defaults to ../dsh-teamwork-platform, or $DSH_TEAMWORK_PLATFORM. Its commit is written to
// vendor/knowledge-ui/SOURCE, so a review can tell which sources the copy was built from.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const platform = resolve(process.argv[2] ?? process.env.DSH_TEAMWORK_PLATFORM ?? join(root, '..', 'dsh-teamwork-platform'));
const source = join(platform, 'packages', 'knowledge-ui');
if (!existsSync(join(source, 'package.json'))) throw new Error(`No platform checkout with packages/knowledge-ui at ${platform}`);

execFileSync('pnpm', ['--filter', '@dsh-teamwork/knowledge-ui', 'build'], { cwd: platform, stdio: 'inherit' });
const pkg = JSON.parse(readFileSync(join(source, 'package.json'), 'utf8'));
const shared = JSON.parse(readFileSync(join(platform, 'packages', 'shared', 'package.json'), 'utf8'));
const target = join(root, 'vendor', 'knowledge-ui');
rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
cpSync(join(source, 'dist'), join(target, 'dist'), { recursive: true });

// @dsh-teamwork/shared is compiled in, so its own dependencies are the copy's.
const { '@dsh-teamwork/shared': _, ...dependencies } = { ...pkg.dependencies, ...shared.dependencies };
writeFileSync(join(target, 'package.json'), `${JSON.stringify({
  name: pkg.name,
  version: pkg.version,
  description: `${pkg.description} (built copy; see SOURCE)`,
  license: pkg.license,
  private: true,
  type: 'module',
  main: 'dist/index.js',
  types: 'dist/types/knowledge-ui/src/index.d.ts',
  exports: {
    '.': { types: './dist/types/knowledge-ui/src/index.d.ts', default: './dist/index.js' },
    './format': { types: './dist/types/knowledge-ui/src/format.d.ts', default: './dist/format.js' },
    './style.css': './dist/style.css',
  },
  dependencies: Object.fromEntries(Object.entries(dependencies).sort(([a], [b]) => a.localeCompare(b))),
  peerDependencies: pkg.peerDependencies,
}, null, 2)}\n`);
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: platform, encoding: 'utf8' }).trim();
const dirty = execFileSync('git', ['status', '--porcelain', '--', 'packages/knowledge-ui', 'packages/shared'], { cwd: platform, encoding: 'utf8' }).trim();
writeFileSync(join(target, 'SOURCE'), `dsh-teamwork/dsh-teamwork-platform ${commit}${dirty ? ' (with uncommitted changes)' : ''}\n`);
console.log(`vendor/knowledge-ui from ${commit.slice(0, 10)}${dirty ? ' (with uncommitted changes)' : ''}`);
// The copy's own node_modules went with the old copy.
execFileSync('pnpm', ['install'], { cwd: root, stdio: 'inherit' });
