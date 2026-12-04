/**
 * A document's properties on its page (`@dsh-teamwork/shared/knowledge-properties`): a row
 * under the title while reading, and while editing the same row with each
 * property a chip that opens to change it, whose every change rewrites the
 * front matter the next version carries. The owner is
 * chosen from the team's members (`members`, the host's); one written by hand, or a member who has
 * left, stays as written until someone else is chosen.
 */
import { type Properties } from '../../shared/src/knowledge-properties';
/** One of the team's members, as an owner is chosen from and named by. */
export interface Member {
    userId: string;
    name?: string | null;
    handle: string;
}
/** Who an owner is, as the team now names them: a member by name or handle, anyone else as written. */
export declare function ownerName(members: readonly Member[], owner: string): string;
/** The row under the title, or nothing for a document with no properties: one line of what is set, the summary under it. */
export declare function PropertiesRow({ members, properties }: {
    members: readonly Member[];
    properties: Properties;
}): import("react").JSX.Element | null;
/**
 * The same row while editing: each property set is a chip that opens to change it, one not set waits behind
 * "Add a property", and the summary is a line edited where it stands. Null properties are front matter it cannot read,
 * left as written. Every change rewrites the front matter the next version carries.
 */
export declare function PropertiesForm({ members, properties, onChange }: {
    members: readonly Member[];
    properties: Properties | null;
    onChange: (next: Properties) => void;
}): import("react").JSX.Element;
