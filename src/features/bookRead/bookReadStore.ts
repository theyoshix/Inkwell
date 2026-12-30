/**
 * The companion's read-through of the whole book (bookRead.ts): it runs beside
 * the conversation, so the writer can go on writing and talking, and says in
 * the chat when it's done. What's been read is kept after every chapter, so a
 * stopped one goes on from there.
 */
import { create } from 'zustand'
import type { BookFinding, BookRead, Id, Project, ReadNote } from '@/domain/types'
import { checkContextWindow, useAiStore } from '@/features/ai/aiStore'
import { buildContext, formatEntry } from '@/features/ai/context/buildContext'
import { notesBudget } from '@/features/ai/context/window'
import { createProvider, modelErrorText, type ChatMessage } from '@/features/ai/providers'
import { codexWithAges } from '@/features/calendar/calendar'
import { addComments } from '@/features/comments/comments'
import { useCommentsStore } from '@/features/comments/commentsStore'
import { editorFor, openChapterAt } from '@/features/editor/openEditor'
import { useCompanionStore } from '@/features/lunaris/companionStore'
import { povContext } from '@/features/pov/pov'
import { useProjectStore } from '@/features/project/projectStore'
import { locateQuote } from '@/features/proofread/proofread'
import { ASK_ANSWERS, huntScore, isSampleStory } from '@/features/sampleHunt/planted'
import type { Editor } from '@tiptap/core'
import {
  allNotes, answeredMessages, cardFindings, chapterLabel, chapterPieces, chapterText, checkMessages, clashMessages, compareMessages, droppedMessages, groupPairs, holds, keepNotes, mergeFindings, noteGroups, noteMessages, openFindings, openQuestions,
  parseAnswered, parseCompared, parseDropped, parseReadNotes, textHash, toRead,
} from './bookRead'

/** Most finds checked against the text in one read. */
const CHECKS_MAX = 40

interface BookReadState {
  status: 'idle' | 'running' | 'stopped' | 'error'
  /** What's being done, in words. */
  doing: string
  /** Requests done and planned; more may come as things are found. */
  progress: { done: number; total: number }
  error: string
  /** Read the book: chapters changed since last time, or all of them with `fresh`. */
  run: (opts?: { fresh?: boolean }) => Promise<void>
  /** Stop; the chapters read so far are kept. */
  stop: () => void
  /** Put away the message about a stop or a problem. */
  reset: () => void
}

let abort: AbortController | null = null

const project = () => useProjectStore.getState().project
const saveRead = (fn: (read: BookRead) => BookRead) => useProjectStore.getState().setBookRead(fn)

/** The reply couldn't be read as what was asked for. */
const unreadable = (err: unknown) => err instanceof Error && err.message.startsWith("The model's reply")

/** Tell the writer in the chat, once the companion isn't in the middle of an answer. */
function tell(content: string, suggestions?: string[]) {
  const say = () =>
    useAiStore.setState((s) => ({ turns: [...s.turns, { id: crypto.randomUUID(), role: 'assistant', content, local: true, bookRead: true, suggestions, mood: 'happy', companionId: useCompanionStore.getState().activeId }] }))
  if (!useAiStore.getState().busy) return say()
  const stop = useAiStore.subscribe((s) => {
    if (s.busy) return
    stop()
    // After whatever finishing the answer still does to the conversation.
    queueMicrotask(say)
  })
}

const things = (n: number) => (n === 1 ? 'one thing' : `${n} things`)

/** Show the last read-through's finds in the chat again. */
export function showFindings() {
  const n = openFindings(project()).length
  tell(n ? `From my last read of the whole book, ${things(n)} to look at:` : 'Nothing left to look at from my last read of the whole book.')
}

