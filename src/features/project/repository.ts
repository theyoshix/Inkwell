/**
 * On-disk project format (v2):
 *
 *   MyNovel/
 *     project.json          title, author, chapter order + metadata, canvas layout
 *     codex.json            characters, items, locations, factions, lore
 *     relationships.json
 *     chapters/<id>.json    one TipTap document per chapter
 *     snapshots/<id>.json   saved versions of that chapter (Snapshot[])
 *     images/<id>.webp      card images, and the cover and pictures in the text as a .jpg or .png (ids come from their content)
 *     chat.json             the companion conversation, only when the writer
 *                           chose to keep it (features/memory/keptChat.ts)
 *     encryption.json       only in an encrypted project (features/encryption):
 *                           then every other file is sealed (lib/crypto/sealing.ts)
 *
 * One file per chapter keeps saves small and diffs readable.
 *
 * A series (domain/series.ts) keeps the shared world at its top and each
 * book in a folder of its own:
 *
 *   My Series/
 *     series.json           the books in order, the last one open, and the world's
 *                           kinds, research, dictionary and house style
 *     codex.json            every entry, shared by all the books
 *     relationships.json    links between entries
 *     images/               entry faces and research pictures
 *     books/<book id>/      a book folder as above, minus codex.json; its
 *                           project.json says it's in a series, its
 *                           relationships.json holds links to its chapters and
 *                           notes, its images/ chapter strips, maps and cover
 *
 * An encrypted series keeps its encryption.json at the top: one password for
 * the world and every book.
 */
import { joinSeries, splitSeries, type BookPart, type SeriesWorld } from '@/domain/series'
import type { Chapter, CodexEntry, Id, Project, Relationship, Snapshot } from '@/domain/types'
import { bytesToDataUrl, dataUrlToBytes, mimeForExtension } from '@/lib/images/images'
import { isTauri } from '@/lib/platform/env'
import { carriedKey, keyForRoot, requestUnlock, setActiveEncryption, setRootKey, trackWrite } from '@/features/encryption/keyring'
import { openText, readHeader, sealText, SEALED_TEXT_PREFIX, type EncryptionHeader } from '@/lib/crypto/sealing'
import type { VersionTag } from '@/features/versions/versions'
import { backupsToRemove, parseBackupName, type BackupInfo } from './backups'
import { browseForProject, browsingFs, projectFolderRequest, type ProjectPlaces } from './browseProjects'
import { browseForFolder } from '@/ui/files/fileBrowserStore'
import { atomicWrites, ENCRYPTION_FILE, LockedError, type RenamingFs, readEncryptionFile, rewriteProjectFiles, sealedFs, type ProjectFs } from './projectFiles'

/**
 * Where projects are read from and written to. Swappable so the browser
 * preview (localStorage) and the desktop app (real folders) share all other code.
 */
