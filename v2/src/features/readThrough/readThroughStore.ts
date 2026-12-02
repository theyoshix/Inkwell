import type { Editor } from '@tiptap/core'
import { create } from 'zustand'
import type { Id } from '@/domain/types'
import { useAiStore } from '@/features/ai/aiStore'
import { createProvider } from '@/features/ai/providers'
import { findAppearances } from '@/features/canvas/storyMap'
import { addComments, deleteComments } from '@/features/comments/comments'
import { useCommentsStore } from '@/features/comments/commentsStore'
import { editorBridge } from '@/features/editor/editorBridge'
import { findParagraph, paragraphsOf, type SentParagraph } from '@/features/editor/paragraphs'
import { useAvatarStore } from '@/features/lunaris/avatarStore'
import { companionPrompt } from '@/features/lunaris/companion'
import { useCompanionStore } from '@/features/lunaris/companionStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { batchParagraphs, locateQuote } from '@/features/proofread/proofread'
import { parseNotes, READ_BATCH_CHARS, readThroughMessages, type RawNote } from './readThrough'

/** Most cast members described to her. */
const CAST_MAX = 12

interface ReadThroughState {
  status: 'idle' | 'running' | 'done' | 'error'
  /** The chapter being (or last) read. */
  chapterId: Id | null
  /** Who's reading: the companion's name, for messages. */
  reader: string
  /** Parts finished / planned. */
  progress: { done: number; total: number }
  /** The notes this read-through left, so they can be removed together. */
  added: string[]
  /** Notes whose words couldn't be found in the text. */
  unplaced: number
  /** Parts whose reply couldn't be read. */
  unreadable: number
  error?: string

  /**
   * Read a chapter (the open one by default) and leave notes in its margin.
   * Opens the chapter first if it isn't open.
   * @param focus - What the writer asked her to look for ("pacing", "Voss").
   */
  run: (opts?: { chapterId?: Id; focus?: string }) => Promise<void>
  /** Stop after the current part; notes left so far stay. */
  stop: () => void
  /** Remove every note this read-through left (one undo step). */
  removeNotes: () => void
  /** Forget the summary (the notes stay). */
  reset: () => void
}

let abort: AbortController | null = null

/** The editor for a chapter, opening it in the writing view if needed. */
function editorFor(chapterId: Id): Promise<Editor | null> {
  const ws = useWorkspaceStore.getState()
  const open = editorBridge.get()
  if (open && ws.view === 'write' && ws.activeChapterId === chapterId) return Promise.resolve(open)
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      unsubscribe()
      resolve(null)
    }, 3000)
    const unsubscribe = editorBridge.subscribe((editor) => {
      if (!editor || useWorkspaceStore.getState().activeChapterId !== chapterId) return
      clearTimeout(timer)
      unsubscribe()
      resolve(editor)
    })
    ws.openChapter(chapterId)
  })
}

/** Who and what appears in the chapter, most mentioned first, with their summaries. */
function castOf(chapterId: Id) {
  const project = useProjectStore.getState().project
  const ids = findAppearances(project).byChapter[chapterId] ?? []
  return ids
    .flatMap((id) => (project.codex[id] ? [project.codex[id]] : []))
    .slice(0, CAST_MAX)
    .map((e) => ({ name: e.name, summary: e.summary.split(/(?<=[.!?])\s/)[0]?.slice(0, 160) ?? '' }))
}

async function complete(messages: ReturnType<typeof readThroughMessages>, signal: AbortSignal): Promise<string> {
  const provider = createProvider(useAiStore.getState().provider)
  let text = ''
  for await (const chunk of provider.streamChat({ messages, signal, temperature: 0.6, maxTokens: 1024 })) text += chunk
  return text
}

/** Find each note's words in its paragraph, as it is now. */
function placeNotes(editor: Editor, sent: SentParagraph[], notes: RawNote[]) {
  const doc = editor.state.doc
  const placed: { from: number; to: number; text: string }[] = []
  let missed = 0
  for (const [n, para] of sent.entries()) {
    const mine = notes.filter((note) => note.p === n + 1)
    if (!mine.length) continue
    const pos = findParagraph(doc, para)
    if (pos === null) {
      // Rewritten while she was reading: her notes may not fit it any more.
      missed += mine.length
      continue
    }
    const taken: { from: number; to: number }[] = []
    for (const note of mine) {
      const at = locateQuote(para.text, note.quote, taken)
      if (!at) {
        missed++
        continue
      }
      taken.push(at)
      placed.push({ from: pos + 1 + at.from, to: pos + 1 + at.to, text: note.note })
    }
  }
  return { placed, missed }
}

