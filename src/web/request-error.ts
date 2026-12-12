import { HostUnreachable } from './api.js';
import type { Translate } from './messages.js';

/** The host localizes its own errors; transport failures are localized by the panel. */
export function describe(t: Translate, error: unknown) {
  if (error instanceof HostUnreachable) {
    return error.reason === 'offline' ? t('error.offline') : error.reason === 'not-loaded' ? t('error.notLoaded') : t('error.status', { status: error.status ?? '' });
  }
  return error instanceof Error ? error.message : String(error ?? '');
}
