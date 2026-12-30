/**
 * Context awareness: how much a model can take in at once (its context
 * window), and fitting each chat request into it. On a small local model the
 * story notes get a smaller share and the oldest messages are left out first,
 * rather than the server cutting the request off wherever it likes.
 */
import type { ChatMessage, ProviderConfig } from '@/features/ai/providers'
import { isLocalServer } from '@/features/ai/providers'
import { appFetch } from '@/lib/platform/http'
import { estimateTokens } from '@/lib/text/words'

/** Where a window size came from. */
export type WindowSource = 'set' | 'detected' | 'guess'

/** A model's context window, in tokens, and how it's known. */
export interface ContextWindow {
  tokens: number
  source: WindowSource
  /** Said with it in settings ("from LM Studio", "Ollama's default"). */
  note?: string
}

/** What local servers give a model unless told otherwise (LM Studio's and Ollama's default). */
export const LOCAL_DEFAULT_WINDOW = 4096

/** Sizes offered in settings. */
export const WINDOW_SIZES = [2048, 4096, 8192, 16384, 32768, 65536, 131072, 200000] as const

/**
 * The window when nothing better is known: the writer's setting, else a
 * cautious guess (Anthropic's 200k, a local server's 4k, 32k for other cloud services).
 */
export function guessWindow(config: Pick<ProviderConfig, 'kind' | 'baseUrl' | 'contextWindow'>): ContextWindow {
  if (config.contextWindow) return { tokens: config.contextWindow, source: 'set' }
  if (config.kind === 'anthropic') return { tokens: 200000, source: 'guess', note: "Anthropic's models" }
  if (isLocalServer(config.baseUrl)) return { tokens: LOCAL_DEFAULT_WINDOW, source: 'guess', note: "local servers' usual default" }
  return { tokens: 32768, source: 'guess', note: 'a cautious guess for cloud services' }
}

/** A tidy size for people: "4k", "128k", "200k". */
export function formatTokens(n: number): string {
  if (n < 1000) return String(n)
  const k = n / 1024
  // Powers of two read as 4k, 128k; round numbers as themselves.
  return Number.isInteger(k) ? `${k}k` : `${Math.round(n / 100) / 10}k`
}

/** Tokens kept free for the reply: a quarter of the window, between 512 and 4096. */
export function replyReserve(window: number): number {
  return Math.min(4096, Math.max(512, Math.round(window / 4)))
}

/** Tokens the story notes may use in the prompt (`buildContext`'s budget): 15% of the window, between 600 and 4000. */
export function notesBudget(window: number): number {
  return Math.min(4000, Math.max(600, Math.round(window * 0.15)))
}

/** Characters of a whole chapter a request may carry: half the window, at about four a token. */
export function chapterBudget(window: number): number {
  return Math.max(4000, window * 2)
}

/** A request fitted to a window. */
export interface FittedRequest {
  /** The conversation to send (oldest messages left out if needed). */
  messages: ChatMessage[]
  /** Messages left out to fit. */
  dropped: number
  /** Estimated tokens of everything sent (system prompt, conversation, `extra`). */
  tokens: number
  /** Tokens the request may use: the window less the reply's share. */
  limit: number
  /** Still over the limit with only the newest message left. */
  over: boolean
}

/**
 * Leave out the oldest messages until the request fits the window, keeping
 * the conversation opening with the writer (as chat templates want) and
 * always keeping the newest message.
 * @param extra - Tokens sent besides the messages (tools offered, for one).
 */
export function fitConversation(system: string, conversation: ChatMessage[], window: number, extra = 0): FittedRequest {
  const limit = window - replyReserve(window)
  const cost = (m: ChatMessage) => estimateTokens(m.content) + 4
  const fixed = estimateTokens(system) + extra
  let messages = conversation
  let dropped = 0
  let tokens = fixed + messages.reduce((n, m) => n + cost(m), 0)
  while (tokens > limit && messages.length > 1) {
    // Drop from the front, then anything that would leave it opening with a reply.
    let cut = 1
    while (cut < messages.length - 1 && messages[cut].role !== 'user') cut++
    tokens -= messages.slice(0, cut).reduce((n, m) => n + cost(m), 0)
    dropped += cut
    messages = messages.slice(cut)
  }
  return { messages, dropped, tokens, limit, over: tokens > limit }
}

/**
 * Ask a local server how large a window the model has. LM Studio says what
 * the loaded model was given (`/api/v0/models/<id>`, or the list of models
 * when it doesn't know the name); Ollama's `/api/show`
 * gives a `num_ctx` if the model sets one, else its default applies. Null
 * for cloud services, or if neither answers.
 */
export async function detectWindow(config: Pick<ProviderConfig, 'baseUrl' | 'model'>, fetchFn: typeof appFetch = appFetch): Promise<ContextWindow | null> {
  if (!isLocalServer(config.baseUrl) || !config.model.trim()) return null
  let origin: string
  try {
    origin = new URL(config.baseUrl).origin
  } catch {
    return null
  }
  const get = async (url: string, init?: RequestInit) => {
    const abort = new AbortController()
    const timer = setTimeout(() => abort.abort(), 1500)
    try {
      const res = await fetchFn(url, { ...init, signal: abort.signal })
      return res.ok ? ((await res.json()) as Record<string, unknown>) : null
    } catch {
      return null
    } finally {
      clearTimeout(timer)
    }
  }

  let lm = await get(`${origin}/api/v0/models/${encodeURIComponent(config.model)}`)
  if (!lm?.state && !lm?.max_context_length) {
    // A name it doesn't know ("local-model", as the preset has it) is answered by the model that's loaded.
    const { data } = (await get(`${origin}/api/v0/models`)) ?? {}
    const loaded = (Array.isArray(data) ? (data as Record<string, unknown>[]) : []).filter((m) => m.state === 'loaded' && m.type !== 'embeddings' && Number(m.loaded_context_length) > 0)
    // With several loaded there's no telling which: the smallest is safe with any.
    lm = loaded.sort((a, b) => Number(a.loaded_context_length) - Number(b.loaded_context_length))[0] ?? null
  }
  // Not loaded yet: it may be given far less than the most it can take.
  if (lm?.state === 'not-loaded') return { tokens: Math.min(Number(lm.max_context_length) || LOCAL_DEFAULT_WINDOW, LOCAL_DEFAULT_WINDOW), source: 'detected', note: 'until LM Studio has loaded the model' }
  const lmTokens = Number(lm?.loaded_context_length ?? lm?.max_context_length)
  if (lmTokens > 0) return { tokens: lmTokens, source: 'detected', note: lm?.loaded_context_length ? 'from LM Studio, as loaded' : "from LM Studio, the model's most" }

  const ollama = await get(`${origin}/api/show`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: config.model }) })
  if (ollama) {
    const set = /(?:^|\n)\s*num_ctx\s+(\d+)/.exec(String(ollama.parameters ?? ''))
    const info = (ollama.model_info ?? {}) as Record<string, unknown>
    const most = Number(Object.entries(info).find(([k]) => k.endsWith('.context_length'))?.[1])
    if (set) return { tokens: Number(set[1]), source: 'detected', note: "from Ollama, the model's setting" }
    return { tokens: most > 0 ? Math.min(most, LOCAL_DEFAULT_WINDOW) : LOCAL_DEFAULT_WINDOW, source: 'detected', note: "Ollama's default for this model" }
  }
  return null
}
