/**
 * The host's errors and results that the Teamwork panel can show. Everything
 * the host prints is English: `/teamwork` output, logs, the sign-in callback
 * page. Only while it answers one of the panel's requests (`speaking`) does it
 * word these in DSH's active locale, supplied by the browser for each request;
 * the machine locale is only a fallback when no request locale is available.
 */
import type { Snapshot } from './client.js';
import { type Locale } from './locale.js';
declare const en: {
    'request.invalid': string;
    'request.localSettings': string;
    'request.failed': string;
    'request.missing': string;
    'field.team': string;
    'field.code': string;
    'field.server': string;
    'field.session': string;
    'field.config': string;
    'field.plugin': string;
    'field.version': string;
    'field.device': string;
    'field.space': string;
    'field.artifact': string;
    'field.document': string;
    'artifacts.noView': string;
    'field.key': string;
    'field.email': string;
    'field.workspace': string;
    'profile.nameTooLong': string;
    'profile.badLocale': string;
    'server.invalid': string;
    'server.https': string;
    'server.extra': string;
    'auth.signedOut': string;
    'auth.hostManaged': string;
    'nativeWeb.pin': string;
    'nativeWeb.workspace': string;
    'nativeWeb.noWeb': string;
    'auth.changed': string;
    'slash.signIn': string;
    'summary.team': string;
    'summary.unavailable': string;
    'phone.notFound': string;
    'phone.relayBusy': string;
    'phone.relayOff': string;
    'access.modelTeam': string;
    'use.pick': string;
    'model.noContextWindow': string;
    'model.offline': string;
    'use.notLoaded': string;
    'use.done': string;
    'install.pick': string;
    'install.pinChanged': string;
    'install.noManager': string;
    'install.exists': string;
    'install.changed': string;
    'install.incomplete': string;
    'install.diagnostic': string;
    'install.notEnabled': string;
    'install.restart': string;
    'install.done': string;
    'uninstall.done': string;
    'uninstall.restart': string;
    'uninstall.pick': string;
    'replace.restart': string;
    'enabled.on': string;
    'enabled.off': string;
    'enabled.restart': string;
    'withdraw.done': string;
    'withdraw.notMine': string;
    'share.changed': string;
    'share.unavailable': string;
    'share.previewUnavailable': string;
    'skill.previewUnavailable': string;
    'skill.unpackable': string;
    'skill.localUnavailable': string;
    'workspace.unknownTeam': string;
    'workspace.unknownDirectory': string;
    'workspace.taken': string;
    'access.noTeam': string;
    'access.otherTeam': string;
    'access.differentTeam': string;
};
export type HostMessage = keyof typeof en;
/** The machine locale, used only when a panel caller did not supply DSH's active locale. */
export declare function systemLocale(): Locale;
/** DSH's request locale, with the machine locale only as a fallback for callers that did not provide one. */
export declare function panelLocale(): Locale;
/** Runs one panel request, so what it says is in the panel's language. */
export declare function speaking<T>(locale: Locale, answer: () => T): T;
/** English, except inside `speaking`. */
export declare function say(key: HostMessage, values?: Record<string, string | number>): string;
/** Use only names the member has synced, never an arbitrary team ID supplied by a tool. */
export declare function teamMismatch(snapshot: Snapshot | undefined, currentId: string, requestedId: string | null): string;
export {};
//# sourceMappingURL=messages.d.ts.map