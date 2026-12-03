/**
 * Revision passes: the writer's own rounds of revision (structure, characters,
 * a line edit…), each with a checklist worked through chapter by chapter.
 * The pure parts: changing passes and their items, ticking them off per
 * chapter, and reading progress.
 */
import type { Chapter, ChapterPass, Id, PassItem, Project, RevisionPass } from '@/domain/types'
import { newId } from '@/domain/types'

/** A common set of passes to start from, editable once added. */
export const STARTER_PASSES: readonly { name: string; items: readonly string[] }[] = [
  {
    name: 'Story and structure',
    items: ['Does the chapter move the story forward?', 'Does something change by its end?', 'Could anything be cut or merged?'],
  },
  {
    name: 'Characters',
    items: ['Does everyone act like themselves?', 'Are motives clear from what people do?', "Is the point-of-view character's want present?"],
  },
  {
    name: 'Scenes',
    items: ['Does each scene start late and leave early?', 'Is it clear where and when each scene happens?', 'Does each scene end on a turn or a question?'],
  },
  {
    name: 'Line edit',
    items: ['Cut filler words and repeats', 'Vary sentence openings and lengths', 'Check dialogue tags and beats'],
  },
  {
    name: 'Proofread',
    items: ['Spelling and typos', 'Punctuation in dialogue', 'Names spelled the same everywhere'],
  },
]

/** A new pass with fresh ids, from a name and checklist lines (blank ones dropped). */
export function newPass(name: string, items: readonly string[] = []): RevisionPass {
  return {
    id: newId('pass'),
    name: name.trim(),
    items: items.map((t) => t.trim()).filter(Boolean).map((text) => ({ id: newId('pi'), text })),
  }
}

/** The project's passes, in order. */
export const passList = (project: Pick<Project, 'passes'>): RevisionPass[] => project.passes ?? []

/** Add passes at the end. */
export function addPasses(project: Project, passes: RevisionPass[]): Project {
  return { ...project, passes: [...passList(project), ...passes] }
}

const withPass = (project: Project, id: Id, fn: (pass: RevisionPass) => RevisionPass): Project => ({
  ...project,
  passes: passList(project).map((p) => (p.id === id ? fn(p) : p)),
})

/** Every chapter, with `fn` applied to its record of one pass (an empty record is dropped). */
function eachChapter(project: Project, passId: Id, fn: (record: ChapterPass) => ChapterPass | undefined): Project {
  const chapters = Object.fromEntries(
    Object.entries(project.chapters).map(([id, c]) => {
      if (!c.passes?.[passId]) return [id, c]
      return [id, setRecord(c, passId, fn(c.passes[passId]))]
    }),
  )
  return { ...project, chapters }
}

/** A chapter with its record of one pass replaced; empty records and maps are dropped. */
function setRecord(chapter: Chapter, passId: Id, record: ChapterPass | undefined): Chapter {
  const { [passId]: _old, ...rest } = chapter.passes ?? {}
  const keep = record && (record.done || record.checked?.length) ? { ...rest, [passId]: tidy(record) } : rest
  return { ...chapter, passes: Object.keys(keep).length ? keep : undefined }
}

const tidy = (record: ChapterPass): ChapterPass => ({
  ...(record.checked?.length ? { checked: record.checked } : {}),
  ...(record.done ? { done: true } : {}),
})

/** Rename a pass. */
export const renamePass = (project: Project, id: Id, name: string): Project => withPass(project, id, (p) => ({ ...p, name }))

/** Move a pass up (-1) or down (+1) in the order. */
export function movePass(project: Project, id: Id, by: -1 | 1): Project {
  const list = [...passList(project)]
  const from = list.findIndex((p) => p.id === id)
  const to = from + by
  if (from < 0 || to < 0 || to >= list.length) return project
  ;[list[from], list[to]] = [list[to], list[from]]
  return { ...project, passes: list }
}

/** Delete a pass, and every chapter's progress in it. */
export function deletePass(project: Project, id: Id): Project {
  const without = eachChapter(project, id, () => undefined)
  return { ...without, passes: passList(project).filter((p) => p.id !== id) }
}

/** Add a checklist item to a pass; returns its id too. */
export function addItem(project: Project, passId: Id, text: string): { project: Project; id: Id } {
  const id = newId('pi')
  return { id, project: withPass(project, passId, (p) => ({ ...p, items: [...p.items, { id, text }] })) }
}

/** Change an item's text. */
export const editItem = (project: Project, passId: Id, itemId: Id, text: string): Project =>
  withPass(project, passId, (p) => ({ ...p, items: p.items.map((i) => (i.id === itemId ? { ...i, text } : i)) }))

/** Delete an item, and its ticks in every chapter. */
export function deleteItem(project: Project, passId: Id, itemId: Id): Project {
  const without = eachChapter(project, passId, (r) => ({ ...r, checked: r.checked?.filter((c) => c !== itemId) }))
  return withPass(without, passId, (p) => ({ ...p, items: p.items.filter((i) => i.id !== itemId) }))
}

/** Tick or untick one item for one chapter. */
export function toggleItem(project: Project, chapterId: Id, passId: Id, itemId: Id): Project {
  const chapter = project.chapters[chapterId]
  if (!chapter) return project
  const record = chapter.passes?.[passId] ?? {}
  const checked = record.checked ?? []
  const next = checked.includes(itemId) ? checked.filter((c) => c !== itemId) : [...checked, itemId]
  return { ...project, chapters: { ...project.chapters, [chapterId]: setRecord(chapter, passId, { ...record, checked: next }) } }
}

/** Mark a chapter done (or not) in a pass: every item ticked, or none; a pass without items is marked whole. */
export function setPassDone(project: Project, chapterId: Id, passId: Id, done: boolean): Project {
  const chapter = project.chapters[chapterId]
  const pass = passList(project).find((p) => p.id === passId)
  if (!chapter || !pass) return project
  const record: ChapterPass = pass.items.length ? { checked: done ? pass.items.map((i) => i.id) : [] } : { done }
  return { ...project, chapters: { ...project.chapters, [chapterId]: setRecord(chapter, passId, record) } }
}

/** How far one chapter is through one pass. */
export interface PassState {
  /** Items ticked (that still exist). */
  checked: number
  total: number
  done: boolean
}

/** How far a chapter is through a pass. */
export function passState(pass: Pick<RevisionPass, 'id' | 'items'>, chapter: Pick<Chapter, 'passes'>): PassState {
  const record = chapter.passes?.[pass.id]
  const ticked = new Set(record?.checked ?? [])
  const checked = pass.items.filter((i: PassItem) => ticked.has(i.id)).length
  const total = pass.items.length
  return { checked, total, done: total ? checked === total : !!record?.done }
}

/** Chapters done in a pass, of all chapters. */
export function passProgress(project: Pick<Project, 'chapterOrder' | 'chapters'>, pass: RevisionPass): { done: number; of: number } {
  const chapters = project.chapterOrder.flatMap((id) => (project.chapters[id] ? [project.chapters[id]] : []))
  return { done: chapters.filter((c) => passState(pass, c).done).length, of: chapters.length }
}
