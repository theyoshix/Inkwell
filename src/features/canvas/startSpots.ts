/**
 * Where cards start on the free canvas, until the writer moves them. Two
 * layouts: the close one, and the wide one of books arranged before it came,
 * whose cards stay exactly where their writers know them.
 */
import type { CanvasLayout, CodexEntry, CodexKind, Id, Project } from '@/domain/types'

type Spot = { x: number; y: number }

const COLUMN = 260
/** Room for a chapter card with a picture, and the line running between rows. */
const CHAPTER_ROW = 230
/** Where what's under the chapters begins. */
const UNDER = 240

/** The close layout: rows of five, so a book is about as tall as it's wide and opens at a readable size. */
const CLOSE = { chapters: 5, entries: 5, entryRow: 100, noteRow: 230 } as const
const WIDE = { chapters: 8, kindRow: 150 } as const

/** Whether cards start close together: in new books, and older ones where nothing has been placed yet. */
export const startsClose = (canvas: CanvasLayout): boolean => canvas.close ?? Object.keys(canvas.positions).length === 0

/**
 * A canvas with cards put somewhere. The first one placed settles which
 * layout the others keep, so they don't move when it does.
 */
export function withPlaced(canvas: CanvasLayout, positions: Record<Id, Spot>): CanvasLayout {
  return { ...canvas, ...(startsClose(canvas) && { close: true }), positions: { ...canvas.positions, ...positions } }
}

/**
 * Chapters in rows, in story order. The last row sits just over the codex and
 * earlier ones above it, so a growing book never runs into the entries
 * underneath.
 */
export function chapterStart(canvas: CanvasLayout, index: number, count: number): Spot {
  const across = startsClose(canvas) ? CLOSE.chapters : WIDE.chapters
  const row = Math.floor(index / across)
  const last = Math.floor((count - 1) / across)
  return { x: (index % across) * COLUMN, y: (row - last) * CHAPTER_ROW }
}

/** The wide layout's rows, one per kind: the built-in ones, then the book's own in their order. */
const BUILTIN_ROWS: CodexKind[] = ['character', 'item', 'location', 'faction', 'lore']
const kindRows = (project: Project): CodexKind[] => [...BUILTIN_ROWS, ...(project.kinds ?? []).map((k) => k.id)]

/**
 * Entries under the chapters, each kind in rows of its own. Close, a row is
 * begun at the bottom when a kind needs one, so a new entry never moves the
 * others.
 */
export function entryStarts(project: Project): Record<Id, Spot> {
  const spots: Record<Id, Spot> = {}
  const entries: CodexEntry[] = Object.values(project.codex)
  const placed = new Map<CodexKind, number>()
  if (startsClose(project.canvas)) {
    const rowOf = new Map<CodexKind, number>()
    let rows = 0
    for (const e of entries) {
      const n = placed.get(e.kind) ?? 0
      placed.set(e.kind, n + 1)
      if (n % CLOSE.entries === 0) rowOf.set(e.kind, rows++)
      spots[e.id] = { x: (n % CLOSE.entries) * COLUMN, y: UNDER + rowOf.get(e.kind)! * CLOSE.entryRow }
    }
    return spots
  }
  const rows = kindRows(project)
  for (const e of entries) {
    const n = placed.get(e.kind) ?? 0
    placed.set(e.kind, n + 1)
    // A kind the book no longer has goes in the last row.
    const found = rows.indexOf(e.kind)
    spots[e.id] = { x: n * COLUMN, y: UNDER + (found === -1 ? rows.length - 1 : found) * WIDE.kindRow }
  }
  return spots
}

/** Notes nobody placed (the companion's, a wrap-up's): close, down the right side; wide, a row at the bottom. */
export function noteStart(project: Project, index: number): Spot {
  return startsClose(project.canvas)
    ? { x: CLOSE.chapters * COLUMN + 20, y: index * CLOSE.noteRow }
    : { x: index * COLUMN, y: UNDER + kindRows(project).length * WIDE.kindRow }
}
