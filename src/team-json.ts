/** Preserve large record numbers on JSON round trips. Older Node versions cannot
 * reproduce their source digits; refuse rather than silently changing the data. */
export function parseTeamJSON(text: string): unknown {
  return JSON.parse(text, (_key: string, value: unknown, context?: { source?: string }) => {
    if (typeof value !== 'number' || (Number.isFinite(value) && (!Number.isInteger(value) || Number.isSafeInteger(value)))) return value;
    const raw = (JSON as JSON & { rawJSON?: (source: string) => unknown }).rawJSON;
    if (raw && context?.source) return raw(context.source);
    throw new RangeError('This runtime cannot preserve a large JSON number. Use Node.js 22 or later.');
  });
}
