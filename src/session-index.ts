import { SessionLogOffset } from '@deepseek-ai/dsh-session';

type Event = { type: string; data?: unknown };
export interface SessionLog {
  readonly seq: number;
  readEvents?(from: SessionLogOffset, end: SessionLogOffset): Promise<readonly Event[]>;
  snapshotEvents?(from: SessionLogOffset, end: SessionLogOffset): readonly Event[];
}

/** A live session owns its index. Read only the appended range, sharing concurrent reads. */
export function indexSessions<T>(init: () => T, apply: (state: T, event: Event) => void) {
  const sessions = new WeakMap<SessionLog, { state: T; offset: number; reading?: Promise<void> }>();
  return async (session: SessionLog) => {
    let entry = sessions.get(session);
    if (!entry) {
      entry = { state: init(), offset: 0 };
      sessions.set(session, entry);
    }
    const target = session.seq;
    const cursor = entry;
    while (cursor.offset < target) {
      cursor.reading ??= (async () => {
        const end = Math.min(target, cursor.offset + 1024);
        const from = SessionLogOffset(cursor.offset), to = SessionLogOffset(end);
        // DSH 0.2.2 exposes only the synchronous range reader.
        const events = session.readEvents ? await session.readEvents(from, to) : session.snapshotEvents?.(from, to);
        if (!events || events.length !== end - cursor.offset) throw new Error('Incomplete session history');
        for (const event of events) {
          apply(cursor.state, event);
          cursor.offset++;
        }
      })().finally(() => { cursor.reading = undefined; });
      await cursor.reading;
    }
    return cursor.state;
  };
}

export function userRequestId(source: unknown) {
  if (source && typeof source === 'object' && 'kind' in source && source.kind === 'user' &&
      'rpcId' in source && typeof source.rpcId === 'string') return source.rpcId;
}

export const sessionIndex = indexSessions(() => ({
  requests: new Set<string>(), artifacts: new Set<string>(), unnamed: 0, proposals: 0,
}), (state, event) => {
  if (event.type === 'user/message') {
    const id = userRequestId((event.data as { source?: unknown })?.source);
    if (id) state.requests.add(id);
  }
  if (event.type !== 'tool/result') return;
  const meta = (event.data as { meta?: { teamworkArtifact?: { artifactId?: unknown }; teamworkKnowledgeProposal?: unknown } })?.meta;
  const artifact = meta?.teamworkArtifact;
  if (artifact) {
    if (typeof artifact.artifactId === 'string') state.artifacts.add(artifact.artifactId);
    else state.unnamed++;
  }
  if (meta?.teamworkKnowledgeProposal) state.proposals++;
});

export async function sessionProduced(session: SessionLog) {
  const state = await sessionIndex(session);
  return { artifacts: state.artifacts.size + state.unnamed, proposals: state.proposals };
}
