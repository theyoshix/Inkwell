import { create } from 'zustand'
import type { Id } from '@/domain/types'
import { useAiStore } from '@/features/ai/aiStore'
import { createProvider, modelErrorText } from '@/features/ai/providers'
import { useAvatarStore } from '@/features/lunaris/avatarStore'
import { companionPrompt } from '@/features/lunaris/companion'
import { useCompanionStore } from '@/features/lunaris/companionStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { localDay } from '@/features/stats/stats'
import { docToText } from '@/lib/text/words'
import { usePrefsStore } from '@/ui/prefs/prefsStore'
import { chapterChanges, parseWrapUp, worthWrapping, wrapUpMessages, wrapUpNote } from './wrapUp'

interface WrapUpState {
  status: 'idle' | 'thinking' | 'ready' | 'error'
  chapterId: Id | null
  title: string
  day: string
  /** Who summed it up: the companion's name. */
  by: string
  lines: string[]
  /** The note it was kept as, once kept. */
  noteId: Id | null
  error?: string
  /** Keep the summary as a note on the story map. */
  keep: () => void
  /** Put the summary away (a kept note stays). */
  dismiss: () => void
}

const IDLE: Omit<WrapUpState, 'keep' | 'dismiss'> = { status: 'idle', chapterId: null, title: '', day: '', by: '', lines: [], noteId: null, error: undefined }

/** The current wrap-up, if any, in the companion's panel. */
export const useWrapUpStore = create<WrapUpState>((set, get) => ({
  ...IDLE,
  keep() {
    const { title, day, lines, noteId } = get()
    if (noteId || !lines.length) return
    set({ noteId: useProjectStore.getState().addNote(wrapUpNote(title, day, lines)) })
  },
  dismiss() {
    abort?.abort()
    set(IDLE)
  },
}))

/**
 * Each chapter's text when it was first opened today (or when it was last
 * summed up), kept in memory only. Never saved, and gone when the app closes.
 */
const baselines = new Map<Id, { day: string; text: string }>()

let abort: AbortController | null = null

/** Remember how a chapter reads now, unless today's starting point is already known. */
function noteOpened(chapterId: Id) {
  const chapter = useProjectStore.getState().project.chapters[chapterId]
  if (!chapter) return
  const day = localDay()
  if (baselines.get(chapterId)?.day !== day) baselines.set(chapterId, { day, text: docToText(chapter.content) })
}

/** The writer left a chapter: sum up today's changes there, if that's switched on. */
function noteLeft(chapterId: Id) {
  if (usePrefsStore.getState().sessionWrapUp) sumUpToday(chapterId)
}

/**
 * Sum up what changed in a chapter today (since it was opened, or last summed up).
 * @returns false when there isn't enough to sum up.
 */
export function sumUpToday(chapterId: Id): boolean {
  const chapter = useProjectStore.getState().project.chapters[chapterId]
  const base = baselines.get(chapterId)
  if (!chapter || !base || base.day !== localDay()) return false
  const text = docToText(chapter.content)
  const found = chapterChanges(base.text, text)
  if (!worthWrapping(found)) return false
  // Next time, only what changes after this.
  baselines.set(chapterId, { day: base.day, text })
  void sumUp(chapterId, chapter.title || 'Untitled chapter', base, found.changes)
  return true
}

async function sumUp(chapterId: Id, title: string, base: { day: string; text: string }, changes: ReturnType<typeof chapterChanges>['changes']) {
  abort?.abort()
  const mine = new AbortController()
  abort = mine
  const companion = useCompanionStore.getState().active()
  useWrapUpStore.setState({ ...IDLE, status: 'thinking', chapterId, title, day: base.day, by: companion.name })
  const setMood = useAvatarStore.getState().setMood
  setMood('thinking')
  try {
    let reply = ''
    const messages = wrapUpMessages(companionPrompt(companion), title, changes)
    for await (const chunk of createProvider(useAiStore.getState().provider).streamChat({ messages, signal: mine.signal, temperature: 0.5, maxTokens: 300 })) reply += chunk
    if (mine.signal.aborted) return
    const lines = parseWrapUp(reply)
    useWrapUpStore.setState(lines.length ? { status: 'ready', lines } : { status: 'error', error: "The reply came back empty. Nothing's lost; it'll try again next time you leave the chapter." })
    setMood(lines.length ? 'talking' : 'idle')
  } catch (err) {
    if (mine.signal.aborted) return
    // Put the starting point back, so these changes are summed up next time.
    baselines.set(chapterId, base)
    useWrapUpStore.setState({ status: 'error', error: modelErrorText(err) })
    setMood('concerned')
  } finally {
    if (abort === mine) abort = null
    setTimeout(() => useAvatarStore.getState().setMood('idle'), 2500)
  }
}

/** The chapter open for writing in a workspace state, if any. */
const writing = (s: { view: string; activeChapterId: Id | null }) => (s.view === 'write' ? s.activeChapterId : null)

const start = writing(useWorkspaceStore.getState())
if (start) noteOpened(start)

useWorkspaceStore.subscribe((s, prev) => {
  const now = writing(s)
  const was = writing(prev)
  if (now === was) return
  if (now) noteOpened(now)
  if (was) noteLeft(was)
})

// Another project: its chapters start fresh.
useProjectStore.subscribe((s, prev) => {
  if (s.project.id !== prev.project.id) baselines.clear()
})
