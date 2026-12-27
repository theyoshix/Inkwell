import { create } from 'zustand'
import type { Id } from '@/domain/types'
import { editorBridge } from '@/features/editor/editorBridge'
import { povContext } from '@/features/pov/pov'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useAvatarStore, type AvatarMood } from '@/features/lunaris/avatarStore'
import { companionPrompt, moodOfReply, type Companion } from '@/features/lunaris/companion'
import { useCompanionStore } from '@/features/lunaris/companionStore'
import { getSecret, hasSecret, secretsArePersistent, setSecret } from '@/lib/platform/secrets'
import { API_KEY_SLOT } from '@/lib/platform/http'
import { docToText, estimateTokens } from '@/lib/text/words'
import { usePrefsStore } from '@/ui/prefs/prefsStore'
import { chapterDate, codexWithAges } from '@/features/calendar/calendar'
import { linksTold } from '@/features/codex/linkTime'
import { buildContext, linkedNotes, noteLabel } from './context/buildContext'
import { detectWindow, fitConversation, guessWindow, notesBudget, chapterBudget, type ContextWindow } from './context/window'
import { actionFromCall, actionInstructions, actionTools, splitActions, toolInstructions, type ChatAction } from './chatActions'
import { memoryContext } from '@/features/memory/memoryStore'
import { passageInstructions, splitEdits } from './edits'
import type { TrackedEdit } from './placeEdits'
import type { Rehearsal } from '@/features/rehearsal/rehearsal'
import { styleRules } from '@/features/style/houseStyle'
import { alternate } from './history'
import { createProvider, PROVIDER_PRESETS, SendHeld, toolsUnsupported, usesNativeTools, type ChatMessage, type ProviderConfig, type ToolCall } from './providers'

/** What became of an edit the companion proposed (none yet: waiting for the writer). */
export type EditStatus = 'accepted' | 'dismissed' | 'missing'

/** An edit proposed in a reply, and what the writer did with it. */
export type ChatEdit = TrackedEdit & { status?: EditStatus }

/** An action a reply asked to do (see chatActions.ts), and what came of it. */
export interface ChatActionItem {
  id: string
  action: ChatAction
  /** None yet: waiting for the writer. `failed`: it couldn't be done (see `note`). */
  status?: 'done' | 'skipped' | 'failed' | 'undone'
  /** Why it failed. */
  note?: string
  /** The actions confirmed together (one undo step) share a group. */
  group?: string
}

/** One message in the Lunaris conversation log. */
export interface ConversationTurn {
  id: string
  role: 'user' | 'assistant'
  content: string
  error?: boolean
  /** The raw error behind an error message, for "Show details". */
  errorDetail?: string
  /** Names of codex entries that were sent as context with this request. */
  contextUsed?: string[]
  /** How much of the model's window the request used, and how many older messages were left out to fit. */
  usage?: { tokens: number; window: number; dropped: number; over: boolean }
  /** Asked for insertable prose (shown as a draft card, not a chat bubble). */
  prose?: boolean
  /** The companion's mood when this reply finished: their face beside it. */
  mood?: AvatarMood
  /** Which companion wrote it (the conversation may span a switch). */
  companionId?: string
  /** Said unprompted while you wrote (an aside you replied to), not an answer. */
  aside?: boolean
  /** Inkwell's own list of what can be asked, in place of a reply (requests.ts). */
  help?: true
  /** Between the writer and Inkwell: never sent to the model. */
  local?: true
  /** The scene this is a first draft of (features/sceneDraft). */
  draftOf?: { chapterId: Id; sceneKey: string; label: string }
  /** Shows what the read of the whole book found (features/bookRead). */
  bookRead?: true
  /** The rehearsal it was said in (features/rehearsal). */
  rehearsal?: Rehearsal
  /** The character it was said by, in a rehearsal, rather than the companion. */
  speaker?: { id: Id; name: string }
  /** The message Inkwell took for a request, so it can go to the model after all. */
  asked?: string
  /** Ways to take it further, shown as chips while it's the latest turn. */
  suggestions?: string[]
  /** The writer's selection, sent with this message (shown on their bubble). */
  attached?: string
  /** The chapter sent whole with this message (shown on their bubble), and how much of it fitted, from 0 to 1. */
  attachedChapter?: { title: string; share: number }
  /** Edits proposed in this reply (see edits.ts), to review in the chapter they were asked about. */
  edits?: ChatEdit[]
  /** Actions proposed in this reply, each waiting for the writer to confirm. */
  actions?: ChatActionItem[]
  /** The chapter open when this was asked: where its edits belong. */
  chapterId?: Id
  /** Where the selection was in that chapter, so its edits are looked for there first. */
  near?: { from: number; to: number }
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
  /** The model's context window: set, detected from a local server, or guessed (see context/window.ts). */
  contextWindow: ContextWindow
  /** Conversation log, oldest first. */
  turns: ConversationTurn[]
  /** A request is streaming. New sends are ignored until it ends. */
  busy: boolean
  /** The rehearsal messages go to, once started (read through `activeRehearsal`, features/rehearsal). */
  rehearsal?: Rehearsal
  /** Cancels the in-flight request. */
  abort?: AbortController

