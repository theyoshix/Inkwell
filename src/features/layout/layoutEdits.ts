/**
 * Changes made in the Layout view, worked out without stores: each takes the
 * chapters and gives back the text of those it changes, with the block to
 * have selected after it.
 */
import type { JSONContent } from '@tiptap/react'
import { clampShare, PAGE_BREAK, PICTURE, type PictureInfo } from '@/domain/pictures'
import type { Chapter, Id, Project } from '@/domain/types'
import type { PrintBook } from '@/features/export/print/printBook'
import type { PlacedPicture } from '@/features/export/writers/pdfLayout'
import type { Spot } from './layoutStore'

/** A project's chapters, in order. */
type Book = Pick<Project, 'chapters' | 'chapterOrder'>

/** Changed chapters' text, and what's selected after. */
export interface LayoutEdit {
  after: Record<Id, Chapter['content']>
  selected: Spot | null
}

const blocksOf = (book: Book, chapter: Id): JSONContent[] => book.chapters[chapter]?.content.content ?? []
const withBlocks = (book: Book, chapter: Id, content: JSONContent[]): Chapter['content'] => ({ ...book.chapters[chapter].content, content: content.length ? content : [{ type: 'paragraph' }] })

/** The picture or new page at a spot; null if something else is there now. */
export function markAt(book: Book, spot: Spot | null): JSONContent | null {
  const block = spot && blocksOf(book, spot.chapter)[spot.block]
  return block && (block.type === PICTURE || block.type === PAGE_BREAK) ? block : null
}

/** Put a block in before the one at a spot (or last, with none there). */
export function insertMark(book: Book, at: Spot, block: JSONContent): LayoutEdit {
  const content = [...blocksOf(book, at.chapter)]
  const index = Math.min(at.block, content.length)
  content.splice(index, 0, block)
  return { after: { [at.chapter]: withBlocks(book, at.chapter, content) }, selected: { chapter: at.chapter, block: index } }
}

/** Change what a picture says. */
export function changePicture(book: Book, at: Spot, patch: Partial<PictureInfo>): LayoutEdit {
  const content = blocksOf(book, at.chapter).map((b, i) => (i === at.block ? { ...b, attrs: { ...b.attrs, ...patch } } : b))
  return { after: { [at.chapter]: withBlocks(book, at.chapter, content) }, selected: at }
}

/** Widths a corner being dragged stops at, in percent, and how near it has to be. */
const STOPS = [25, 50, 75, 100]
const NEAR = 1.5

/**
 * How wide a picture is, in percent of the text, once one of its corners has
 * been dragged this far (in points, out from its middle). It stays centered,
 * so both sides move. The way that's gone further counts, and it stops at the
 * quarters and at the widest it can be.
 */
export function draggedShare(p: Pick<PlacedPicture, 'width' | 'height' | 'room'>, outX: number, outY: number): number {
  const [across, down] = [outX * 2, (outY * p.width) / p.height]
  const width = Math.min(p.room.most, p.width + (Math.abs(across) >= Math.abs(down) ? across : down))
  const share = (width / p.room.text) * 100
  return clampShare(STOPS.find((s) => Math.abs(s - share) <= NEAR) ?? share)
}

/** Take a block out. */
export function removeMark(book: Book, at: Spot): LayoutEdit {
  return { after: { [at.chapter]: withBlocks(book, at.chapter, blocksOf(book, at.chapter).filter((_, i) => i !== at.block)) }, selected: null }
}

/** Move a block to before the one at `to`, in its own chapter or another. Null when that's where it is. */
export function moveMark(book: Book, from: Spot, to: Spot): LayoutEdit | null {
  const block = blocksOf(book, from.chapter)[from.block]
  if (!block || !book.chapters[to.chapter]) return null
  if (from.chapter !== to.chapter) {
    const put = insertMark(book, to, block)
    return { after: { ...removeMark(book, from).after, ...put.after }, selected: put.selected }
  }
  if (to.block === from.block || to.block === from.block + 1) return null
  const content = blocksOf(book, from.chapter).filter((_, i) => i !== from.block)
  const index = to.block > from.block ? to.block - 1 : to.block
  content.splice(index, 0, block)
  return { after: { [from.chapter]: withBlocks(book, from.chapter, content) }, selected: { chapter: from.chapter, block: index } }
}

