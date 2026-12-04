/**
 * The package's own words, in English and Chinese (`messages/`), so the
 * console and the DSH plugin show the editor alike from one copy. The reader's
 * language comes from `KnowledgeUIProvider`, English without one; nothing here
 * reads the host's messages or its `IntlProvider`.
 */
import { type ReactNode } from 'react';
import en from '../messages/en.json';
export type KnowledgeLocale = 'en' | 'zh-CN';
/** Sets the language of every knowledge component below it. */
export declare function KnowledgeUIProvider({ locale, children }: {
    locale: KnowledgeLocale;
    children?: ReactNode;
}): import("react").FunctionComponentElement<import("react").ProviderProps<KnowledgeLocale>>;
/** A translator over one of the package's namespaces, in the provider's language. */
export declare function useWords<N extends keyof typeof en>(namespace: N): import("use-intl")._Translator<{
    editor: {
        kinds: {
            note: string;
            info: string;
            tip: string;
            success: string;
            question: string;
            warning: string;
            danger: string;
            bug: string;
            example: string;
            quote: string;
        };
        calloutKind: string;
        calloutFold: string;
        foldNone: string;
        foldOpen: string;
        foldClosed: string;
        toggleFold: string;
        diagramError: string;
        slash: {
            label: string;
            empty: string;
            heading1: string;
            heading2: string;
            heading3: string;
            bulletList: string;
            orderedList: string;
            taskList: string;
            quote: string;
            callout: string;
            codeBlock: string;
            diagram: string;
            table: string;
            divider: string;
            attach: string;
            artifact: string;
        };
        mention: {
            label: string;
            empty: string;
        };
        format: {
            label: string;
            bold: string;
            italic: string;
            strike: string;
            code: string;
            link: string;
            linkPlaceholder: string;
            unlink: string;
            comment: string;
            turnInto: string;
        };
        turn: {
            paragraph: string;
            heading1: string;
            heading2: string;
            heading3: string;
            bulletList: string;
            orderedList: string;
            taskList: string;
            quote: string;
            codeBlock: string;
        };
        placeholder: string;
        handle: {
            add: string;
            menu: string;
            duplicate: string;
            delete: string;
            copyLink: string;
        };
        link: {
            label: string;
            empty: string;
        };
    };
    diff: {
        between: string;
        stats: string;
        none: string;
        hidden: string;
        added: string;
        removed: string;
    };
}, N>;
