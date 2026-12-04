/**
 * A knowledge page's icon and cover, drawn for Teamwork (docs/design.md, "Page icons and covers"): the icons in the
 * preset avatars' own language (`./avatars.ts`: two or three flat shapes in paper and one accent on a plate with the
 * logo's corner, abstract rather than a stock glyph), and the covers as wide artworks the console serves
 * (`apps/web/public/knowledge-covers/{id}.svg`). A page names one in its front matter as `icon: tw:{id}` or
 * `cover: tw:{id}` (`./knowledge-properties.ts`); an icon may also be any emoji typed instead. The ids are the stored
 * contract: a drawing may change, an id once published is never renamed or reused.
 */
import type { PresetAvatar } from './avatars';
/** The prefix a page's front matter names one of these with, as against an emoji or an attached image. */
export declare const PAGE_ART = "tw:";
/** The page icons, drawn on the avatars' 32-unit square and by the avatars' renderer. */
export declare const PAGE_ICONS: readonly PresetAvatar[];
/** A cover: its id, and whether words read on it in white (`dark`) or in ink (`light`). */
export interface PageCover {
    id: string;
    tone: 'dark' | 'light';
}
/** The covers, each an artwork at `/knowledge-covers/{id}.svg` on the console. */
export declare const PAGE_COVERS: readonly PageCover[];
/** The icon a page names (`tw:{id}`), or undefined for an emoji or one this client does not know. */
export declare function pageIcon(icon: string): PresetAvatar | undefined;
/** The cover a page names (`tw:{id}`), or undefined for an attached image or one this client does not know. */
export declare function pageCover(cover: string): PageCover | undefined;
