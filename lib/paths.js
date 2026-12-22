import { lstatSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
/** The configured cache name is a stable logical slot, NOT the relocated snapshot file. */
export function isStandardCache(cachePath) {
    return basename(cachePath) === 'cache.json' && basename(dirname(cachePath)) === 'dsh-teamwork';
}
/** Before the directory split, and still the layout for explicitly configured custom slots. */
export function legacyPaths(cachePath) {
    const dir = dirname(cachePath), stem = cachePath.replace(/\.json$/, '');
    const knowledge = join(dir, 'teamwork-knowledge');
    return {
        cache: cachePath, token: stem + '.token.json', server: stem + '.server.json',
        sidebar: stem + '.sidebar.json', web: stem + '.web.json', pins: stem + '.pins.json',
        phoneKeys: stem + '.phone-keys.json', host: stem + '.host.json', sessions: stem + '.sessions.json',
        localAccess: stem + '.local-access.json', workspaces: stem + '.workspaces.json',
        knowledgeState: stem + '.knowledge.json', knowledge, recovery: knowledge + '.recovery',
        packages: join(dir, 'teamwork-packages'), skills: join(dir, 'teamwork-skills'),
        skillService: cachePath + '.skill', exports: join(dir, 'teamwork-exports'), socket: stem + '.sock',
    };
}
export function dataPaths(cachePath) {
    if (!isStandardCache(cachePath))
        return legacyPaths(cachePath);
    const at = (name) => join(dirname(cachePath), name);
    return {
        cache: at('cache/config.json'), token: at('auth/token.json'), server: at('config/server.json'),
        sidebar: at('config/sidebar.json'), web: at('config/web.json'), pins: at('auth/pins.json'),
        phoneKeys: at('auth/phone-keys.json'), host: at('state/host.json'), sessions: at('state/sessions.json'),
        localAccess: at('state/local-access.json'), workspaces: at('state/workspaces.json'),
        knowledgeState: at('cache/knowledge.json'), knowledge: at('knowledge'), recovery: at('knowledge-recovery'),
        packages: at('packages'), skills: at('skills'), skillService: at('skill-service'), exports: at('exports'),
        socket: at('cache.sock'),
    };
}
export function recoveryDirectory(root) {
    const paths = dataPaths(join(dirname(root), 'cache.json'));
    return paths.knowledge === root ? paths.recovery : root + '.recovery';
}
/** Preserve existing workspace locations and token-file scope after moving a dev home.
 * The migration marker selects a fixed layout; its contents never supply a path. */
export function identityCachePath(cachePath) {
    if (!isStandardCache(cachePath))
        return cachePath;
    const marker = join(dirname(cachePath), '.migrated-dev-v1');
    const stat = lstatSync(marker, { throwIfNoEntry: false });
    if (!stat)
        return cachePath;
    if (!stat.isFile() || stat.size !== 4 || readFileSync(marker, 'utf8') !== 'dev\n') {
        throw new Error('Invalid Teamwork migration marker');
    }
    return join(dirname(dirname(cachePath)), 'teamwork-cache.json');
}
//# sourceMappingURL=paths.js.map