/**
 * Read-through notes: the companion reads a chapter in parts and leaves notes
 * as comments in its margin, written as her (see readThrough.ts). This store
 * holds the run's progress and summary; the notes live in the chapter.
 */
export const useReadThroughStore = create<ReadThroughState>()((set, get) => ({
  status: 'idle',
  chapterId: null,
  reader: '',
  progress: { done: 0, total: 0 },
  added: [],
  unplaced: 0,
  unreadable: 0,

  async run({ chapterId, focus } = {}) {
    if (get().status === 'running') return
    const id = chapterId ?? useWorkspaceStore.getState().activeChapterId
    const chapter = id ? useProjectStore.getState().project.chapters[id] : undefined
    if (!id || !chapter) return
    const companion = useCompanionStore.getState().active()
    set({ status: 'running', chapterId: id, reader: companion.name, progress: { done: 0, total: 0 }, added: [], unplaced: 0, unreadable: 0, error: undefined })

    const editor = await editorFor(id)
    if (!editor) {
      set({ status: 'error', error: `Couldn't open “${chapter.title || 'Untitled'}” to read it.` })
      return
    }
    const paragraphs = paragraphsOf(editor.state.doc)
    if (!paragraphs.length) {
      set({ status: 'done' })
      return
    }
    const batches = batchParagraphs(paragraphs, READ_BATCH_CHARS)
    const cast = castOf(id)
    abort = new AbortController()
    const signal = abort.signal
    const setMood = useAvatarStore.getState().setMood
    set({ progress: { done: 0, total: batches.length } })
    setMood('thinking')
    // Her notes show as they arrive.
    useCommentsStore.getState().set({ shown: true })

    try {
      for (const [part, batch] of batches.entries()) {
        const sent = batch.map((i) => paragraphs[i])
        const ctx = { persona: companionPrompt(companion), title: chapter.title, synopsis: chapter.synopsis, cast, focus: focus?.trim() || undefined, part: part + 1, parts: batches.length }
        let notes: RawNote[]
        try {
          notes = parseNotes(await complete(readThroughMessages(ctx, sent.map((p) => p.text)), signal), sent.length)
        } catch (err) {
          if (signal.aborted) break
          if (err instanceof Error && err.message.startsWith("The model's reply")) {
            set((s) => ({ unreadable: s.unreadable + 1, progress: { ...s.progress, done: s.progress.done + 1 } }))
            continue
          }
          throw err
        }
        if (signal.aborted || editor.isDestroyed) break
        const { placed, missed } = placeNotes(editor, sent, notes)
        const ids = addComments(editor, placed, companion.id)
        set((s) => ({ added: [...s.added, ...ids], unplaced: s.unplaced + missed, progress: { ...s.progress, done: s.progress.done + 1 } }))
      }
      set({ status: 'done' })
      setMood(get().added.length ? 'talking' : 'happy')
    } catch (err) {
      set({ status: 'error', error: `Couldn't reach the model: ${err instanceof Error ? err.message : String(err)}` })
      setMood('concerned')
    } finally {
      abort = null
      setTimeout(() => setMood('idle'), 2500)
    }
  },

  stop() {
    abort?.abort()
  },

  removeNotes() {
    const editor = editorBridge.get()
    if (!editor || useWorkspaceStore.getState().activeChapterId !== get().chapterId) return
    deleteComments(editor, get().added)
    set({ added: [], status: 'idle' })
  },

  reset() {
    if (get().status !== 'running') set({ status: 'idle', added: [], unplaced: 0, unreadable: 0, error: undefined })
  },
}))

// Another chapter opened: stop reading this one, and its summary no longer applies.
editorBridge.subscribe(() => {
  const s = useReadThroughStore.getState()
  if (s.chapterId && useWorkspaceStore.getState().activeChapterId !== s.chapterId) {
    if (s.status === 'running') abort?.abort()
    else s.reset()
  }
})
