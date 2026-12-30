/**
 * Longer work the companion does in the chat, outside the conversation: a
 * chapter's summary, a scene's first draft. Each piece writes its own reply;
 * several take turns, and Stop (or a failure) ends the ones still waiting.
 */
import type { Id } from '@/domain/types'
import { useAvatarStore } from '@/features/lunaris/avatarStore'
import { useCompanionStore } from '@/features/lunaris/companionStore'
import { useProjectStore } from '@/features/project/projectStore'
import { checkContextWindow, reachError, useAiStore, type ConversationTurn } from './aiStore'
import { createProvider, SendHeld, type ChatMessage } from './providers'

/** What a piece of work has to work with. */
export interface WorkReply {
  /** Change its reply in the chat. */
  update: (patch: Partial<ConversationTurn>) => void
  /** Ask the model; `onText` gets what has come so far. Throws when stopped or when the answer is empty. */
  ask: (messages: ChatMessage[], opts: { temperature: number; think?: boolean; clean: (reply: string) => string; onText?: (soFar: string) => void }) => Promise<string>
}

/** A piece of work: the chapter it's about, how its reply starts, and what it does. One with a `speaker` leaves the companion's own face alone. */
export interface ChatWork {
  chapterId?: Id
  start?: Partial<ConversationTurn>
  run: (reply: WorkReply) => Promise<void>
}

let queue: ChatWork[] = []
let running = false

/**
 * Do a piece of work in the chat, after any already waiting.
 * @returns false when she's busy answering a message.
 */
export function workInChat(work: ChatWork): boolean {
  if (!running && useAiStore.getState().busy) return false
  queue.push(work)
  if (!running) void workThrough()
  return true
}

async function workThrough() {
  running = true
  try {
    for (let next = queue.shift(); next; next = queue.shift()) await doWork(next)
  } finally {
    running = false
    queue = []
  }
}

async function doWork({ chapterId, start, run }: ChatWork) {
  const abort = new AbortController()
  const id = crypto.randomUUID()
  let said = ''
  const update = (patch: Partial<ConversationTurn>) => useAiStore.setState((s) => ({ turns: s.turns.map((t) => (t.id === id ? { ...t, ...patch } : t)) }))
  // A character speaking isn't the companion: only a problem is theirs to show.
  const face = useAvatarStore.getState().setMood
  const setMood: typeof face = start?.speaker ? () => {} : face
  useAiStore.setState((s) => ({ busy: true, abort, turns: [...s.turns, { id, role: 'assistant', content: '', companionId: useCompanionStore.getState().activeId, bookId: useProjectStore.getState().project.id, chapterId, ...start }] }))
  setMood('thinking')
  try {
    await checkContextWindow()
    await run({
      update,
      async ask(messages, { temperature, think, clean, onText }) {
        let text = ''
        for await (const chunk of createProvider(useAiStore.getState().provider).streamChat({
          messages,
          signal: abort.signal,
          temperature,
          think,
          onThinking: () => {
            if (!text) update({ thinking: true })
          },
          onEnd: ({ cut }) => {
            if (cut) update({ cut })
          },
        })) {
          if (!text) {
            setMood('talking')
            update({ thinking: undefined })
          }
          text += chunk
          if (onText) onText((said = clean(text)))
        }
        abort.signal.throwIfAborted()
        const answer = clean(text)
        if (!answer) throw new Error("The model's reply came back empty. Try again.")
        return answer
      },
    })
    update({ mood: 'happy' })
    setMood('happy')
  } catch (err) {
    // The ones after it would end the same way.
    queue = []
    if (abort.signal.aborted) {
      update({ mood: 'idle', ...(said ? { content: said } : { content: '(stopped)', prose: false, draftOf: undefined, speaker: undefined }) })
      setMood('idle')
    } else if (err instanceof SendHeld && err.reason === 'declined') {
      update({ content: err.message, mood: 'idle', prose: false, speaker: undefined })
      setMood('idle')
    } else {
      const { message, detail } = reachError(err)
      update({ content: message, errorDetail: detail, error: true, mood: 'concerned', speaker: undefined })
      face('concerned')
    }
  } finally {
    update({ thinking: undefined })
    useAiStore.setState({ busy: false, abort: undefined })
    setTimeout(() => face('idle'), 2500)
  }
}
