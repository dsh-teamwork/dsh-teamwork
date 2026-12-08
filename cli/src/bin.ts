/**
 * The `teamwork` command: runs one command (src/main.ts) and exits 1 with its message when it fails, or with the code
 * `teamwork dsh` set. It sets the exit code rather than exiting, so output still on its way down a pipe is not cut off.
 */
import { CliError } from './account.js';
import { run } from './main.js';

run(process.argv.slice(2)).then(
  () => { process.exitCode ??= 0; },
  (error: Error) => {
    const code = (error as { code?: unknown }).code;
    if (process.argv.includes('--json')) process.stdout.write(`${JSON.stringify({ error: error.message, ...(typeof code === 'string' && code ? { code } : {}) })}\n`);
    else process.stderr.write(`${error instanceof CliError ? error.message : error.stack ?? error.message}\n`);
    process.exitCode = 1;
  },
);
