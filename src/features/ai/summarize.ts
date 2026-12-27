/**
 * "Summarize this chapter": the companion reads the whole chapter, in parts
 * when it's long, and writes its summary in the chat, with a card to keep it
 * as the chapter's synopsis.
 */
import type { Id } from '@/domain/types'
import { useAvatarStore } from '@/features/lunaris/avatarStore'
import { useCompanionStore } from '@/features/lunaris/companionStore'
import { povContext } from '@/features/pov/pov'
import { useProjectStore } from '@/features/project/projectStore'
import { cleanReply, draftMessages, gapPieces } from '@/features/synopsis/askSynopsis'
import { docToText } from '@/lib/text/words'
import { reachError, useAiStore, type ConversationTurn } from './aiStore'
import { createProvider, SendHeld } from './providers'

/** Chapters still to summarize, when several were asked for together. */
let queue: Id[] = []
let running = false

/**
 * Summarize a chapter in the chat; several take turns.
 * @returns false when she's busy answering something else.
 */
export function summarizeChapter(chapterId: Id): boolean {
  if (!running && useAiStore.getState().busy) return false
  queue.push(chapterId)
  if (!running) void work()
  return true
}

async function work() {
  running = true
  try {
    for (let id = queue.shift(); id; id = queue.shift()) await summarize(id)
  } finally {
    running = false
    queue = []
  }
}

async function summarize(chapterId: Id) {
  const { project } = useProjectStore.getState()
  const chapter = project.chapters[chapterId]
  const text = chapter ? docToText(chapter.content).trim() : ''
  if (!text) return
  const abort = new AbortController()
  const reply: ConversationTurn = { id: crypto.randomUUID(), role: 'assistant', content: '', companionId: useCompanionStore.getState().activeId, chapterId }
  const update = (patch: Partial<ConversationTurn>) => useAiStore.setState((s) => ({ turns: s.turns.map((t) => (t.id === reply.id ? { ...t, ...patch } : t)) }))
  const setMood = useAvatarStore.getState().setMood
  useAiStore.setState((s) => ({ busy: true, abort, turns: [...s.turns, reply] }))
  setMood('thinking')

  const label = `${project.chapterOrder.indexOf(chapterId) + 1} · ${chapter.title || 'Untitled'}`
  const gap = { label, text, pov: povContext(chapter, project.codex)?.text }
  const pieces = gapPieces(gap, useAiStore.getState().contextWindow.tokens)
  let soFar = ''
  try {
    for (const [n, piece] of pieces.entries()) {
      const last = n === pieces.length - 1
      if (pieces.length > 1 && !last) update({ content: `*reads part ${n + 1} of ${pieces.length}*` })
      let said = ''
      for await (const chunk of createProvider(useAiStore.getState().provider).streamChat({ messages: draftMessages(gap, piece, { n: n + 1, of: pieces.length, soFar }, project.houseStyle), signal: abort.signal, temperature: 0.4, maxTokens: 1024 })) {
        said += chunk
        if (last) update({ content: cleanReply(said) })
      }
      if (abort.signal.aborted) break
      soFar = cleanReply(said)
      if (!soFar) throw new Error("The model's reply came back empty. Try again.")
    }
    if (abort.signal.aborted) {
      queue = []
      update({ content: '(stopped)', mood: 'idle' })
      setMood('idle')
      return
    }
    update({ content: soFar, mood: 'happy', actions: [{ id: crypto.randomUUID(), action: { action: 'keep_synopsis', chapterId, text: soFar } }] })
    setMood('happy')
  } catch (err) {
    // The ones after it would fail the same way.
    queue = []
    if (abort.signal.aborted) update({ content: '(stopped)', mood: 'idle' })
    else if (err instanceof SendHeld && err.reason === 'declined') update({ content: err.message, mood: 'idle' })
    else {
      const { message, detail } = reachError(err)
      update({ content: message, errorDetail: detail, error: true, mood: 'concerned' })
      setMood('concerned')
    }
  } finally {
    useAiStore.setState({ busy: false, abort: undefined })
    setTimeout(() => setMood('idle'), 2500)
  }
}