/** The whole-book read-through: its progress, and running it. The notes and finds live in the project (`Project.bookRead`). */
export const useBookReadStore = create<BookReadState>()((set, get) => ({
  status: 'idle',
  doing: '',
  progress: { done: 0, total: 0 },
  error: '',

  async run({ fresh = false } = {}) {
    if (get().status === 'running') return
    const book = project().id
    const mine = new AbortController()
    abort = mine
    const { signal } = mine
    const missed: string[] = []
    set({ status: 'running', doing: 'Starting…', progress: { done: 0, total: 0 }, error: '' })
    const leaving = useProjectStore.subscribe((s) => {
      if (s.project.id !== book) mine.abort()
    })

    /** One request; null when its reply can't be read. */
    const ask = async <T,>(messages: ChatMessage[], read: (reply: string) => T): Promise<T | null> => {
      let reply = ''
      for await (const chunk of createProvider(useAiStore.getState().provider).streamChat({ messages, signal, temperature: 0.2, think: false })) reply += chunk
      signal.throwIfAborted()
      set((s) => ({ progress: { ...s.progress, done: s.progress.done + 1 } }))
      try {
        return read(reply)
      } catch (err) {
        if (unreadable(err)) return null
        throw err
      }
    }
    const plan = (more: number) => set((s) => ({ progress: { ...s.progress, total: s.progress.total + more } }))

    const { tokens: window } = await checkContextWindow()
    try {
      // 1. Read the chapters.
      const { written, changed } = toRead(project(), fresh)
      const pieces = new Map(changed.map((id) => [id, chapterPieces(chapterText(project(), id), window)]))
      // Each piece twice: for notes, and against its cards.
      plan([...pieces.values()].reduce((n, p) => n + p.length * 2, 0))
      for (const id of changed) {
        const now = project()
        const chapter = now.chapters[id]
        if (!chapter) continue
        set({ doing: `Reading “${chapter.title || 'Untitled'}”` })
        const text = chapterText(now, id)
        // Written on since the start: read as it is now.
        const parts = chapterPieces(text, window)
        plan((parts.length - pieces.get(id)!.length) * 2)
        const codex = codexWithAges(now, id)
        const pov = povContext(chapter, now.codex)?.text
        const read: ReadNote[][] = []
        let clear = true
        for (const [n, piece] of parts.entries()) {
          const about = buildContext({ codex, kinds: now.kinds, chapterText: piece, selection: '', tokenBudget: notesBudget(window) }).included
          const parse = (reply: string) => parseReadNotes(reply, piece, codex)
          const notes = await ask(noteMessages({ label: chapterLabel(now, id), pov, names: about.map((e) => e.name), part: n + 1, parts: parts.length }, piece), parse)
          const clashes = about.length ? await ask(clashMessages(chapterLabel(now, id), about.map((e) => formatEntry(e, now.kinds)), piece), parse) : []
          if (!about.length) plan(-1)
          if (notes || clashes) read.push([...(clashes ?? []).filter((c) => c.kind === 'card'), ...(notes ?? [])])
          if (!notes || !clashes) clear = false
        }
        // One that couldn't be read in full is used, but read again next time.
        if (!clear) missed.push(chapter.title || 'Untitled')
        saveRead((r) => ({ ...r, notes: { ...r.notes, [id]: { hash: clear ? textHash(text) : '', notes: keepNotes(read) } } }))
      }

      // 2. Compare what was noted.
      const now = project()
      const read: BookRead = now.bookRead ?? { notes: {}, findings: [] }
      const notes = allNotes(now, read)
      const { groups, trimmed } = noteGroups(now, notes, window)
      const pairs = groupPairs(groups)
      let open = openQuestions(now, notes, window)
      plan(pairs.length + (open.length ? groups.length + 1 : 0))
      set({ doing: 'Comparing the chapters' })
      const found: BookFinding[] = cardFindings(notes)
      for (const pair of pairs) found.push(...((await ask(compareMessages(now.title, pair), (reply) => parseCompared(reply, notes))) ?? []))

      // 3. Follow the questions it raises.
      const threads: BookFinding[] = []
      if (open.length) {
        set({ doing: 'Following the threads' })
        for (const [i, group] of groups.entries()) {
          if (!open.length) {
            plan(-(groups.length - i))
            break
          }
          const answered = await ask(answeredMessages(now, open, group), parseAnswered)
          if (answered) open = open.filter((n) => !answered.has(n.id))
        }
        if (open.length) threads.push(...((await ask(droppedMessages(now, open), (reply) => parseDropped(reply, open))) ?? []))
        else plan(-1)
      }

      // 4. Check each find against the text. What the writer set aside needs no second look.
      const all = mergeFindings([...found, ...threads], read.findings)
      const doubtful = all.filter((f) => f.kind !== 'thread' && f.status !== 'dismissed').slice(0, CHECKS_MAX)
      plan(doubtful.length)
      const wrong = new Set<Id>()
      for (const [n, f] of doubtful.entries()) {
        set({ doing: `Checking what I found (${n + 1} of ${doubtful.length})` })
        if ((await ask(checkMessages(project(), f), holds)) === false) wrong.add(f.id)
      }
      const kept = all.filter((f) => !wrong.has(f.id))
      saveRead((r) => ({
        // Decided on while it was being checked.
        findings: mergeFindings(kept, r.findings),
        notes: Object.fromEntries(Object.entries(r.notes).filter(([id]) => project().chapters[id])),
        readAt: new Date().toISOString(),
      }))
      set({ status: 'idle' })
      const n = openFindings(project()).length
      tell(
        [
          `I've read the whole book, ${written.length === 1 ? 'one chapter' : `${written.length} chapters`}${changed.length < written.length ? ` (${changed.length || 'none'} changed since last time)` : ''}. ${n ? `${n === 1 ? 'One thing' : `${n} things`} to look at. Some may be meant: you know your story better than I do.` : "Nothing tripped me up. That isn't proof there's nothing there, only that I didn't find it."}`,
          missed.length ? `Your model's notes on ${missed.length > 3 ? `${missed.length} chapters` : missed.map((t) => `“${t}”`).join(', ')} came back garbled in places, so I may have missed something there.` : '',
          huntScore(project()),
          trimmed ? "Your model can only take in a little at once, so I compared the main points of each chapter, not every detail. One with a larger context window sees more." : '',
        ]
          .filter(Boolean)
          .join('\n\n'),
        isSampleStory(project()) ? [ASK_ANSWERS] : undefined,
      )
    } catch (err) {
      if (signal.aborted) set({ status: project().id === book ? 'stopped' : 'idle' })
      else set({ status: 'error', error: modelErrorText(err) })
    } finally {
      leaving()
      if (abort === mine) abort = null
    }
  },

  stop: () => abort?.abort(),
  reset: () => {
    if (get().status !== 'running') set({ status: 'idle', error: '' })
  },
}))

