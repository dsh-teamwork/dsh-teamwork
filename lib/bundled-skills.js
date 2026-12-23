import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
export const guides = ['live-pages', 'research', 'slides'];
/** Load only the requested method, never an ambient DSH skill or an arbitrary path. */
export function teamworkGuide(name) {
    if (!guides.includes(name))
        throw new Error('Unknown Teamwork guide');
    const dir = fileURLToPath(new URL(`../skills/${name}/`, import.meta.url));
    const guide = readFileSync(join(dir, 'GUIDE.md'), 'utf8');
    const resources = name === 'live-pages' ? [] : ['template/index.html', name === 'slides' ? 'template/deck.js' : 'template/report.js', 'check.mjs'];
    return [`Guide directory: ${dir}`, ...resources.map(file => join(dir, file)),
        'Write only to the workspace, not the guide directory.', '', guide].join('\n');
}
/** A SKILL.md's front matter name and description, and the body after it. */
export function parseSkill(text) {
    const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
    if (!match)
        throw new Error('SKILL.md has no front matter');
    const name = frontMatterField(match[1], 'name'), description = frontMatterField(match[1], 'description');
    if (!name || !description)
        throw new Error('SKILL.md needs a name and a description');
    return { name, description, content: match[2].trim() };
}
/**
 * A value in a SKILL.md's front matter, as the server reads it (`frontMatterField` in the platform's
 * `server/internal/team/skills.go`): a plain or quoted scalar, which may run on over indented lines, or a folded (`>`)
 * or literal (`|`) block, the forms skills written for other harnesses use.
 */
export function frontMatterField(front, key) {
    const lines = front.replace(/\r\n/g, '\n').split('\n');
    const at = lines.findIndex(line => line.startsWith(`${key}:`));
    if (at < 0)
        return '';
    const value = lines[at].slice(key.length + 1).trim();
    // The lines that continue the value: indented, or blank between indented ones.
    const more = [];
    for (const next of lines.slice(at + 1)) {
        if (next.trim() && !/^[ \t]/.test(next))
            break;
        more.push(next.trim());
    }
    while (more.length && !more.at(-1))
        more.pop();
    if (/^[>|][-+0-9]*$/.test(value))
        return value[0] === '|' ? more.join('\n') : fold(more);
    const plain = fold([value, ...more]);
    return plain.length >= 2 && (plain[0] === '"' || plain[0] === "'") && plain.at(-1) === plain[0] ? plain.slice(1, -1) : plain;
}
/** A folded block's lines joined with spaces, a blank line keeping a break. */
function fold(lines) {
    return lines.map((line, i) => !line ? '\n' : i > 0 && lines[i - 1] ? ` ${line}` : line).join('').trim();
}
//# sourceMappingURL=bundled-skills.js.map