export interface ProjectRepository {
  /** Ask the user for a folder and load it. Resolves null if cancelled. */
  pickAndOpen(): Promise<{ project: Project; location: string } | null>
  /** Ask the user for a folder. Resolves null if cancelled. */
  pickFolder(title: string): Promise<string | null>
  /**
   * Load the project or series in a folder chosen before (the project
   * library). Resolves null if the writer cancelled unlocking it.
   */
  openFolder(dir: string): Promise<{ project: Project; location: string } | null>
  /** Where new projects go unless the writer picks another folder: Documents/Inkwell (made if missing). */
  defaultProjectsFolder(): Promise<string>
  /** What's in a folder, read without opening it: a project, a series, or null for anything else. */
  describeFolder(dir: string): Promise<FolderSummary | null>
  /** The projects and series directly inside a folder, by title. */
  listProjectsIn(dir: string): Promise<FolderSummary[]>
  /** Is there already an Inkwell project at this location? */
  projectExists(location: string): Promise<boolean>
  /** Location of a new project folder named `name` inside `parent`. */
  childLocation(parent: string, name: string): string
  save(project: Project, location: string): Promise<void>
  /** All snapshots of one chapter, oldest first ([] if none). */
  loadSnapshots(location: string, chapterId: string): Promise<Snapshot[]>
  /** Replace the stored snapshots of one chapter. */
  saveSnapshots(location: string, chapterId: string, snapshots: Snapshot[]): Promise<void>
  /** The book's kept companion conversation (chat.json), or null when there's none. */
  loadChat(location: string): Promise<unknown[] | null>
  /** Keep the book's companion conversation; null removes it. */
  saveChat(location: string, turns: unknown[] | null): Promise<void>
  /** Write a backup (see backups.ts) and remove the oldest beyond the ones kept. */
  writeBackup(location: string, name: string, project: Project): Promise<void>
  /** The project's backups, newest first. */
  listBackups(location: string): Promise<BackupInfo[]>
  /** Read one backup. */
  readBackup(location: string, name: string): Promise<Project>
  /** Write a tagged version (features/versions), or write it again after a rename. */
  writeVersion(location: string, version: VersionTag): Promise<void>
  /** The project's tagged versions, in no order (ones that can't be read are left out). */
  listVersions(location: string): Promise<VersionTag[]>
  removeVersion(location: string, id: Id): Promise<void>
  /** Open another book of the series the book at `location` is in. */
  openBook(location: string, bookId: Id): Promise<{ project: Project; location: string }>
  /** Where a book of a new series goes: a folder named after the series inside `parent`, the book in its books/. */
  seriesBookLocation(parent: string, seriesTitle: string, bookId: Id): string
  /** Where another book of the series the book at `location` is in goes. */
  siblingBookLocation(location: string, bookId: Id): string
  /** Is there already something (a folder or file) where a new series named `seriesTitle` would go in `parent`? */
  seriesFolderTaken(parent: string, seriesTitle: string): Promise<boolean>
  /** The folder whose `encryption.json` covers the book at `location`: its own, or its series' top folder. */
  encryptionRootOf(location: string, inSeries: boolean): string
  /** The root's encryption, or null when it isn't encrypted. */
  readEncryption(root: string): Promise<EncryptionHeader | null>
  /** Write the root's encryption (null removes it, leaving the project plain). */
  writeEncryption(root: string, header: EncryptionHeader | null): Promise<void>
  /** Write every file of the project in `root` again, opened with `from` and sealed with `to` (null: plain). */
  rewriteFiles(root: string, from: CryptoKey | null, to: CryptoKey | null): Promise<void>
}

/**
 * A project or series folder, read without opening it (for the project
 * library). An encrypted one says only that: its title and counts are sealed.
 */
export interface FolderSummary {
  /** The folder to open: the project's own, or a series' top folder. */
  location: string
  kind: 'project' | 'series'
  encrypted: boolean
  /** Null when encrypted. */
  title: string | null
  /** Words and chapters (of every book, for a series); null when encrypted. */
  words: number | null
  chapters: number | null
  /** A series' books. */
  books?: number
}

/** The folder's own name: the last part of its path. */
export const folderName = (dir: string) => dir.replace(/[\\/]+$/, '').split(/[\\/]/).pop() || dir

type ProjectFile = Omit<Project, 'chapters' | 'codex' | 'relationships' | 'images' | 'series'> & {
  chapterMeta: Record<string, Omit<Chapter, 'content'>>
  /** The book is one of a series: the world is two folders up (see the format above). */
  inSeries?: true
}

/** series.json: the series' books and the world's parts that aren't files of their own. */
type SeriesFile = Omit<SeriesWorld, 'codex' | 'relationships' | 'images'> & {
  formatVersion: 2
  /** The book open last, opened first next time. */
  lastBook?: Id
}

const join = (...parts: string[]) => parts.join('/').replace(/[\\/]+/g, '/')

/** The series folder of a book folder inside it (two folders up: My Series/books/<id>). */
export function seriesDirOf(bookDir: string): string {
  return join(bookDir).replace(/\/+$/, '').split('/').slice(0, -2).join('/')
}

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

/** The images cards use, written to images/ (new ones only), and files no card uses removed. */
export async function saveImages(fs: ProjectFs, dir: string, images: Record<string, string>) {
  const ids = Object.keys(images)
  const folder = join(dir, 'images')
  if (ids.length === 0 && !(await fs.exists(folder))) return
  await fs.mkdir(folder, { recursive: true })
  const fileName = (id: string) => `${id}.${/^data:image\/(png|jpeg)/.exec(images[id])?.[1].replace('jpeg', 'jpg') ?? 'webp'}`
  const keep = new Set(ids.map(fileName))
  for (const id of ids) {
    const path = join(folder, fileName(id))
    // Named after their content: an existing file is already right.
    if (!(await fs.exists(path))) await fs.writeFile(path, dataUrlToBytes(images[id]).bytes)
  }
  for (const f of await fs.readDir(folder)) {
    if (f.isFile && /^img_[0-9a-f]+\./i.test(f.name) && !keep.has(f.name)) await fs.remove(join(folder, f.name))
  }
}

