/**
 * An editor's changes on their way through a review: reading them out of the
 * returned file, matching them to the book's chapters, and keeping track of
 * what's been decided. Pure.
 */
import { newId, type EditorEdit, type Id, type Project } from '@/domain/types'
import { chapterIdOf } from '@/features/betaReaders/locate'
import type { ReturnedFile } from '@/features/betaReaders/readReturned'
import type { ReturnedEdit } from '@/features/betaReaders/trackedChanges'
import { AROUND } from './findEdit'

/** The changes a returned file has for this book. */
export interface FoundEdits {
  /** The ones to go through, in reading order. */
  edits: EditorEdit[]
  /** Chapters whose title the editor changed, and what to: for the writer to do by hand. */
  titles: { chapterId: Id; to: string }[]
  /** Changes outside the chapters' text: to the title page, or to a chapter that isn't in the book. */
  elsewhere: number
  /** Changes the review already has, from bringing the same file back before. */
  known: number
}

/** What makes two changes the same one. */
const sameness = ({ chapterId, author, paras, around, from, to, insert }: EditorEdit) => JSON.stringify([chapterId, author, paras, around, from, to, insert])

/** A title with changes made to it, without any new paragraph after it. */
function newTitle(title: string, edits: ReturnedEdit[]): string {
  let out = title
  for (const e of [...edits].reverse()) out = out.slice(0, e.start.offset) + (e.insert[0] ?? []).map((r) => r.text).join('') + (e.end.para ? '' : out.slice(e.end.offset))
  return out.replace(/\s+/g, ' ').trim()
}

/** The changes in a returned file, matched to the book's chapters. */
export function editsFor(project: Pick<Project, 'chapters' | 'chapterOrder' | 'editorEdits'>, file: ReturnedFile): FoundEdits {
  const have = new Set((project.editorEdits ?? []).map(sameness))
  const found: FoundEdits = { edits: [], titles: [], elsewhere: 0, known: 0 }
  const ids = file.chapters.map((ch) => chapterIdOf(project, ch.bookmark, ch.title))
  const titleEdits = new Map<number, ReturnedEdit[]>()
  for (const e of file.edits) {
    const chapterId = ids[e.chapter]
    if (!chapterId) {
      found.elsewhere++
      continue
    }
    if (e.start.para === 0) {
      titleEdits.set(e.chapter, [...(titleEdits.get(e.chapter) ?? []), e])
      continue
    }
    const { paragraphs } = file.chapters[e.chapter]
    const beside = (i: number) => (i > 0 ? (paragraphs[i] ?? '') : '').slice(0, AROUND)
    const edit: EditorEdit = {
      id: newId('ed'), chapterId, author: e.author, date: e.date,
      paras: paragraphs.slice(e.start.para, e.end.para + 1), around: [beside(e.start.para - 1), beside(e.end.para + 1)],
      from: e.start.offset, to: e.end.offset, insert: e.insert,
    }
    if (have.has(sameness(edit))) found.known++
    else found.edits.push(edit)
  }
  for (const [chapter, edits] of titleEdits) {
    const title = file.chapters[chapter].paragraphs[0]
    const to = newTitle(title, edits)
    // Writing put straight after the title of an empty chapter isn't a new title.
    if (to === title.trim()) found.elsewhere += edits.length
    else found.titles.push({ chapterId: ids[chapter]!, to })
  }
  return found
}

/** The changes still to decide on, in chapters the book has: all of them, or one chapter's. */
export function waiting(project: Pick<Project, 'chapters' | 'editorEdits'>, chapterId?: Id): EditorEdit[] {
  return (project.editorEdits ?? []).filter((e) => !e.status && project.chapters[e.chapterId] && (!chapterId || e.chapterId === chapterId))
}

/** The chapters with changes still to decide on, in the book's order, and how many. */
export function waitingByChapter(project: Pick<Project, 'chapters' | 'chapterOrder' | 'editorEdits'>): { chapterId: Id; count: number }[] {
  const counts = new Map<Id, number>()
  for (const e of waiting(project)) counts.set(e.chapterId, (counts.get(e.chapterId) ?? 0) + 1)
  return project.chapterOrder.flatMap((chapterId) => (counts.has(chapterId) ? [{ chapterId, count: counts.get(chapterId)! }] : []))
}

/** The changes with some decided on, or put back to waiting (no `status`). */
export function decided(edits: readonly EditorEdit[], ids: readonly Id[], status?: EditorEdit['status']): EditorEdit[] {
  const these = new Set(ids)
  return edits.map(({ status: was, ...e }) => {
    const now = these.has(e.id) ? status : was
    return now ? { ...e, status: now } : e
  })
}
