/**
 * Tidying a selection of cards: line them up, align their edges or centres,
 * spread them out evenly, or lay them out in a grid. Pure: takes where the
 * cards are and how big, returns where they go. Cards keep their order (left
 * to right for rows, top to bottom for columns, reading order for grids), so
 * tidying never shuffles what the writer arranged.
 */
import type { Id } from '@/domain/types'
import type { Box } from './regions'

/** The ways to tidy a selection. */
export type TidyAction =
  | 'row'
  | 'column'
  | 'grid'
  | 'align-left'
  | 'align-top'
  | 'align-center-x'
  | 'align-center-y'
  | 'spread-x'
  | 'spread-y'

/** Space between cards laid out in a row, column or grid (canvas units). */
export const TIDY_GAP = 24

type Card = Box & { id: Id }
type Positions = Record<Id, { x: number; y: number }>

const byX = (a: Card, b: Card) => a.x - b.x || a.y - b.y
const byY = (a: Card, b: Card) => a.y - b.y || a.x - b.x

/** Where each card goes. Fewer than two cards: nothing to tidy. */
export function tidy(cards: Card[], action: TidyAction): Positions {
  if (cards.length < 2) return {}
  const left = Math.min(...cards.map((c) => c.x))
  const top = Math.min(...cards.map((c) => c.y))
  const out: Positions = {}

  switch (action) {
    case 'row': {
      let x = left
      for (const c of [...cards].sort(byX)) {
        out[c.id] = { x, y: top }
        x += c.w + TIDY_GAP
      }
      return out
    }
    case 'column': {
      let y = top
      for (const c of [...cards].sort(byY)) {
        out[c.id] = { x: left, y }
        y += c.h + TIDY_GAP
      }
      return out
    }
    case 'grid': {
      // Reading order: rows of cards whose tops are close count as one line.
      const lines: Card[][] = []
      for (const c of [...cards].sort(byY)) {
        const line = lines.find((l) => Math.abs(l[0].y - c.y) < Math.max(l[0].h, c.h) / 2)
        if (line) line.push(c)
        else lines.push([c])
      }
      const ordered = lines.flatMap((l) => l.sort(byX))
      const columns = Math.ceil(Math.sqrt(ordered.length))
      const cellW = Math.max(...cards.map((c) => c.w)) + TIDY_GAP
      const cellH = Math.max(...cards.map((c) => c.h)) + TIDY_GAP
      ordered.forEach((c, i) => {
        out[c.id] = { x: left + (i % columns) * cellW, y: top + Math.floor(i / columns) * cellH }
      })
      return out
    }
    case 'align-left':
      for (const c of cards) out[c.id] = { x: left, y: c.y }
      return out
    case 'align-top':
      for (const c of cards) out[c.id] = { x: c.x, y: top }
      return out
    case 'align-center-x': {
      // One vertical line through the centres: the middle of the selection.
      const right = Math.max(...cards.map((c) => c.x + c.w))
      const mid = (left + right) / 2
      for (const c of cards) out[c.id] = { x: mid - c.w / 2, y: c.y }
      return out
    }
    case 'align-center-y': {
      const bottom = Math.max(...cards.map((c) => c.y + c.h))
      const mid = (top + bottom) / 2
      for (const c of cards) out[c.id] = { x: c.x, y: mid - c.h / 2 }
      return out
    }
    case 'spread-x':
    case 'spread-y': {
      // The outermost cards stay; the ones between get equal gaps.
      const across = action === 'spread-x'
      const sorted = [...cards].sort(across ? byX : byY)
      const first = sorted[0]
      const last = sorted[sorted.length - 1]
      const start = across ? first.x : first.y
      const end = across ? last.x + last.w : last.y + last.h
      const used = sorted.reduce((sum, c) => sum + (across ? c.w : c.h), 0)
      const gap = (end - start - used) / (sorted.length - 1)
      let at = start
      for (const c of sorted) {
        out[c.id] = across ? { x: at, y: c.y } : { x: c.x, y: at }
        at += (across ? c.w : c.h) + gap
      }
      return out
    }
  }
}