type Fs = ProjectFs

/** Tauri's file system, unencrypted (for encryption.json and turning encryption on or off). */
// Writes go through a temporary file and a rename, so a crash mid-save never leaves half a file.
const plainFs = async (): Promise<ProjectFs> => atomicWrites((await import('@tauri-apps/plugin-fs')) as unknown as RenamingFs)
/** Tauri's file system, sealing and opening the files of unlocked encrypted projects. */
const projectFs = async (): Promise<ProjectFs> => sealedFs(await plainFs())

/**
 * Make sure the encrypted project in `root` (if it is one) is unlocked,
 * asking the writer for its password.
 * @returns false if they cancelled.
 */
async function unlockRoot(header: EncryptionHeader | null, root: string): Promise<boolean> {
  if (!header || keyForRoot(root)) return true
  const key = await requestUnlock({ name: root.replace(/[\\/]+$/, '').split(/[\\/]/).pop() ?? root, header })
  if (!key) return false
  setRootKey(root, key)
  return true
}

/** After opening or saving a book: remember whether it's encrypted, and as which project. */
function noteActive(project: Project, root: string) {
  const key = keyForRoot(root)
  setActiveEncryption(key ? { ...key, projectId: project.id, seriesId: project.series?.id } : null)
}

/**
 * Before saving `project` to `root`: a copy of the open encrypted project
 * (Save as, made into a series) is encrypted too; a plain project saved over
 * an encrypted one leaves it plain.
 */
async function prepareRoot(
  project: Project,
  root: string,
  read: (root: string) => Promise<EncryptionHeader | null>,
  write: (root: string, header: EncryptionHeader | null) => Promise<void>,
) {
  if (keyForRoot(root)) return
  const carried = carriedKey(project)
  if (carried) {
    await write(root, carried.header)
    setRootKey(root, carried)
  } else if (!project.series && (await read(root))) {
    await write(root, null)
  }
}

/** Read a JSON file, or `fallback` when there's none. */
async function readJson<T>(fs: Pick<Fs, 'exists' | 'readTextFile'>, path: string, fallback: T): Promise<T> {
  return (await fs.exists(path)) ? (JSON.parse(await fs.readTextFile(path)) as T) : fallback
}

/** Every picture in a folder's images/, by id (its file name without the extension). */
export async function readImages(fs: Fs, dir: string): Promise<Record<string, string>> {
  const images: Record<string, string> = {}
  if (!(await fs.exists(join(dir, 'images')))) return images
  for (const f of await fs.readDir(join(dir, 'images'))) {
    const m = f.isFile ? /^((?:img|pic)_[0-9a-f]+)\.(webp|png|jpe?g)$/i.exec(f.name) : null
    if (m) images[m[1]] = bytesToDataUrl(await fs.readFile(join(dir, 'images', f.name)), mimeForExtension(m[2]))
  }
  return images
}

/** Read the book in a folder: on its own, or with its series' world joined in. */
async function loadBook(fs: Fs, dir: string): Promise<Project> {
  const file = JSON.parse(await fs.readTextFile(join(dir, 'project.json'))) as ProjectFile
  const relationships = await readJson<Relationship[]>(fs, join(dir, 'relationships.json'), [])
  const chapters: Record<string, Chapter> = {}
  for (const id of file.chapterOrder) {
    const content = await readJson(fs, join(dir, 'chapters', `${id}.json`), { type: 'doc', content: [] })
    chapters[id] = { ...file.chapterMeta[id], content }
  }
  const images = await readImages(fs, dir)
  const { chapterMeta: _meta, inSeries, ...rest } = file

  if (!inSeries) {
    const codex = await readJson<Record<string, CodexEntry>>(fs, join(dir, 'codex.json'), {})
    return { ...rest, chapters, codex, relationships, images }
  }
  const top = seriesDirOf(dir)
  const { formatVersion: _version, lastBook: _last, ...seriesFile } = JSON.parse(await fs.readTextFile(join(top, 'series.json'))) as SeriesFile
  const world: SeriesWorld = {
    ...seriesFile,
    codex: await readJson<Record<string, CodexEntry>>(fs, join(top, 'codex.json'), {}),
    relationships: await readJson<Relationship[]>(fs, join(top, 'relationships.json'), []),
    images: await readImages(fs, top),
  }
  return joinSeries(world, { ...rest, chapters, relationships, images })
}

