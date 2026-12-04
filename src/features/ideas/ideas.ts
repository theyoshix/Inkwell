/**
 * The ideas board's changes, as pure functions on the board (see
 * `IdeasBoard`): the store applies them through `updateIdeas`, so each is one
 * undo step. Tested without the store.
 */
import { newId, type Id, type IdeaCard, type IdeasBoard, type RegionColor } from '@/domain/types'

/** A board with nothing on it. */
export const EMPTY_BOARD: IdeasBoard = { cards: {}, positions: {}, links: [] }

/** Room an idea card takes when placing new ones (its width plus a gap, and a typical height). */
export const SLOT = { w: 250, h: 150 }

/** Cards per row when ideas are placed in a block. */
const PER_ROW = 4

/**
 * Where to put `count` new ideas: in rows below everything on the board, or
 * from `at` when given (a double-click on the board).
 */
export function freeSpots(board: IdeasBoard, count: number, at?: { x: number; y: number }): { x: number; y: number }[] {
  const all = Object.values(board.positions)
  const origin = at ?? { x: all.length ? Math.min(...all.map((p) => p.x)) : 0, y: all.length ? Math.max(...all.map((p) => p.y)) + SLOT.h : 0 }
  return Array.from({ length: count }, (_, i) => ({ x: origin.x + (i % PER_ROW) * SLOT.w, y: origin.y + Math.floor(i / PER_ROW) * SLOT.h }))
}

/** Add ideas, placed together; returns the board and their ids. */
export function addIdeas(board: IdeasBoard, texts: string[], author: IdeaCard['author'], at?: { x: number; y: number }): { board: IdeasBoard; ids: Id[] } {
  const spots = freeSpots(board, texts.length, at)
  const cards = { ...board.cards }
  const positions = { ...board.positions }
  const ids = texts.map((text, i) => {
    const id = newId('id')
    cards[id] = { id, text, author }
    positions[id] = spots[i]
    return id
  })
  return { board: { ...board, cards, positions }, ids }
}

/** Change an idea's text or tint. */
export function editIdea(board: IdeasBoard, id: Id, patch: Partial<Pick<IdeaCard, 'text' | 'color'>>): IdeasBoard {
  const card = board.cards[id]
  if (!card) return board
  const next = { ...card, ...patch }
  if (next.color === 'plain') delete next.color
  return { ...board, cards: { ...board.cards, [id]: next } }
}

/** Move ideas (one drag of one card or a selection). */
export function moveIdeas(board: IdeasBoard, moved: Record<Id, { x: number; y: number }>): IdeasBoard {
  const known = Object.entries(moved).filter(([id]) => board.cards[id])
  return known.length ? { ...board, positions: { ...board.positions, ...Object.fromEntries(known) } } : board
}

/** Link two ideas (no self-links or repeats, either way round). */
export function linkIdeas(board: IdeasBoard, from: Id, to: Id): IdeasBoard {
  if (from === to || !board.cards[from] || !board.cards[to]) return board
  if (board.links.some((l) => (l.from === from && l.to === to) || (l.from === to && l.to === from))) return board
  return { ...board, links: [...board.links, { id: newId('il'), from, to }] }
}

/** Remove links by id. */
export function unlinkIdeas(board: IdeasBoard, linkIds: Id[]): IdeasBoard {
  const gone = new Set(linkIds)
  const links = board.links.filter((l) => !gone.has(l.id))
  return links.length === board.links.length ? board : { ...board, links }
}

/** Bin ideas, with their links. */
export function removeIdeas(board: IdeasBoard, ids: Id[]): IdeasBoard {
  const gone = new Set(ids.filter((id) => board.cards[id]))
  if (!gone.size) return board
  const cards = Object.fromEntries(Object.entries(board.cards).filter(([id]) => !gone.has(id)))
  const positions = Object.fromEntries(Object.entries(board.positions).filter(([id]) => !gone.has(id)))
  return { cards, positions, links: board.links.filter((l) => !gone.has(l.from) && !gone.has(l.to)) }
}

/** The tints an idea can take; same names and colors as regions. */
export const IDEA_COLORS: readonly RegionColor[] = ['plain', 'rose', 'amber', 'green', 'violet', 'blue']

/**
 * A name for a codex entry made from an idea: its first line, without a
 * trailing full stop, up to a few words.
 */
export function nameFromIdea(text: string): string {
  const first = text.trim().split('\n')[0].replace(/[.!?:;,]+$/, '').trim()
  const words = first.split(/\s+/)
  return words.length > 6 ? `${words.slice(0, 6).join(' ')}…` : first
}
