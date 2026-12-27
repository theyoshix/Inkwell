/**
 * Back and forward, worked out without stores: the places the writer has
 * been this session, like a browser's history. A place is a chapter in the
 * writing view (with where the caret was), the canvas (with where it was
 * looking and the card that was open or jumped to), or one of the other
 * views. historyStore.ts records them and goes back to them.
 */
import type { Id } from '@/domain/types'
import type { CanvasView } from '@/ui/sky/canvasView'

/** Views that are a place on their own (the writing view and canvas carry more). */
export type ViewPlace = 'outline' | 'timeline' | 'grid' | 'ideas' | 'layout' | 'read'

/** Somewhere the writer has been. */
export type Place =
  | { kind: 'chapter'; chapterId: Id; /** Where the caret was when they left. */ pos?: number }
  | {
      kind: 'canvas'
      /** The card that was open in the inspector or jumped to, if any. */
      entryId: Id | null
      /** Whether that card was open in the inspector (not just jumped to). */
      inspected: boolean
      /** Where the canvas was looking when they left. */
      viewport?: CanvasView
    }
  | { kind: 'view'; view: ViewPlace }

/** Where the writer has been, where they are, and where they went back from. */
export interface History {
  back: Place[]
  current: Place | null
  forward: Place[]
}

/** No history yet. */
export const NO_HISTORY: History = { back: [], current: null, forward: [] }

/** The most places kept behind (and ahead). */
export const MAX_PLACES = 50

/** Whether two places are the same spot (details like the caret aside). */
export function samePlace(a: Place | null, b: Place | null): boolean {
  if (!a || !b || a.kind !== b.kind) return false
  if (a.kind === 'chapter') return a.chapterId === (b as typeof a).chapterId
  if (a.kind === 'canvas') return a.entryId === (b as typeof a).entryId
  return a.view === (b as typeof a).view
}

/**
 * The history after going to `place`. The same spot again just updates the
 * current place; on the canvas, a card closed again (`entryId` null) or a
 * card replacing the bare canvas just arrived at doesn't make a new step
 * either (`replace`). Going somewhere new clears what's ahead.
 */
export function visit(h: History, place: Place, { replace = false, max = MAX_PLACES } = {}): History {
  if (!h.current) return { ...h, current: place }
  if (replace || samePlace(h.current, place)) return { ...h, current: place }
  return { back: [...h.back, h.current].slice(-max), current: place, forward: [] }
}

/**
 * Keep the details of where the writer is now on the current place: the
 * caret in the same chapter, or the camera anywhere on the canvas (a card
 * jumped to keeps the view the writer then moved to). With no current
 * place yet, `here` becomes it.
 */
export function refresh(h: History, here: Place | null): History {
  const cur = h.current
  if (!here) return h
  if (!cur) return { ...h, current: here }
  if (cur.kind === 'chapter' && here.kind === 'chapter' && cur.chapterId === here.chapterId) return { ...h, current: { ...cur, pos: here.pos } }
  if (cur.kind === 'canvas' && here.kind === 'canvas') return { ...h, current: { ...cur, viewport: here.viewport } }
  return h
}

/**
 * One step back (-1) or forward (1), skipping places that are gone
 * (`exists`: a deleted chapter, say). Null when there's nowhere to go.
 */
export function step(h: History, dir: -1 | 1, exists: (p: Place) => boolean): { history: History; place: Place } | null {
  // Places that are gone are dropped on the way past.
  const from = dir === -1 ? [...h.back] : [...h.forward]
  const here = h.current ? [h.current] : []
  while (from.length) {
    const place = dir === -1 ? from.pop()! : from.shift()!
    if (!exists(place)) continue
    return dir === -1
      ? { place, history: { back: from, current: place, forward: [...here, ...h.forward] } }
      : { place, history: { back: [...h.back, ...here], current: place, forward: from } }
  }
  return null
}