  /** Merge settings into the provider config and persist them. */
  setProvider: (patch: Partial<ProviderConfig>) => void
  /**
   * Send a message with fresh story context and stream the reply into `turns`.
   * Also drives Lunaris's mood: thinking, talking, then happy or concerned, then idle.
   * `proseOnly` asks for insertable prose with no commentary; `wholeChapter`
   * sends the open chapter's text along, as much as fits.
   */
  send: (userText: string, opts?: { proseOnly?: boolean; passage?: string; wholeChapter?: boolean }) => Promise<void>
  /** Update some of a reply's proposed actions (confirmed, skipped, undone…). */
  setActionState: (turnId: string, actionIds: string[], patch: Partial<Omit<ChatActionItem, 'id' | 'action'>> | ((item: ChatActionItem) => Partial<ChatActionItem>)) => void
  /** Record what the writer did with some of a reply's proposed edits. */
  setEditStatus: (turnId: string, editIds: string[], status: EditStatus) => void
  /** Abort the streaming reply; keeps whatever text arrived. */
  stop: () => void
  /** Empty the conversation log. */
  clear: () => void
  /** Answer a message in Inkwell itself, without the model. */
  answer: (userText: string, reply: Pick<ConversationTurn, 'content' | 'help' | 'local'> & { actions?: ChatAction[] }) => void
  /** Take back an answer Inkwell gave (`answer`) and send its message to the model. */
  askInstead: (turnId: string) => void
  /** Put an aside into the conversation (you replied to it), with follow-ups to offer. */
  addAside: (text: string, suggestions: string[]) => void
  /**
   * Ask the model for a short greeting in a companion's voice, outside the
   * conversation (Settings uses it to try a personality out).
   */
  previewVoice: (companion: Companion) => Promise<string>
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

/** Text sent along with a message: the selection, or the whole chapter up to `max` characters. */
interface Passage {
  text: string
  chapter?: boolean
  max?: number
}

/**
 * Gather the active chapter, selection and relevant codex entries into a system prompt.
 * A `passage` (the writer's selection, sent with a typed message, or the whole chapter) is attached with how to propose edits to it.
 */
function assembleSystemPrompt(proseOnly: boolean, passage?: Passage, nativeTools = false, tokenBudget?: number) {
  const { project } = useProjectStore.getState()
  const { activeChapterId, selection } = useWorkspaceStore.getState()
  const chapter = activeChapterId ? project.chapters[activeChapterId] : undefined

  const ctx = buildContext({
    // The details as they stand at the chapter being written.
    codex: codexWithAges(project, activeChapterId),
    when: chapterDate(project, activeChapterId),
    links: linksTold(project, activeChapterId),
    kinds: project.kinds,
    languages: project.languages,
    chapter,
    pov: chapter && povContext(chapter, project.codex),
    chapterText: chapter ? docToText(chapter.content) : '',
    selection,
    notes: usePrefsStore.getState().companionNotes && activeChapterId ? linkedNotes(project, activeChapterId) : undefined,
    tokenBudget,
  })
  const style = styleRules(project.houseStyle)
  const parts = [companionPrompt(useCompanionStore.getState().active()), '', `Project: "${project.title}"`, ...(style.length ? ['House style for any prose you write or change:', ...style.map((r) => `- ${r}`)] : []), ctx.text]
  // What she remembers (memory on): background, never something to recite.
  const memory = memoryOn()
  const remembered = memory ? memoryContext() : ''
  if (remembered) parts.push('', remembered)
  if (passage) parts.push('', passageInstructions(passage.text, { ...passage, proseOnly }))
  if (proseOnly) parts.push('', 'Reply with prose only.')
  // What she can do: as tools the provider offers, or as a block of text she writes.
  else parts.push('', nativeTools ? toolInstructions(memory) : actionInstructions(memory))
  return { system: parts.join('\n'), contextUsed: [...ctx.included.map((e) => e.name), ...ctx.includedNotes.map(noteLabel)] }
}

const turnId = () => crypto.randomUUID()
const memoryOn = () => usePrefsStore.getState().companionMemory

/** The server's own error message, if the error text carries a JSON body ({"error":{"message":…}}). */
function serverMessage(detail: string): string | undefined {
  const start = detail.indexOf('{')
  if (start < 0) return undefined
  try {
    const body = JSON.parse(detail.slice(start)) as { error?: string | { message?: string }; message?: string }
    const msg = typeof body.error === 'string' ? body.error : (body.error?.message ?? body.message)
    return typeof msg === 'string' ? msg : undefined
  } catch {
    return undefined
  }
}

/**
 * What the companion says when talking to the model fails: plain words for
 * the usual causes, and the raw error kept apart as `detail` (shown on request).
 */
export function reachError(err: unknown): { message: string; detail: string } {
  const detail = err instanceof Error ? err.message : String(err)
  if (err instanceof SendHeld) return { message: err.message, detail }
  const server = serverMessage(detail)
  const said = `${server ?? ''} ${detail}`
  const status = Number(/^(\d{3})\b/.exec(detail)?.[1] ?? 0)
  let message: string
  if (/no models? (are |is )?loaded|model is not loaded|load a model/i.test(said)) {
    message = "Your model server is running, but no model is loaded. Load one (in LM Studio, pick a model at the top), then ask me again."
  } else if (/failed to fetch|network|ECONNREFUSED|load failed|connection refused|error sending request|tcp connect/i.test(said)) {
    message = "I can't reach your model right now. Is it running? (If it's LM Studio or Ollama, start its server, then ask me again.)"
  } else if (status === 401 || status === 403 || /unauthori[sz]ed|invalid api key|api key/i.test(said)) {
    message = 'Your model turned me away: the API key looks wrong or missing.'
  } else if (status === 404 || /model .*(not found|does not exist)|unknown model/i.test(said)) {
    message = "Your model server doesn't know the model set in Settings → Model. Check its name there."
  } else if (status === 429) {
    message = "Your model is busy (or I've hit its rate limit). Give it a moment, then ask me again."
  } else if (status >= 500) {
    message = 'Your model server ran into an error. Try again in a moment.'
  } else {
    const short = (server ?? detail).replace(/\s+/g, ' ').trim()
    message = `Something went wrong talking to your model: ${short.length > 160 ? `${short.slice(0, 160)}…` : short}`
  }
  return { message, detail }
}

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
  contextWindow: guessWindow(loadProvider()),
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
      scheduleWindowRefresh()
      return
    }
    set({ provider })
    if (provider.baseUrl !== before.baseUrl || provider.model !== before.model || provider.kind !== before.kind || provider.contextWindow !== before.contextWindow) scheduleWindowRefresh()
    if ('apiKey' in patch) {
      // Debounced so we don't hit the keychain on every keystroke.
      clearTimeout(keySaveTimer)
      set({ keyStatus: 'saving' })
      const name = apiKeySecretName(provider.baseUrl)
      keySaveTimer = setTimeout(() => {
        setSecret(name, provider.apiKey ?? '').then(
          () =>
            set((s) => ({
              keyStatus: provider.apiKey ? 'saved' : 'none',
              // Saved: the page keeps only the slot; the native side fills it in (lib/platform/http.ts).
              provider: secretsArePersistent && provider.apiKey && s.provider.apiKey === provider.apiKey ? { ...s.provider, apiKey: API_KEY_SLOT } : s.provider,
            })),
          () => set({ keyStatus: 'error' }),
        )
      }, KEY_SAVE_DELAY_MS)
    }
  },

  async send(userText, opts = {}) {
    if (get().busy || !userText.trim()) return
    const setMood = useAvatarStore.getState().setMood
    // Native tool calling where the provider does it well; the text block otherwise (see toolSupport.ts).
    let native = !opts.proseOnly && usesNativeTools(get().provider)
    // The story notes get a share of the model's window; small models get fewer.
    const window = get().contextWindow.tokens
    const { activeChapterId } = useWorkspaceStore.getState()
    const chapter = opts.wholeChapter && activeChapterId ? useProjectStore.getState().project.chapters[activeChapterId] : undefined
    const chapterText = chapter ? docToText(chapter.content).trim() : ''
    const max = chapterBudget(window)
    const passage: Passage | undefined = chapterText ? { text: chapterText, chapter: true, max } : opts.passage?.trim() ? { text: opts.passage } : undefined
    const attachedChapter = chapter && chapterText ? { title: chapter.title, share: Math.min(1, max / chapterText.length) } : undefined
    const { system, contextUsed } = assembleSystemPrompt(opts.proseOnly ?? false, passage, native, notesBudget(window))
    // Where the passage is, so proposed edits are looked for there first.
    const chapterId = activeChapterId ?? undefined
    const sel = editorBridge.get()?.state.selection
    const near = passage && !passage.chapter && sel && sel.from !== sel.to ? { from: sel.from, to: sel.to } : undefined

    // The last few turns and this message, alternating as chat templates expect (see history.ts).
    // A window cut at one of their replies starts mid-exchange: drop that reply rather than
    // let `alternate` invent a line from the writer. Asides stay: they really opened the talk.
    const recent = get().turns.filter((t) => !t.error && !t.local).slice(-HISTORY_TURNS)
    while (recent[0]?.role === 'assistant' && !recent[0].aside) recent.shift()
    // Fitted to the window: the oldest messages go first if it's tight.
    const fitted = fitConversation(
      system,
      alternate([...recent.map((t) => ({ role: t.role, content: t.content })), { role: 'user', content: userText }]),
      window,
      native ? estimateTokens(JSON.stringify(actionTools(memoryOn()))) : 0,
    )
    const conversation = fitted.messages
    const usage = { tokens: fitted.tokens, window, dropped: fitted.dropped, over: fitted.over }

    const companionId = useCompanionStore.getState().activeId
    const reply: ConversationTurn = { id: turnId(), role: 'assistant', content: '', contextUsed, usage, prose: opts.proseOnly, companionId, chapterId, near }
    const abort = new AbortController()
    set((s) => ({
      busy: true,
      abort,
      turns: [...s.turns, { id: turnId(), role: 'user', content: userText, attached: passage?.chapter ? undefined : passage?.text, attachedChapter }, reply],
    }))
    setMood('thinking')

    const update = (patch: Partial<ConversationTurn>) =>
      set((s) => ({ turns: s.turns.map((t) => (t.id === reply.id ? { ...t, ...patch } : t)) }))

    let text = ''
    const calls: ToolCall[] = []
    /** One request; `withTools` offers the actions as native tools. */
    const ask = async (withTools: boolean, prompt: string) => {
      const provider = createProvider(get().provider)
      const messages: ChatMessage[] = [{ role: 'system', content: prompt }, ...conversation]
      for await (const chunk of provider.streamChat({
        messages,
        signal: abort.signal,
        tools: withTools ? actionTools(memoryOn()) : undefined,
        onToolCall: (call) => calls.push(call),
      })) {
        if (!text) setMood('talking')
        text += chunk
        update({ content: text })
      }
    }
    try {
      try {
        await ask(native, system)
      } catch (err) {
        // The server or model turned the tools down: ask again with the actions as text.
        if (!native || text || abort.signal.aborted || !toolsUnsupported(err)) throw err
        native = false
        await ask(false, assembleSystemPrompt(opts.proseOnly ?? false, passage, false, notesBudget(window)).system)
      }
      const mood = moodOfReply(text, { prose: opts.proseOnly })
      // Edits only count when a passage was sent: they're quotes from it.
      const edits = passage && !opts.proseOnly ? splitEdits(text).edits : []
      // Tool calls, plus any block she wrote anyway (some models do both).
      const actions = opts.proseOnly
        ? []
        : [...calls.map(actionFromCall).filter((a): a is ChatAction => !!a), ...splitActions(text).actions].filter((a) => a.action !== 'remember' || memoryOn())
      // A reply that's only tool calls still says something.
      if (!text.trim() && actions.length) update({ content: actions.length === 1 ? "Here's what I'd do." : "Here's what I'd do:" })
      update({
        mood,
        edits: edits.length ? edits.map((e) => ({ ...e, id: turnId() })) : undefined,
        actions: actions.length ? actions.map((action) => ({ id: turnId(), action })) : undefined,
      })
      setMood(mood === 'focused' ? 'happy' : mood)
    } catch (err) {
      if (abort.signal.aborted) {
        update({ content: text || '(stopped)', mood: 'idle' })
      } else if (err instanceof SendHeld && err.reason === 'declined') {
        // The writer said no in the review: not a failure.
        update({ content: err.message, mood: 'idle' })
      } else {
        const { message, detail } = reachError(err)
        update({ content: message, errorDetail: detail, error: true, mood: 'concerned' })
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

  setActionState(id, actionIds, patch) {
    const ids = new Set(actionIds)
    set((s) => ({
      turns: s.turns.map((t) =>
        t.id === id && t.actions
          ? { ...t, actions: t.actions.map((a) => (ids.has(a.id) ? { ...a, ...(typeof patch === 'function' ? patch(a) : patch) } : a)) }
          : t,
      ),
    }))
  },

  setEditStatus(id, editIds, status) {
    const ids = new Set(editIds)
    set((s) => ({
      turns: s.turns.map((t) => (t.id === id && t.edits ? { ...t, edits: t.edits.map((e) => (ids.has(e.id) ? { ...e, status } : e)) } : t)),
    }))
  },

  answer(userText, { actions, ...reply }) {
    if (get().busy) return
    const companionId = useCompanionStore.getState().activeId
    set((s) => ({
      turns: [
        ...s.turns,
        { id: turnId(), role: 'user', content: userText, local: reply.local },
        { ...reply, id: turnId(), role: 'assistant', mood: 'happy', companionId, asked: actions && userText, actions: actions?.map((action) => ({ id: turnId(), action })) },
      ],
    }))
  },

  askInstead(id) {
    const { turns, busy, send } = get()
    const at = turns.findIndex((t) => t.id === id)
    const asked = turns[at]?.asked
    if (busy || !asked) return
    set({ turns: turns.filter((_, i) => i !== at && !(i === at - 1 && turns[i].role === 'user')) })
    void send(asked, { passage: useWorkspaceStore.getState().selection || undefined })
  },

  addAside(text, suggestions) {
    const companionId = useCompanionStore.getState().activeId
    set((s) => ({ turns: [...s.turns, { id: turnId(), role: 'assistant', content: text, aside: true, mood: 'happy', companionId, suggestions }] }))
  },

  clear() {
    set({ turns: [], rehearsal: undefined })
  },

  async previewVoice(companion) {
    const provider = createProvider(get().provider)
    let text = ''
    for await (const chunk of provider.streamChat({
      messages: [
        { role: 'system', content: companionPrompt(companion) },
        { role: 'user', content: 'Greet me in one or two sentences, in your own voice, as my writing companion.' },
      ],
    })) {
      text += chunk
    }
    return text.trim()
  },
}))

