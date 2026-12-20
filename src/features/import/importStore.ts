/**
 * Importing a manuscript: choose a file with the themed browser (which shows
 * what's in it), then the import dialog (ImportDialog.tsx) shows the chapters
 * and the names found, and brings it in as a new project or into this one.
 * A Scrivener project (its .scrivx, or a backup .zip) brings its synopses,
 * keywords, notes, sketches and research too (scrivener/scrivener.ts).
 */
import { create } from 'zustand'
import type { CodexKind, Id, Project } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { createProjectFromTemplate } from '@/features/project/templates'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { RESEARCH_IMAGE_MAX_SIDE } from '@/features/research/researchActions'
import { imageIdFor, shrinkImage } from '@/lib/images/images'
import { allowPath, joinPath, parentOf, readFileBytes } from '@/lib/platform/fileSystem'
import { findNewNames } from '@/lib/text/names'
import { docToText } from '@/lib/text/words'
import { browseForFile, showMessage, type BrowsedFile } from '@/ui'
import { bringIn, type ImportPlan, type KeywordChoice } from './bringIn'
import { IMPORT_EXTENSIONS, parseManuscript, titleFromFileName, type ImportedManuscript } from './parseManuscript'
import { parseScrivener, zippedProject, type ScrivenerExtras, type ScrivenerReader } from './scrivener/scrivener'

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

/** What a Scrivener project brings besides chapters, with a choice for each keyword. */
export interface ScrivenerPending extends Omit<ScrivenerExtras, 'keywords'> {
  keywords: KeywordChoice[]
}

/** An import waiting for the writer's go-ahead. */
export interface PendingImport {
  fileName: string
  /** The new project's title, if it becomes one. */
  title: string
  manuscript: ImportedManuscript
  names: FoundName[]
  scrivener?: ScrivenerPending
}

interface ImportState {
  /** The manuscript being imported, with its file name and the names found. */
  pending: PendingImport | null
  /** Bringing it in (images being shrunk). */
  finishing: boolean
  setNames: (names: FoundName[]) => void
  setKeywords: (keywords: KeywordChoice[]) => void
  cancel: () => void
}

/** The import waiting for the writer's go-ahead (ImportDialog.tsx shows it). */
export const useImportStore = create<ImportState>()((set) => ({
  pending: null,
  finishing: false,
  setNames: (names) => set((s) => (s.pending ? { pending: { ...s.pending, names } } : s)),
  setKeywords: (keywords) => set((s) => (s.pending?.scrivener ? { pending: { ...s.pending, scrivener: { ...s.pending.scrivener, keywords } } } : s)),
  cancel: () => set({ pending: null, finishing: false }),
}))

const plural = (n: number, word: string) => `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`

/** One line about a manuscript (and what a Scrivener project brings besides), for the file browser's preview. */
export function describeManuscript(m: ImportedManuscript, extras?: Pick<ScrivenerExtras, 'sketches' | 'research'>): string {
  const parts = [plural(m.wordCount, 'word'), `${plural(m.chapters.length, 'chapter')} (${m.chapters.length > 1 ? `split by ${m.splitBy}` : m.splitBy})`]
  const sketches = extras?.sketches.length ?? 0
  if (sketches) parts.push(`${sketches.toLocaleString()} ${sketches === 1 ? 'sketch' : 'sketches'}`)
  if (extras?.research.length) parts.push(plural(extras.research.length, 'research item'))
  return parts.join(' · ')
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

/** File types Scrivener projects come as: the binder file in the project folder, or a backup. */
const SCRIVENER_EXTENSIONS = ['scrivx', 'zip'] as const

/** A file, read: a manuscript, and what a Scrivener project brings besides. */
interface ReadFile {
  title: string
  manuscript: ImportedManuscript
  extras?: ScrivenerExtras
}

/** Reads of chosen files, so the one previewed in the browser isn't read twice. */
const reads = new WeakMap<BrowsedFile, Promise<ReadFile>>()

/** A Scrivener project's files, read from beside its .scrivx (a missing file is null). */
function folderReader(scrivxPath: string): ScrivenerReader {
  const dir = parentOf(scrivxPath) ?? ''
  // The .scriv folder comes with the chosen .scrivx: allow it once.
  const allowed = allowPath(dir, 'folder').catch(() => {})
  return async (path) => {
    await allowed
    try {
      return await readFileBytes(path.split('/').reduce(joinPath, dir))
    } catch {
      return null
    }
  }
}

/** Read a chosen file: a manuscript, a .scrivx in its project folder, or a zipped Scrivener project. */
async function readChosen(file: BrowsedFile): Promise<ReadFile> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (ext === 'zip') {
    const zipped = zippedProject(file.bytes, file.name)
    const { manuscript, extras } = await parseScrivener(zipped.scrivx, zipped.read, zipped.scrivxName)
    return { title: titleFromFileName(zipped.scrivxName), manuscript, extras }
  }
  if (ext === 'scrivx') {
    if (!file.path) throw new Error('The browser preview can’t read the rest of a Scrivener project from its folder. Choose a zip of it instead (in Scrivener: File → Back Up → Back Up To…, as a .zip).')
    const { manuscript, extras } = await parseScrivener(new TextDecoder('utf-8').decode(file.bytes), folderReader(file.path), file.name)
    return { title: titleFromFileName(file.name), manuscript, extras }
  }
  return { title: titleFromFileName(file.name), manuscript: parseManuscript(file.bytes, file.name) }
}

