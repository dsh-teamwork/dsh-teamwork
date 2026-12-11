import { readFile } from 'node:fs/promises';
import { unwatchFile, watchFile } from 'node:fs';

/**
 * Follows a token file written by the host's supervisor, as on a cloud computer: reads it now, and again whenever
 * it changes, including when it is replaced. `onToken` hears the trimmed contents only when they change; a missing
 * or empty file is no token. Polling (`watchFile`) is used because a supervisor replaces the file atomically,
 * which a directory watch can miss.
 */
export function watchTokenFile(path: string, onToken: (token: string | undefined) => Promise<void>, onError: (error: Error) => void, intervalMs = 1000) {
  let last: string | undefined | null = null;
  let reads = Promise.resolve();
  let stopped = false;
  const read = () => {
    let delivered: Promise<void> | undefined;
    const reading = reads.then(async () => {
      let token: string | undefined;
      try { token = (await readFile(path, 'utf8')).trim() || undefined; }
      catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') onError(error as Error); token = undefined; }
      if (stopped || token === last) return;
      last = token;
      // Observe the next replacement even while the previous credential is being verified online.
      delivered = onToken(token).catch(error => onError(error as Error));
    }).catch(error => onError(error as Error));
    reads = reading;
    return reading.then(() => delivered);
  };
  const listener = () => void read();
  watchFile(path, { interval: intervalMs, persistent: false }, listener);
  return { ready: read(), stop: () => { stopped = true; unwatchFile(path, listener); } };
}
