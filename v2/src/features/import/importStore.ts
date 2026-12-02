/**
 * Importing a manuscript: choose a file with the themed browser (which shows
 * what's in it), then the import dialog (ImportDialog.tsx) shows the chapters
 * and the names found, and brings it in as a new project or into this one.
 */
import { create } from 'zustand'
import { newId, type CodexKind, type Project } from '@/domain/types'
import { createProjectFromTemplate } from '@/features/project/templates'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { findNewNames } from '@/lib/text/names'
import { docToText } from '@/lib/text/words'
import { browseForFile, showMessage } from '@/ui'
import { IMPORT_EXTENSIONS, parseManuscript, titleFromFileName, type ImportedManuscript } from './parseManuscript'

/** A name found in the manuscript, offered as a codex entry. */
export interface FoundName {
  name: string
  /** Shorter forms found too ("Brask" for "Captain Brask"); they become aliases. */
  aliases: string[]
  count: number
  kind: CodexKind
  /** Ticked to be added. */
  add: boolean
}

/** Names offered at most. */
const NAMES_OFFERED = 16

interface ImportState {
  /** The manuscript being imported, with its file name and the names found. */
  pending: { fileName: string; manuscript: ImportedManuscript; names: FoundName[] } | null
  setNames: (names: FoundName[]) => void
  cancel: () => void
}

/** The import waiting for the writer's go-ahead (ImportDialog.tsx shows it). */
export const useImportStore = create<ImportState>()((set) => ({
  pending: null,
  setNames: (names) => set((s) => (s.pending ? { pending: { ...s.pending, names } } : s)),
  cancel: () => set({ pending: null }),
}))

const plural = (n: number, word: string) => `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`

/** One line about a manuscript, for the file browser's preview. */
export function describeManuscript(m: ImportedManuscript): string {
  return `${plural(m.wordCount, 'word')} · ${plural(m.chapters.length, 'chapter')} (${m.chapters.length > 1 ? `split by ${m.splitBy}` : m.splitBy})`
}

/**
 * The names a manuscript mentions that `known` doesn't cover, most mentioned
 * first. A shorter name that's part of a longer one ("Brask" in "Captain
 * Brask") joins it as an alias, and their mentions add up.
 */
export function namesIn(m: ImportedManuscript, known: string[]): FoundName[] {
  const text = m.chapters.map((c) => `${c.title}\n${docToText(c.content)}`).join('\n\n')
  const words = (n: string) => n.toLowerCase().split(/\s+/)
  // Longest first, so each shorter name finds the longest name it belongs to.
  const found = [...findNewNames(text, known)].sort((a, b) => words(b.name).length - words(a.name).length)
  const groups: { name: string; aliases: string[]; count: number; guess: string }[] = []
  for (const n of found) {
    const w = words(n.name)
    const home = groups.find((g) => w.length < words(g.name).length && w.every((x) => words(g.name).includes(x)))
    if (home) {
      home.aliases.push(n.name)
      home.count += n.count
      if (home.guess === 'unknown') home.guess = n.guess
    } else groups.push({ name: n.name, aliases: [], count: n.count, guess: n.guess })
  }
  return groups
    .sort((a, b) => b.count - a.count)
    .slice(0, NAMES_OFFERED)
    .map((g) => ({ name: g.name, aliases: g.aliases, count: g.count, kind: g.guess === 'location' ? 'location' : 'character', add: g.count >= 3 }))
}

/** File → Import manuscript…: choose a file, then review it in the import dialog. */
export async function startImport(): Promise<void> {
  const file = await browseForFile({
    title: 'Import a manuscript',
    extensions: IMPORT_EXTENSIONS,
    filterName: 'Manuscripts',
    confirmLabel: 'Next',
    describe: (f) => describeManuscript(parseManuscript(f.bytes, f.name)),
  })
  if (!file) return
  let manuscript: ImportedManuscript
  try {
    manuscript = parseManuscript(file.bytes, file.name)
  } catch (err) {
    await showMessage({ title: "Couldn't import that file", message: err instanceof Error ? err.message : String(err) })
    return
  }
  const known = Object.values(useProjectStore.getState().project.codex).flatMap((e) => [e.name, ...e.aliases])
  useImportStore.setState({ pending: { fileName: file.name, manuscript, names: namesIn(manuscript, known) } })
}

/**
 * Bring the pending manuscript in: as a new project (in memory until "Save
 * as…", like a new blank project), or as chapters added to this one (one undo
 * step). The ticked names become codex entries either way.
 */
export function finishImport(into: 'new' | 'current'): void {
  const pending = useImportStore.getState().pending
  if (!pending) return
  const { fileName, manuscript, names } = pending
  const entries = names.filter((n) => n.add).map((n) => ({ id: newId('cx'), kind: n.kind, name: n.name, aliases: n.aliases, summary: '', fields: {} }))
  const store = useProjectStore.getState()

  if (into === 'new') {
    const base = createProjectFromTemplate('blank', titleFromFileName(fileName), '')
    const chapters = manuscript.chapters.map((c) => ({ ...c, id: newId('ch') }))
    const project: Project = {
      ...base,
      chapterOrder: chapters.map((c) => c.id),
      chapters: Object.fromEntries(chapters.map((c) => [c.id, { id: c.id, title: c.title, synopsis: '', status: 'draft' as const, content: c.content, wordCount: c.wordCount }])),
      codex: Object.fromEntries(entries.map((e) => [e.id, e])),
    }
    void store.createProject(project, null)
    if (chapters[0]) useWorkspaceStore.getState().openChapter(chapters[0].id)
  } else {
    // All in one go, so it's one undo step.
    let first: string | null = null
    for (const c of manuscript.chapters) {
      const id = store.addChapter(c.title)
      store.updateChapter(id, { content: c.content, wordCount: c.wordCount })
      first ??= id
    }
    for (const e of entries) store.upsertCodexEntry(e)
    if (first) useWorkspaceStore.getState().openChapter(first)
  }
  useImportStore.setState({ pending: null })
}
