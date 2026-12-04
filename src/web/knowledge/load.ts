/**
 * Loads the knowledge editor's chunk (./chunk.tsx) the first time the panel shows a document, through DSH's own module
 * loader: `require.async('./client.{name}.js')` fetches a file beside `client.js` in this package and runs it once.
 */
import { useEffect, useState } from 'react';
import type { Mermaid } from '@dsh-teamwork/knowledge-ui';
import type * as Chunk from './chunk.js';

/** The `require` DSH hands this module's factory (scripts/build-web.mjs), which loads a package-local chunk. */
declare const require: { async?(spec: string): Promise<unknown> };

let loading: Promise<typeof Chunk> | undefined;
let server = '';

/** The Teamwork server the panel signs in to, which serves Teamwork's page covers beside its console. */
export function setKnowledgeServer(endpoint: string) {
  server = endpoint.replace(/\/+$/, '');
}

export function loadKnowledge(): Promise<typeof Chunk> {
  loading ??= (async () => {
    if (typeof require === 'undefined' || typeof require.async !== 'function') throw new Error('This DSH cannot load the knowledge editor.');
    const chunk = await require.async('./client.knowledge.js') as typeof Chunk;
    chunk.setup({
      loadMermaid: async () => (await require.async!('./client.mermaid.js') as { default: Mermaid }).default,
      coverUrl: id => `${server}/knowledge-covers/${encodeURIComponent(id)}.svg`,
    });
    return chunk;
  })();
  // A failed load is tried again the next time.
  loading.catch(() => { loading = undefined; });
  return loading;
}

/** The chunk once it is loaded; `null` when it cannot be. */
export function useKnowledge(): typeof Chunk | null | undefined {
  const [chunk, setChunk] = useState<typeof Chunk | null>();
  useEffect(() => {
    let live = true;
    loadKnowledge().then(got => { if (live) setChunk(got); }, () => { if (live) setChunk(null); });
    return () => { live = false; };
  }, []);
  return chunk;
}
