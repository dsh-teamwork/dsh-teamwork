import { z } from 'zod';
const id = z.string().min(1).max(256), bytes = z.number().int().nonnegative(), dimension = z.number().int().positive();
const file = z.object({ kind: z.literal('file'), attachmentId: id, name: z.string().min(1).max(255), bytes });
const image = z.object({ kind: z.literal('image'), attachmentId: id, name: z.string().max(255), bytes,
    mediaType: z.enum(['image/png', 'image/jpeg', 'image/webp', 'image/gif']), width: dimension, height: dimension,
    originalDimensions: z.object({ width: dimension, height: dimension }).optional() });
// The phone can omit display metadata. Identity is kind + immutable object id, never the supplied name.
export const wireAttachment = z.discriminatedUnion('kind', [
    file.partial({ name: true }).strict(),
    image.partial({ name: true, width: true, height: true, originalDimensions: true }).strict(),
]);
const hostAttachment = z.discriminatedUnion('kind', [file, image]);
/** A read lease covers one immutable cut, including on-disk sessions without a running agent. */
export async function resolveSessionAttachment(history, sessionId, claimed) {
    if (!history)
        return;
    const cut = await history.observeSession(sessionId, { projectionMode: 'none' });
    try {
        if (cut.header.id !== sessionId)
            return;
        let match;
        for (const event of cut.events) {
            if (event.type !== 'user/message')
                continue;
            const message = event.data;
            if (message?.source?.kind !== 'user' || !Array.isArray(message.content))
                continue;
            for (const block of message.content) {
                const ref = block?.attachment;
                if (block?.type !== claimed.kind || ref?.attachmentId !== claimed.attachmentId)
                    continue;
                // Return only known fields from the persisted reference; client sizes and image metadata are not authority.
                const saved = hostAttachment.safeParse({ ...ref, kind: block.type, name: ref.name ?? '' });
                if (!saved.success)
                    return;
                // Two stored file references can use one digest under different filenames. Never let a caller choose one.
                if (match && JSON.stringify(match) !== JSON.stringify(saved.data))
                    return;
                match = saved.data;
            }
        }
        if (!match || claimed.bytes !== match.bytes)
            return;
        if (match.kind === 'image' && claimed.kind === 'image' && claimed.mediaType !== match.mediaType)
            return;
        return match;
    }
    finally {
        cut[Symbol.dispose]();
    }
}
//# sourceMappingURL=session-attachment.js.map