/** Write a book's own folder: chapters, project.json, its links and pictures (and codex.json for a book alone). */
async function saveBook(fs: Fs, dir: string, book: BookPart & Partial<Pick<Project, 'codex'>>, inSeries: boolean) {
  await fs.mkdir(join(dir, 'chapters'), { recursive: true })
  const chapterMeta: ProjectFile['chapterMeta'] = {}
  for (const chapter of Object.values(book.chapters)) {
    const { content, ...meta } = chapter
    chapterMeta[chapter.id] = meta
    await fs.writeTextFile(join(dir, 'chapters', `${chapter.id}.json`), JSON.stringify(content))
  }
  await saveImages(fs, dir, book.images ?? {})
  const { chapters: _chapters, codex, relationships, images: _images, ...rest } = book
  const file: ProjectFile = { ...rest, chapterMeta, ...(inSeries && { inSeries: true as const }) }
  await fs.writeTextFile(join(dir, 'project.json'), JSON.stringify(file, null, 2))
  if (!inSeries) await fs.writeTextFile(join(dir, 'codex.json'), JSON.stringify(codex ?? {}, null, 2))
  await fs.writeTextFile(join(dir, 'relationships.json'), JSON.stringify(relationships, null, 2))
}

/** Write a series' world at its top folder: series.json, codex.json, the links between entries, the world's pictures. */
async function saveWorld(fs: Fs, top: string, world: SeriesWorld, lastBook: Id) {
  await fs.mkdir(top, { recursive: true })
  await saveImages(fs, top, world.images)
  const { codex, relationships, images: _images, ...rest } = world
  const file: SeriesFile = { formatVersion: 2, ...rest, lastBook }
  await fs.writeTextFile(join(top, 'series.json'), JSON.stringify(file, null, 2))
  await fs.writeTextFile(join(top, 'codex.json'), JSON.stringify(codex, null, 2))
  await fs.writeTextFile(join(top, 'relationships.json'), JSON.stringify(relationships, null, 2))
}

/** Words and chapters of a book's project.json. */
function countBook(file: Pick<ProjectFile, 'chapterOrder' | 'chapterMeta'>): { words: number; chapters: number } {
  const words = file.chapterOrder.reduce((n, id) => n + (file.chapterMeta[id]?.wordCount ?? 0), 0)
  return { words, chapters: file.chapterOrder.length }
}

/**
 * Read what a folder holds without opening it (plain reads: an encrypted
 * folder is only reported as encrypted). Books of a series are skipped: they
 * open from the series' folder.
 */
export async function describeFolderWith(fs: Pick<ProjectFs, 'exists' | 'readTextFile'>, dir: string): Promise<FolderSummary | null> {
  const encrypted = await fs.exists(join(dir, ENCRYPTION_FILE))
  if (await fs.exists(join(dir, 'series.json'))) {
    if (encrypted) return { location: dir, kind: 'series', encrypted, title: null, words: null, chapters: null }
    const series = JSON.parse(await fs.readTextFile(join(dir, 'series.json'))) as SeriesFile
    let words = 0
    let chapters = 0
    for (const book of series.info.books) {
      const file = await readJson<ProjectFile | null>(fs, join(dir, 'books', book.id, 'project.json'), null)
      if (!file) continue
      const counted = countBook(file)
      words += counted.words
      chapters += counted.chapters
    }
    return { location: dir, kind: 'series', encrypted, title: series.info.title, words, chapters, books: series.info.books.length }
  }
  if (!(await fs.exists(join(dir, 'project.json')))) return null
  if (encrypted) return { location: dir, kind: 'project', encrypted, title: null, words: null, chapters: null }
  const file = JSON.parse(await fs.readTextFile(join(dir, 'project.json'))) as ProjectFile
  if (file.inSeries) return null
  return { location: dir, kind: 'project', encrypted, title: file.title, ...countBook(file) }
}

/** Documents/Inkwell, and reading folders' marks the way the browser may. */
async function browsingPlaces(): Promise<ProjectPlaces> {
  const { peekProjectFile } = await import('@/lib/platform/fileSystem')
  const fs = browsingFs(peekProjectFile)
  return { projects: await tauriRepository.defaultProjectsFolder(), describe: (dir) => describeFolderWith(fs, dir) }
}

