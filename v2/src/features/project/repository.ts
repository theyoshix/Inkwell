/**
 * On-disk project format (v2):
 *
 *   MyNovel/
 *     project.json          title, author, chapter order + metadata, canvas layout
 *     codex.json            characters, items, locations, factions, lore
 *     relationships.json
 *     chapters/<id>.json    one TipTap document per chapter
 *     snapshots/<id>.json   saved versions of that chapter (Snapshot[])
 *
 * One file per chapter keeps saves small and diffs readable.
 */
import type { Chapter, CodexEntry, Project, Relationship, Snapshot } from '@/domain/types'
import { isTauri } from '@/lib/platform/env'

/**
 * Where projects are read from and written to. Swappable so the browser
 * preview (localStorage) and the desktop app (real folders) share all other code.
 */
export interface ProjectRepository {
  /** Ask the user for a folder and load it. Resolves null if cancelled. */
  pickAndOpen(): Promise<{ project: Project; location: string } | null>
  /** Ask the user for a folder. Resolves null if cancelled. */
  pickFolder(title: string): Promise<string | null>
  /** Is there already an Inkwell project at this location? */
  projectExists(location: string): Promise<boolean>
  /** Location of a new project folder named `name` inside `parent`. */
  childLocation(parent: string, name: string): string
  save(project: Project, location: string): Promise<void>
  /** All snapshots of one chapter, oldest first ([] if none). */
  loadSnapshots(location: string, chapterId: string): Promise<Snapshot[]>
  /** Replace the stored snapshots of one chapter. */
  saveSnapshots(location: string, chapterId: string, snapshots: Snapshot[]): Promise<void>
}

type ProjectFile = Omit<Project, 'chapters' | 'codex' | 'relationships'> & {
  chapterMeta: Record<string, Omit<Chapter, 'content'>>
}

const join = (...parts: string[]) => parts.join('/').replace(/[\\/]+/g, '/')

/** Turn a title into a folder name that's valid on Windows, macOS and Linux. */
export function safeFolderName(title: string): string {
  const cleaned = title
    // eslint-disable-next-line no-control-regex
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/, '')
  return cleaned.slice(0, 80) || 'Untitled project'
}

const tauriRepository: ProjectRepository = {
  async pickAndOpen() {
    const { open } = await import('@tauri-apps/plugin-dialog')
    const fs = await import('@tauri-apps/plugin-fs')
    // recursive: grant access to everything inside the chosen folder (chapters/, snapshots/),
    // not just the folder itself. Tauri only lets the app touch paths the user picked.
    const dir = await open({ directory: true, recursive: true, title: 'Open an Inkwell project folder' })
    if (typeof dir !== 'string') return null

    const readJson = async <T,>(path: string, fallback: T): Promise<T> =>
      (await fs.exists(path)) ? (JSON.parse(await fs.readTextFile(path)) as T) : fallback

    if (!(await fs.exists(join(dir, 'project.json')))) {
      // Commonly the parent folder that holds several projects.
      throw new Error(`"${dir}" isn't an Inkwell project: it has no project.json. Choose the project's own folder (the one named after the book).`)
    }
    const file = JSON.parse(await fs.readTextFile(join(dir, 'project.json'))) as ProjectFile
    const codex = await readJson<Record<string, CodexEntry>>(join(dir, 'codex.json'), {})
    const relationships = await readJson<Relationship[]>(join(dir, 'relationships.json'), [])

    const chapters: Record<string, Chapter> = {}
    for (const id of file.chapterOrder) {
      const content = await readJson(join(dir, 'chapters', `${id}.json`), { type: 'doc', content: [] })
      chapters[id] = { ...file.chapterMeta[id], content }
    }

    const { chapterMeta: _meta, ...rest } = file
    return { project: { ...rest, chapters, codex, relationships }, location: dir }
  },

  async pickFolder(title) {
    const { open } = await import('@tauri-apps/plugin-dialog')
    // recursive: new projects and Save as write into subfolders of the chosen folder.
    const dir = await open({ directory: true, recursive: true, title })
    return typeof dir === 'string' ? dir : null
  },

  async projectExists(dir) {
    const fs = await import('@tauri-apps/plugin-fs')
    return fs.exists(join(dir, 'project.json'))
  },

  childLocation: (parent, name) => join(parent, safeFolderName(name)),

  async save(project, dir) {
    const fs = await import('@tauri-apps/plugin-fs')
    await fs.mkdir(join(dir, 'chapters'), { recursive: true })

    const chapterMeta: ProjectFile['chapterMeta'] = {}
    for (const chapter of Object.values(project.chapters)) {
      const { content, ...meta } = chapter
      chapterMeta[chapter.id] = meta
      await fs.writeTextFile(join(dir, 'chapters', `${chapter.id}.json`), JSON.stringify(content))
    }
    const { chapters: _chapters, codex, relationships, ...rest } = project
    const file: ProjectFile = { ...rest, chapterMeta }
    await fs.writeTextFile(join(dir, 'project.json'), JSON.stringify(file, null, 2))
    await fs.writeTextFile(join(dir, 'codex.json'), JSON.stringify(codex, null, 2))
    await fs.writeTextFile(join(dir, 'relationships.json'), JSON.stringify(relationships, null, 2))
  },

  async loadSnapshots(dir, chapterId) {
    const fs = await import('@tauri-apps/plugin-fs')
    const path = join(dir, 'snapshots', `${chapterId}.json`)
    return (await fs.exists(path)) ? (JSON.parse(await fs.readTextFile(path)) as Snapshot[]) : []
  },

  async saveSnapshots(dir, chapterId, snapshots) {
    const fs = await import('@tauri-apps/plugin-fs')
    await fs.mkdir(join(dir, 'snapshots'), { recursive: true })
    await fs.writeTextFile(join(dir, 'snapshots', `${chapterId}.json`), JSON.stringify(snapshots))
  },
}

/** Browser dev mode: no file system, so keep a single project in localStorage. */
const browserRepository: ProjectRepository = {
  async pickAndOpen() {
    const raw = localStorage.getItem('inkwell:dev-project')
    return raw ? { project: JSON.parse(raw) as Project, location: 'localStorage' } : null
  },
  async pickFolder() {
    return 'localStorage'
  },
  async projectExists() {
    return false // one slot; saving replaces it
  },
  childLocation: () => 'localStorage',
  async save(project) {
    localStorage.setItem('inkwell:dev-project', JSON.stringify(project))
  },
  async loadSnapshots(_location, chapterId) {
    const raw = localStorage.getItem(`inkwell:dev-snapshots:${chapterId}`)
    return raw ? (JSON.parse(raw) as Snapshot[]) : []
  },
  async saveSnapshots(_location, chapterId, snapshots) {
    localStorage.setItem(`inkwell:dev-snapshots:${chapterId}`, JSON.stringify(snapshots))
  },
}

/** The repository for the current platform: real folders in Tauri, localStorage in the browser. */
export const projectRepository: ProjectRepository = isTauri ? tauriRepository : browserRepository
