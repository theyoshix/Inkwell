/**
 * Cuttings: passages taken out of the chapters and kept with the book, each
 * remembering where it came from. The rule everywhere is that a passage is
 * never lost: putting one back leaves its cutting, marked, until the writer
 * clears it, and undoing something else never takes one away.
 */
import type { JSONContent } from '@tiptap/core'
import { splitSentences } from '@/features/readAloud/sentences'
import { docToText } from '@/lib/text/words'
import type { Cutting, Id, Project } from '@/domain/types'

/** The cuttings, oldest first (empty when there are none). */
export function cuttingsOf(project: Pick<Project, 'cuttings'>): Cutting[] {
  return project.cuttings ?? []
}

/** A cutting's words, one paragraph per line, as a chapter's text is flattened (so one can be found in the other). */
export function cuttingText(content: JSONContent[]): string {
  return docToText({ type: 'fragment', content }).trim()
}

/** The project with a passage added to its cuttings. */
export function addCutting(project: Project, cutting: Cutting): Project {
  return { ...project, cuttings: [...cuttingsOf(project), cutting] }
}

/** The project with a cutting marked as put back into a chapter. */
export function markPutBack(project: Project, id: Id, chapterId: Id): Project {
  return { ...project, cuttings: cuttingsOf(project).map((c) => (c.id === id ? { ...c, putBackIn: chapterId } : c)) }
}

/** The project without some cuttings. */
export function removeCuttings(project: Project, ids: Id[]): Project {
  const left = cuttingsOf(project).filter((c) => !ids.includes(c.id))
  return { ...project, cuttings: left.length ? left : undefined }
}

/** Shorter stretches than this turn up by chance, so finding one says little. */
const TELLING_LENGTH = 30

/**
 * Whether a cutting is in the book again, going by the words in it, never
 * just by having been put back: that can be undone on the page, and clearing
 * it then would lose it. One counts as back when
 * - its exact words are in the chapter they came from (the cut was undone), or
 * - any sentence of it is in the chapter it was put into (the rest may have
 *   been edited since).
 */
export function isBack(project: Pick<Project, 'chapters'>, cutting: Cutting): boolean {
  const { text, chapterId, putBackIn } = cutting
  const wordsOf = (id: Id) => docToText(project.chapters[id]?.content)
  if (text.length >= TELLING_LENGTH && wordsOf(chapterId).includes(text)) return true
  if (!putBackIn) return false
  const sentences = text
    .split('\n')
    .flatMap((line) => splitSentences(line).map((s) => line.slice(s.from, s.to).trim()))
    .filter((s) => s.length >= TELLING_LENGTH)
  const there = wordsOf(putBackIn)
  return (sentences.length ? sentences : [text]).some((s) => there.includes(s))
}

/**
 * The cuttings after an undo: those it goes back to, and every one there is
 * now, so undoing something else never takes a passage away.
 */
export function mergeCuttings(target: Cutting[] | undefined, live: Cutting[] | undefined): Cutting[] | undefined {
  if (!target?.length) return live
  if (!live?.length) return target
  const now = new Set(live.map((c) => c.id))
  return [...target.filter((c) => !now.has(c.id)), ...live].sort((a, b) => a.cut.localeCompare(b.cut))
}

/** The cuttings to show for a search, newest first: those still out of the book, and those back in it. */
export function shownCuttings(project: Pick<Project, 'cuttings' | 'chapters'>, query = ''): { out: Cutting[]; back: Cutting[] } {
  const q = query.trim().toLowerCase()
  const out: Cutting[] = []
  const back: Cutting[] = []
  for (const c of cuttingsOf(project).toReversed()) {
    if (q && !c.text.toLowerCase().includes(q) && !chapterTitleOf(project, c).toLowerCase().includes(q)) continue
    ;(isBack(project, c) ? back : out).push(c)
  }
  return { out, back }
}

/** The chapter a cutting came from, by its title now, or as it was if the chapter's gone. */
export function chapterTitleOf(project: Pick<Project, 'chapters'>, cutting: Cutting): string {
  return project.chapters[cutting.chapterId]?.title || cutting.chapterTitle || 'Untitled'
}
