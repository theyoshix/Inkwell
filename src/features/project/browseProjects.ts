/**
 * Choosing project folders with Inkwell's own browser (ui/files): project and
 * series folders are marked with their title and counts, read without opening
 * them and without any permission there yet: only the files that say what a
 * project is can be read before a folder is chosen (`peekProjectFile`).
 */
import { browseForFolder, type FolderBrowseRequest, type FolderNote } from '@/ui/files/fileBrowserStore'
import type { ProjectFs } from './projectFiles'
import type { FolderSummary } from './repository'

const count = (n: number, one: string, many: string) => `${n.toLocaleString()} ${n === 1 ? one : many}`

/** What a folder's mark says: "The Ember Lantern · 3 chapters · 67 words", "Series · 2 books · …", "Encrypted project". */
export function folderNoteText(s: FolderSummary): string {
  if (s.encrypted) return s.kind === 'series' ? 'Encrypted series' : 'Encrypted project'
  const parts = [s.title?.trim() || 'Untitled']
  if (s.kind === 'series') parts.push(s.books !== undefined ? `Series of ${count(s.books, 'book', 'books')}` : 'Series')
  if (s.chapters !== null && s.kind === 'project') parts.push(count(s.chapters, 'chapter', 'chapters'))
  if (s.words !== null) parts.push(count(s.words, 'word', 'words'))
  return parts.join(' · ')
}

/**
 * Reading for the browser's marks, through `peek` (the project's own files
 * only, null when missing): whether a file exists, and its text, each read
 * once.
 */
export function browsingFs(peek: (path: string) => Promise<string | null>): Pick<ProjectFs, 'exists' | 'readTextFile'> {
  const read = new Map<string, Promise<string | null>>()
  const text = (path: string) => {
    let found = read.get(path)
    if (!found) {
      found = peek(path).catch(() => null)
      read.set(path, found)
    }
    return found
  }
  return {
    exists: async (path) => (await text(path)) !== null,
    readTextFile: async (path) => {
      const found = await text(path)
      if (found === null) throw new Error(`“${path}” isn’t there.`)
      return found
    },
  }
}

/** Where projects usually live, for the browser's sidebar and starting place. */
export interface ProjectPlaces {
  /** Documents/Inkwell. */
  projects: string
  describe: (dir: string) => Promise<FolderSummary | null>
}

/** The browser's request for a project folder: projects marked, starting in Documents/Inkwell. */
export function projectFolderRequest(title: string, places: ProjectPlaces, extra: Partial<FolderBrowseRequest> = {}): FolderBrowseRequest {
  return {
    title,
    start: places.projects,
    places: [{ label: 'Inkwell projects', path: places.projects }],
    describeFolder: async (dir): Promise<FolderNote | null> => {
      const summary = await places.describe(dir)
      return summary ? { text: folderNoteText(summary) } : null
    },
    ...extra,
  }
}

/**
 * Choose a project or series to open: double-click one, or pick it and Open.
 * @returns its folder, or null if cancelled.
 */
export function browseForProject(places: ProjectPlaces): Promise<string | null> {
  return browseForFolder(
    projectFolderRequest('Open a project', places, {
      confirmLabel: 'Open',
      chooseMarked: true,
      check: (_dir, note) => (note ? null : 'Not an Inkwell project. Projects show a book and their title.'),
    }),
  )
}
