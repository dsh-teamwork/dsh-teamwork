import type { PanelConnectorEntry } from '../panel.js';

export function directoryCards(entries: PanelConnectorEntry[], locale: string, query: string) {
  const needle = query.trim().normalize('NFKC').toLowerCase();
  return entries.filter(entry => {
    if (!needle) return true;
    const terms = [entry.id, entry.title, entry.description];
    for (const copy of Object.values(entry.i18n ?? {})) terms.push(copy.title ?? '', copy.description ?? '');
    return terms.join(' ').normalize('NFKC').toLowerCase().includes(needle);
  }).map(entry => {
    const copy = entry.i18n?.[locale];
    return { ...entry, title: copy?.title?.trim() || entry.title, description: copy?.description?.trim() || entry.description };
  });
}
