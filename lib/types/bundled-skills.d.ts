/**
 * The skills this package ships (`skills/<name>/` beside `lib/`), registered with DSH's skill registry whenever the
 * host has one, so any session finds its method with no install:
 *
 * - `teamwork-slides`: plan a talk, write it as an HTML deck with speaker notes, publish it with `teamwork_artifact`;
 * - `teamwork-research`: research a question from sources, write a cited report, publish it with `teamwork_artifact`;
 *
 * - `teamwork-live-pages`: build data dashboards and refresh records on demand or on a schedule.
 *
 * Each folder holds its `SKILL.md`. Slides and research also include templates and a headless check.
 */
import type { Context } from '@deepseek-ai/cordis';
export declare const SKILLS_DIR: string;
/** The folder of each bundled skill, by name. */
export declare function bundledSkills(): string[];
/** A SKILL.md's front matter name and description, and the body after it. */
export declare function parseSkill(text: string): {
    name: string;
    description: string;
    content: string;
};
/**
 * A value in a SKILL.md's front matter, as the server reads it (`frontMatterField` in the platform's
 * `server/internal/team/skills.go`): a plain or quoted scalar, which may run on over indented lines, or a folded (`>`)
 * or literal (`|`) block, the forms skills written for other harnesses use.
 */
export declare function frontMatterField(front: string, key: string): string;
export declare function registerBundledSkills(ctx: Context): void;
//# sourceMappingURL=bundled-skills.d.ts.map