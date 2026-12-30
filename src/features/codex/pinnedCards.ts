/**
 * Floating cards: entry dossiers pinned over the app, to keep a character or
 * place in view while you write or arrange (Voss and Mira side by side while
 * writing their scene). Themed panels, not OS windows. They stay open across
 * every view, collapse to a tab, and are remembered per project (localStorage
 * `inkwell:pinned:<project id>`: layout only, never story content).
 */
import { create } from 'zustand'
import type { Id } from '@/domain/types'
import { besideOf } from '@/features/canvas/beside'
import { cardRoom, lastClicked } from './clicked'

/** A pinned card: which entry, where, how big, and whether it's folded down to a tab. */
export interface PinnedCard {
  entryId: Id
  x: number
  y: number
  w: number
  h: number
  collapsed: boolean
  /** Its place among the tabs, from the first time it's folded: it keeps it while open, to go back to. */
  tab?: number
}

/** Cards in the order of their tabs. */
export const inTabOrder = (cards: PinnedCard[]): PinnedCard[] => [...cards].sort((a, b) => (a.tab ?? Infinity) - (b.tab ?? Infinity) || 0)

/** Put a card's tab before another's, or last. */
export function moveTabBefore(cards: PinnedCard[], entryId: Id, before: Id | null): PinnedCard[] {
  const order = inTabOrder(cards.filter((c) => c.collapsed || c.tab !== undefined)).map((c) => c.entryId)
  const others = order.filter((id) => id !== entryId)
  const at = before === null ? -1 : others.indexOf(before)
  others.splice(at === -1 ? others.length : at, 0, entryId)
  return cards.map((c) => (others.includes(c.entryId) ? { ...c, tab: others.indexOf(c.entryId) } : c))
}

/** A rectangle in screen pixels. */
export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/** A new card's size. */
export const CARD_SIZE = { w: 330, h: 520 }
/** The smallest a card can be resized to. */
export const CARD_MIN = { w: 240, h: 180 }
/** Within this distance of the window's edge, a card snaps to it. */
export const SNAP = 24
/** The gap a snapped card keeps from the edge. */
export const EDGE_GAP = 12
/** How far each new card steps down and left from the last. */
const CASCADE = 28

/**
 * Where a new card goes: beside what was clicked (`from`), or at the right of
 * the room when nothing was or there's no space by it. One that would
 * land right on an open card steps down and left from it.
 */
export function placeNew(open: Rect[], room: Rect, from: Rect | null, size = CARD_SIZE): Rect {
  const h = Math.max(CARD_MIN.h, Math.min(size.h, room.h))
  const w = Math.max(CARD_MIN.w, Math.min(size.w, room.w))
  const spot = from && besideOf(from, { w, h }, room)
  let { x, y } = spot ?? { x: Math.max(room.x, room.x + room.w - w), y: Math.max(room.y, Math.min(room.y + 48, room.y + room.h - h)) }
  for (let i = 0; i < 8 && open.some((c) => Math.abs(c.x - x) < CASCADE / 2 && Math.abs(c.y - y) < CASCADE / 2); i++) {
    x = Math.max(room.x, x - CASCADE)
    y = Math.max(room.y, Math.min(y + CASCADE, room.y + room.h - h))
  }
  return { x, y, w, h }
}

/** A side or corner a card is resized from, by the compass. */
export type Edge = 'e' | 's' | 'w' | 'se' | 'sw'

/** A card with one of its edges dragged this far. The opposite edge stays put, and it never gets smaller than CARD_MIN. */
export function resized(r: Rect, edge: Edge, dx: number, dy: number): Rect {
  const h = edge.includes('s') ? Math.max(CARD_MIN.h, r.h + dy) : r.h
  if (edge.includes('w')) {
    const w = Math.max(CARD_MIN.w, r.w - dx)
    return { x: r.x + r.w - w, y: r.y, w, h }
  }
  return { ...r, w: edge.includes('e') ? Math.max(CARD_MIN.w, r.w + dx) : r.w, h }
}

