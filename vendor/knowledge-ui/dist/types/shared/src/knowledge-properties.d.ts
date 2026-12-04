/**
 * A document's properties (docs/tech/knowledge.md, "Format"): `owner`,
 * `status`, `tags` and `summary` in its YAML front matter, and the page's
 * `icon` (one of Teamwork's, `tw:{id}`, or an emoji) and `cover` (one of
 * Teamwork's, `tw:{id}`, or an image attached to the document; `./page-art.ts`),
 * which an agent reads as text and a person sees as a row under the title. Editing them
 * rewrites only the keys that changed, so any other key, comment or order a
 * person or an agent wrote stays as it was. The owner is a member, written as a mention
 * (`@[Ada](member-id)`) so the file names them to a reader and to the
 * console alike; a plain name someone typed is kept and shown as written.
 */
export interface Properties {
    owner: string;
    status: string;
    tags: string[];
    summary: string;
    icon: string;
    cover: string;
}
export declare const NO_PROPERTIES: Properties;
/**
 * The properties a front matter holds, or null when it is not YAML a mapping
 * can be read from, which the console then leaves alone. Tags are a list, or
 * one comma-separated line.
 */
export declare function readProperties(frontMatter: string): Properties | null;
/**
 * The front matter with these properties: each set, or removed when empty,
 * everything else as it was. A document with no front matter gets one only
 * when a property is set, and loses it when its last key goes.
 */
export declare function writeProperties(frontMatter: string, props: Properties): string;
/** A member an owner names: the id of a mention, and the name it was written with; or the text alone, naming no one. */
export declare function parseOwner(owner: string): {
    id: string;
    name: string;
};
/** An owner written as a mention of a member. */
export declare function ownerMention(id: string, name: string): string;
