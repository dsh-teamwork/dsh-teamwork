/**
 * The providers an admin picks from instead of typing an address: each one
 * serves the OpenAI-compatible API the gateway speaks (`/chat/completions`,
 * `/models`, a Bearer key). Picking one fills the provider's name and base
 * URL; the admin pastes only the key, and the address still passes the network
 * rule on save and on every call (server/internal/team/network.go). A provider
 * that is not listed is added by hand.
 *
 * Each entry is Models.dev's provider of that id (https://models.dev/api.json),
 * at the `api` address Models.dev states for it, so a team's provider is named
 * as Models.dev names it and its models' limits and prices are read there
 * under that name. The exceptions are said where they are: OpenAI, for which
 * Models.dev states no address, and MiniMax, whose address there is its
 * Anthropic API, keep their own OpenAI-compatible address.
 *
 * A maker with several offerings lists each as its own entry under one
 * `vendor`: mainland and international accounts, and a subscription plan
 * beside metered billing. They are separate Models.dev providers with their
 * own model ids and prices (a plan's are zero: its calls are paid for by the
 * subscription; the console uses the regional metered offering for reference
 * token rates), so the console offers them as one tile with a choice, and
 * a team's provider keeps the entry's id as its name. A maker with one
 * offering lists its mainland account; the other is a custom address away.
 *
 * Anthropic and Gemini are left out on purpose: their OpenAI-compatible layers
 * are partial. A team reaches them through OpenRouter or a custom address.
 *
 * In the team console each vendor's display name is `team.catalog.<vendor>`
 * in its messages, since some are written differently in Chinese, and a
 * plan's product name is `team.catalogPlans.<vendor>`; its tile is its mark
 * (`providerMark` of its id). It lives here so that every console which adds
 * a provider (the team's, and an edition's own) offers the same list and reads
 * Models.dev under the same names.
 */
export interface CatalogProvider {
    /** Models.dev's provider id, and the provider's name in the team unless the admin renames it to add a second account. */
    id: string;
    baseUrl: string;
    /** The maker's tile this entry is offered under; one tile holds every offering of one maker. */
    vendor: string;
    /** Where the account is held: on the mainland service or the international one. */
    region: 'cn' | 'global';
    /** `plan` is a subscription (Coding Plan, Token Plan): its calls cost nothing per token. */
    billing: 'metered' | 'plan';
}
export declare const PROVIDER_CATALOG: readonly CatalogProvider[];
/** Each maker's offerings, in the catalog's order: one tile apiece. */
export declare function catalogVendors(): {
    vendor: string;
    offerings: CatalogProvider[];
}[];
/**
 * The catalog entry a stored provider came from: the one it is named after,
 * else the first at its address, so a renamed second account still reads
 * Models.dev under its entry. A plan that shares its address with metered
 * billing is told apart only by its name; renamed, it reads as metered.
 */
export declare function catalogEntry(provider: {
    name: string;
    baseUrl: string;
}): CatalogProvider | undefined;
