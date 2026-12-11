/** One shared flight for manual and scheduled configuration synchronization. */
export class ConfigSync {
    client;
    overlay;
    enabled;
    interval;
    synced;
    knowledge;
    timer;
    flight;
    stopped = false;
    lastSuccess;
    lastError;
    /**
     * `synced` hears every successful sync, manual or scheduled, and finishes post-sync work such as new-team
     * workspace provisioning in the same flight. `knowledge` follows it (src/knowledge-sync.ts); it reports its own
     * failures, which never fail the configuration's sync.
     */
    constructor(client, overlay, enabled, interval, synced, knowledge) {
        this.client = client;
        this.overlay = overlay;
        this.enabled = enabled;
        this.interval = interval;
        this.synced = synced;
        this.knowledge = knowledge;
        if (!Number.isInteger(interval) || interval < 10000 || interval > 86400000)
            throw new Error('syncIntervalMs must be between 10000 and 86400000');
    }
    status() {
        return { authenticated: this.client.authenticated(), autoSync: this.enabled,
            syncing: !!this.flight, lastSuccess: this.lastSuccess, lastError: this.lastError,
            teams: (this.client.current()?.teams ?? []).map(team => team.teamName),
            configCount: (this.client.current()?.teams ?? []).reduce((count, team) => count + team.configs.length, 0) };
    }
    sync() {
        if (this.stopped)
            return Promise.reject(new Error('Plugin stopped'));
        if (this.flight)
            return this.flight;
        this.flight = (async () => {
            try {
                try {
                    await this.client.sync();
                }
                finally {
                    if (!this.client.teamVerificationPending())
                        await this.overlay.apply(this.client.current());
                }
                if (this.client.teamVerificationPending())
                    return;
                this.lastSuccess = new Date().toISOString();
                this.lastError = undefined;
                await this.synced();
                if (this.client.teamVerificationPending())
                    return;
                await this.knowledge().catch(() => { });
            }
            catch (error) {
                // Do not expose arbitrary transport errors, which can contain credentials.
                this.lastError = this.client.authenticated() ? 'Sync failed; the last synced configuration is kept. Try again later, or sync in the Teamwork panel.' : 'Sign in again, then sync.';
                throw error;
            }
        })().finally(() => { this.flight = undefined; });
        return this.flight;
    }
    cancelComputerRetry;
    /** The supervisor can rotate while an old ConfigSync is waiting on knowledge. Verify independently,
     * and recheck transient failures even on computers with scheduled sync turned off. */
    async verifyComputer(settled) {
        if (this.stopped)
            return;
        const signal = this.client.computerVerificationSignal();
        this.cancelComputerRetry?.();
        let timer, delay = 1000;
        const cancel = () => { clearTimeout(timer); signal.removeEventListener('abort', cancel); if (this.cancelComputerRetry === cancel)
            this.cancelComputerRetry = undefined; };
        this.cancelComputerRetry = cancel;
        signal.addEventListener('abort', cancel, { once: true });
        const current = () => !this.stopped && !signal.aborted && this.cancelComputerRetry === cancel;
        const attempt = async () => {
            if (!current())
                return;
            try {
                await this.client.sync();
            }
            catch {
                if (!current())
                    return;
                if (this.client.authenticated()) {
                    this.lastError = 'The computer credential could not be verified yet. Verification will retry automatically.';
                    timer = setTimeout(() => { void attempt().catch(() => { }); }, delay);
                    timer.unref?.();
                    delay = Math.min(60000, delay * 2);
                    return;
                }
            }
            if (!current())
                return;
            cancel();
            // An explicit refusal clears the credential; do not publish another last-success time for it.
            if (this.client.authenticated()) {
                this.lastSuccess = new Date().toISOString();
                this.lastError = undefined;
            }
            else
                this.lastError = 'The platform refused the computer credential.';
            await this.overlay.apply(this.client.current());
            if (signal.aborted || this.stopped)
                return;
            await this.synced();
            if (signal.aborted || this.stopped)
                return;
            await settled();
            if (!signal.aborted && !this.stopped && this.client.authenticated())
                await this.knowledge().catch(() => { });
        };
        await attempt();
    }
    start() {
        if (!this.enabled || this.stopped || this.timer)
            return;
        this.timer = setTimeout(async () => {
            this.timer = undefined;
            try {
                if (this.client.authenticated())
                    await this.sync();
            }
            catch { /* status retains the failure */ }
            finally {
                this.start();
            }
        }, this.interval);
        this.timer.unref?.();
    }
    async stop() {
        this.stopped = true;
        this.cancelComputerRetry?.();
        this.client.stopComputerVerification();
        clearTimeout(this.timer);
        this.timer = undefined;
        await this.flight?.catch(() => { });
    }
}
//# sourceMappingURL=config-sync.js.map