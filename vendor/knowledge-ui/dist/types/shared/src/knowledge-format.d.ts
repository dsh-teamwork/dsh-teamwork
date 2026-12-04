/**
 * The plain-text conventions of a knowledge document (docs/tech/knowledge.md,
 * "Format") that the console handles outside the editor: front matter, kept
 * out of the editor and put back on save; `[[Document]]` and
 * `[[Document#Heading]]` links; the slug a heading is cited by; and the save
 * that first records Milkdown's one-time normalisation as a version of its own.
 */
/** A document's front matter, exactly as written (empty when it has none), and the body the editor opens. */
export declare function splitFrontMatter(text: string): {
    frontMatter: string;
    body: string;
};
/** The file again from its front matter and the editor's body; the inverse of splitFrontMatter. */
export declare function joinFrontMatter(frontMatter: string, body: string): string;
/** A `[[…]]` link in text, as Obsidian writes it: no brackets or line break inside. */
export declare const WIKILINK: RegExp;
/** What a `[[…]]` link names: a document title, a heading in it, and the words shown in its place (`[[Title#Heading|shown]]`). */
export interface WikiTarget {
    title: string;
    heading: string;
    label: string;
}
export declare function parseWikiTarget(raw: string): WikiTarget;
/**
 * A heading's anchor, the `#anchor` of a citation
 * (`knowledge:{documentId}@{version}#{anchor}`): the heading's text in lower
 * case with each run of spaces one hyphen, as the plugin writes it. Letters
 * of every script are kept, so a Chinese heading has an anchor of its own.
 */
export declare function headingSlug(text: string): string;
/**
 * The note of the version that records the editor's normalisation of a
 * document written elsewhere. Stored in English, as every note an agent reads
 * is; the console words it in the reader's language.
 */
export declare const FORMATTING_NOTE = "Formatting";
/** One version a save posts, each on top of the one before it. */
export interface PlannedVersion {
    text: string;
    note: string;
}
/**
 * The versions an editor's save posts. `stored` is the text the editor opened,
 * `normalised` the same text after loading it into the editor and serialising
 * it with no edit, and `edited` what the person saved. When the editor would
 * rewrite the stored text anyway, the rewrite is its own version, noted as
 * formatting, so the person's version shows only what they changed.
 */
export declare function planSave(stored: string, normalised: string, edited: string, note: string): PlannedVersion[];
/**
 * Every extension an attachment may have (docs/tech/knowledge.md,
 * "Attachments"), as the server allows them: a `[[name.ext]]` with one of
 * these names a file of the document, any other names a document.
 */
export declare const ATTACHMENT_EXTENSIONS: ReadonlySet<string>;
/** The largest attachment the server stores, 20 MiB. */
export declare const MAX_ATTACHMENT: number;
/**
 * A body's opening heading when it only repeats the document's title (`# Title`, then any blank lines), and the rest.
 * The page shows the title once, above the text, so that heading is kept aside and put back on save unchanged; a
 * heading that says anything else is the text's own and stays in it.
 */
export declare function splitLeadingTitle(body: string, title: string): {
    lead: string;
    rest: string;
};
/** Whether a link's target names an attachment: an allowed extension, in any case. */
export declare function isAttachmentName(name: string): boolean;
/** Whether an attachment's name is an image's, which `![[name]]` draws. */
export declare function isImageName(name: string): boolean;
/** The attachments a text names, `![[name]]` or `[[name]]`, each once, in the order they first appear. */
export declare function attachmentNamesIn(text: string): string[];
/** Where a browser reads an attachment, on the session cookie. */
export declare function attachmentUrl(teamId: string, documentId: string, name: string): string;
/**
 * A file's name made one a link can hold: trimmed, and each character a
 * `[[link]]` or a path cannot hold (`[ ] | # ^ / \` and control characters)
 * replaced by a hyphen.
 */
export declare function attachmentNameOf(fileName: string): string;
/** The name of a pasted image, as Obsidian names one: `Pasted image 20261124153012.png`. */
export declare function pastedName(at: Date, ext: string): string;
/** A name for a file whose name is taken: `diagram (2).png`, or the next number no name in `taken` has. */
export declare function suggestAttachmentName(name: string, taken: Iterable<string>): string;
/**
 * A callout's first line, as Obsidian writes it inside a quote:
 * `> [!warning] Title`, with `-` after the kind for one folded until opened
 * and `+` for one open that may be folded. The kind is any word; the ones
 * below have a colour and a name of their own, and any other reads as a note.
 */
export declare const CALLOUT: RegExp;
/** The kinds the editor offers, each with a name in the console's messages. */
export declare const CALLOUT_KINDS: readonly ["note", "info", "tip", "success", "question", "warning", "danger", "bug", "example", "quote"];
export type CalloutKind = (typeof CALLOUT_KINDS)[number];
/** How a callout folds: never, open until folded, or folded until opened. */
export type CalloutFold = '' | '+' | '-';
/** The colour a callout of a kind is drawn in, Obsidian's aliases included; an unknown kind is a note's. */
export declare function calloutFamily(kind: string): string;
/** Whether a kind is one the editor names, by any case. */
export declare function knownCalloutKind(kind: string): CalloutKind | null;
/** A code block of this language is drawn as a diagram, its source still the text. */
export declare const DIAGRAM_LANGUAGE = "mermaid";
/**
 * A template's text as a new document starts with it: `{{title}}` becomes the
 * new document's title and `{{date}}` today's date (`2026-11-24`), as
 * Obsidian's core templates fill them; any other text is kept as written.
 */
export declare function fillTemplate(text: string, title: string, today: Date): string;
/** What `![[artifact:{id}]]` starts with: an embedded artifact's card, which links no document (server/internal/knowledge, ArtifactEmbed). */
export declare const ARTIFACT_EMBED = "artifact:";
/**
 * A line of a document as a list shows it beside its title: a mention as
 * `@` and the name `nameOf` gives its member (the one it was written with for
 * someone no longer known), and a `[[link]]` or `![[embed]]` as the words it
 * shows.
 */
export declare function readableLine(line: string, nameOf: (id: string) => string | null): string;
