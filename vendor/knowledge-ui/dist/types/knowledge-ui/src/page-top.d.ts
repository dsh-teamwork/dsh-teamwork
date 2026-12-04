/**
 * The top of a knowledge document's page, as Notion's: a cover and an icon, both properties of the document (`cover`,
 * `icon` in its front matter, `@dsh-teamwork/shared/knowledge-properties`). The cover is a band under the page's
 * header, across the page's whole width, behind the icon and the title, which stand on it; the properties follow
 * under it. It takes no room of its own, so the title and the text stand where they stand without one. A cover is one
 * of Teamwork's (`@dsh-teamwork/shared/page-art`) or an image attached to the document; an icon is one of Teamwork's
 * or an emoji. An editor adds, changes or removes either from here; a reader sees them.
 */
import { type ReactNode } from 'react';
export declare function setCoverUrl(url: (id: string) => string): void;
/** A cover as the page draws it: its CSS background, and whether words on it are ink (`light`) rather than white. */
export interface CoverLook {
    background: string;
    light: boolean;
}
/**
 * A cover's look, or null for none (or an image the document no longer has). An image is shaded toward its foot, so
 * the title reads over any picture.
 */
export declare function coverLook(cover: string, coverImage: (name: string) => string | null): CoverLook | null;
/**
 * A page's icon: one of Teamwork's drawn, an emoji as written; at the page's top, or `small` in a list. For none, or
 * an icon of Teamwork's this package does not know (a newer one), it is `fallback`.
 */
export declare function PageIcon({ icon, small, fallback }: {
    icon: string;
    small?: boolean;
    fallback?: ReactNode;
}): import("react").JSX.Element;
interface CoverEdit {
    cover: string;
    onCover: (cover: string) => void;
    /** Uploads an image to the document as its cover. */
    onUpload: (file: File) => void;
    uploading: boolean;
}
/**
 * The icon beside the title, the cover behind them, and for an editor the offer to add an icon or a cover. Neither the
 * cover nor the offer takes room of its own: the cover reaches from the header's foot (the column's top padding)
 * past the room left above the title to 24px under it, across the page's whole width (its article is a width
 * container), and the properties follow 16px under the cover; the offer floats in the room above the title.
 */
export declare function PageTop({ icon: written, editable, look, onIcon, children, ...edit }: CoverEdit & {
    icon: string;
    editable: boolean;
    /** The cover as drawn (`coverLook`), or null for none. */
    look: CoverLook | null;
    onIcon: (icon: string) => void;
    /** The title, under the icon. */
    children: ReactNode;
}): import("react").JSX.Element;
export {};
