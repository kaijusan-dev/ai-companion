import { IncomingMessageSchema, OutgoingReplySchema, type OutgoingReply } from "../shared/contracts.js";

export async function processMessage(rawInput: unknown): Promise<OutgoingReply> {
  const parsedInput = IncomingMessageSchema.parse(rawInput);

  const answer = {
    text: `Ты сказал: ${parsedInput.text}`,
    emotion: 'neutral'
  };

  const reply = OutgoingReplySchema.parse(answer);
  
  return reply;
}
