/**
 * Series: several books sharing one world. The world (the codex, the links
 * between entries, the book's own kinds of entry and link, the research
 * shelf, its calendar and languages, the dictionary and the house style) is kept once for the series;
 * each book keeps its own chapters, canvas, notes, regions, ideas, goals and
 * links that touch a chapter or note. See docs/plans/series.md.
 *
 * In memory a book of a series is an ordinary `Project` (the world joined
 * in, `series` set), so everything else works on it unchanged. Pure rules
 * here: splitting a book into the world and the book's own part for saving,
 * joining them when opening, and the series' story order (facts that change
 * in book one carry into book two).
 */
import { imagesInUse } from './images'
import { picturesOf } from './pictures'
import { newId, type Id, type Project, type Relationship, type SeriesBook, type SeriesInfo } from './types'

export type { SeriesBook, SeriesInfo }

/** The parts of a project that belong to the world, kept once for the whole series. */
export const WORLD_FIELDS = ['codex', 'kinds', 'linkKinds', 'linkKindColors', 'research', 'calendar', 'languages', 'dictionary', 'notNames', 'houseStyle', 'watchWords'] as const

/** One of the world's parts. */
export type WorldField = (typeof WORLD_FIELDS)[number]

/** What the series keeps for every book: its list of books and the shared world. */
export type SeriesWorld = Pick<Project, WorldField> & {
  info: SeriesInfo
  /** Links between two entries. */
  relationships: Relationship[]
  /** Pictures the world shows: entry faces and research pictures. */
  images: Record<Id, string>
}

/** A book's own part: the project without the world (its links touch a chapter or note; its pictures are strips, maps and its cover). */
export type BookPart = Omit<Project, WorldField | 'series'>

/** Whether a link belongs to the world (both ends are entries) rather than to one book. */
export function isWorldLink(link: Pick<Relationship, 'from' | 'to'>, codex: Project['codex']): boolean {
  return !!codex[link.from] && !!codex[link.to]
}

/** The series' list with the open book's title and chapters as they are now. */
export function syncBook(info: SeriesInfo, project: Pick<Project, 'id' | 'title' | 'chapterOrder' | 'chapters'>): SeriesInfo {
  const book: SeriesBook = {
    id: project.id,
    title: project.title,
    chapters: project.chapterOrder.filter((id) => project.chapters[id]).map((id) => ({ id, title: project.chapters[id].title })),
  }
  const at = info.books.findIndex((b) => b.id === project.id)
  return { ...info, books: at === -1 ? [...info.books, book] : info.books.map((b, i) => (i === at ? book : b)) }
}

/** Pick the images a set of ids names (those not there are left out). */
const pickImages = (images: Project['images'], ids: Set<Id>) => Object.fromEntries(Object.entries(images ?? {}).filter(([id]) => ids.has(id)))

/**
 * A book of a series split for saving: the world (with the series' list
 * brought up to date) and the book's own part. A picture both use goes to
 * both. Throws for a project that isn't in a series.
 */
export function splitSeries(project: Project): { world: SeriesWorld; book: BookPart } {
  if (!project.series) throw new Error('Not a book of a series')
  const { series, codex, kinds, linkKinds, linkKindColors, research, calendar, languages, dictionary, notNames, houseStyle, watchWords, ...book } = project
  const worldImages = imagesInUse({ codex, chapters: {}, regions: {}, research })
  const bookImages = imagesInUse({ codex: {}, chapters: project.chapters, regions: project.regions, bookDetails: project.bookDetails })
  return {
    world: {
      info: syncBook(series, project),
      codex,
      kinds,
      linkKinds,
      linkKindColors,
      research,
      calendar,
      languages,
      dictionary,
      notNames,
      houseStyle,
      watchWords,
      relationships: project.relationships.filter((r) => isWorldLink(r, codex)),
      images: pickImages(project.images, worldImages),
    },
    book: {
      ...book,
      relationships: project.relationships.filter((r) => !isWorldLink(r, codex)),
      images: { ...picturesOf(project.images), ...pickImages(project.images, bookImages) },
    },
  }
}

/**
 * A book of a series as one project: its own part with the world joined in.
 * Links to an entry the series no longer has (deleted while another book was
 * open) are dropped.
 */
