/**
 * Renaming a codex entry everywhere: the entry, the prose that names it and
 * the other entries that mention it, previewed chapter by chapter before
 * anything changes.
 *
 * Matching is the editor's find with whole words and exact case: "Will" the
 * character, not "will" the verb; "Mira's" counts (the apostrophe ends the
 * word), "Miranda" doesn't. Only the entry's name is followed; its other
 * names (aliases) stay as they are.
 */
import type { CodexEntry, Id, Project, Relationship } from '@/domain/types'
import { findPattern, type FindOptions } from '@/features/editor/find/findExtension'
import { noteHome, searchProject, type ChapterHit, type CodexHit } from '@/features/search/searchProject'

/** How the old name is looked for: whole words, exact case. */
export function renameOptions(oldName: string): FindOptions {
  return { query: oldName.trim(), caseSensitive: true, wholeWord: true }
}

/** One chapter that names the entry. */
export interface RenameChapter {
  chapterId: Id
  title: string
  hits: ChapterHit[]
}

/** Another codex entry (or the entry's own text) that mentions the name. */
export interface RenameEntry {
  entryId: Id
  name: string
  hits: CodexHit[]
}

/** Everywhere a rename would reach. */
export interface RenamePreview {
  /** The name being replaced (the entry's name now, trimmed). */
  oldName: string
  chapters: RenameChapter[]
  /** Entries whose text mentions the name, the renamed one's own summary and fields included (not its name). */
  entries: RenameEntry[]
}

/**
 * Where renaming `entryId` would change the prose and the codex.
 * @returns null when there's no such entry or it has no name yet.
 */
export function previewRename(project: Project, entryId: Id): RenamePreview | null {
  const entry = project.codex[entryId]
  const oldName = entry?.name.trim()
  if (!entry || !oldName) return null
  const found = searchProject(project, renameOptions(oldName))
  return {
    oldName,
    chapters: found.chapters.map(({ chapterId, title, hits }) => ({ chapterId, title, hits })),
    entries: found.codex.flatMap(({ entryId: id, name, hits }) => {
      // The entry's own name is set outright, not replaced in.
      const kept = id === entryId ? hits.filter((h) => h.field !== 'Name') : hits
      return kept.length ? [{ entryId: id, name, hits: kept }] : []
    }),
  }
}

/**
 * What starts left out of a rename: other entries whose own name holds the
 * old one ("Mira's Rest" when renaming Mira), since renaming them too is
 * seldom meant. The writer can tick them back in.
 */
export function leftOutAtFirst(preview: RenamePreview, entryId: Id): Id[] {
  return preview.entries.filter((e) => e.entryId !== entryId && e.hits.some((h) => h.field === 'Name')).map((e) => e.entryId)
}

/** Replace the name in a piece of codex text. */
function replaceText(text: string, re: RegExp, newName: string): string {
  // A function, so "$" in a name is never read as a replacement pattern.
  return text.replace(re, () => newName)
}

/**
 * An entry with `oldName` replaced by `newName` in its text: name, other
 * names, summary and fields, what fields change to later (field names are
 * left alone).
 */
export function renameInEntry(entry: CodexEntry, oldName: string, newName: string): CodexEntry {
  const re = findPattern(renameOptions(oldName))
  if (!re) return entry
  return {
    ...entry,
    name: replaceText(entry.name, re, newName),
    aliases: entry.aliases.map((a) => replaceText(a, re, newName)),
    summary: replaceText(entry.summary, re, newName),
    fields: Object.fromEntries(Object.entries(entry.fields).map(([key, value]) => [key, replaceText(value, re, newName)])),
    ...(entry.changes && { changes: entry.changes.map((c) => ({ ...c, value: replaceText(c.value, re, newName) })) }),
  }
}

/** What to change, as chosen in the preview. */
export interface RenameChoice {
  entryId: Id
  newName: string
  /** Entries whose text should follow (the renamed entry's own summary and fields included). */
  entries: Id[]
  /** Keep the old name among the entry's other names, so older mentions still count as it. */
  keepOldName: boolean
}

/**
 * The codex after a rename: the entry's new name (plus the old one as
 * another name, if asked), and the name replaced in the chosen entries'
 * text. Chapters are changed separately (through snapshots and the editor).
 */
export function renameCodex(project: Project, choice: RenameChoice): Project['codex'] {
  const entry = project.codex[choice.entryId]
  const oldName = entry?.name.trim()
  const newName = choice.newName.trim()
  if (!entry || !oldName || !newName) return project.codex
  const codex = { ...project.codex }
  for (const id of choice.entries) {
    if (codex[id]) codex[id] = renameInEntry(codex[id], oldName, newName)
  }
  const renamed = codex[choice.entryId]
  const aliases = renamed.aliases.filter((a) => a.trim() !== newName)
  if (choice.keepOldName && !aliases.includes(oldName)) aliases.push(oldName)
  codex[choice.entryId] = { ...renamed, name: newName, aliases }
  return codex
}

/** The links after a rename, with the name replaced in the notes on pairs that the preview showed under a chosen entry. */
export function renameNotes(project: Project, choice: RenameChoice): Relationship[] {
  const re = findPattern(renameOptions(project.codex[choice.entryId]?.name ?? ''))
  const newName = choice.newName.trim()
  if (!re || !newName) return project.relationships
  const chosen = new Set(choice.entries)
  return project.relationships.map((r) => {
    const home = r.note && noteHome(project.codex, r)
    return home && chosen.has(home) ? { ...r, note: replaceText(r.note!, re, newName) } : r
  })
}

/**
 * Why a new name can't be used yet, or null when it can. Another entry with
 * the same name is allowed (two people can share one) but worth a warning,
 * which `nameTaken` gives.
 */
export function renameProblem(oldName: string, newName: string): string | null {
  const name = newName.trim()
  if (!name) return 'Type the new name.'
  if (name === oldName.trim()) return 'That’s the name it has now.'
  return null
}

/** Another entry already called `newName` (exact case), if any. */
export function nameTaken(project: Project, entryId: Id, newName: string): CodexEntry | undefined {
  const name = newName.trim()
  return Object.values(project.codex).find((e) => e.id !== entryId && e.name.trim() === name)
}
