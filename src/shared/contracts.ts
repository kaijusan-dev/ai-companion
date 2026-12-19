import { z } from 'zod';

export const IncomingMessageSchema = z.object({
    userId: z.coerce.string(),
    text: z.string().min(1),
    source: z.literal(['telegram', 'desktop'])
})

export const OutgoingReplySchema = z.object({
    text: z.string().min(1),
    emotion: z.literal(['neutral', 'happy', 'angry', 'sarcastic', 'caring'])
})

export type IncomingMessage = z.infer<typeof IncomingMessageSchema>;
export type OutgoingReply = z.infer<typeof OutgoingReplySchema>;
