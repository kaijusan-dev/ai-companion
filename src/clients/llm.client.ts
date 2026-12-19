export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface AnthropicResponse {
  content: Array<{ type: string; text?: string }>;
  usage?: {
    input_tokens: number;
    output_tokens: number;
    cache_creation_input_tokens?: number;
    cache_read_input_tokens?: number;
  };
}

export async function askLLM(
  systemPrompt: string,
  messages: ChatMessage[],
): Promise<string> {
  const apiKey = process.env.LLM_API_KEY;
  const baseUrl = process.env.LLM_BASE_URL;
  const model = process.env.LLM_MODEL;

  if (!apiKey) {
    throw new Error('LLM_API_KEY is not set');
  }

  if (!baseUrl) {
    throw new Error('LLM_BASE_URL is not set');
  }

  if (!model) {
    throw new Error('LLM_MODEL is not set');
  }

  // чтобы кэшировался весь накопленный диалог при >=2 сообщениях
  const formattedMessages = messages.map((msg, idx) => {
    const isCacheBreakpoint = messages.length >= 2 && idx === messages.length - 2;

    if (isCacheBreakpoint) {
      return {
        role: msg.role,
        content: [
          {
            type: 'text',
            text: msg.content,
            cache_control: { type: 'ephemeral' },
          },
        ],
      };
    }

    return {
      role: msg.role,
      content: msg.content,
    };
  });

  const response = await fetch(`${baseUrl}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: model,
      max_tokens: 300,
      temperature: 0.8,
      // кешируем статичный системный промпт
      system: [
        {
          type: 'text',
          text: systemPrompt,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: formattedMessages,
    }),
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`ProxyAPI error ${response.status}: ${errorText}`);
  }

  const data = (await response.json()) as AnthropicResponse;

  // временный лог чтобы посмотреть сколько тратится токенов
  if (data.usage) {
    console.log('tokens usage:', {
      rawInput: data.usage.input_tokens,
      cacheCreated: data.usage.cache_creation_input_tokens ?? 0,
      cacheRead: data.usage.cache_read_input_tokens ?? 0,
      output: data.usage.output_tokens,
    });
  }

  const textBlock = data.content.find((block) => block.type === 'text');
  return textBlock?.text ?? '';
}