const tauriRepository: ProjectRepository = {
  async pickAndOpen() {
    // Inkwell's own browser, with projects marked. Choosing grants access to
    // everything inside the folder (chapters/, snapshots/), as the OS dialog did.
    const dir = await browseForProject(await browsingPlaces())
    if (!dir) return null
    return tauriRepository.openFolder(dir)
  },

  async openFolder(dir) {
    const fs = await projectFs()
    if (!(await unlockRoot(await readEncryptionFile(fs, dir), dir))) return null

    // A series: the book open last (or the first).
    if (await fs.exists(join(dir, 'series.json'))) {
      const series = JSON.parse(await fs.readTextFile(join(dir, 'series.json'))) as SeriesFile
      const bookId = series.info.books.some((b) => b.id === series.lastBook) ? series.lastBook : series.info.books[0]?.id
      if (!bookId) throw new Error(`The series in "${dir}" has no books.`)
      const location = join(dir, 'books', bookId)
      const project = await loadBook(fs, location)
      noteActive(project, dir)
      return { project, location }
    }
    if (!(await fs.exists(join(dir, 'project.json')))) {
      // Commonly the parent folder that holds several projects.
      throw new Error(`"${dir}" isn't an Inkwell project: it has no project.json. Choose the project's own folder (the one named after the book).`)
    }
    let file: ProjectFile
    try {
      file = JSON.parse(await fs.readTextFile(join(dir, 'project.json'))) as ProjectFile
    } catch (err) {
      // A book of an encrypted series: the series' encryption.json is two folders up.
      if (err instanceof LockedError) throw new Error(`“${dir}” is a book of an encrypted series. Open the series’ folder instead (two folders up, the one with series.json).`)
      throw err
    }
    if (file.inSeries) {
      // Its world is two folders up, outside what was chosen (and so outside what Inkwell may touch).
      throw new Error(`"${file.title}" is a book of a series. Open the series' folder instead (two folders up, the one with series.json): its books open from there.`)
    }
    const project = await loadBook(fs, dir)
    noteActive(project, dir)
    return { project, location: dir }
  },

  async pickFolder(title) {
    // Choosing grants everything inside: new projects and Save as write into subfolders.
    return browseForFolder(projectFolderRequest(title, await browsingPlaces()))
  },

  async defaultProjectsFolder() {
    const { documentDir } = await import('@tauri-apps/api/path')
    const dir = join(await documentDir(), 'Inkwell')
    const fs = await plainFs()
    if (!(await fs.exists(dir))) await fs.mkdir(dir, { recursive: true })
    return dir
  },

  async describeFolder(dir) {
    return describeFolderWith(await plainFs(), dir)
  },

  async listProjectsIn(dir) {
    const fs = await plainFs()
    if (!(await fs.exists(dir))) return []
    const found: FolderSummary[] = []
    for (const entry of await fs.readDir(dir)) {
      if (!entry.isDirectory) continue
      const summary = await describeFolderWith(fs, join(dir, entry.name)).catch(() => null)
      if (summary) found.push(summary)
    }
    return found.sort((a, b) => (a.title ?? folderName(a.location)).localeCompare(b.title ?? folderName(b.location)))
  },

  async projectExists(dir) {
    const fs = await projectFs()
    return fs.exists(join(dir, 'project.json'))
  },

  childLocation: (parent, name) => join(parent, safeFolderName(name)),

  async save(project, dir) {
    const root = tauriRepository.encryptionRootOf(dir, !!project.series)
    await prepareRoot(project, root, (r) => tauriRepository.readEncryption(r), (r, h) => tauriRepository.writeEncryption(r, h))
    const fs = await projectFs()
    if (!project.series) {
      await saveBook(fs, dir, project, false)
    } else {
      const { world, book } = splitSeries(project)
      await saveWorld(fs, seriesDirOf(dir), world, project.id)
      await saveBook(fs, dir, book, true)
    }
    noteActive(project, root)
  },

  async openBook(location, bookId) {
    const fs = await projectFs()
    const dir = join(seriesDirOf(location), 'books', bookId)
    const project = await loadBook(fs, dir)
    noteActive(project, seriesDirOf(location))
    return { project, location: dir }
  },

  seriesBookLocation: (parent, seriesTitle, bookId) => join(parent, safeFolderName(seriesTitle), 'books', bookId),

  siblingBookLocation: (location, bookId) => join(seriesDirOf(location), 'books', bookId),

  async seriesFolderTaken(parent, seriesTitle) {
    const fs = await projectFs()
    return fs.exists(join(parent, safeFolderName(seriesTitle)))
  },

  async loadSnapshots(dir, chapterId) {
    const fs = await projectFs()
    const path = join(dir, 'snapshots', `${chapterId}.json`)
    return (await fs.exists(path)) ? (JSON.parse(await fs.readTextFile(path)) as Snapshot[]) : []
  },

  async saveSnapshots(dir, chapterId, snapshots) {
    const fs = await projectFs()
    await fs.mkdir(join(dir, 'snapshots'), { recursive: true })
    await fs.writeTextFile(join(dir, 'snapshots', `${chapterId}.json`), JSON.stringify(snapshots))
  },

  async loadChat(dir) {
    const fs = await projectFs()
    const path = join(dir, 'chat.json')
    if (!(await fs.exists(path))) return null
    const turns = JSON.parse(await fs.readTextFile(path)) as unknown
    return Array.isArray(turns) ? turns : null
  },

  async saveChat(dir, turns) {
    const fs = await projectFs()
    const path = join(dir, 'chat.json')
    if (turns) await fs.writeTextFile(path, JSON.stringify(turns))
    else if (await fs.exists(path)) await fs.remove(path)
  },

  async writeBackup(dir, name, project) {
    const fs = await projectFs()
    const folder = join(dir, 'backups')
    await fs.mkdir(folder, { recursive: true })
    await fs.writeTextFile(join(folder, `${name}.json`), JSON.stringify(project))
    const names = (await fs.readDir(folder)).filter((e) => e.isFile && e.name.endsWith('.json')).map((e) => e.name.slice(0, -5))
    for (const old of backupsToRemove(names)) await fs.remove(join(folder, `${old}.json`))
  },

  async listBackups(dir) {
    const fs = await projectFs()
    const folder = join(dir, 'backups')
    if (!(await fs.exists(folder))) return []
    return (await fs.readDir(folder))
      .flatMap((e) => {
        const name = e.name.replace(/\.json$/, '')
        const takenAt = e.isFile && e.name.endsWith('.json') ? parseBackupName(name) : null
        return takenAt ? [{ name, takenAt }] : []
      })
      .sort((a, b) => b.takenAt.getTime() - a.takenAt.getTime())
  },

  async readBackup(dir, name) {
    const fs = await projectFs()
    return JSON.parse(await fs.readTextFile(join(dir, 'backups', `${name}.json`))) as Project
  },

  async writeVersion(dir, version) {
    const fs = await projectFs()
    await fs.mkdir(join(dir, 'versions'), { recursive: true })
    await fs.writeTextFile(join(dir, 'versions', `${version.id}.json`), JSON.stringify(version))
  },

  async listVersions(dir) {
    const fs = await projectFs()
    const folder = join(dir, 'versions')
    if (!(await fs.exists(folder))) return []
    const files = (await fs.readDir(folder)).filter((e) => e.isFile && e.name.endsWith('.json'))
    const read = await Promise.all(files.map((e) => fs.readTextFile(join(folder, e.name)).then(readVersion, () => null)))
    return read.filter((v): v is VersionTag => v !== null)
  },

  async removeVersion(dir, id) {
    const fs = await projectFs()
    const path = join(dir, 'versions', `${id}.json`)
    if (await fs.exists(path)) await fs.remove(path)
  },

  encryptionRootOf: (location, inSeries) => (inSeries ? seriesDirOf(location) : join(location).replace(/\/+$/, '')),

  async readEncryption(root) {
    return readEncryptionFile(await plainFs(), root)
  },

  async writeEncryption(root, header) {
    const fs = await plainFs()
    const path = join(root, ENCRYPTION_FILE)
    if (header) {
      await fs.mkdir(root, { recursive: true })
      await fs.writeTextFile(path, JSON.stringify(header, null, 2))
    } else if (await fs.exists(path)) {
      await fs.remove(path)
    }
  },

  async rewriteFiles(root, from, to) {
    await rewriteProjectFiles(await plainFs(), root, from, to)
  },
}

