/**
 * The console's text field and list picker (`apps/web/src/components/ui/input.tsx`, `select.tsx`), drawn alike here
 * so the package's views need nothing of the host's: a field in the input's dress, and a Radix select whose trigger
 * wears the outline button's.
 */
import type { ComponentProps, ReactNode } from 'react';
export declare function Input({ className, ...props }: ComponentProps<'input'>): import("react").JSX.Element;
/** One choice from a list, addressed by position, so an empty value ("Any status") is an ordinary choice. */
export declare function Select({ label, value, options, change, id, disabled, className }: {
    /** Names the control for assistive technology, and shows while nothing is chosen. */
    label: string;
    value: string;
    options: {
        value: string;
        label: string;
        disabled?: boolean;
        icon?: ReactNode;
    }[];
    change: (value: string) => void;
    id?: string;
    disabled?: boolean;
    className?: string;
}): import("react").JSX.Element;