/** Keep a card on screen, and snap it to any edge it was let go near. */
export function settleRect(r: Rect, viewport: { w: number; h: number }): Rect {
  const w = Math.max(CARD_MIN.w, Math.min(r.w, viewport.w - 2 * EDGE_GAP))
  const h = Math.max(CARD_MIN.h, Math.min(r.h, viewport.h - 2 * EDGE_GAP))
  let x = Math.min(Math.max(r.x, EDGE_GAP), viewport.w - w - EDGE_GAP)
  let y = Math.min(Math.max(r.y, EDGE_GAP), viewport.h - h - EDGE_GAP)
  if (x - EDGE_GAP < SNAP) x = EDGE_GAP
  if (viewport.w - (x + w) - EDGE_GAP < SNAP) x = viewport.w - w - EDGE_GAP
  if (y - EDGE_GAP < SNAP) y = EDGE_GAP
  if (viewport.h - (y + h) - EDGE_GAP < SNAP) y = viewport.h - h - EDGE_GAP
  return { x, y, w, h }
}

const storageKey = (projectId: string) => `inkwell:pinned:${projectId}`

/** Read a project's pinned cards, dropping anything malformed. */
export function readPinned(raw: string | null): PinnedCard[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(list)) return []
    return list.filter(
      (c): c is PinnedCard =>
        !!c && typeof c.entryId === 'string' && ['x', 'y', 'w', 'h'].every((k) => typeof c[k] === 'number' && Number.isFinite(c[k])),
    ).map(({ tab, ...c }) => ({ ...c, collapsed: !!c.collapsed, ...(Number.isFinite(tab) && { tab }) }))
  } catch {
    return []
  }
}

interface FloatingState {
  projectId: string | null
  /** Open cards, front-most last. */
  cards: PinnedCard[]
  /** Show these cards (another project opened). */
  load: (projectId: string) => void
  /** Pin an entry's card beside what was clicked, or right at `at` (or bring it forward and unfold it if it's already pinned). */
  pin: (entryId: Id, at?: Rect) => void
  unpin: (entryId: Id) => void
  /** Move or resize a card (settled on screen, snapped to edges). */
  place: (entryId: Id, rect: Rect) => void
  setCollapsed: (entryId: Id, collapsed: boolean) => void
  /** Move a folded card's tab before another's, or to the end. */
  moveTab: (entryId: Id, before: Id | null) => void
  /** Bring a card to the front. */
  raise: (entryId: Id) => void
}

const viewport = () => ({ w: window.innerWidth, h: window.innerHeight })

/** The pinned cards of the open project. */
export const useFloatingCards = create<FloatingState>()((set, get) => {
  const save = () => {
    const { projectId, cards } = get()
    if (!projectId) return
    try {
      localStorage.setItem(storageKey(projectId), JSON.stringify(cards))
    } catch {
      // storage unavailable: cards stay for this session
    }
  }
  const update = (fn: (cards: PinnedCard[]) => PinnedCard[]) => {
    set((s) => ({ cards: fn(s.cards) }))
    save()
  }

  return {
    projectId: null,
    cards: [],
    load: (projectId) => {
      let raw: string | null = null
      try {
        raw = localStorage.getItem(storageKey(projectId))
      } catch {
        raw = null
      }
      // As they were left, even if this window is smaller: they're fitted to it when drawn.
      set({ projectId, cards: readPinned(raw) })
    },
    pin: (entryId, at) => {
      const existing = get().cards.find((c) => c.entryId === entryId)
      if (existing) return update((cards) => [...cards.filter((c) => c !== existing), { ...existing, collapsed: false }])
      update((cards) => [...cards, { entryId, ...(at ? settleRect(at, viewport()) : placeNew(cards.filter((c) => !c.collapsed), cardRoom(), lastClicked())), collapsed: false }])
    },
    unpin: (entryId) => update((cards) => cards.filter((c) => c.entryId !== entryId)),
    place: (entryId, rect) => update((cards) => cards.map((c) => (c.entryId === entryId ? { ...c, ...settleRect(rect, viewport()) } : c))),
    setCollapsed: (entryId, collapsed) =>
      update((cards) => {
        const card = cards.find((c) => c.entryId === entryId)
        if (!card) return cards
        const tab = card.tab ?? (collapsed ? Math.max(-1, ...cards.map((c) => c.tab ?? -1)) + 1 : undefined)
        return [...cards.filter((c) => c !== card), { ...card, collapsed, ...(tab !== undefined && { tab }) }]
      }),
    moveTab: (entryId, before) => update((cards) => moveTabBefore(cards, entryId, before)),
    raise: (entryId) => {
      const cards = get().cards
      if (cards.at(-1)?.entryId === entryId) return
      update((list) => {
        const card = list.find((c) => c.entryId === entryId)
        return card ? [...list.filter((c) => c !== card), card] : list
      })
    },
  }
})