/** Where words are in an open chapter. */
function rangeOf(editor: Editor, quote: string): { from: number; to: number } | null {
  let at: { from: number; to: number } | null = null
  editor.state.doc.descendants((node, pos) => {
    if (at || !node.isTextblock) return !at
    const found = locateQuote(node.textBetween(0, node.content.size, undefined, '￼'), quote)
    if (found) at = { from: pos + 1 + found.from, to: pos + 1 + found.to }
    return false
  })
  return at
}

/** Open a chapter at a place a find points to. */
export async function goToPlace(chapterId: Id, quote: string) {
  const editor = await editorFor(chapterId)
  const at = editor && quote && rangeOf(editor, quote)
  if (at) await openChapterAt(chapterId, at.from, at.to)
}

const setStatus = (ids: Id[], status: BookFinding['status']) => saveRead((r) => ({ ...r, findings: r.findings.map((f) => (ids.includes(f.id) ? { ...f, status } : f)) }))

/** Set a find aside: it stays away in later reads too. */
export const dismissFinding = (id: Id) => setStatus([id], 'dismissed')

/** Bring back every find that was set aside. */
export const restoreFindings = (from: Project) => setStatus((from.bookRead?.findings ?? []).filter((f) => f.status === 'dismissed').map((f) => f.id), undefined)

/**
 * Leave a find as a comment in the margin, at the last of its places that's still there.
 * @returns false when none of its words are in the book any more.
 */
export async function noteFinding(finding: BookFinding): Promise<boolean> {
  const order = project().chapterOrder
  const places = finding.places.filter((p) => p.quote && chapterText(project(), p.chapterId).includes(p.quote)).sort((a, b) => order.indexOf(b.chapterId) - order.indexOf(a.chapterId))
  if (!places.length) return false
  const editor = await editorFor(places[0].chapterId)
  const at = editor && rangeOf(editor, places[0].quote)
  if (!editor || !at) return false
  useCommentsStore.getState().set({ shown: true })
  addComments(editor, [{ ...at, text: finding.note }], useCompanionStore.getState().active().id)
  setStatus([finding.id], 'noted')
  await openChapterAt(places[0].chapterId, at.to)
  return true
}
