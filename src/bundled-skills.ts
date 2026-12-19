/**
 * The skills this package ships (`skills/<name>/` beside `lib/`), registered with DSH's skill registry whenever the
 * host has one, so a preset a team makes from one of the console's templates finds its method with no install, and
 * any session can use it:
 *
 * - `teamwork-slides`: plan a talk, write it as an HTML deck with speaker notes, publish it with `teamwork_artifact`;
 * - `teamwork-research`: research a question from sources, write a cited report, publish it with `teamwork_artifact`;
 * - `teamwork-live-pages`: write a page its readers use together through the hosted service's page runtime (shared
 *   data, live events, the model, tools for Ask), keep its comments' anchors, and read what its readers shared.
 *
 * Each folder holds its `SKILL.md` and a `check.mjs` that checks the agent's work without a browser; the first two also
 * hold the `template/` runtime the skill tells the agent to copy, whose own checks their `check.mjs` runs.
 */
import type { Context } from '@deepseek-ai/cordis';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** What the plugin uses of DSH's skill registry (`@deepseek-ai/dsh-skill`). */
interface SkillRegistry {
  register(skill: {
    name: string; description: string; content: string; source: string; path: string;
    resourceBase: { kind: 'directory'; path: string };
  }): () => void;
}

export const SKILLS_DIR = fileURLToPath(new URL('../skills/', import.meta.url));

/** The folder of each bundled skill, by name. */
export function bundledSkills() {
  return readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && existsSync(SKILLS_DIR + entry.name + '/SKILL.md'))
    .map(entry => SKILLS_DIR + entry.name + '/');
}

/** A SKILL.md's front matter name and description, and the body after it. */
export function parseSkill(text: string) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!match) throw new Error('SKILL.md has no front matter');
  const name = frontMatterField(match[1]!, 'name'), description = frontMatterField(match[1]!, 'description');
  if (!name || !description) throw new Error('SKILL.md needs a name and a description');
  return { name, description, content: match[2]!.trim() };
}

/**
 * A value in a SKILL.md's front matter, as the server reads it (`frontMatterField` in the platform's
 * `server/internal/team/skills.go`): a plain or quoted scalar, which may run on over indented lines, or a folded (`>`)
 * or literal (`|`) block, the forms skills written for other harnesses use.
 */
export function frontMatterField(front: string, key: string) {
  const lines = front.replace(/\r\n/g, '\n').split('\n');
  const at = lines.findIndex(line => line.startsWith(`${key}:`));
  if (at < 0) return '';
  const value = lines[at]!.slice(key.length + 1).trim();
  // The lines that continue the value: indented, or blank between indented ones.
  const more: string[] = [];
  for (const next of lines.slice(at + 1)) {
    if (next.trim() && !/^[ \t]/.test(next)) break;
    more.push(next.trim());
  }
  while (more.length && !more.at(-1)) more.pop();
  if (/^[>|][-+0-9]*$/.test(value)) return value[0] === '|' ? more.join('\n') : fold(more);
  const plain = fold([value, ...more]);
  return plain.length >= 2 && (plain[0] === '"' || plain[0] === "'") && plain.at(-1) === plain[0] ? plain.slice(1, -1) : plain;
}

/** A folded block's lines joined with spaces, a blank line keeping a break. */
function fold(lines: string[]) {
  return lines.map((line, i) => !line ? '\n' : i > 0 && lines[i - 1] ? ` ${line}` : line).join('').trim();
}

export function registerBundledSkills(ctx: Context) {
  const skills = ctx.get('skills' as never) as SkillRegistry | undefined;
  if (!skills) return;
  for (const dir of bundledSkills()) {
    const path = dir + 'SKILL.md';
    const dispose = skills.register({ ...parseSkill(readFileSync(path, 'utf8')), source: 'bundled', path, resourceBase: { kind: 'directory', path: dir } });
    ctx.effect(() => dispose);
  }
}
