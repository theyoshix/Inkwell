/**
 * Which pages lie open together. The first page of a book is on the right on
 * its own; after it every left-hand page faces the next. Pages count from 0.
 */

/** The pages showing with `page` open: left then right, null where there's no page. One entry when pages show singly. */
export function pagesShowing(page: number, count: number, facing: boolean): (number | null)[] {
  if (!facing) return [page]
  const left = page % 2 ? page : page - 1
  return [left >= 0 ? left : null, left + 1 < count ? left + 1 : null]
}

/** The page to open when turning forward (1) or back (-1), or null at either end of the book. */
export function turned(page: number, count: number, facing: boolean, by: 1 | -1): number | null {
  const shown = pagesShowing(page, count, facing).filter((p) => p !== null)
  const next = by > 0 ? shown[shown.length - 1] + 1 : shown[0] - 1
  if (next < 0 || next >= count) return null
  // The left page of the two, whichever way it's turned.
  return pagesShowing(next, count, facing).find((p) => p !== null)!
}

/** The last thing that starts on or before a page: what the page is in. -1 before the first. */
export function startedBy(starts: readonly { page: number }[], page: number): number {
  let at = -1
  starts.forEach((s, i) => {
    if (s.page <= page) at = i
  })
  return at
}

/** A book's pages, and where its chapters start. */
export interface Paging {
  count: number
  starts: readonly { page: number }[]
}

/** The page for the same place once the pages have changed: as far through the same chapter as before. */
export function samePlace(page: number, from: Paging, to: Paging): number {
  const at = startedBy(from.starts, page)
  if (at < 0 || !to.starts[at]) return Math.min(page, Math.max(0, to.count - 1))
  const length = ({ count, starts }: Paging) => Math.max(1, (starts[at + 1]?.page ?? count) - starts[at].page)
  const through = (page - from.starts[at].page) / length(from)
  return Math.min(to.count - 1, to.starts[at].page + Math.floor(through * length(to)))
}
