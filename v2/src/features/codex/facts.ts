/**
 * Facts that change over the story: an entry's details as they stand at a
 * given chapter. `fields` holds how things are at the start; each change says
 * a detail reads differently from a chapter on (in manuscript order), until a
 * later change. Changes on chapters no longer in the book, or on details the
 * entry no longer has, are ignored rather than lost.
 */
import { newId, type CodexEntry, type FactChange, type Id, type Project } from '@/domain/types'

/** Where each chapter is in the book. */
const orderOf = (project: Pick<Project, 'chapterOrder'>) => new Map(project.chapterOrder.map((id, i) => [id, i]))

/** An entry's changes that count, in story order (earliest chapter first). */
export function changesOf(entry: CodexEntry, project: Pick<Project, 'chapterOrder'>): FactChange[] {
  const order = orderOf(project)
  return (entry.changes ?? []).filter((c) => order.has(c.chapterId) && c.field in entry.fields).sort((a, b) => order.get(a.chapterId)! - order.get(b.chapterId)!)
}

/** Which change a detail reads from at a chapter, or undefined when it's still as it started. */
export function changeAt(entry: CodexEntry, project: Pick<Project, 'chapterOrder'>, field: string, chapterId: Id | null): FactChange | undefined {
  if (!chapterId) return undefined
  const at = project.chapterOrder.indexOf(chapterId)
  if (at === -1) return undefined
  const order = orderOf(project)
  return changesOf(entry, project)
    .filter((c) => c.field === field && order.get(c.chapterId)! <= at)
    .at(-1)
}

/** The entry as it stands at a chapter (null: at the start), its details changed where the story has changed them. */
export function entryAt(entry: CodexEntry, project: Pick<Project, 'chapterOrder'>, chapterId: Id | null): CodexEntry {
  if (!chapterId || !entry.changes?.length) return entry
  const fields = Object.fromEntries(Object.entries(entry.fields).map(([key, value]) => [key, changeAt(entry, project, key, chapterId)?.value ?? value]))
  return { ...entry, fields }
}

/** Every codex entry as it stands at a chapter (null: at the start), e.g. for what the companion is told. */
export function codexAt(project: Pick<Project, 'codex' | 'chapterOrder'>, chapterId: Id | null): CodexEntry[] {
  return Object.values(project.codex).map((entry) => entryAt(entry, project, chapterId))
}

/**
 * Set what a detail reads at a chapter (null: at the start). At a chapter
 * where the detail already changes, that change is edited; at the start,
 * the starting value is.
 */
export function setFactAt(entry: CodexEntry, project: Pick<Project, 'chapterOrder'>, field: string, chapterId: Id | null, value: string): CodexEntry {
  const change = changeAt(entry, project, field, chapterId)
  if (!change) return { ...entry, fields: { ...entry.fields, [field]: value } }
  return { ...entry, changes: (entry.changes ?? []).map((c) => (c.id === change.id ? { ...c, value } : c)) }
}

/**
 * Make a detail change from a chapter on, starting from what it reads just
 * before (so the writer edits rather than retypes). Already changing there:
 * the entry as it is.
 */
export function changeFrom(entry: CodexEntry, project: Pick<Project, 'chapterOrder'>, field: string, chapterId: Id): CodexEntry {
  if ((entry.changes ?? []).some((c) => c.field === field && c.chapterId === chapterId)) return entry
  const value = entryAt(entry, project, chapterId).fields[field] ?? ''
  return { ...entry, changes: [...(entry.changes ?? []), { id: newId('fact'), field, chapterId, value }] }
}

/** The entry without one change: the detail reads as it did before it again. */
export function removeChange(entry: CodexEntry, changeId: Id): CodexEntry {
  const changes = (entry.changes ?? []).filter((c) => c.id !== changeId)
  return { ...entry, changes: changes.length ? changes : undefined }
}

/** A detail renamed, its changes with it (null: removed, its changes with it). */
export function renameField(entry: CodexEntry, from: string, to: string | null): CodexEntry {
  const fields = Object.fromEntries(
    Object.entries(entry.fields).flatMap(([k, v]): [string, string][] => (k !== from ? [[k, v]] : to === null ? [] : [[to, v]])),
  )
  const changes = (entry.changes ?? []).flatMap((c) => (c.field !== from ? [c] : to === null ? [] : [{ ...c, field: to }]))
  return { ...entry, fields, changes: changes.length ? changes : undefined }
}
