// Boot the isolated application profile through the same DSH entry as Desktop Host.
// This exercises its real connection, listener and peer, not Electron's renderer or network proxy.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve, join } from 'node:path';
const runtime = createRequire(resolve(process.env.DSH_CLI));
const { loadProfileDirectory, loadLayeredEnv } = await import(pathToFileURL(runtime.resolve('@deepseek-ai/dsh-app-boot')));
const { runProfile, INSTALL_ANCHOR } = await import(pathToFileURL(runtime.resolve('@deepseek-ai/dsh/profile-boot')));
const profile = loadProfileDirectory('dsh', join(process.env.DSH_HOME, 'profiles', 'web'), INSTALL_ANCHOR);
await runProfile({environment:loadLayeredEnv('dsh'),profile:'desktop',resolvedProfile:{profile,installAnchor:INSTALL_ANCHOR},patchFiles:[process.argv[2]],args:['--no-open','--host','127.0.0.1','--port','0', ...(process.env.DSH_TEAMWORK_TEST_TRUSTED_REMOTE === 'true' ? ['--trusted-host','remote.example'] : [])]});