/** A version file's contents, or null when it isn't one. */
function readVersion(text: string): VersionTag | null {
  try {
    const v = JSON.parse(text) as Partial<VersionTag> | null
    return v && typeof v.id === 'string' && typeof v.name === 'string' && typeof v.takenAt === 'string' && v.project?.chapters ? (v as VersionTag) : null
  } catch {
    return null
  }
}

/** Where the browser preview keeps each version: this and its id. */
const DEV_VERSION = 'inkwell:dev-version:'

/** Browser dev mode: no file system, so keep a single project in localStorage. */
/** Browser dev mode's one series: the world, and which book was open last. */
const DEV_SERIES = 'inkwell:dev-series'
/** What the browser saved last: the one project or the series (Open brings that back). */
const DEV_LAST = 'inkwell:dev-last'
/** A book of the dev series, by id. */
const devBookKey = (id: Id) => `inkwell:dev-book:${id}`
/** Where a book of the dev series "is". */
const devBookLocation = (id: Id) => `localStorage/series/${id}`
/** The browser preview's encryption.json. */
const DEV_ENCRYPTION = 'inkwell:dev-encryption'
/** Every project and series in the browser preview shares one root (one slot). */
const DEV_ROOT = 'localStorage'
/** The browser preview's project entries (all of them but encryption.json). */
const isDevEntry = (k: string) => k.startsWith('inkwell:dev-') && k !== DEV_ENCRYPTION

