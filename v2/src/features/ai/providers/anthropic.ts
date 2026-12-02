import { appFetch } from '@/lib/platform/http'
import { readSseData } from './sse'
import { emitCall } from './openaiCompatible'
import type { ChatProvider, ProviderConfig } from './types'

/** Native Anthropic Messages API (streaming). */
export function createAnthropicProvider(config: ProviderConfig): ChatProvider {
  const base = (config.baseUrl || 'https://api.anthropic.com').replace(/\/+$/, '')

  return {
    async *streamChat({ messages, temperature = 0.7, maxTokens = 1024, signal, tools, onToolCall }) {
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
          ...(tools?.length ? { tools: tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.parameters })) } : {}),
        }),
      })
      if (!res.ok || !res.body) {
        throw new Error(`${res.status} ${res.statusText}: ${await res.text().catch(() => '')}`)
      }
      // A tool_use block starts with its name; its input streams as partial JSON; it's done at block stop.
      const calls = new Map<number, { name: string; args: string }>()
      for await (const data of readSseData(res.body)) {
        if (!data) continue
        const event = JSON.parse(data) as {
          type: string
          index?: number
          content_block?: { type: string; name?: string }
          delta?: { type: string; text?: string; partial_json?: string }
        }
        const index = event.index ?? 0
        if (event.type === 'content_block_start' && event.content_block?.type === 'tool_use') {
          calls.set(index, { name: event.content_block.name ?? '', args: '' })
        }
        if (event.type === 'content_block_delta' && event.delta?.type === 'text_delta' && event.delta.text) {
          yield event.delta.text
        }
        if (event.type === 'content_block_delta' && event.delta?.type === 'input_json_delta') {
          const call = calls.get(index)
          if (call) call.args += event.delta.partial_json ?? ''
        }
        if (event.type === 'content_block_stop') {
          const call = calls.get(index)
          if (call && onToolCall) emitCall(call, onToolCall)
          calls.delete(index)
        }
        if (event.type === 'message_stop') return
      }
    },
  }
}
