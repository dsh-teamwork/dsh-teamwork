/**
 * The team skills installed on this computer (platform docs/tech/team-catalogue.md, "DSH plugin"): each skill the
 * synced configuration holds, which is what this computer installed, unpacked read-only beside the cache under
 * `<skills>/<team>/<config>@<version>/` and registered with DSH's skill registry as the bundled skills are.
 * A version the configuration no longer holds is unregistered and deleted; signing out deletes them all, since each is
 * a copy of a team's private archive.
 */
import { dataPaths } from './paths.js';
import { readdir, readFile, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { parseSkill } from './bundled-skills.js';
import { unpackSkill } from './skill-archive.js';
export const skillsDirectory = (cachePath) => dataPaths(cachePath).skills;
export class TeamSkills {
    root;
    download;
    warn;
    scopes = new Set();
    /** The folders unpacked here and their registrations, by folder. */
    installed = new Map();
    /** What the last snapshot installs here, as soon as it arrives: a skill still downloading is already on the list. */
    wanted = [];
    operations = Promise.resolve();
    constructor(root, download, warn) {
        this.root = root;
        this.download = download;
        this.warn = warn;
    }
    /** Register only into one session's team scope (src/session-team.ts); never register globally. */
    attachTeam(team, registry) {
        const scope = { team, registry, handles: new Map() };
        this.scopes.add(scope);
        for (const [dir, entry] of this.installed)
            if (entry.team === team) {
                const dispose = this.register(dir, entry.skill, registry);
                if (dispose)
                    scope.handles.set(dir, dispose);
            }
        return () => { this.scopes.delete(scope); for (const dispose of scope.handles.values())
            dispose(); scope.handles.clear(); };
    }
    /** The skills installed here from a team, named by team and entry rather than by the folder each is in. */
    local() {
        return this.wanted.map(({ teamId, skill }) => ({ id: `team:${teamId}/${skill.id}`, name: skill.data.name, description: skill.data.description, team: teamId }));
    }
    /** Brings this computer to the skills `snapshot` holds; one that fails to install is reported and retried next sync. */
    apply(snapshot) {
        this.wanted = [];
        for (const team of snapshot?.teams ?? [])
            for (const config of team.configs)
                if (config.kind === 'skill')
                    this.wanted.push({ teamId: team.teamId, skill: config });
        const next = this.operations.then(() => this.reconcile(snapshot));
        this.operations = next.catch(() => { });
        return next;
    }
    register(dir, skill, registry) {
        const path = join(dir, 'SKILL.md');
        try {
            return registry.register({ ...parseSkill(this.read(path)), name: skill.data.name, description: skill.data.description, source: 'teamwork', path, resourceBase: { kind: 'directory', path: dir } });
        }
        catch (error) {
            this.warn(`Could not register the team skill ${skill.name}: ${error.message}`);
            return undefined;
        }
    }
    texts = new Map();
    read(path) { return this.texts.get(path) ?? ''; }
    async reconcile(snapshot) {
        const desired = new Map();
        // Names must be unique within a team, not across independent session scopes.
        const names = new Set();
        for (const team of snapshot?.teams ?? [])
            for (const config of team.configs) {
                if (config.kind !== 'skill')
                    continue;
                if (names.has(JSON.stringify([team.teamId, config.data.name]))) {
                    this.warn(`The team skill ${config.name} is not installed: another installed skill is also named ${config.data.name}.`);
                    continue;
                }
                names.add(JSON.stringify([team.teamId, config.data.name]));
                desired.set(join(this.root, team.teamId, `${config.id}@${config.version}`), { teamId: team.teamId, skill: config });
            }
        for (const dir of this.installed.keys())
            if (!desired.has(dir)) {
                for (const scope of this.scopes) {
                    scope.handles.get(dir)?.();
                    scope.handles.delete(dir);
                }
                this.installed.delete(dir);
                this.texts.delete(join(dir, 'SKILL.md'));
            }
        for (const [dir, { teamId, skill }] of desired) {
            if (this.installed.has(dir))
                continue;
            try {
                const manifest = join(dir, 'SKILL.md');
                // A folder from an earlier run is whole: unpacking renames a finished folder into place.
                if (!await stat(manifest).then(() => true, () => false))
                    await unpackSkill(await this.download(teamId, skill.data.archiveId, skill.data.sha256), skill.data.sha256, dir);
                this.texts.set(manifest, await readFile(manifest, 'utf8'));
                this.installed.set(dir, { skill, team: teamId });
                for (const scope of this.scopes)
                    if (scope.team === teamId) {
                        const dispose = this.register(dir, skill, scope.registry);
                        if (dispose)
                            scope.handles.set(dir, dispose);
                    }
            }
            catch (error) {
                this.warn(`Could not install the team skill ${skill.name}: ${error.message}`);
            }
        }
        await this.prune(new Set(desired.keys()));
    }
    /** Deletes every folder under the root that no installed skill is in: older versions, removed skills, other accounts'. */
    async prune(keep) {
        const teams = await readdir(this.root, { withFileTypes: true }).catch(() => []);
        for (const team of teams) {
            if (!team.isDirectory())
                continue;
            const teamDir = join(this.root, team.name);
            const versions = await readdir(teamDir).catch(() => []);
            for (const name of versions)
                if (!keep.has(join(teamDir, name)))
                    await rm(join(teamDir, name), { recursive: true, force: true });
            if (!versions.some((name) => keep.has(join(teamDir, name))))
                await rm(teamDir, { recursive: true, force: true });
        }
    }
}
//# sourceMappingURL=team-skills.js.map