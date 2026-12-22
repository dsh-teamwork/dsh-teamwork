/** A knowledge page's own icon, without loading the editor that can change it. */
import type { ReactNode } from 'react';
/**
 * A page's icon: one of Teamwork's drawn, an emoji as written; at the page's top, or `small` in a list. For none, or
 * an icon of Teamwork's this package does not know (a newer one), it is `fallback`.
 */
export declare function PageIcon({ icon, small, fallback }: {
    icon: string;
    small?: boolean;
    fallback?: ReactNode;
}): import("react").JSX.Element;
