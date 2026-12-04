// Bundles the browser half (src/web, with @dsh-teamwork/ui compiled in) into
// lib/web/client.js in the shape DSH loads a client module: CommonJS inside
// `window.__ModuleLoader__.load`, whose factory hands in the host's `require`.
// React stays external, so the panel renders with the host's own copy.
//
// The knowledge editor (src/web/knowledge/chunk.tsx, with Milkdown and the platform's
// @dsh-teamwork/knowledge-ui) is a chunk of its own, lib/web/client.knowledge.js, and
// Mermaid another, lib/web/client.mermaid.js: DSH serves a package's `client.*.js`
// beside client.js, and the panel loads each with `require.async` the first time
// it needs it (src/web/knowledge/load.ts).
import { build, context } from 'esbuild';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { name } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const watch = process.argv.includes('--watch');

/** The shape DSH loads a module or one of its chunks in. */
const wrap = (chunk) => ({
  banner: { js: `window.__ModuleLoader__.load({ id: ${JSON.stringify(name)},${chunk ? ` chunk: ${JSON.stringify(chunk)},` : ''} factory: (require) => { var module = { exports: {} }; var exports = module.exports;` },
  footer: { js: 'return module.exports; } });' },
});

/** @type {import('esbuild').BuildOptions} */
const common = {
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: 'es2020',
  jsx: 'automatic',
  external: ['react', 'react/jsx-runtime', 'react-dom'],
  charset: 'utf8',
  legalComments: 'none',
  sourcemap: watch ? 'inline' : false,
  logLevel: 'info',
};

/** @type {import('esbuild').BuildOptions[]} */
const builds = [
  { ...common, ...wrap(), entryPoints: [join(root, 'src', 'web', 'index.tsx')], outfile: join(root, 'lib', 'web', 'client.js') },
  {
    ...common, ...wrap('client.knowledge.js'), minify: !watch,
    entryPoints: [join(root, 'src', 'web', 'knowledge', 'chunk.tsx')], outfile: join(root, 'lib', 'web', 'client.knowledge.js'),
    // Mermaid comes from its own chunk, through `setup`; the package's default import of it is never reached.
    external: [...common.external, 'mermaid'],
    loader: { '.css': 'text' },
    define: { 'process.env.NODE_ENV': '"production"' },
  },
  {
    ...common, ...wrap('client.mermaid.js'), minify: !watch,
    entryPoints: [join(root, 'src', 'web', 'knowledge', 'mermaid.ts')], outfile: join(root, 'lib', 'web', 'client.mermaid.js'),
    define: { 'process.env.NODE_ENV': '"production"' },
  },
];

if (watch) for (const options of builds) await (await context(options)).watch();
else await Promise.all(builds.map(options => build(options)));