const readOnce = (file: BrowsedFile) => {
  const known = reads.get(file)
  if (known) return known
  const read = readChosen(file)
  reads.set(file, read)
  return read
}

/** What a keyword starts as: the kind of a sketch or entry of that name, else a plot thread. */
function keywordRole(name: string, kinds: Map<string, CodexKind>): KeywordChoice['role'] {
  return kinds.get(name.trim().toLowerCase()) ?? 'thread'
}

/** File → Import manuscript…: choose a file, then review it in the import dialog. */
export async function startImport(): Promise<void> {
  const file = await browseForFile({
    title: 'Import a manuscript',
    extensions: [...IMPORT_EXTENSIONS, ...SCRIVENER_EXTENSIONS],
    filterName: 'Manuscripts and Scrivener projects',
    confirmLabel: 'Next',
    describe: async (f) => {
      const read = await readOnce(f)
      return describeManuscript(read.manuscript, read.extras)
    },
  })
  if (!file) return
  let read: ReadFile
  try {
    read = await readOnce(file)
  } catch (err) {
    await showMessage({ title: "Couldn't import that file", message: err instanceof Error ? err.message : String(err) })
    return
  }
  const { manuscript, extras } = read
  const codex = Object.values(useProjectStore.getState().project.codex)
  const kinds = new Map<string, CodexKind>()
  for (const e of codex) for (const n of [e.name, ...e.aliases]) kinds.set(n.toLowerCase(), e.kind)
  for (const s of extras?.sketches ?? []) kinds.set(s.name.toLowerCase(), s.kind)
  const known = [...codex.flatMap((e) => [e.name, ...e.aliases]), ...(extras?.sketches.map((s) => s.name) ?? []), ...(extras?.keywords.map((k) => k.name) ?? [])]
  useImportStore.setState({
    pending: {
      fileName: file.name,
      title: read.title,
      manuscript,
      names: namesIn(manuscript, known),
      ...(extras && { scrivener: { ...extras, keywords: extras.keywords.map((k) => ({ ...k, role: keywordRole(k.name, kinds) })) } }),
    },
  })
}

/** Research images shrunk as the shelf keeps them, by id; one that can't be read is left out. */
async function researchImages(scrivener: ScrivenerPending | undefined): Promise<Required<Pick<ImportPlan, 'research' | 'images'>>> {
  const images: Record<Id, string> = {}
  const research: ImportPlan['research'] = []
  for (const r of scrivener?.research ?? []) {
    if (r.kind !== 'image' || !r.image) {
      research.push({ kind: r.kind, title: r.title, text: r.text })
      continue
    }
    try {
      const { data } = await shrinkImage(r.image, RESEARCH_IMAGE_MAX_SIDE)
      const id = await imageIdFor(data)
      images[id] = data
      research.push({ kind: 'image', title: r.title, text: '', image: id })
    } catch {
      // Not an image the webview can draw: left out.
    }
  }
  return { research, images }
}

/**
 * Bring the pending import in: as a new project (in memory until "Save
 * as…", like a new blank project), or added to this one (one undo step). The
 * ticked names, and a Scrivener project's sketches, keywords, notes and
 * research, come along either way.
 */
export async function finishImport(into: 'new' | 'current'): Promise<void> {
  const { pending, finishing } = useImportStore.getState()
  if (!pending || finishing) return
  useImportStore.setState({ finishing: true })
  const { manuscript, names, scrivener } = pending
  const { research, images } = await researchImages(scrivener)
  const plan: ImportPlan = {
    chapters: manuscript.chapters,
    entries: [...(scrivener?.sketches ?? []), ...names.filter((n) => n.add).map((n) => ({ kind: n.kind, name: n.name, aliases: n.aliases }))],
    keywords: scrivener?.keywords,
    research,
    images,
    notes: scrivener?.notes,
  }
  const store = useProjectStore.getState()
  let first: Id | null = null
  if (into === 'new') {
    const blank = createProjectFromTemplate('blank', pending.title, '')
    const made = bringIn({ ...blank, chapterOrder: [], chapters: {} } satisfies Project, plan)
    first = made.firstChapter
    void store.createProject(made.project, null)
  } else {
    store.change(
      (p) => {
        const made = bringIn(p, plan)
        first = made.firstChapter
        return made.project
      },
      { label: 'import' },
    )
  }
  if (first) useWorkspaceStore.getState().openChapter(first)
  useImportStore.setState({ pending: null, finishing: false })
}
