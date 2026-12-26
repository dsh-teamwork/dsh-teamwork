function valid(value) {
    if (!value)
        throw new Error('Turn history unavailable');
}
function object(value) {
    return !!value && typeof value === 'object';
}
function integer(value, max = Number.MAX_SAFE_INTEGER) {
    return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= max;
}
/** Only text shown in Chat, never system prompts, reasoning, tool arguments or file bodies. */
function preview(event) {
    const { type, data } = event;
    const user = type === 'user/message' && object(data.source) && data.source.kind === 'user';
    const content = user ? data.content : type === 'assistant/message' && object(data.message) ? data.message.content : null;
    if (!Array.isArray(content))
        return '';
    const limit = user ? 120 : 200;
    let text = '';
    for (const block of content) {
        if (!object(block) || block.type !== 'text' || typeof block.text !== 'string')
            continue;
        text += (text ? ' ' : '') + block.text.slice(0, limit);
        if (text.length >= limit)
            break;
    }
    return text.slice(0, limit).trim();
}
function remember(index, seq, text) {
    if (index.previews.size >= 512)
        index.previews.delete(index.previews.keys().next().value);
    // Detach cached substrings from potentially large backing strings.
    index.previews.set(seq, Buffer.from(text).toString());
}
function fold(index, event, recent) {
    const { type, seq, data } = event;
    const current = index.turns.at(-1);
    if (type === 'user/message' && object(data.source) && data.source.kind === 'user') {
        if (current && current.endSeq === undefined) {
            // An opening input may follow turn/start. Later steering never replaces it.
            if (current.promptSeq !== current.startSeq || current.replySeq !== undefined)
                return;
            current.promptSeq = seq;
        }
        else
            index.pending = seq;
        if (recent)
            remember(index, seq, preview(event));
    }
    else if (type === 'turn/start') {
        valid(integer(data.turn) && data.turn > (current?.turn ?? 0));
        index.turns.push({ turn: data.turn, startSeq: seq, promptSeq: index.pending ?? seq,
            ...(integer(event.time) ? { timestamp: event.time } : {}) });
        index.pending = undefined;
    }
    else if (current && current.turn === data.turn) {
        if (type === 'turn/end')
            current.endSeq = seq;
        if (type === 'assistant/message') {
            // Old replies need only a pointer. Avoid copying text that would be evicted before the first read.
            const text = preview(event);
            if (text) {
                current.replySeq = seq;
                if (recent)
                    remember(index, seq, text);
            }
        }
    }
}
async function readPreview(index, cut, seq, signal) {
    const cached = index.previews.get(seq);
    if (cached !== undefined)
        return cached;
    signal?.throwIfAborted();
    const [event] = await cut.data.readEvents(seq, seq + 1);
    valid(event?.seq === seq);
    const text = preview(event);
    remember(index, seq, text);
    return text;
}
/** Use only native wire pages. If a clipped page misses the anchor, narrow its right side. */
async function window(readPage, sessionId, anchorSeq, before, after, signal) {
    valid(sessionId && integer(anchorSeq, Number.MAX_SAFE_INTEGER - 52) && integer(before, 50) && integer(after, 50));
    let following = after + 1;
    for (;;) {
        signal?.throwIfAborted();
        const page = await readPage(anchorSeq + following + 1, Math.min(50, before + following + 1));
        signal?.throwIfAborted();
        valid(object(page) && Array.isArray(page.records) && typeof page.hasMore === 'boolean');
        const records = page.records;
        const anchor = records.findIndex(row => row?.event?.seq === anchorSeq);
        if (anchor === -1 && following > 0 && records[0]?.event?.seq > anchorSeq) {
            following = Math.floor(following / 2);
            continue;
        }
        valid(anchor >= 0);
        let left = anchor, right = anchor;
        const size = (i) => {
            const row = records[i];
            valid(row?.type === 'event' && row.event?.seq === anchorSeq + i - anchor && typeof row.event.type === 'string');
            return Buffer.byteLength(JSON.stringify(row)) + 1;
        };
        let budget = 512 * 1024 - size(anchor);
        // A single oversized event goes through the bridge's normal string shortening. Never drop the anchor.
        for (let i = 1; i <= Math.max(before, after); i++) {
            if (i <= after && right + 1 < records.length && right === anchor + i - 1) {
                const bytes = size(right + 1);
                if (bytes <= budget) {
                    budget -= bytes;
                    right++;
                }
            }
            if (i <= before && left > 0 && left === anchor - i + 1) {
                const bytes = size(left - 1);
                if (bytes <= budget) {
                    budget -= bytes;
                    left--;
                }
            }
        }
        return { anchorSeq, firstSeq: records[left].event.seq, lastSeq: records[right].event.seq,
            hasEarlier: left > 0 || page.hasMore, hasLater: right + 1 < records.length || following < after + 1,
            records: records.slice(left, right + 1) };
    }
}
export function createTurnHistory() {
    const cache = new Map();
    const pending = new Map();
    async function index(query, sessionId, startTurn, limit, signal) {
        valid(sessionId && integer(startTurn) && integer(limit, 50) && limit > 0 && object(query) && typeof query.observeSession === 'function');
        // Serialize folds per session. Every caller rechecks its own observation and abort signal.
        signal?.throwIfAborted();
        const previous = pending.get(sessionId);
        let done;
        const gate = new Promise(resolve => { done = resolve; });
        pending.set(sessionId, gate);
        try {
            if (previous)
                await previous;
            signal?.throwIfAborted();
            const cut = await query.observeSession(sessionId, { projectionMode: 'none', signal });
            try {
                valid(cut.header?.id === sessionId && typeof cut.data?.readEvents === 'function' && integer(cut.cursor + 1));
                let directory = cache.get(sessionId);
                cache.delete(sessionId);
                if (!directory || directory.header.deref() !== cut.header || directory.cursor > cut.cursor) {
                    directory = { header: new WeakRef(cut.header), cursor: -1, turns: [], previews: new Map() };
                }
                // A time slice covers both the scan and preview cache misses, including incremental reads.
                let deadline = performance.now() + 3;
                const yieldToHost = async () => {
                    await new Promise(resolve => setImmediate(resolve));
                    signal?.throwIfAborted();
                    deadline = performance.now() + 3;
                };
                for (let from = directory.cursor + 1; from <= cut.cursor; from += 256) {
                    signal?.throwIfAborted();
                    const end = Math.min(cut.cursor + 1, from + 256);
                    const events = await cut.data.readEvents(from, end);
                    valid(events.length === end - from);
                    for (const event of events) {
                        valid(event.seq === directory.cursor + 1);
                        fold(directory, event, event.seq > cut.cursor - 512);
                        directory.cursor = event.seq;
                        if ((event.seq & 63) === 63 && performance.now() >= deadline)
                            await yieldToHost();
                    }
                }
                const totalTurns = directory.turns.length;
                const first = startTurn === 0 ? Math.max(0, totalTurns - limit) : startTurn - 1;
                const items = [];
                for (const { replySeq, ...turn } of directory.turns.slice(first, first + limit)) {
                    if (performance.now() >= deadline)
                        await yieldToHost();
                    const prompt = turn.promptSeq === turn.startSeq ? '' : await readPreview(directory, cut, turn.promptSeq, signal);
                    const response = replySeq === undefined ? '' : await readPreview(directory, cut, replySeq, signal);
                    items.push({ ...turn, prompt, response });
                }
                signal?.throwIfAborted();
                let retained = totalTurns;
                for (const existing of cache.values())
                    retained += existing.turns.length;
                while (cache.size && (cache.size >= 8 || retained > 100_000)) {
                    const key = cache.keys().next().value;
                    retained -= cache.get(key).turns.length;
                    cache.delete(key);
                }
                if (totalTurns <= 100_000)
                    cache.set(sessionId, directory);
                return { totalTurns, latestSeq: cut.cursor, items };
            }
            finally {
                cut[Symbol.dispose]?.();
            }
        }
        finally {
            done();
            if (pending.get(sessionId) === gate)
                pending.delete(sessionId);
        }
    }
    return { index, window };
}
//# sourceMappingURL=turn-history.js.map