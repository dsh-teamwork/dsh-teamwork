/** The one name the plugin's token has in DSH's credential store. */
export const TOKEN_CREDENTIAL = 'TEAMWORK_TOKEN';
export class TeamConnectors {
    warn;
    credentials;
    teams = {};
    scopes = new Set();
    /** The token last written to DSH's store: null when it is known to hold none, undefined when unknown. */
    written;
    operations = Promise.resolve();
    constructor(warn) {
        this.warn = warn;
    }
    /** Mount in an authenticated team preset scope, never through DSH's profile-wide MCP manager. */
    attachPreset(teamId, register, status) {
        const scope = { teamId, register, status, registrations: new Map() };
        this.scopes.add(scope);
        this.reconcile();
        return () => { this.scopes.delete(scope); for (const entry of scope.registrations.values())
            entry.dispose(); scope.registrations.clear(); };
    }
    /** DSH's credential store arrived, or left with undefined: the token is written again before anything attaches. */
    attach(credentials) {
        this.credentials = credentials;
        this.written = undefined;
        if (!credentials)
            this.detachAll();
    }
    /**
     * After each sync: the token the plugin holds now (undefined when signed out), where the server is, and the
     * connectors it lists (undefined when it could not be asked). Signed out, the token leaves DSH's store and every
     * connector detaches.
     */
    refresh(token, endpoint, list) {
        const work = this.operations.then(async () => {
            const store = this.credentials;
            if (!token) {
                this.teams = {};
                this.detachAll();
                if (store && this.written !== null) {
                    await store.unset(TOKEN_CREDENTIAL);
                    this.written = null;
                }
                return;
            }
            if (store && this.written !== token) {
                await store.set(TOKEN_CREDENTIAL, token);
                this.written = token;
            }
            const found = await list();
            if (found) {
                // The bearer goes only to the server that issued it.
                const origin = new URL(endpoint).origin;
                this.teams = Object.fromEntries(Object.entries(found).map(([team, connectors]) => [team, connectors.filter(connector => new URL(connector.url).origin === origin)]));
            }
            this.reconcile();
        });
        this.operations = work.catch(() => { });
        return work.catch((error) => this.warn(`Could not bring the team connectors up to date: ${error.message}`));
    }
    /** The connectors attached here, for the panel's MCP list, each with its state and its team. */
    local() {
        return [...this.scopes].flatMap(scope => [...scope.registrations.values()].map((entry) => ({
            name: entry.name, transport: 'streamable-http', url: '', headers: {}, command: '', team: scope.teamId,
            state: stateOf(scope.status?.(entry.name)),
        })));
    }
    detachAll() {
        for (const scope of this.scopes) {
            for (const entry of scope.registrations.values())
                entry.dispose();
            scope.registrations.clear();
        }
    }
    reconcile() {
        if (!this.credentials || typeof this.written !== 'string')
            return;
        for (const scope of this.scopes) {
            const wanted = new Map((this.teams[scope.teamId] ?? []).map(connector => [connector.id, connector]));
            for (const [id, entry] of scope.registrations) {
                const now = wanted.get(id);
                if (now && now.connectedAt === entry.at && now.name === entry.name)
                    continue;
                entry.dispose();
                scope.registrations.delete(id);
            }
            for (const connector of wanted.values()) {
                if (scope.registrations.has(connector.id))
                    continue;
                try {
                    const dispose = scope.register(connector.name, { transport: 'streamable-http', url: connector.url, headers: { Authorization: `Bearer \${credential:${TOKEN_CREDENTIAL}}` } });
                    scope.registrations.set(connector.id, { at: connector.connectedAt, name: connector.name, dispose });
                }
                catch (error) {
                    this.warn(`Could not attach the team connector ${connector.name}: ${error.message}`);
                }
            }
        }
    }
}
function stateOf(status) {
    const state = status?.state;
    return state === 'connected' || state === 'disabled' || state === 'failed' ? state
        : state === 'connecting' || state === 'reconnecting' ? 'connecting' : 'closed';
}
//# sourceMappingURL=team-connectors.js.map