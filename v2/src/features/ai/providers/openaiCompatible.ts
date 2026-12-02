import { appFetch } from '@/lib/platform/http'
import { readSseData } from './sse'
import type { ChatProvider, ProviderConfig, ToolCall } from './types'

/** Hand on a finished tool call, if its arguments read as an object. */
export function emitCall(call: { name: string; args: string }, onToolCall: (call: ToolCall) => void) {
  if (!call.name) return
  try {
    const args: unknown = call.args.trim() ? JSON.parse(call.args) : {}
    if (args && typeof args === 'object' && !Array.isArray(args)) onToolCall({ name: call.name, args: args as Record<string, unknown> })
  } catch {
    // Unreadable arguments: skipped, like a malformed action in a text block.
  }
}

/**
 * Covers LM Studio, Ollama, KoboldCpp, llama.cpp server, Groq, OpenRouter,
 * OpenAI and anything else that speaks /chat/completions.
 */
export function createOpenAICompatibleProvider(config: ProviderConfig): ChatProvider {
  const base = config.baseUrl.replace(/\/+$/, '')
  const url = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`

  return {
    async *streamChat({ messages, temperature = 0.7, maxTokens = 1024, signal, tools, onToolCall }) {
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
          ...(tools?.length ? { tools: tools.map((t) => ({ type: 'function', function: t })) } : {}),
        }),
      })
      if (!res.ok || !res.body) {
        throw new Error(`${res.status} ${res.statusText}: ${await res.text().catch(() => '')}`)
      }
      // Tool calls stream in pieces by index: the name first, then the arguments' JSON a bit at a time.
      const calls: { name: string; args: string }[] = []
      try {
        for await (const data of readSseData(res.body)) {
          if (data === '[DONE]') return
          const chunk = JSON.parse(data) as {
            choices?: { delta?: { content?: string | null; tool_calls?: { index?: number; function?: { name?: string; arguments?: string } }[] } }[]
          }
          const delta = chunk.choices?.[0]?.delta
          for (const piece of delta?.tool_calls ?? []) {
            const call = (calls[piece.index ?? 0] ??= { name: '', args: '' })
            if (piece.function?.name) call.name += piece.function.name
            if (piece.function?.arguments) call.args += piece.function.arguments
          }
          if (delta?.content) yield delta.content
        }
      } finally {
        if (onToolCall && !signal?.aborted) for (const call of calls) emitCall(call, onToolCall)
      }
    },
  }
}