/**
 * Record what became of a proposed edit wherever it was decided (its card, or
 * the right-click menu in the prose), so its card shows the same.
 */
export function recordEditOutcome(editId: string, status: EditStatus) {
  const turn = useAiStore.getState().turns.find((t) => t.edits?.some((e) => e.id === editId))
  if (turn) useAiStore.getState().setEditStatus(turn.id, [editId], status)
}

/** Load the API key for the current server from the keychain. */
async function loadApiKey() {
  const seq = ++keyLoadSeq
  const { baseUrl } = useAiStore.getState().provider
  useAiStore.setState({ keyStatus: 'loading' })
  try {
    // On the desktop the key itself never comes back to the page: only whether there is one.
    const name = apiKeySecretName(baseUrl)
    const key = secretsArePersistent ? ((await hasSecret(name)) ? API_KEY_SLOT : null) : await getSecret(name)
    if (seq !== keyLoadSeq) return
    useAiStore.setState((s) => ({ provider: { ...s.provider, apiKey: key ?? undefined }, keyStatus: key ? 'saved' : 'none' }))
  } catch {
    if (seq === keyLoadSeq) useAiStore.setState({ keyStatus: 'error' })
  }
}

void loadApiKey()

let windowSeq = 0
/**
 * Work out the model's context window: the writer's setting, else what a
 * local server says, else a guess. Runs when the model changes.
 */
export async function refreshContextWindow(): Promise<void> {
  const seq = ++windowSeq
  const { provider } = useAiStore.getState()
  const guess = guessWindow(provider)
  useAiStore.setState({ contextWindow: guess })
  if (guess.source === 'set') return
  const found = await detectWindow(provider)
  if (found && seq === windowSeq) useAiStore.setState({ contextWindow: found })
}

let windowTimer: ReturnType<typeof setTimeout> | undefined
/** Refresh the window once typing in the model settings pauses. */
function scheduleWindowRefresh() {
  clearTimeout(windowTimer)
  windowTimer = setTimeout(() => void refreshContextWindow(), 400)
}

void refreshContextWindow()
