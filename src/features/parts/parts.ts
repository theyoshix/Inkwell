/**
 * Parts (or acts): chapters grouped under headings of their own.
 *
 * `Project.chapterOrder` stays the one reading order. A chapter names its part
 * (`Chapter.part`), and parts are always stretches of that order: a chapter
 * that names none, or one that would put the parts out of order, goes with the
 * chapter before it (`bookSections`). So code that only knows the order can
 * add and remove chapters without breaking anything. Chapters before the first
 * part (a prologue, say) are in none; a part may have no chapters yet.
 *
 * Every change here takes the sections, moves things between them and writes
 * them back, which also puts right anything that had drifted. Pure.
 */
import { newId, type Chapter, type Id, type Part, type Project } from '@/domain/types'

/** What parts need of a project. */
type Book = Pick<Project, 'chapterOrder' | 'chapters' | 'parts'>

/** A stretch of the book: a part and its chapters, or (`part: null`) the chapters before the first part. */
export interface Section {
  part: Part | null
  chapterIds: Id[]
}

/** Every section, the one before the first part included even when it's empty. */
function allSections(p: Book): [Section, ...Section[]] {
  const parts = p.parts ?? []
  const sections: [Section, ...Section[]] = [{ part: null, chapterIds: [] }, ...parts.map((part) => ({ part, chapterIds: [] }))]
  const at = new Map(parts.map((part, i) => [part.id, i + 1]))
  let current = 0
  for (const id of p.chapterOrder) {
    current = Math.max(current, at.get(p.chapters[id]?.part ?? '') ?? 0)
    sections[current].chapterIds.push(id)
  }
  return sections
}

/**
 * The book as its parts, in order. Chapters before the first part come first,
 * if there are any; a book without parts is one section.
 */
export function bookSections(p: Book): Section[] {
  const [loose, ...parts] = allSections(p)
  return loose.chapterIds.length || !parts.length ? [loose, ...parts] : parts
}

/** The part a chapter is in, or null. */
export const partOf = (p: Book, chapterId: Id): Part | null => bookSections(p).find((s) => s.chapterIds.includes(chapterId))?.part ?? null

/** A part's name for a list or a page. */
export const partName = (part: Pick<Part, 'title'>) => part.title.trim() || 'Untitled part'

/** The project with its chapters and parts as these sections have them. */
function withSections<P extends Book>(p: P, sections: Section[]): P {
  const chapters = { ...p.chapters }
  for (const { part, chapterIds } of sections) {
    for (const id of chapterIds) {
      const chapter = chapters[id]
      if (!chapter || chapter.part === part?.id) continue
      const { part: _was, ...rest } = chapter
      chapters[id] = part ? { ...rest, part: part.id } : rest
    }
  }
  const parts = sections.flatMap((s) => (s.part ? [s.part] : []))
  const next: P = { ...p, chapterOrder: sections.flatMap((s) => s.chapterIds), chapters, parts }
  if (!parts.length) delete next.parts
  return next
}

/** The sections with one chapter taken out, or null if it isn't there. */
function without(p: Book, id: Id): [Section, ...Section[]] | null {
  if (!p.chapterOrder.includes(id)) return null
  const [loose, ...parts] = allSections(p)
  const take = (s: Section): Section => ({ ...s, chapterIds: s.chapterIds.filter((c) => c !== id) })
  return [take(loose), ...parts.map(take)]
}

/** Move a chapter next to another, into its part. */
export function placeBeside<P extends Book>(p: P, id: Id, targetId: Id, side: 'before' | 'after'): P {
  if (id === targetId) return p
  const sections = without(p, id)
  const home = sections?.find((s) => s.chapterIds.includes(targetId))
  if (!sections || !home) return p
  home.chapterIds.splice(home.chapterIds.indexOf(targetId) + (side === 'after' ? 1 : 0), 0, id)
  return withSections(p, sections)
}

/** Move a chapter to the start of a part. */
export function placeInPart<P extends Book>(p: P, id: Id, partId: Id): P {
  const sections = without(p, id)
  const home = sections?.find((s) => s.part?.id === partId)
  if (!sections || !home) return p
  home.chapterIds.unshift(id)
  return withSections(p, sections)
}