/** A stored entry, opened if it's sealed. */
async function devGet(name: string): Promise<string | null> {
  const raw = localStorage.getItem(name)
  if (raw === null || !raw.startsWith(SEALED_TEXT_PREFIX)) return raw
  const key = keyForRoot(DEV_ROOT)
  if (!key) throw new LockedError()
  return openText(key.key, raw)
}

/** Store an entry, sealed if the project is encrypted. */
function devSet(name: string, text: string): Promise<void> {
  return trackWrite(
    (async () => {
      const key = keyForRoot(DEV_ROOT)
      localStorage.setItem(name, key ? await sealText(key.key, text) : text)
    })(),
  )
}

const devJson = async <T>(name: string): Promise<T | null> => JSON.parse((await devGet(name)) ?? 'null') as T | null

/** Read a book of the browser's one series, with the world joined in. */
async function loadDevBook(bookId: Id): Promise<{ project: Project; location: string }> {
  const series = await devJson<{ world: SeriesWorld; lastBook: Id }>(DEV_SERIES)
  const book = await devJson<BookPart>(devBookKey(bookId))
  if (!series || !book) throw new Error('That book of the series isn’t in this browser’s storage.')
  const project = joinSeries(series.world, book)
  noteActive(project, DEV_ROOT)
  return { project, location: devBookLocation(bookId) }
}

