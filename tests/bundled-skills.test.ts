import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { frontMatterField, parseSkill, teamworkGuide } from '../src/bundled-skills.js';

const SKILLS_DIR = fileURLToPath(new URL('../skills/', import.meta.url));

// Each guide's check.mjs runs the checks block of the template the page runs, so the agent's check and the page's agree.
const check = (guide: string, folder: string) => {
  try { return { code: 0, issues: JSON.parse(execFileSync(process.execPath, [SKILLS_DIR + guide + '/check.mjs', folder], { encoding: 'utf8' })) as string[] }; }
  catch (error) { const e = error as { status: number; stdout: string }; return { code: e.status, issues: JSON.parse(e.stdout) as string[] }; }
};
const folderWith = (file: string, content: string) => {
  const dir = mkdtempSync(join(tmpdir(), 'skill-'));
  writeFileSync(join(dir, file), content);
  return dir;
};

describe('on-demand Teamwork guides', () => {
  it('ships the guides without exposing standalone skills or arbitrary paths', () => {
    const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
    expect(manifest.files).toContain('skills');
    expect(readdirSync(SKILLS_DIR, {recursive:true}).filter(f => /(^|[\\/])skill\.md$/i.test(f)),
      'Keep Teamwork methods in GUIDE.md files, not discoverable standalone skills').toEqual([]);
    expect(() => teamworkGuide('../skills/slides' as never)).toThrow('Unknown Teamwork guide');
  });

  it.each(['live-pages', 'slides', 'research'] as const)('returns the full %s guide with its resource directory', name => {
    const dir = join(SKILLS_DIR, name);
    const guide = teamworkGuide(name);
    expect(guide).toContain(dir);
    expect(guide).toContain(readFileSync(join(dir, 'GUIDE.md'), 'utf8'));
    expect(guide).toContain('teamwork_artifact');
    if (name === 'live-pages') {
      expect(guide).toContain('Update page data:');
      expect(guide).toContain('"rev":');
      return;
    }
    for (const file of ['template/index.html', name === 'slides' ? 'template/deck.js' : 'template/report.js', 'check.mjs']) {
      expect(guide).toContain(file);
      expect(guide).toContain(join(dir, file));
      expect(existsSync(join(dir, file)), name + ' ' + file).toBe(true);
    }
  });

  it('refuses a SKILL.md without its front matter', () => {
    expect(() => parseSkill('# no front matter')).toThrow(/front matter/);
    expect(() => parseSkill('---\nname: x\n---\nbody')).toThrow(/description/);
  });
});

describe('slides', () => {
  it('pins the PowerPoint library the deck loads by version and integrity', () => {
    const html = readFileSync(SKILLS_DIR + 'slides/template/index.html', 'utf8');
    expect(html).toMatch(/pptxgenjs@\d+\.\d+\.\d+\/dist\/pptxgen\.bundle\.js/);
    expect(html).toMatch(/PPTX_SRI = "sha256-[A-Za-z0-9+/]{43}="/);
  });

  it('finds nothing wrong with the example deck', () => {
    expect(check('slides', SKILLS_DIR + 'slides/template')).toEqual({ code: 0, issues: [] });
  });

  it('reports what a deck would lose or lacks, and a deck.js that does not run', () => {
    const dir = folderWith('deck.js', 'window.DECK = ' + JSON.stringify({ lang: 'en', slides: [
      { layout: 'bullets', title: 'Too much', bullets: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], notes: 'n' },
      { layout: 'table', title: 'Rows', columns: ['x'], rows: Array.from({ length: 9 }, (_, i) => [String(i)]), notes: 'n' },
      { layout: 'chart', title: 'Chart', chart: { categories: ['a', 'b'], series: [{ name: 's', values: [1] }] } },
      { layout: 'nope', title: 'x', notes: 'n' },
    ] }));
    expect(check('slides', dir)).toEqual({ code: 1, issues: [
      '1: 7 bullet lines; split the slide (at most 6)',
      '2: table shows at most 8 rows; the rest are cut off',
      '3: chart series "s" has 1 values for 2 categories',
      '3: no speaker notes',
      '4: unknown layout "nope"',
    ] });
    writeFileSync(join(dir, 'deck.js'), 'window.DECK = { slides: [');
    expect(check('slides', dir).issues[0]).toMatch(/^deck\.js does not run/);
  });
});

describe('research', () => {
  it('finds nothing wrong with the example report', () => {
    expect(check('research', SKILLS_DIR + 'research/template')).toEqual({ code: 0, issues: [] });
  });

  it('reports citations to nothing, sources nobody can check or cites, uncited figures and a missing answer', () => {
    const dir = folderWith('report.js', 'window.REPORT = ' + JSON.stringify({
      title: 'T', lang: 'en', question: 'Q?', summary: { answer: '' },
      sections: [{ title: 'S', blocks: [
        { type: 'text', text: 'Revenue grew 40% last year.' },
        { type: 'text', text: 'Costs are known [1] and [3].' },
        { type: 'table', columns: ['a', 'b'], rows: [['1']] },
        { type: 'chart' },
      ] }],
      sources: [
        { id: 1, title: 'Fine', url: 'https://example.org/a', accessed: '2026-11-20', kind: 'primary' },
        { id: 2, title: 'Unused, no link', url: 'example.org/b', accessed: 'yesterday', kind: 'blog' },
      ],
    }));
    expect(check('research', dir)).toEqual({ code: 1, issues: [
      'source 2: has no http(s) url, so nobody can check it',
      'source 2: has no accessed date (YYYY-MM-DD)',
      'source 2: kind is not primary, secondary or data',
      'section 1: table row 1 has 1 cells for 2 columns',
      'section 1: unknown block type "chart"',
      'section 1: a figure has no citation: "Revenue grew 40% last year."',
      'section 1: cites [3], which is not in sources',
      'source 2: is never cited',
      'source 1: has no quote from the page that supports what cites it',
      'summary: no answer to the question',
    ] });
    writeFileSync(join(dir, 'report.js'), 'window.REPORT = {');
    expect(check('research', dir).issues[0]).toMatch(/^report\.js does not run/);
  });
});

// The server reads the same forms (TestSkillFrontMatterForms in the platform's server/internal/team/skills_test.go).
describe('a SKILL.md front matter written for another harness', () => {
  const front = (description: string) => `name: notes\ndescription:${description}\nlicense: MIT`;
  it.each([
    ['plain', ' Write notes.', 'Write notes.'],
    ['quoted', ' "Write: notes."', 'Write: notes.'],
    ['run on', ' Write notes\n  from the merged\n  pull requests.', 'Write notes from the merged pull requests.'],
    ['folded', ' >\n  Write notes\n  from pull requests.\n', 'Write notes from pull requests.'],
    ['folded, stripped', ' >-\n  Write notes.\n\n  Then stop.', 'Write notes.\nThen stop.'],
    ['literal', ' |\n  Write notes.\n  Then stop.', 'Write notes.\nThen stop.'],
    ['an empty block', ' >', ''],
  ])('reads a %s description', (_, description, want) => {
    expect(frontMatterField(front(description), 'description')).toBe(want);
  });
  it('takes a folded description as the skill\'s', () => {
    expect(parseSkill(`---\n${front(' >\n  Write notes.')}\n---\nBody`)).toMatchObject({ name: 'notes', description: 'Write notes.', content: 'Body' });
  });
});