/** How many blocks a chapter has, without the empty paragraphs at its end (they're not in the book). */
function used(book: Book, chapter: Id): number {
  const blocks = blocksOf(book, chapter)
  let n = blocks.length
  while (n && blocks[n - 1].type === 'paragraph' && !blocks[n - 1].content?.length) n--
  return n
}

/**
 * Where one step earlier or later puts a block: past one paragraph, or on
 * into the chapter before or after. A picture that stands on a later page
 * than the words before it (it fills a page, or had to wait for one) goes past
 * every paragraph that would leave it where it is, so a step always shows.
 * Null at either end of the book.
 */
export function stepSpot(book: Book, from: Spot, way: -1 | 1, laid?: Pick<PrintBook, 'blocks'>): Spot | null {
  const order = book.chapterOrder.filter((id) => book.chapters[id])
  const c = order.indexOf(from.chapter)
  const count = used(book, from.chapter)
  const at = from.block + (way > 0 ? 2 : -1)
  if (way > 0 ? at > count : at < 0) {
    const next = order[c + way]
    return next ? { chapter: next, block: way > 0 ? 0 : used(book, next) } : null
  }
  const pages = new Map(laid?.blocks.filter((b) => b.source.chapter === from.chapter).map((b) => [b.source.block, b.page]))
  /** The page the words before a place end on. */
  const before = (block: number) => pages.get(block - 1)
  const [mine, words] = [pages.get(from.block), before(from.block)]
  let to = at
  if (mine !== undefined && words !== undefined && mine > words) {
    const same = (block: number) => {
      const page = before(block)
      return page !== undefined && (way > 0 ? page <= words : page >= words)
    }
    while (way > 0 ? to < count && same(to) : to > 0 && same(to)) to += way
  }
  return { chapter: from.chapter, block: to }
}

/** A place between blocks where something can go: how far down the page, and the block it would come before. */
export interface Gap {
  y: number
  at: Spot
}

/** The places on a page where something can be added. */
export function gapsOn(book: Pick<PrintBook, 'blocks'>, page: number): Gap[] {
  const same = (a: Spot, b: Spot) => a.chapter === b.chapter && a.block === b.block
  const gaps: Gap[] = []
  const here = book.blocks.flatMap((b, i) => (b.page === page ? [{ ...b, i }] : [])).sort((a, b) => a.top - b.top)
  const begins = (i: number) => !book.blocks[i - 1] || !same(book.blocks[i - 1].source, book.blocks[i].source)
  const ends = (i: number) => !book.blocks[i + 1] || !same(book.blocks[i + 1].source, book.blocks[i].source)
  const add = (y: number, at: Spot) => {
    if (!gaps.some((g) => same(g.at, at))) gaps.push({ y, at })
  }
  here.forEach((b, n) => {
    const above = here[n - 1]
    const y = above ? (above.bottom + b.top) / 2 : b.top
    if (b.source.block >= 0 && begins(b.i)) add(y, { ...b.source })
    else if (above && ends(above.i)) add(y, { chapter: above.source.chapter, block: above.source.block + 1 })
    if (!here[n + 1] && ends(b.i)) add(b.bottom, { chapter: b.source.chapter, block: b.source.block + 1 })
  })
  return gaps
}

/** The page a chapter starts on: its title's, if it has one. Null if it isn't in the book. */
export function chapterPage(book: Pick<PrintBook, 'blocks' | 'marks'>, chapter: Id): number | null {
  const of = book.blocks.filter((b) => b.source.chapter === chapter)
  return (of.find((b) => b.source.block < 0) ?? of[0] ?? book.marks.find((m) => m.source.chapter === chapter))?.page ?? null
}

/** The chapter a page is in: the last one started by then, null before the first. `order` is the book's. */
export function chapterAt(book: Pick<PrintBook, 'blocks' | 'marks'>, order: readonly Id[], page: number): Id | null {
  return order.reduce<Id | null>((at, id) => {
    const start = chapterPage(book, id)
    return start !== null && start <= page ? id : at
  }, null)
}

/** The page a block is on, or starts; null if it isn't in the book. */
export function pageOf(book: Pick<PrintBook, 'blocks' | 'marks'>, spot: Spot): number | null {
  const is = (b: { source: Spot }) => b.source.chapter === spot.chapter && b.source.block === spot.block
  return (book.blocks.find(is) ?? book.marks.find(is))?.page ?? null
}
