export declare const guides: readonly ["live-pages", "research", "slides"];
/** Load only the requested method, never an ambient DSH skill or an arbitrary path. */
export declare function teamworkGuide(name: typeof guides[number]): string;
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
//# sourceMappingURL=bundled-skills.d.ts.map