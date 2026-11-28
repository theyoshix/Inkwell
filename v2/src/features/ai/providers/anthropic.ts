import { appFetch } from '@/lib/platform/http'
import { readSseData } from './sse'
import type { ChatProvider, ProviderConfig } from './types'

/** Native Anthropic Messages API (streaming). */
export function createAnthropicProvider(config: ProviderConfig): ChatProvider {
  const base = (config.baseUrl || 'https://api.anthropic.com').replace(/\/+$/, '')

  return {
    async *streamChat({ messages, temperature = 0.7, maxTokens = 1024, signal }) {
      const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n')
      const turns = messages.filter((m) => m.role !== 'system')

      const res = await appFetch(`${base}/v1/messages`, {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': config.apiKey ?? '',
          'anthropic-version': '2023-06-01',
          // Required when calling directly from a browser context (dev mode).
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: config.model,
          system: system || undefined,
          messages: turns,
          temperature,
          max_tokens: maxTokens,
          stream: true,
        }),
      })
      if (!res.ok || !res.body) {
        throw new Error(`${res.status} ${res.statusText}: ${await res.text().catch(() => '')}`)
      }
      for await (const data of readSseData(res.body)) {
        if (!data) continue
        const event = JSON.parse(data) as { type: string; delta?: { type: string; text?: string } }
        if (event.type === 'content_block_delta' && event.delta?.type === 'text_delta' && event.delta.text) {
          yield event.delta.text
        }
        if (event.type === 'message_stop') return
      }
    },
  }
}
