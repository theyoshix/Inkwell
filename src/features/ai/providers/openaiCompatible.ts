import { postJson } from './post'
import { isLocalServer } from './sendGate'
import { readSseData } from './sse'
import { RanOut, withoutThinking } from './thinking'
import type { ChatMessage, ChatProvider, ProviderConfig, ToolCall } from './types'

/** A tool call as it streams in: its arguments are JSON, a bit at a time. */
export interface CallInPieces {
  id: string
  name: string
  args: string
}

/** A finished tool call, its arguments read; or marked unreadable. */
export function readCall({ id, name, args }: CallInPieces): ToolCall {
  try {
    const read: unknown = args.trim() ? JSON.parse(args) : {}
    if (read && typeof read === 'object' && !Array.isArray(read)) return { id, name, args: read as Record<string, unknown> }
  } catch {
    // Told to the model as what came of the call.
  }
  return { id, name, args: {}, unreadable: true }
}

/** A message as /chat/completions wants it. */
function toWire({ role, content, calls, callId }: ChatMessage) {
  if (role === 'tool') return { role, tool_call_id: callId, content }
  if (calls?.length) return { role, content, tool_calls: calls.map((c) => ({ id: c.id, type: 'function', function: { name: c.name, arguments: JSON.stringify(c.args) } })) }
  return { role, content }
}

interface Chunk {
  error?: string | { message?: string }
  choices?: {
    finish_reason?: string | null
    delta?: {
      content?: string | null
      /** Thinking: LM Studio, DeepSeek and vLLM say `reasoning_content`; Ollama and OpenRouter `reasoning`. */
      reasoning_content?: string | null
      reasoning?: string | null
      tool_calls?: { index?: number; id?: string; function?: { name?: string; arguments?: string | Record<string, unknown> } }[]
    }
  }[]
}

/**
 * Covers LM Studio, Ollama, KoboldCpp, llama.cpp server, Groq, OpenRouter,
 * OpenAI and anything else that speaks /chat/completions.
 */
export function createOpenAICompatibleProvider(config: ProviderConfig): ChatProvider {
  const base = config.baseUrl.replace(/\/+$/, '')
  const url = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`

  const local = isLocalServer(config.baseUrl)

  const provider: ChatProvider = {
    async *streamChat({ messages, temperature = 0.7, maxTokens, think = true, signal, tools, onToolCall, onCalling, onThinking, onEnd }) {
      const res = await postJson(
        url,
        { signal, headers: config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {} },
        {
          model: config.model,
          messages: messages.map(toWire),
          temperature,
          max_tokens: maxTokens,
          // Cloud services each have their own way; models there have room to think.
          reasoning_effort: (!think || config.thinking === 'off') && local ? 'none' : undefined,
          stream: true,
          tools: tools?.length ? tools.map((t) => ({ type: 'function', function: t })) : undefined,
        },
        { reasoning_effort: /reasoning/i, temperature: /temperature/i },
      )
      const calls: CallInPieces[] = []
      // The call being written at each index.
      const open = new Map<number, CallInPieces>()
      const text = withoutThinking(onThinking)
      let said = false
      let why: string | undefined
      for await (const data of readSseData(res.body)) {
        if (data === '[DONE]') break
        let chunk: Chunk
        try {
          chunk = JSON.parse(data) as Chunk
        } catch {
          continue
        }
        // Things can still go wrong once it has started answering.
        if (chunk.error) throw new Error(typeof chunk.error === 'string' ? chunk.error : (chunk.error.message ?? 'The model stopped with an error.'))
        const choice = chunk.choices?.[0]
        if (choice?.finish_reason) why = choice.finish_reason
        const delta = choice?.delta
        if (delta?.reasoning_content || delta?.reasoning) onThinking?.()
        for (const [n, piece] of (delta?.tool_calls ?? []).entries()) {
          const index = piece.index ?? n
          let call = open.get(index)
          // Some servers give every call the same index: a new id is a new call.
          if (!call || (piece.id && call.name && piece.id !== call.id)) {
            call = { id: piece.id || `call_${calls.length + 1}`, name: '', args: '' }
            calls.push(call)
            open.set(index, call)
          }
          if (piece.function?.name) {
            call.name += piece.function.name
            onCalling?.(call.name)
          }
          const args = piece.function?.arguments
          if (args) call.args += typeof args === 'string' ? args : JSON.stringify(args)
        }
        const piece = delta?.content ? text.push(delta.content) : ''
        if (piece) {
          said = true
          yield piece
        }
      }
      const rest = text.end()
      if (rest) yield rest
      const cut = why === 'length'
      const made = calls.filter((c) => c.name).map(readCall)
      if (cut && !said && !rest && !made.length) throw new RanOut()
      for (const call of made) onToolCall?.(call)
      onEnd?.({ cut })
    },
  }
  return {
    async *streamChat(req) {
      try {
        yield* provider.streamChat(req)
      } catch (err) {
        // All its room went on thinking: have it answer without.
        if (!(err instanceof RanOut) || !local || req.think === false || config.thinking === 'off') throw err
        yield* provider.streamChat({ ...req, think: false })
      }
    },
  }
}
