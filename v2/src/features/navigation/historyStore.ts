import { create } from 'zustand'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { editorBridge } from '@/features/editor/editorBridge'
import { openChapterAt } from '@/features/editor/openEditor'
import { useCanvasViewStore } from '@/ui/sky/canvasView'
import { NO_HISTORY, refresh, samePlace, step, visit, type History, type Place } from './history'

interface HistoryStore extends History {
  /** Go back to the last place. False when there's nowhere to go. */
  goBack: () => boolean
  /** Go forward again after going back. False when there's nowhere to go. */
  goForward: () => boolean
}

type Workspace = ReturnType<typeof useWorkspaceStore.getState>

/** The place a workspace state shows, without details. */
function placeOf(ws: Workspace): Place | null {
  switch (ws.view) {
    case 'write':
      return ws.activeChapterId ? { kind: 'chapter', chapterId: ws.activeChapterId } : null
    case 'canvas':
      return { kind: 'canvas', entryId: ws.inspectedEntryId, inspected: ws.inspectedEntryId !== null }
    default:
      return { kind: 'view', view: ws.view }
  }
}

/** Where the writer is in `ws`, with the caret or camera as they are right now. */
function here(ws: Workspace): Place | null {
  const place = placeOf(ws)
  if (place?.kind === 'chapter') {
    const editor = editorBridge.get()
    return editor ? { ...place, pos: editor.state.selection.from } : place
  }
  if (place?.kind === 'canvas') {
    const { x, y, zoom } = useCanvasViewStore.getState()
    return { ...place, viewport: { x, y, zoom } }
  }
  return place
}

// True while going back or forward, so the moves that makes aren't recorded as new places.
let applying = false
// A burst of changes (one click can open the canvas, jump to a card and inspect it): where it started and ended up.
let pending: { start: Place | null; place: Place } | null = null

const exists = (place: Place) => place.kind !== 'chapter' || !!useProjectStore.getState().project.chapters[place.chapterId]

/** Show a place again. */
function apply(place: Place) {
  applying = true
  try {
    const ws = useWorkspaceStore.getState()
    if (place.kind === 'chapter') {
      if (place.pos === undefined) ws.openChapter(place.chapterId)
      else void openChapterAt(place.chapterId, place.pos)
    } else if (place.kind === 'canvas') {
      const card = place.entryId && useProjectStore.getState().project.codex[place.entryId] ? place.entryId : null
      ws.requestViewport(place.viewport ?? null)
      useWorkspaceStore.setState({ view: 'canvas', inspectedEntryId: place.inspected ? card : null })
      if (!place.viewport && card) ws.focusCard(card)
    } else useWorkspaceStore.setState({ view: place.view })
  } finally {
    applying = false
  }
}

/** Record the place a burst of changes ended at. */
function flush() {
  if (!pending) return
  const { start, place } = pending
  pending = null
  // Closing the card on the canvas is the same stop, not a new one.
  const replace = place.kind === 'canvas' && place.entryId === null && start?.kind === 'canvas'
  useHistoryStore.setState(visit(useHistoryStore.getState(), place, { replace }))
}

/**
 * Back and forward through the places visited this session: chapters (and
 * where the caret was), canvas spots and cards, and the other views (see
 * history.ts). Not saved; a different project starts afresh.
 */
export const useHistoryStore = create<HistoryStore>()((set, get) => {
  const go = (dir: -1 | 1) => {
    flush()
    const h = refresh(get(), here(useWorkspaceStore.getState()))
    const moved = step(h, dir, exists)
    if (!moved) {
      set(h)
      return false
    }
    set(moved.history)
    apply(moved.place)
    return true
  }
  return { ...NO_HISTORY, goBack: () => go(-1), goForward: () => go(1) }
})

// Every move to a new place is recorded, once per burst of changes.
useWorkspaceStore.subscribe((state, prev) => {
  if (applying) return
  const before = placeOf(prev)
  const after = placeOf(state)
  const jumped = state.view === 'canvas' && state.focusCardId !== null && state.focusCardId !== prev.focusCardId
  let place: Place | null = null
  if (jumped) place = { kind: 'canvas', entryId: state.focusCardId, inspected: state.inspectedEntryId === state.focusCardId }
  else if (after && (!samePlace(before, after) || (after.kind === 'canvas' && before?.kind === 'canvas' && after.inspected !== before.inspected))) place = after
  if (!place) return
  if (!pending) {
    // The first change of a burst: keep where the writer was (caret, camera) before it's gone.
    useHistoryStore.setState(refresh(useHistoryStore.getState(), here(prev)))
    queueMicrotask(flush)
  }
  pending = { start: pending ? pending.start : before, place }
})

// A different project starts with no history.
useProjectStore.subscribe((state, prev) => {
  if (state.project.id === prev.project.id) return
  pending = null
  useHistoryStore.setState(NO_HISTORY)
})
