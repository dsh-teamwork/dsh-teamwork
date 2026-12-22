/**
 * A knowledge page's icon and cover, drawn for Teamwork (docs/design.md, "Page icons and covers"): the icons as two or
 * three flat shapes in paper and one accent on a plate with the logo's corner, abstract rather than a stock glyph, and
 * the covers as wide artworks the console serves
 * (`apps/web/public/knowledge-covers/{id}.svg`). A page names one in its front matter as `icon: tw:{id}` or
 * `cover: tw:{id}` (`./knowledge-properties.ts`); an icon may also be any emoji typed instead. The ids are the stored
 * contract: a drawing may change, an id once published is never renamed or reused.
 */
/**
 * An icon is drawn on a 32-unit square: the plate is the whole square with the logo's corner, then each layer in
 * order, filled and/or stroked in one of three tones (paper, the icon's plate as a cut-out, or its accent) with round
 * caps and joins. Shapes stay clear of the plate's rounded corners, so no client needs a clip. Nothing here knows the
 * DOM or React Native.
 */
export type ArtTone = 'figure' | 'plate' | 'accent';
export interface ArtLayer {
    d: string;
    fill?: ArtTone;
    stroke?: ArtTone;
    /** Stroke width in units of the 32-unit square; 1 when omitted. */
    width?: number;
}
export interface PageIcon {
    id: string;
    plate: string;
    accent: string;
    layers: readonly ArtLayer[];
}
/** The square every icon is drawn on, and the paper its shapes are drawn in. */
export declare const ART_STYLE: {
    readonly size: 32;
    /** The logo's corner: 22 % of the side. */
    readonly radius: 7;
    /** Paper: the mark's fluke (docs/design.md, "Brand colours"). */
    readonly figure: "#F8F5EF";
};
/** The colour a layer's tone is painted in, for this icon. */
export declare function artColor(icon: PageIcon, tone: ArtTone): string;
/** The prefix a page's front matter names one of these with, as against an emoji or an attached image. */
export declare const PAGE_ART = "tw:";
/** The page icons. */
export declare const PAGE_ICONS: readonly PageIcon[];
/** A cover: its id, and whether words read on it in white (`dark`) or in ink (`light`). */
export interface PageCover {
    id: string;
    tone: 'dark' | 'light';
}
/** The covers, each an artwork at `/knowledge-covers/{id}.svg` on the console. */
export declare const PAGE_COVERS: readonly PageCover[];
/** The icon a page names (`tw:{id}`), or undefined for an emoji or one this client does not know. */
export declare function pageIcon(icon: string): PageIcon | undefined;
/** The cover a page names (`tw:{id}`), or undefined for an attached image or one this client does not know. */
export declare function pageCover(cover: string): PageCover | undefined;
