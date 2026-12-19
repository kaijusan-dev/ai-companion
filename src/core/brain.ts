import { askLLM, type ChatMessage } from '../clients/llm.client.js';
import { IncomingMessageSchema, OutgoingReplySchema, type OutgoingReply } from '../shared/contracts.js';
import { SYSTEM_PROMPT } from './persona.js';

const chatHistory = new Map<string, ChatMessage[]>();

export async function clearChat(id: string) {
  chatHistory.delete(id);
};

export async function processMessage(rawInput: unknown): Promise<OutgoingReply> {
  const parsedInput = IncomingMessageSchema.parse(rawInput);

  const history = chatHistory.get(parsedInput.userId) ?? [];
  history.push({ role: 'user', content: parsedInput.text });

  // пока что пусть помнит 10 сообщений, чтобы не тратить много токенов
  const recentHistory = history.slice(-10);

  const rawAnswer = await askLLM(SYSTEM_PROMPT, recentHistory);

  let parsedReply: OutgoingReply;
  try {
    const cleanedJson = rawAnswer.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    const json = JSON.parse(cleanedJson);
    const result = OutgoingReplySchema.safeParse(json);
    parsedReply = result.success
      ? result.data
      : { text: rawAnswer, emotion: 'neutral' };
  } catch {
    // если модель забыла про JSON и прислала обычный текст
    parsedReply = { text: rawAnswer, emotion: 'neutral' };
  }

  recentHistory.push({ role: 'assistant', content: parsedReply.text });
  chatHistory.set(parsedInput.userId, recentHistory);

  return parsedReply;
}