export function joinSeries(world: SeriesWorld, book: BookPart): Project {
  const { info, relationships, images, ...shared } = world
  const exists = (id: Id) => !!(world.codex[id] || book.chapters[id] || book.notes?.[id])
  const own = book.relationships.filter((r) => !isWorldLink(r, world.codex) && exists(r.from) && exists(r.to))
  // World parts the series doesn't have are left out, rather than stored as undefined.
  const present = Object.fromEntries(Object.entries(shared).filter(([, value]) => value !== undefined)) as typeof shared
  return {
    ...book,
    ...present,
    relationships: [...relationships.filter((r) => isWorldLink(r, world.codex)), ...own],
    images: { ...images, ...book.images },
    series: syncBook(info, book),
  }
}

/** A new series holding one book. */
export function newSeries(project: Pick<Project, 'id' | 'title' | 'chapterOrder' | 'chapters'>, title: string): SeriesInfo {
  return syncBook({ id: newId('ser'), title: title.trim(), books: [] }, project)
}

/** Why a series name can't be used, or null. */
export function seriesTitleProblem(title: string): string | null {
  return title.trim() ? null : 'Give the series a name.'
}

/**
 * A new book for the series of `project`: the shared world, one empty
 * chapter, and of the open book only what's about its author and the date its story day 1 is. Its series' list has it last.
 */
export function newBookOf(project: Project, title: string): Project {
  if (!project.series) throw new Error('Not a book of a series')
  const { world } = splitSeries(project)
  const { publisher, aboutAuthor } = project.bookDetails ?? {}
  const chapterId = newId('ch')
  const book: BookPart = {
    formatVersion: 2,
    id: newId('prj'),
    title: title.trim() || 'Untitled book',
    author: project.author,
    ...((publisher || aboutAuthor) && { bookDetails: { ...(publisher && { publisher }), ...(aboutAuthor && { aboutAuthor }) } }),
    chapterOrder: [chapterId],
    chapters: {
      [chapterId]: { id: chapterId, title: 'Chapter 1', synopsis: '', status: 'draft', content: { type: 'doc', content: [{ type: 'paragraph' }] }, wordCount: 0 },
    },
    relationships: [],
    canvas: { positions: {} },
    // Story days carry on in the same numbers until the writer says otherwise.
    ...(project.dayOne && { dayOne: project.dayOne }),
  }
  return joinSeries(world, book)
}

/** The series' list with one book moved to `toIndex`. */
export function moveBook(info: SeriesInfo, bookId: Id, toIndex: number): SeriesInfo {
  const book = info.books.find((b) => b.id === bookId)
  if (!book) return info
  const books = info.books.filter((b) => b.id !== bookId)
  books.splice(Math.max(0, Math.min(toIndex, books.length)), 0, book)
  return { ...info, books }
}

/**
 * Every chapter of the series in story order: the books in reading order,
 * the open book's chapters as they are now. Just the book's for a book
 * that isn't in a series.
 */
export function storyOrder(project: Pick<Project, 'id' | 'chapterOrder' | 'series'>): Id[] {
  if (!project.series) return project.chapterOrder
  const books = project.series.books.some((b) => b.id === project.id) ? project.series.books : [...project.series.books, { id: project.id, title: '', chapters: [] }]
  return books.flatMap((b) => (b.id === project.id ? project.chapterOrder : b.chapters.map((c) => c.id)))
}

/** Where the open book starts in the series' story order (0 for a book alone, or the first). */
export function bookStart(project: Pick<Project, 'id' | 'chapterOrder' | 'series'>): number {
  if (!project.series) return 0
  let start = 0
  for (const b of project.series.books) {
    if (b.id === project.id) return start
    start += b.chapters.length
  }
  return start
}

/**
 * A chapter's short name anywhere in the series: "Ch 3: The Wake" in the
 * open book, "Book Two, Ch 3: The Wake" in another. Null when the series has
 * no such chapter.
 */
export function chapterLabel(project: Pick<Project, 'id' | 'chapterOrder' | 'chapters' | 'series'>, chapterId: Id): string | null {
  const short = (index: number, title: string) => `Ch ${index + 1}${title.trim() ? `: ${title.trim()}` : ''}`
  const here = project.chapterOrder.indexOf(chapterId)
  if (here !== -1 && project.chapters[chapterId]) return short(here, project.chapters[chapterId].title)
  for (const book of project.series?.books ?? []) {
    if (book.id === project.id) continue
    const at = book.chapters.findIndex((c) => c.id === chapterId)
    if (at !== -1) return `${book.title.trim() || 'Untitled book'}, ${short(at, book.chapters[at].title)}`
  }
  return null
}

/** How deleting an entry is described: from this book's codex, or from the codex every book of the series shares. */
export function codexScope(project: Pick<Project, 'series'>): string {
  const series = project.series
  return series && series.books.length > 1 ? `the codex every book of “${series.title}” shares` : 'the codex'
}
