import { readCall, type CallInPieces } from './openaiCompatible'
import { postJson } from './post'
import { readSseData } from './sse'
import { RanOut } from './thinking'
import type { ChatMessage, ChatProvider, ProviderConfig } from './types'

/** The most a reply may be: this service has to be told, and only what's written is paid for. */
const MOST_TOKENS = 8192

/** Messages as this API wants them: calls and their results are blocks, and the results are the writer's side of the talk. */
function toWire(messages: ChatMessage[]) {
  const out: { role: 'user' | 'assistant'; content: string | Record<string, unknown>[] }[] = []
  for (const { role, content, calls, callId } of messages) {
    if (role === 'system') continue
    if (role === 'tool') {
      const block = { type: 'tool_result', tool_use_id: callId, content }
      const last = out.at(-1)
      // All the results of one reply go in one message.
      if (last?.role === 'user' && Array.isArray(last.content)) last.content.push(block)
      else out.push({ role: 'user', content: [block] })
    } else if (calls?.length) {
      out.push({ role: 'assistant', content: [...(content.trim() ? [{ type: 'text', text: content }] : []), ...calls.map((c) => ({ type: 'tool_use', id: c.id, name: c.name, input: c.args }))] })
    } else {
      out.push({ role, content })
    }
  }
  return out
}

/** Native Anthropic Messages API (streaming). */
export function createAnthropicProvider(config: ProviderConfig): ChatProvider {
  const base = (config.baseUrl || 'https://api.anthropic.com').replace(/\/+$/, '')

  return {
    async *streamChat({ messages, temperature = 0.7, maxTokens = MOST_TOKENS, signal, tools, onToolCall, onCalling, onThinking, onEnd }) {
      const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n')
      const res = await postJson(
        `${base}/v1/messages`,
        {
          signal,
          headers: {
            'x-api-key': config.apiKey ?? '',
            'anthropic-version': '2023-06-01',
            // Required when calling directly from a browser context (dev mode).
            'anthropic-dangerous-direct-browser-access': 'true',
          },
        },
        {
          model: config.model,
          system: system || undefined,
          messages: toWire(messages),
          temperature,
          max_tokens: maxTokens,
          stream: true,
          tools: tools?.length ? tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.parameters })) : undefined,
        },
        { temperature: /temperature/i },
      )
      // A tool_use block starts with its name; its input streams as partial JSON; it's done at block stop.
      const calls = new Map<number, CallInPieces>()
      let said = false
      let called = false
      let cut = false
      for await (const data of readSseData(res.body)) {
        if (!data) continue
        const event = JSON.parse(data) as {
          type: string
          index?: number
          error?: { message?: string }
          content_block?: { type: string; id?: string; name?: string }
          delta?: { type?: string; text?: string; partial_json?: string; stop_reason?: string | null }
        }
        const index = event.index ?? 0
        if (event.type === 'error') throw new Error(event.error?.message ?? 'The model stopped with an error.')
        if (event.type === 'content_block_start' && event.content_block?.type === 'tool_use') {
          calls.set(index, { id: event.content_block.id ?? `call_${index}`, name: event.content_block.name ?? '', args: '' })
          onCalling?.(event.content_block.name ?? '')
        }
        if (event.type === 'content_block_delta' && event.delta?.type === 'thinking_delta') onThinking?.()
        if (event.type === 'content_block_delta' && event.delta?.type === 'text_delta' && event.delta.text) {
          said = true
          yield event.delta.text
        }
        if (event.type === 'content_block_delta' && event.delta?.type === 'input_json_delta') {
          const call = calls.get(index)
          if (call) call.args += event.delta.partial_json ?? ''
        }
        if (event.type === 'content_block_stop') {
          const call = calls.get(index)
          if (call) {
            called = true
            onToolCall?.(readCall(call))
          }
          calls.delete(index)
        }
        if (event.type === 'message_delta' && event.delta?.stop_reason === 'max_tokens') cut = true
        if (event.type === 'message_stop') break
      }
      if (cut && !said && !called) throw new RanOut()
      onEnd?.({ cut })
    },
  }
}
