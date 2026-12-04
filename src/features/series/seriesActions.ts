/**
 * Making a series and working in one: a book becomes the first of a series
 * (a copy in a new series folder, the book's own folder left as it was),
 * books are added (sharing the world) and opened, the series renamed and its
 * books put in order. See domain/series.ts for what's shared.
 */
import { moveBook, newBookOf, newSeries, seriesTitleProblem } from '@/domain/series'
import type { Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { projectRepository } from '@/features/project/repository'

/**
 * Make the open book the first of a new series, in a folder named after the
 * series inside `parent`. The book's folder (if it has one) stays as it was;
 * its chapters' snapshots come along. The copy is what's open afterwards.
 * @throws When the name is missing, the folder is taken, or saving fails.
 */
export async function makeSeries(title: string, parent: string): Promise<void> {
  const problem = seriesTitleProblem(title)
  if (problem) throw new Error(problem)
  const store = useProjectStore.getState()
  const { project, location: from } = store
  if (project.series) throw new Error('This book is already in a series.')
  if (await projectRepository.seriesFolderTaken(parent, title)) {
    throw new Error(`There's already a folder called “${title.trim()}” there. Choose another name or place.`)
  }
  const location = projectRepository.seriesBookLocation(parent, title, project.id)
  await store.saveNow()
  await store.createProject({ ...project, series: newSeries(project, title) }, location)
  if (useProjectStore.getState().saveState === 'error') throw new Error(`The series couldn't be saved: ${useProjectStore.getState().saveError ?? 'unknown error'}`)
  // Snapshots belong to the book: bring them along. (After the first save, so an encrypted book's new folder is encrypted before they're written.)
  if (from) {
    for (const chapterId of project.chapterOrder) {
      const snapshots = await projectRepository.loadSnapshots(from, chapterId)
      if (snapshots.length) await projectRepository.saveSnapshots(location, chapterId, snapshots)
    }
  }
}

/**
 * Add a book to the open book's series, sharing its world, and open it (the
 * open book is saved first).
 * @throws When the open book isn't in a series, or saving fails.
 */
export async function addBook(title: string): Promise<void> {
  const store = useProjectStore.getState()
  const { project, location } = store
  if (!project.series || !location) throw new Error('Make a series first.')
  await store.saveNow()
  if (useProjectStore.getState().saveState === 'error') throw new Error(`This book couldn't be saved: ${useProjectStore.getState().saveError ?? 'unknown error'}`)
  const book = newBookOf(useProjectStore.getState().project, title)
  await store.createProject(book, projectRepository.siblingBookLocation(location, book.id))
  if (useProjectStore.getState().saveState === 'error') throw new Error(`The new book couldn't be saved: ${useProjectStore.getState().saveError ?? 'unknown error'}`)
}

/** Rename the open book's series (an empty name is ignored). */
export function renameSeries(title: string): void {
  const name = title.trim()
  if (!name) return
  useProjectStore.getState().change((p) => (p.series && p.series.title !== name ? { ...p, series: { ...p.series, title: name } } : p), { label: 'rename the series', key: 'series:title' })
}

/** Move a book of the series to `toIndex` in reading order (facts that change follow the new order). */
export function moveBookTo(bookId: Id, toIndex: number): void {
  useProjectStore.getState().change((p) => (p.series ? { ...p, series: moveBook(p.series, bookId, toIndex) } : p), { label: 'reorder the books' })
}