/**
 * Move a chapter one step up (-1) or down (1): past its neighbour in the same
 * part, or over the edge into the next part without passing a chapter. Null
 * when there's nowhere to go.
 */
export function stepChapter<P extends Book>(p: P, id: Id, by: -1 | 1): P | null {
  const sections = allSections(p)
  const at = sections.findIndex((s) => s.chapterIds.includes(id))
  if (at === -1) return null
  const here = sections[at].chapterIds
  const i = here.indexOf(id)
  if (here[i + by]) {
    here.splice(i, 1)
    here.splice(i + by, 0, id)
    return withSections(p, sections)
  }
  const next = sections[at + by]
  if (!next) return null
  here.splice(i, 1)
  if (by === 1) next.chapterIds.unshift(id)
  else next.chapterIds.push(id)
  return withSections(p, sections)
}

/** A chapter added at the end of a part, or of the book. */
export function addChapterTo<P extends Book>(p: P, chapter: Chapter, partId?: Id): P {
  const sections = allSections(p)
  const home = sections.find((s) => partId && s.part?.id === partId) ?? sections[sections.length - 1]
  home.chapterIds.push(chapter.id)
  return withSections({ ...p, chapters: { ...p.chapters, [chapter.id]: chapter } }, sections)
}

/** A new part. */
export const newPart = (title: string): Part => ({ id: newId('pt'), title: title.trim() })

/** Add a part, empty, at the end of the book. */
export const addPart = <P extends Book>(p: P, part: Part): P => withSections(p, [...allSections(p), { part, chapterIds: [] }])

/** Start a part at a chapter: it takes that chapter and the ones after it in the part it was in. */
export function startPartAt<P extends Book>(p: P, chapterId: Id, part: Part): P {
  const sections = allSections(p)
  const at = sections.findIndex((s) => s.chapterIds.includes(chapterId))
  if (at === -1) return p
  const taken = sections[at].chapterIds.splice(sections[at].chapterIds.indexOf(chapterId))
  sections.splice(at + 1, 0, { part, chapterIds: taken })
  return withSections(p, sections)
}

/** Rename a part. */
export const renamePart = <P extends Book>(p: P, id: Id, title: string): P =>
  p.parts?.some((x) => x.id === id && x.title !== title) ? { ...p, parts: p.parts.map((x) => (x.id === id ? { ...x, title } : x)) } : p

/** Take a part away. Its chapters stay where they are, in the part before it. */
export function removePart<P extends Book>(p: P, id: Id): P {
  const sections = allSections(p)
  const at = sections.findIndex((s) => s.part?.id === id)
  if (at === -1) return p
  const [gone] = sections.splice(at, 1)
  sections[at - 1].chapterIds.push(...gone.chapterIds)
  return withSections(p, sections)
}

/** Move a part, with its chapters, one place up (-1) or down (1) among the parts. Null when there's nowhere to go. */
export function movePart<P extends Book>(p: P, id: Id, by: -1 | 1): P | null {
  const [loose, ...parts] = allSections(p)
  const at = parts.findIndex((s) => s.part?.id === id)
  if (at === -1 || !parts[at + by]) return null
  const [moving] = parts.splice(at, 1)
  parts.splice(at + by, 0, moving)
  return withSections(p, [loose, ...parts])
}

const WORDS = 'one two three four five six seven eight nine ten eleven twelve'.split(' ')
const ROMAN = 'i ii iii iv v vi vii viii ix x xi xii'.split(' ')

/** A name to start from: the next after the part before it ("Act II" after "Act I"), else "Part One". */
export function nextPartTitle(before: string | undefined): string {
  const m = /^(\p{L}+)\s+(\d+|\p{L}+)/u.exec(before?.trim() ?? '')
  if (m) {
    const [, noun, n] = m
    if (/^\d+$/.test(n)) return `${noun} ${Number(n) + 1}`
    for (const list of [WORDS, ROMAN]) {
      const next = list[list.indexOf(n.toLowerCase()) + 1]
      if (!list.includes(n.toLowerCase()) || !next) continue
      return `${noun} ${n === n.toUpperCase() ? next.toUpperCase() : n[0] === n[0].toUpperCase() ? next[0].toUpperCase() + next.slice(1) : next}`
    }
  }
  return before === undefined ? 'Part One' : 'New part'
}
