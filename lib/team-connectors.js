/** The one name the plugin's token has in DSH's credential store. */
export const TOKEN_CREDENTIAL = 'TEAMWORK_TOKEN';
export class TeamConnectors {
    warn;
    credentials;
    manager;
    endpoint;
    teams = {};
    /** Whether the signed-in server runs connectors at all: it answered `GET /api/connectors` rather than 404. */
    served = false;
    scopes = new Set();
    /** The token last written to DSH's store: null when it is known to hold none, undefined when unknown. */
    written;
    operations = Promise.resolve();
    constructor(warn) {
        this.warn = warn;
    }
    /** Mount in an authenticated team session scope, never through DSH's profile-wide MCP manager. */
    attachSession(teamId, register, status) {
        const scope = { teamId, register, status, registrations: new Map() };
        this.scopes.add(scope);
        this.reconcile();
        return () => { this.scopes.delete(scope); for (const entry of scope.registrations.values())
            entry.dispose(); scope.registrations.clear(); };
    }
    /** DSH's MCP manager arrived, or left with undefined: only the panel's list of the member's own servers reads it. */
    attachManager(manager) { this.manager = manager; }
    /** DSH's credential store arrived, or left with undefined: the token is written again before anything attaches. */
    attach(credentials) {
        this.credentials = credentials;
        this.written = undefined;
        if (!credentials)
            this.detachAll();
    }
    /**
     * After each sync: the token the plugin holds now (undefined when signed out), where the server is, and the
     * connectors it lists (null when it runs none, undefined when it could not be asked). Signed out, the token leaves
     * DSH's store and every connector detaches.
     */
    refresh(token, endpoint, list) {
        const work = this.operations.then(async () => {
            const store = this.credentials;
            // Detach old proxies before replacing the shared credential, even if the new server is offline.
            if (!token || this.endpoint !== endpoint) {
                this.teams = {};
                this.served = false;
                this.detachAll();
                this.endpoint = endpoint;
            }
            if (!token) {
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
            if (found !== undefined)
                this.served = found !== null;
            if (found === null)
                this.teams = {};
            if (found) {
                // Never let an advertised URL choose the bearer destination or proxy path.
                this.teams = Object.fromEntries(Object.entries(found).map(([team, connectors]) => [team, connectors.map(connector => ({
                        ...connector,
                        url: `${endpoint}/api/mcp/teams/${encodeURIComponent(team)}/connectors/${encodeURIComponent(connector.id)}`,
                    }))]));
            }
            this.reconcile();
        });
        this.operations = work.catch(() => { });
        return work.catch((error) => this.warn(`Could not bring the team connectors up to date: ${error.message}`));
    }
    /**
     * The panel's Connectors page: the servers in DSH's own MCP settings, the member's own, then every connector the
     * service lists for a team with the member's state in it and, once connected, whether this DSH has it attached; and
     * whether the server runs connectors, so the page links to where they are connected only where there is such a page.
     */
    local() {
        const states = new Map((this.manager?.list() ?? []).map(view => [view.name, view.status]));
        const own = Object.entries(this.manager?.config?.servers?.get() ?? {}).map(([name, entry]) => ({
            name,
            transport: entry.transport === 'stdio' ? 'stdio' : 'streamable-http',
            url: entry.url ?? '',
            command: [entry.command ?? '', ...(entry.args ?? [])].filter(Boolean).join(' '),
            state: stateOf(states.get(name)),
        }));
        const team = Object.entries(this.teams).flatMap(([teamId, connectors]) => connectors.map((connector) => {
            const scope = [...this.scopes].find(scope => scope.teamId === teamId && scope.registrations.has(connector.id));
            return { name: connector.name, transport: 'streamable-http', url: '', command: '', team: teamId, owner: connector.owner,
                id: connector.id, title: connector.title, access: connector.state, icon: connector.icon,
                state: scope ? stateOf(scope.status?.(connector.name)) : 'closed' };
        }));
        return { servers: [...own, ...team], connectors: this.served };
    }
    /** The connectors a team's session scope attaches: those the member has connected in that team. */
    connected(teamId) { return (this.teams[teamId] ?? []).filter(connector => connector.state === 'connected'); }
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
            const wanted = new Map(this.connected(scope.teamId).map(connector => [connector.id, connector]));
            for (const [id, entry] of scope.registrations) {
                const now = wanted.get(id);
                if (now && (now.connectedAt ?? '') === entry.at && now.name === entry.name)
                    continue;
                entry.dispose();
                scope.registrations.delete(id);
            }
            for (const connector of wanted.values()) {
                if (scope.registrations.has(connector.id))
                    continue;
                try {
                    const dispose = scope.register(connector.name, { transport: 'streamable-http', url: connector.url, headers: { Authorization: `Bearer \${credential:${TOKEN_CREDENTIAL}}` } });
                    scope.registrations.set(connector.id, { at: connector.connectedAt ?? '', name: connector.name, dispose });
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