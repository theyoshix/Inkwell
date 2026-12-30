/**
 * The Layout view's state: which page is open, what's selected on it, and an
 * undo of its own. (The project's undo leaves the text alone, and the
 * writing page's belongs to that page.)
 */
import { create } from 'zustand'
import type { Chapter, Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'

/** A block of a chapter: which one, counting from 0. */
export interface Spot {
  chapter: Id
  block: number
}

/** Chapters' text, by id. */
type Texts = Record<Id, Chapter['content']>

interface Edit {
  label: string
  before: Texts
  after: Texts
  /** What was selected before it. */
  selected: Spot | null
  /** The next change with the same key joins this one (typing a caption). */
  key?: string
}

/** A chapter to turn to. */
interface Toward {
  chapter: Id
  /** Stay on the page that's open if it's already in that chapter. */
  keep?: boolean
}

interface LayoutState {
  /** Shown as a printed book, or an e-book. */
  mode: 'print' | 'ebook'
  /** In print, whether two pages lie open or one. Null: two where there's room to read them. */
  facing: boolean | null
  /** How large a printed page is shown: 1 is its real size, null as large as fits. */
  zoom: number | null
  /** Whether the settings beside the pages are open. Null: where there's room for them. */
  panel: boolean | null
  /** The page open in print, from 0. */
  page: number
  selected: Spot | null
  /** A block whose page should be turned to once the pages are set. */
  follow: Spot | null
  /** A chapter to turn to, once it's in the pages. */
  toward: Toward | null
  /** The chapter that's open. Null in what comes before the first. */
  chapter: Id | null
  past: Edit[]
  future: Edit[]
  set: (patch: Partial<Pick<LayoutState, 'mode' | 'facing' | 'zoom' | 'panel' | 'page' | 'selected' | 'follow' | 'toward' | 'chapter'>>) => void
  /** Open the view with a block selected, on its page. */
  showAt: (spot: Spot) => void
  /** Put chapters' new text in the project, as one step. */
  edit: (label: string, after: Texts, selected: Spot | null, key?: string) => void
  /** Undo or redo. False when there's nothing to, or the text has been changed elsewhere since. */
  step: (way: 'undo' | 'redo') => boolean
}

const START = { page: 0, selected: null, follow: null, toward: null, chapter: null, past: [], future: [] }

const write = (texts: Texts) =>
  useProjectStore.getState().changeProse((p) => ({ ...p, chapters: { ...p.chapters, ...Object.fromEntries(Object.entries(texts).map(([id, content]) => [id, { ...p.chapters[id], content }])) } }))

/** Whether the project's text is still as an edit left it (or found it). */
const isNow = (texts: Texts) => {
  const { chapters } = useProjectStore.getState().project
  return Object.entries(texts).every(([id, content]) => chapters[id]?.content === content)
}

/** The Layout view's store. */
export const useLayoutStore = create<LayoutState>()((set, get) => ({
  mode: 'print',
  facing: null,
  zoom: null,
  panel: null,
  ...START,
  set: (patch) => set(patch),
  showAt: (spot) => {
    set({ selected: spot, follow: spot, toward: null })
    useWorkspaceStore.getState().showLayout()
  },
  edit: (label, after, selected, key) => {
    const { chapters } = useProjectStore.getState().project
    const last = get().past.at(-1)
    const joins = !!key && last?.key === key && isNow(last.after)
    const edit: Edit = joins && last ? { ...last, after } : { label, before: Object.fromEntries(Object.keys(after).map((id) => [id, chapters[id].content])), after, selected: get().selected, key }
    write(after)
    set((s) => ({ past: [...(joins ? s.past.slice(0, -1) : s.past), edit].slice(-100), future: [], selected, follow: selected }))
  },
  step: (way) => {
    const { past, future } = get()
    const edit = (way === 'undo' ? past : future).at(-1)
    if (!edit) return false
    const [from, to] = way === 'undo' ? [edit.after, edit.before] : [edit.before, edit.after]
    if (!isNow(from)) {
      set({ past: [], future: [] })
      return false
    }
    write(to)
    const selected = way === 'undo' ? edit.selected : null
    set(way === 'undo' ? { past: past.slice(0, -1), future: [...future, edit], selected, follow: selected } : { past: [...past, edit], future: future.slice(0, -1), selected, follow: null })
    return true
  },
}))

// Layout opens at the chapter last written in or opened, on the page it was left at if that's in it.
useWorkspaceStore.subscribe((state, prev) => {
  const { activeChapterId: chapter, view } = state
  if (chapter && (chapter !== prev.activeChapterId || (view === 'write' && prev.view !== 'write'))) useLayoutStore.setState({ toward: { chapter, keep: true } })
})

/** Go to a chapter: its first page in Layout, or else the writing page. */
export function showChapter(id: Id): void {
  const ws = useWorkspaceStore.getState()
  if (ws.view !== 'layout') return ws.openChapter(id)
  useWorkspaceStore.setState({ activeChapterId: id, selection: '' })
  useLayoutStore.setState({ toward: { chapter: id }, follow: null, selected: null })
}

// Another project: nothing here is about it.
useProjectStore.subscribe((state, prev) => {
  if (state.project.id !== prev.project.id) useLayoutStore.setState(START)
})
