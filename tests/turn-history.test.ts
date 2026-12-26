import { describe, expect, it, vi } from 'vitest';
import { createTurnHistory } from '../src/turn-history.js';

const prompt = (text: string, kind = 'user') => ({ type: 'user/message', data: { source: { kind }, content: [{ type: 'text', text }] } });
const start = (turn: number) => ({ type: 'turn/start', data: { turn } });
const reply = (turn: number, text: string) => ({ type: 'assistant/message', data: { turn, message: { content: [
  { type: 'reasoning', text: 'private reasoning' }, { type: 'text', text }, { type: 'toolCall', arguments: 'private command' },
] } } });
const end = (turn: number) => ({ type: 'turn/end', data: { turn } });

function source(events: { type: string; data: unknown; time?: number }[]) {
  const header = { id: 's' };
  const dispose = vi.fn();
  const readEvents = vi.fn(async (from: number, to: number) => events.slice(from, to).map((event, i) => ({ ...event, seq: from + i })));
  const observeSession = vi.fn(async () => ({ header, cursor: events.length - 1, data: { readEvents }, [Symbol.dispose]: dispose }));
  return { observeSession, dispose, readEvents };
}

const wire = (seq: number, text = 'visible') => ({ type: 'event', event: { seq, type: 'user/message', data: { text } } });

describe('turn directory', () => {
  it('accepts seq zero and either prompt ordering without exposing private blocks or steering', async () => {
    const history = createTurnHistory();
    const query = source([prompt('first'), { ...start(1), time: 42 }, prompt('steering'), reply(1, 'answer'), end(1),
      start(2), prompt('second'), end(2), prompt('private', 'goal'), start(3)]);
    const page = await history.index(query, 's', 1, 50);
    expect(page).toEqual({ totalTurns: 3, latestSeq: 9, items: [
      { turn: 1, promptSeq: 0, startSeq: 1, timestamp: 42, prompt: 'first', response: 'answer', endSeq: 4 },
      { turn: 2, promptSeq: 6, startSeq: 5, prompt: 'second', response: '', endSeq: 7 },
      { turn: 3, promptSeq: 9, startSeq: 9, prompt: '', response: '' },
    ] });
    expect(query.dispose).toHaveBeenCalledTimes(1);
    await expect(history.index(query, 'another', 1, 50)).rejects.toThrow();
  });

  it('folds 10,000 turns once in bounded reads and reads only the appended suffix after that', async () => {
    const history = createTurnHistory();
    const events = Array.from({ length: 10000 }, (_, i) => [prompt(`p${i + 1}`), start(i + 1), reply(i + 1, 'ok'), end(i + 1)]).flat();
    const query = source(events);
    const [page, same] = await Promise.all([history.index(query, 's', 0, 10), history.index(query, 's', 0, 10)]);
    expect(page.items[0]?.turn).toBe(9991);
    expect(same).toEqual(page);
    expect(query.readEvents).toHaveBeenCalledTimes(Math.ceil(events.length / 256));
    expect(query.readEvents.mock.calls.every(([from, to]) => to - from <= 256)).toBe(true);
    query.readEvents.mockClear();
    events.push(prompt('new'), start(10001));
    expect((await history.index(query, 's', 0, 1)).items[0]).toMatchObject({ turn: 10001, prompt: 'new' });
    expect(query.readEvents.mock.calls).toEqual([[40000, 40002]]);
    query.readEvents.mockClear();
    expect((await history.index(query, 's', 1, 1)).items[0]).toMatchObject({ prompt: 'p1', response: 'ok' });
    expect(query.readEvents.mock.calls).toEqual([[0, 1], [2, 3]]);
    expect(query.dispose).toHaveBeenCalledTimes(4);
  });

  it('yields to cancellation inside a slow batch and releases the observation', async () => {
    const history = createTurnHistory();
    const query = source(Array.from({ length: 256 }, (_, i) => start(i + 1)));
    const abort = new AbortController();
    const clock = vi.spyOn(performance, 'now').mockReturnValueOnce(0).mockReturnValue(5);
    try {
      setImmediate(() => abort.abort());
      await expect(history.index(query, 's', 0, 1, abort.signal)).rejects.toMatchObject({ name: 'AbortError' });
      expect(query.dispose).toHaveBeenCalledOnce();
    } finally { clock.mockRestore(); }
    expect((await history.index(query, 's', 0, 1)).totalTurns).toBe(256);
  });

  it('rejects incomplete old hosts, releases leases and never reuses previews from another header', async () => {
    const history = createTurnHistory();
    await expect(history.index({}, 's', 0, 10)).rejects.toThrow();
    const dispose = vi.fn();
    await expect(history.index({ observeSession: async () => ({ header: {}, cursor: 0, [Symbol.dispose]: dispose }) }, 's', 0, 10)).rejects.toThrow();
    expect(dispose).toHaveBeenCalledOnce();
    await history.index(source([prompt('old'), start(1)]), 's', 0, 1);
    const page = await history.index(source([prompt('new'), start(1)]), 's', 0, 1);
    expect(page.items[0]?.prompt).toBe('new');
    const controller = new AbortController();
    const query = source([prompt('old')]);
    query.readEvents.mockImplementationOnce(async () => { controller.abort(); return []; });
    await expect(history.index(query, 's', 0, 1, controller.signal)).rejects.toThrow();
    expect(query.dispose).toHaveBeenCalledOnce();
  });
});

describe('wire windows', () => {
  const history = createTurnHistory();
  it('detects both edges and retains a contiguous window after host clipping', async () => {
    const read = vi.fn(async (before: number) => ({ records: Array.from({ length: 100 }, (_, i) => wire(i)).slice(0, before).slice(-5), hasMore: before > 5 }));
    const page = await history.window(read, 's', 40, 2, 12);
    expect(page.firstSeq).toBeLessThanOrEqual(40);
    expect(page.lastSeq).toBeGreaterThanOrEqual(40);
    expect(page.hasLater && page.hasEarlier).toBe(true);
    expect(read.mock.calls.length).toBeLessThan(8);
    expect(await history.window(read, 's', 0, 1, 1)).toMatchObject({ firstSeq: 0, lastSeq: 1, hasEarlier: false, hasLater: true });
    expect(await history.window(read, 's', 99, 1, 1)).toMatchObject({ firstSeq: 98, lastSeq: 99, hasEarlier: true, hasLater: false });
  });

  it('leaves a single oversized anchor to normal bridge shortening and drops adjacent records', async () => {
    const anchor = wire(5, 'x'.repeat(1200000));
    const page = await history.window(async () => ({ records: [wire(4), anchor, wire(6)], hasMore: true }), 's', 5, 1, 1);
    expect(page).toEqual({ anchorSeq: 5, firstSeq: 5, lastSeq: 5, hasEarlier: true, hasLater: true, records: [anchor] });
  });

  it('fails closed for missing wire envelopes, gaps, invalid ranges and cancellation', async () => {
    await expect(history.window(async () => ({ records: [wire(0)] }), 's', 0, 1, 1)).rejects.toThrow();
    await expect(history.window(async () => ({ records: [{ event: wire(0).event }], hasMore: false }), 's', 0, 1, 1)).rejects.toThrow();
    await expect(history.window(async () => ({ records: [wire(0), wire(2)], hasMore: false }), 's', 0, 1, 1)).rejects.toThrow();
    const read = vi.fn();
    await expect(history.window(read, 's', 0, 51, 0)).rejects.toThrow();
    await expect(history.window(read, 's', 0, 0, 1, AbortSignal.abort())).rejects.toThrow();
    expect(read).not.toHaveBeenCalled();
  });
});
