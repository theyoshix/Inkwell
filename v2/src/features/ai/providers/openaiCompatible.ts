import { appFetch } from '@/lib/platform/http'
import { readSseData } from './sse'
import type { ChatProvider, ProviderConfig } from './types'

/**
 * Covers LM Studio, Ollama, KoboldCpp, llama.cpp server, Groq, OpenRouter,
 * OpenAI and anything else that speaks /chat/completions.
 */
export function createOpenAICompatibleProvider(config: ProviderConfig): ChatProvider {
  const base = config.baseUrl.replace(/\/+$/, '')
  const url = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`

  return {
    async *streamChat({ messages, temperature = 0.7, maxTokens = 1024, signal }) {
      const res = await appFetch(url, {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}),
        },
        body: JSON.stringify({
          model: config.model,
          messages,
          temperature,
          max_tokens: maxTokens,
          stream: true,
        }),
      })
      if (!res.ok || !res.body) {
        throw new Error(`${res.status} ${res.statusText}: ${await res.text().catch(() => '')}`)
      }
      for await (const data of readSseData(res.body)) {
        if (data === '[DONE]') return
        const chunk = JSON.parse(data) as { choices?: { delta?: { content?: string } }[] }
        const text = chunk.choices?.[0]?.delta?.content
        if (text) yield text
      }
    },
  }
}
