/**
 * The interface languages, shared by the console and the mobile app so both
 * offer the same list and resolve a browser's or a device's tag to the same
 * one. The Go server applies the same rule to the pages it serves
 * (server/internal/web/locale.go).
 *
 * The locale is never in the URL. Signed in, it is `User.locale`; signed out,
 * a cookie on web and a stored preference on mobile; with nothing chosen, the
 * browser's or the device's, through `matchLocale`.
 */
export declare const LOCALES: readonly ["en", "zh-CN"];
export type Locale = (typeof LOCALES)[number];
export declare const DEFAULT_LOCALE: Locale;
/**
 * Each language's name for itself. A picker that names languages in a language
 * the reader cannot read is useless, so these are endonyms on purpose (and the
 * one file `pnpm lint:lang` exempts for it).
 */
export declare const LOCALE_NAMES: Record<Locale, string>;
export declare function isLocale(value: unknown): value is Locale;
/**
 * The best supported locale for a list of BCP 47 tags in preference order
 * (`Accept-Language`, `navigator.languages`, expo-localization), or the
 * default. An exact match wins; otherwise the language subtag decides, so
 * `zh`, `zh-Hans` and `zh-SG` all read Simplified Chinese.
 */
export declare function matchLocale(tags: readonly string[] | string | null | undefined): Locale;
