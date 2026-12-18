/** Local-only preparation. npm lifecycle scripts and subprocesses are never run. */
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, join, posix, relative, resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { create as createTar, entries } from 'tar';
import { say } from './messages.js';

const require = createRequire(import.meta.url);
const Arborist = require('@npmcli/arborist') as new (options: { path: string }) => { loadActual(): Promise<unknown> };
const packlist = require('npm-packlist') as (tree: unknown) => Promise<string[]>;
const MAX_PACKAGE_SIZE = 10 * 1024 * 1024;
const MAX_EXPANDED_SIZE = 64 * 1024 * 1024;
const MAX_PACKAGE_ENTRIES = 2000;
const privateContent = /-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----|sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}/;

export interface PreparedPlugin {
  path: string;
  directory: string;
  package: string;
  version: string;
  sha256: string;
  size: number;
  files: string[];
}

/** Pack a trusted package directory in this process, using npm's file-selection rules. */
export async function preparePackage(directory: string, signal: AbortSignal): Promise<PreparedPlugin> {
  const root = await realpath(directory);
  const output = await mkdtemp(join(tmpdir(), 'teamwork-share-'));
  try {
    signal.throwIfAborted();
    const tree = await new Arborist({ path: root }).loadActual();
    const selected = await packlist(tree);
    if (selected.length > MAX_PACKAGE_ENTRIES) throw Error(`Archive exceeds ${MAX_PACKAGE_ENTRIES} entries`);
    const path = join(output, 'plugin.tgz');
    await createTar({ cwd: root, file: path, gzip: true, portable: true, prefix: 'package/' }, selected);
    signal.throwIfAborted();
    const bytes = await readFile(path);
    if (bytes.length > MAX_PACKAGE_SIZE) throw Error('Archive exceeds the 10 MiB compressed size limit');
    let expanded = 0;
    let manifest: { name?: unknown; version?: unknown } = {};
    const files: string[] = [];
    const seen = new Set<string>();
    for await (const entry of entries(bytes)) {
      signal.throwIfAborted();
      expanded += entry.size;
      if (expanded > MAX_EXPANDED_SIZE || seen.size >= MAX_PACKAGE_ENTRIES) throw Error('Archive exceeds sharing limits');
      const name = entry.path.endsWith('/') ? entry.path.slice(0, -1) : entry.path;
      if (
        !name || name !== posix.normalize(name) || name.includes('\\') || name.includes(':') || seen.has(name) ||
        !(name === 'package' && entry.type === 'Directory' || name.startsWith('package/'))
      )
        throw Error(`Unsafe archive entry: ${entry.path}`);
      if (entry.type !== 'File' && entry.type !== 'Directory') throw Error(`Unsafe archive entry type: ${name}`);
      if (entry.type === 'Directory') {
        if (entry.size !== 0) throw Error(`Unsafe archive directory: ${name}`);
        seen.add(name);
        continue;
      }
      seen.add(name);
      const relativeName = name.slice(8);
      const base = basename(relativeName).toLowerCase();
      if (
        base === '.env' || base.startsWith('.env.') || ['.npmrc', '.netrc'].includes(base) || base.startsWith('id_rsa') ||
        /\.(pem|key)$/.test(base) || relativeName.includes('.aws/') || relativeName.includes('.ssh/') || relativeName.includes('.git/')
      )
        throw Error(`Remove private file before sharing: ${relativeName}`);
      const content = await entry.text();
      if (privateContent.test(content)) throw Error(`Potential credential: ${relativeName}`);
      if (name === 'package/package.json') {
        if (entry.size > 65536) throw Error('package.json exceeds 64 KiB');
        manifest = JSON.parse(content) as typeof manifest;
      }
      files.push(relativeName);
    }
    if (
      typeof manifest.name !== 'string' || !manifest.name || manifest.name.length > 214 ||
      typeof manifest.version !== 'string' || !manifest.version || manifest.version.length > 100
    )
      throw Error('package/package.json must contain a valid package name and version');
    return {
      path,
      directory: output,
      package: manifest.name,
      version: manifest.version,
      sha256: createHash('sha256').update(bytes).digest('hex'),
      size: bytes.length,
      files,
    };
  } catch (error) {
    await rm(output, { recursive: true, force: true });
    throw error;
  }
}

/** Prepare an agent-selected directory, which must stay inside its session workspace. */
export async function preparePlugin(cwd: string, input: string, signal: AbortSignal): Promise<PreparedPlugin> {
  const root = await realpath(resolve(cwd, input));
  const workspace = await realpath(cwd);
  const rel = relative(workspace, root);
  if (rel === '..' || rel.startsWith('../') || resolve(workspace, rel) !== root)
    throw Error('Choose a directory inside this session workspace');
  return preparePackage(root, signal);
}

export interface NativePresetDefinition {
  id: string;
  name?: string;
  description?: string;
  plugins: unknown[];
}
/** A local preset is convertible only when its sole behavioral change from the host default is the persona prefix. */
export function nativePresetDraft(local: NativePresetDefinition, host: NativePresetDefinition) {
  const comparable = (preset: NativePresetDefinition) => preset.plugins.map(plugin => {
    if (!plugin || typeof plugin !== 'object' || (plugin as { name?: unknown }).name !== '@deepseek-ai/dsh-persona') return plugin;
    const entry = plugin as { config?: unknown };
    if (!entry.config || typeof entry.config !== 'object') return plugin;
    return { ...plugin, config: Object.fromEntries(Object.entries(entry.config).filter(([key]) => key !== 'prefix')) };
  });
  if (!isDeepStrictEqual(comparable(local), comparable(host)))
    throw Error(say('preset.notPersonaOnly'));
  const persona = local.plugins.find(plugin => plugin && typeof plugin === 'object' && (plugin as { name?: unknown }).name === '@deepseek-ai/dsh-persona') as { config?: { prefix?: unknown } } | undefined;
  if (typeof persona?.config?.prefix !== 'string' || !persona.config.prefix.trim())
    throw Error(say('preset.noPersona'));
  return {
    kind: 'preset' as const,
    name: local.name ?? local.id,
    data: {
      description: local.description ?? '',
      systemPrompt: persona.config.prefix,
      outputDescription: '',
      instructions: '',
      requiredTools: [],
      optionalTools: [],
    },
  };
}
