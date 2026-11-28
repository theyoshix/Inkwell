import { create } from 'zustand'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useAvatarStore } from '@/features/lunaris/avatarStore'
import { LUNARIS, personaPrompt } from '@/features/lunaris/persona'
import { getSecret, setSecret } from '@/lib/platform/secrets'
import { docToText } from '@/lib/text/words'
import { buildContext } from './context/buildContext'
import { createProvider, PROVIDER_PRESETS, type ChatMessage, type ProviderConfig } from './providers'

/** One message in the Lunaris conversation log. */
export interface ConversationTurn {
  id: string
  role: 'user' | 'assistant'
  content: string
  error?: boolean
  /** Names of codex entries that were sent as context with this request. */
  contextUsed?: string[]
}

/** Where the current API key stands in the OS keychain. */
export type KeyStatus = 'none' | 'loading' | 'saving' | 'saved' | 'error'

interface AiState {
  /**
   * Which model/server to talk to. Saved to localStorage, minus the API key,
   * which lives in the OS keychain (one per server host).
   */
  provider: ProviderConfig
  /** Keychain state of `provider.apiKey`. */
  keyStatus: KeyStatus
  /** Conversation log, oldest first. */
  turns: ConversationTurn[]
  /** A request is streaming. New sends are ignored until it ends. */
  busy: boolean
  /** Cancels the in-flight request. */
  abort?: AbortController

  /** Merge settings into the provider config and persist them. */
  setProvider: (patch: Partial<ProviderConfig>) => void
  /**
   * Send a message with fresh story context and stream the reply into `turns`.
   * Also drives Lunaris's mood: thinking, talking, then happy or concerned, then idle.
   * `proseOnly` asks for insertable prose with no commentary.
   */
  send: (userText: string, opts?: { proseOnly?: boolean }) => Promise<void>
  /** Abort the streaming reply; keeps whatever text arrived. */
  stop: () => void
  /** Empty the conversation log. */
  clear: () => void
}

const SETTINGS_KEY = 'inkwell:ai-provider'
const HISTORY_TURNS = 6

/** Saved provider settings, or the first preset (LM Studio). */
function loadProvider(): ProviderConfig {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (raw) return JSON.parse(raw) as ProviderConfig
  } catch {
    /* fall through to default */
  }
  return PROVIDER_PRESETS[0].config
}

/** The API key is intentionally not written to localStorage. */
function persistProvider({ apiKey: _key, ...rest }: ProviderConfig) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(rest))
}

/** Gather the active chapter, selection and relevant codex entries into a system prompt. */
function assembleSystemPrompt(proseOnly: boolean) {
  const { project } = useProjectStore.getState()
  const { activeChapterId, selection } = useWorkspaceStore.getState()
  const chapter = activeChapterId ? project.chapters[activeChapterId] : undefined

  const ctx = buildContext({
    codex: Object.values(project.codex),
    chapter,
    chapterText: chapter ? docToText(chapter.content) : '',
    selection,
  })
  const parts = [personaPrompt(LUNARIS), '', `Project: "${project.title}"`, ctx.text]
  if (proseOnly) parts.push('', 'Reply with prose only.')
  return { system: parts.join('\n'), contextUsed: ctx.included.map((e) => e.name) }
}

const turnId = () => crypto.randomUUID()

/**
 * Keychain entry name for a server's API key. Keyed by host, so switching
 * between LM Studio, OpenRouter and Anthropic brings back each one's own key.
 */
export function apiKeySecretName(baseUrl: string): string {
  let host = baseUrl.trim()
  try {
    host = new URL(baseUrl).host || host
  } catch {
    // not a full URL; use it as typed
  }
  return `api-key:${host.toLowerCase()}`
}

const KEY_SAVE_DELAY_MS = 600
let keySaveTimer: ReturnType<typeof setTimeout> | undefined
/** Ignores keychain reads that finish after the server changed again. */
let keyLoadSeq = 0

/**
 * Lunaris's conversation and the send pipeline:
 * selection + chapter + relevant codex -> system prompt -> provider -> streamed reply.
 */
export const useAiStore = create<AiState>()((set, get) => ({
  provider: loadProvider(),
  keyStatus: 'none',
  turns: [],
  busy: false,

  setProvider(patch) {
    const before = get().provider
    const provider = { ...before, ...patch }
    persistProvider(provider)

    if (apiKeySecretName(provider.baseUrl) !== apiKeySecretName(before.baseUrl)) {
      // Different server: its key (if any) comes from the keychain, never from the old server.
      clearTimeout(keySaveTimer)
      set({ provider: { ...provider, apiKey: undefined } })
      void loadApiKey()
      return
    }
    set({ provider })
    if ('apiKey' in patch) {
      // Debounced so we don't hit the keychain on every keystroke.
      clearTimeout(keySaveTimer)
      set({ keyStatus: 'saving' })
      const name = apiKeySecretName(provider.baseUrl)
      keySaveTimer = setTimeout(() => {
        setSecret(name, provider.apiKey ?? '').then(
          () => set({ keyStatus: provider.apiKey ? 'saved' : 'none' }),
          () => set({ keyStatus: 'error' }),
        )
      }, KEY_SAVE_DELAY_MS)
    }
  },

  async send(userText, opts = {}) {
    if (get().busy || !userText.trim()) return
    const setMood = useAvatarStore.getState().setMood
    const { system, contextUsed } = assembleSystemPrompt(opts.proseOnly ?? false)

    const history: ChatMessage[] = get()
      .turns.filter((t) => !t.error)
      .slice(-HISTORY_TURNS)
      .map((t) => ({ role: t.role, content: t.content }))
    const messages: ChatMessage[] = [
      { role: 'system', content: system },
      ...history,
      { role: 'user', content: userText },
    ]

    const reply: ConversationTurn = { id: turnId(), role: 'assistant', content: '', contextUsed }
    const abort = new AbortController()
    set((s) => ({
      busy: true,
      abort,
      turns: [...s.turns, { id: turnId(), role: 'user', content: userText }, reply],
    }))
    setMood('thinking')

    const update = (patch: Partial<ConversationTurn>) =>
      set((s) => ({ turns: s.turns.map((t) => (t.id === reply.id ? { ...t, ...patch } : t)) }))

    let text = ''
    try {
      const provider = createProvider(get().provider)
      for await (const chunk of provider.streamChat({ messages, signal: abort.signal })) {
        if (!text) setMood('talking')
        text += chunk
        update({ content: text })
      }
      setMood('happy')
    } catch (err) {
      if (abort.signal.aborted) {
        update({ content: text || '(stopped)' })
      } else {
        update({ content: `Couldn't reach the model: ${String(err)}`, error: true })
        setMood('concerned')
      }
    } finally {
      set({ busy: false, abort: undefined })
      setTimeout(() => setMood('idle'), 2500)
    }
  },

  stop() {
    get().abort?.abort()
  },

  clear() {
    set({ turns: [] })
  },
}))

/** Load the API key for the current server from the keychain. */
async function loadApiKey() {
  const seq = ++keyLoadSeq
  const { baseUrl } = useAiStore.getState().provider
  useAiStore.setState({ keyStatus: 'loading' })
  try {
    const key = await getSecret(apiKeySecretName(baseUrl))
    if (seq !== keyLoadSeq) return
    useAiStore.setState((s) => ({ provider: { ...s.provider, apiKey: key ?? undefined }, keyStatus: key ? 'saved' : 'none' }))
  } catch {
    if (seq === keyLoadSeq) useAiStore.setState({ keyStatus: 'error' })
  }
}

void loadApiKey()