const browserRepository: ProjectRepository = {
  async pickAndOpen() {
    if (!(await unlockRoot(await browserRepository.readEncryption(DEV_ROOT), DEV_ROOT))) return null
    // The series, if one was made here (the book open last); else the one project.
    const series = await devJson<{ world: SeriesWorld; lastBook: Id }>(DEV_SERIES)
    if (series && (await devGet(DEV_LAST)) === 'series') return loadDevBook(series.lastBook)
    const project = await devJson<Project>('inkwell:dev-project')
    if (!project) return null
    noteActive(project, DEV_ROOT)
    return { project, location: 'localStorage' }
  },
  async openBook(_location, bookId) {
    return loadDevBook(bookId)
  },
  seriesBookLocation: (_parent, _title, bookId) => devBookLocation(bookId),
  siblingBookLocation: (_location, bookId) => devBookLocation(bookId),
  async seriesFolderTaken() {
    return false // one series; making another replaces it
  },
  async pickFolder() {
    return 'localStorage'
  },
  async openFolder() {
    return browserRepository.pickAndOpen()
  },
  async defaultProjectsFolder() {
    return DEV_ROOT
  },
  async describeFolder(dir) {
    // The browser keeps its one project (or series) in its storage, nowhere else.
    if (dir !== DEV_ROOT) return null
    const encrypted = (await devGet(DEV_ENCRYPTION)) !== null
    const series = (await devGet(DEV_LAST)) === 'series'
    const blank = { location: DEV_ROOT, encrypted, title: null, words: null, chapters: null }
    if (series) {
      if (encrypted) return { ...blank, kind: 'series' as const }
      const stored = await devJson<{ world: SeriesWorld }>(DEV_SERIES)
      if (!stored) return null
      let words = 0
      let chapters = 0
      for (const book of stored.world.info.books) {
        const part = await devJson<BookPart>(devBookKey(book.id))
        if (!part) continue
        chapters += part.chapterOrder.length
        words += part.chapterOrder.reduce((n, id) => n + (part.chapters[id]?.wordCount ?? 0), 0)
      }
      return { ...blank, kind: 'series' as const, title: stored.world.info.title, words, chapters, books: stored.world.info.books.length }
    }
    if ((await devGet('inkwell:dev-project')) === null) return null
    if (encrypted) return { ...blank, kind: 'project' as const }
    const project = await devJson<Project>('inkwell:dev-project')
    if (!project) return null
    const words = project.chapterOrder.reduce((n, id) => n + (project.chapters[id]?.wordCount ?? 0), 0)
    return { ...blank, kind: 'project' as const, title: project.title, words, chapters: project.chapterOrder.length }
  },
  async listProjectsIn() {
    const one = await browserRepository.describeFolder(DEV_ROOT)
    return one ? [one] : []
  },
  async projectExists() {
    return false // one slot; saving replaces it
  },
  childLocation: () => 'localStorage',
  async save(project) {
    await prepareRoot(project, DEV_ROOT, (r) => browserRepository.readEncryption(r), (r, h) => browserRepository.writeEncryption(r, h))
    // Which was saved last decides what Open brings back.
    await devSet(DEV_LAST, project.series ? 'series' : 'project')
    if (!project.series) {
      await devSet('inkwell:dev-project', JSON.stringify(project))
    } else {
      const { world, book } = splitSeries(project)
      await devSet(DEV_SERIES, JSON.stringify({ world, lastBook: project.id }))
      await devSet(devBookKey(project.id), JSON.stringify(book))
    }
    noteActive(project, DEV_ROOT)
  },
  async loadSnapshots(_location, chapterId) {
    return (await devJson<Snapshot[]>(`inkwell:dev-snapshots:${chapterId}`)) ?? []
  },
  async saveSnapshots(_location, chapterId, snapshots) {
    await devSet(`inkwell:dev-snapshots:${chapterId}`, JSON.stringify(snapshots))
  },
  async loadChat() {
    return devJson<unknown[]>('inkwell:dev-chat')
  },
  async saveChat(_location, turns) {
    if (turns) await devSet('inkwell:dev-chat', JSON.stringify(turns))
    else localStorage.removeItem('inkwell:dev-chat')
  },
  // Backups in the browser preview: one localStorage entry per backup, the same rules.
  async writeBackup(_location, name, project) {
    await devSet(`inkwell:dev-backup:${name}`, JSON.stringify(project))
    const names = Object.keys(localStorage).filter((k) => k.startsWith('inkwell:dev-backup:')).map((k) => k.slice('inkwell:dev-backup:'.length))
    for (const old of backupsToRemove(names)) localStorage.removeItem(`inkwell:dev-backup:${old}`)
  },
  async listBackups() {
    return Object.keys(localStorage)
      .filter((k) => k.startsWith('inkwell:dev-backup:'))
      .flatMap((k) => {
        const name = k.slice('inkwell:dev-backup:'.length)
        const takenAt = parseBackupName(name)
        return takenAt ? [{ name, takenAt }] : []
      })
      .sort((a, b) => b.takenAt.getTime() - a.takenAt.getTime())
  },
  async readBackup(_location, name) {
    return (await devJson<Project>(`inkwell:dev-backup:${name}`)) as Project
  },
  // Versions in the browser preview: one localStorage entry each.
  async writeVersion(_location, version) {
    await devSet(`${DEV_VERSION}${version.id}`, JSON.stringify(version))
  },
  async listVersions() {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith(DEV_VERSION))
    const read = await Promise.all(keys.map((k) => devGet(k).then((text) => readVersion(text ?? ''), () => null)))
    return read.filter((v): v is VersionTag => v !== null)
  },
  async removeVersion(_location, id) {
    localStorage.removeItem(`${DEV_VERSION}${id}`)
  },
  encryptionRootOf: () => DEV_ROOT,
  async readEncryption() {
    const raw = localStorage.getItem(DEV_ENCRYPTION)
    if (raw === null) return null
    const header = readHeader(raw)
    if (!header) throw new Error('This browser’s encryption settings can’t be read.')
    return header
  },
  async writeEncryption(_root, header) {
    if (header) localStorage.setItem(DEV_ENCRYPTION, JSON.stringify(header))
    else localStorage.removeItem(DEV_ENCRYPTION)
  },
  async rewriteFiles(_root, from, to) {
    for (const name of Object.keys(localStorage).filter(isDevEntry)) {
      const raw = localStorage.getItem(name) ?? ''
      let plain = raw
      if (raw.startsWith(SEALED_TEXT_PREFIX)) {
        if (!from) throw new LockedError()
        plain = await openText(from, raw)
      }
      localStorage.setItem(name, to ? await sealText(to, plain) : plain)
    }
  },
}

/** The repository for the current platform: real folders in Tauri, localStorage in the browser. */
export const projectRepository: ProjectRepository = isTauri ? tauriRepository : browserRepository
