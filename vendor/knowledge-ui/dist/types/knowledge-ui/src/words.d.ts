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
    top: {
        addIcon: string;
        addCover: string;
        changeIcon: string;
        changeCover: string;
        removeIcon: string;
        removeCover: string;
        covers: string;
        icons: string;
        upload: string;
        typeIcon: string;
        icon: {
            page: string;
            handbook: string;
            checklist: string;
            decision: string;
            roadmap: string;
            meeting: string;
            faq: string;
            policy: string;
            onboarding: string;
            release: string;
            incident: string;
            research: string;
            idea: string;
            glossary: string;
            metrics: string;
            process: string;
            architecture: string;
            customer: string;
            contract: string;
            schedule: string;
            archive: string;
            launch: string;
            team: string;
            strategy: string;
        };
        cover: {
            tide: string;
            dawn: string;
            grove: string;
            harbor: string;
            aurora: string;
            paper: string;
        };
    };
    properties: {
        title: string;
        owner: string;
        noOwner: string;
        status: string;
        statusPlaceholder: string;
        tags: string;
        tagsHint: string;
        summary: string;
        summaryPlaceholder: string;
        unreadable: string;
        add: string;
        statusEmpty: string;
        tagsEmpty: string;
    };
    table: {
        title: string;
        updated: string;
        note: string;
        filter: string;
        anyStatus: string;
        anyTag: string;
        empty: string;
        noMatch: string;
    };
    outline: {
        label: string;
    };
    starter: {
        title: string;
        note: string;
        blank: string;
        blankTitle: string;
        guideNote: string;
        guide: {
            title: string;
            body: string;
        };
        shapes: {
            faq: {
                name: string;
                about: string;
                title: string;
                body: string;
            };
            handbook: {
                name: string;
                about: string;
                title: string;
                body: string;
            };
            decision: {
                name: string;
                about: string;
                title: string;
                body: string;
            };
            checklist: {
                name: string;
                about: string;
                title: string;
                body: string;
            };
        };
    };
}, N>;
/** Dates and numbers in the provider's language. */
export declare function useFormat(): {
    dateTime: {
        (value: Date | number, options?: import("use-intl").DateTimeFormatOptions): string;
        (value: Date | number, format?: string, options?: import("use-intl").DateTimeFormatOptions): string;
    };
    number: {
        (value: number | bigint, options?: import("use-intl").NumberFormatOptions): string;
        (value: number | bigint, format?: string, options?: import("use-intl").NumberFormatOptions): string;
    };
    relativeTime: {
        (date: number | Date, now?: import("use-intl").RelativeTimeFormatOptions["now"]): string;
        (date: number | Date, options?: import("use-intl").RelativeTimeFormatOptions): string;
    };
    list: {
        <Value extends string | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>>(value: Iterable<Value>, options?: Intl.ListFormatOptions): Value extends string ? string : Iterable<import("react").ReactElement>;
        <Value extends string | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>>>(value: Iterable<Value>, format?: string, options?: Intl.ListFormatOptions): Value extends string ? string : Iterable<import("react").ReactElement>;
    };
    dateTimeRange: {
        (start: Date | number, end: Date | number, options?: import("use-intl").DateTimeFormatOptions): string;
        (start: Date | number, end: Date | number, format?: string, options?: import("use-intl").DateTimeFormatOptions): string;
    };
    displayName: {
        (value: string, options: Intl.DisplayNamesOptions): string;
        (value: string, format: string, options?: Intl.DisplayNamesOptions): string;
    };
};
