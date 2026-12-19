#!/usr/bin/env node
// Checks a live page without a browser: node check.mjs <page folder>. It reads artifact.json as the service does
// (premium server/liveartifacts/state.go, parseManifest), where a mistake is not refused but makes the server ignore
// that capability, and the data-anchor ids written in the folder's HTML files. It prints the problems as JSON: []
// means none. Ids a page sets from script are not seen here.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const folder = resolve(process.argv[2] ?? '.');
const issues = [];
const levels = ['view', 'comment', 'interact', 'editor', 'owner'];
const segment = /^[A-Za-z0-9_.-]{1,64}$/;

/** A rule's path: up to eight segments, each a name, `*` or `{self}`. */
const pathProblem = (path) => {
  if (typeof path !== 'string' || !path) return 'is empty';
  const segs = path.split('/');
  if (segs.length > 8) return 'has more than eight segments';
  const bad = segs.find((s) => s !== '*' && s !== '{self}' && (!segment.test(s) || s === '.' || s === '..'));
  return bad === undefined ? null : `has the segment ${JSON.stringify(bad)}: use letters, digits, _, . and -, or * and {self}`;
};

const manifestFile = join(folder, 'artifact.json');
if (existsSync(manifestFile)) {
  let m;
  try { m = JSON.parse(readFileSync(manifestFile, 'utf8')); } catch (error) { issues.push(`artifact.json is not JSON (${error.message}): the page gets no state, live or model`); }
  if (m !== undefined) {
    const caps = m && typeof m === 'object' ? m.capabilities : undefined;
    if (m?.runtime !== 1) issues.push('artifact.json needs "runtime": 1, or the server ignores all of it');
    if (!caps || typeof caps !== 'object') issues.push('artifact.json has no "capabilities" object');
    else {
      for (const key of Object.keys(caps)) if (!['state', 'live', 'model'].includes(key)) issues.push(`capabilities.${key} is not a capability: state, live and model are`);
      if (caps.state !== undefined) {
        const rules = caps.state?.rules;
        if (!Array.isArray(rules)) issues.push('capabilities.state needs a "rules" array');
        else rules.forEach((r, i) => {
          const where = `state rule ${i + 1} (${JSON.stringify(r?.path)})`;
          const problem = pathProblem(r?.path);
          if (problem) issues.push(`${where}: its path ${problem}; the server ignores every state rule`);
          for (const access of ['read', 'write'])
            if (r?.[access] !== undefined && r[access] !== '' && !levels.includes(r[access]))
              issues.push(`${where}: ${access} "${r[access]}" is not a level (${levels.join(', ')}); the server ignores every state rule`);
          if (!r?.read && !r?.write) issues.push(`${where} names neither read nor write, so it allows nothing`);
        });
      }
      if (caps.live !== undefined) {
        const topics = caps.live?.topics;
        if (!topics || typeof topics !== 'object' || Array.isArray(topics)) issues.push('capabilities.live needs a "topics" object of topic: level');
        else {
          const names = Object.keys(topics);
          if (names.length > 32) issues.push(`capabilities.live declares ${names.length} topics, more than 32; the server ignores them all`);
          for (const name of names) {
            if (!segment.test(name)) issues.push(`live topic ${JSON.stringify(name)} is not a name of letters, digits, _, . and -; the server ignores every topic`);
            if (!levels.includes(topics[name])) issues.push(`live topic ${JSON.stringify(name)}: "${topics[name]}" is not a level (${levels.join(', ')}); the server ignores every topic`);
          }
        }
      }
      if (caps.model !== undefined && (caps.model === null || typeof caps.model !== 'object' || Array.isArray(caps.model)))
        issues.push('capabilities.model must be an object, {} at its simplest');
    }
  }
}

/** Every HTML file in the folder, hidden ones aside, as the artifact publishes them. */
const html = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.name.startsWith('.') ? [] : e.isDirectory() ? html(join(dir, e.name)) : /\.html?$/i.test(e.name) ? [join(dir, e.name)] : []);

for (const file of existsSync(folder) ? html(folder) : []) {
  const name = relative(folder, file);
  const seen = new Map();
  for (const match of readFileSync(file, 'utf8').matchAll(/\sdata-anchor\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    const id = match[1] ?? match[2] ?? match[3];
    if (/[+$]|\{\{/.test(id)) continue; // an id a template or script fills in
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) issues.push(`${name}: data-anchor ${JSON.stringify(id)} is not a short kebab-case id`);
    seen.set(id, (seen.get(id) ?? 0) + 1);
  }
  for (const [id, n] of seen) if (n > 1) issues.push(`${name}: data-anchor "${id}" is used ${n} times; each element needs its own, or comments land on the wrong one`);
}

if (!existsSync(join(folder, 'index.html'))) issues.push('the folder has no index.html');
console.log(JSON.stringify(issues, null, 1));
process.exitCode = issues.length ? 1 : 0;
