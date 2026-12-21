/**
 * The file access the project repository uses, with encryption in it: a
 * file under an unlocked encrypted project is sealed as it's written and
 * opened as it's read (features/encryption/keyring.ts says which folders).
 * Plain files read as they are, so a project half-way through being
 * encrypted or decrypted still opens.
 */
import { keyForPath, trackWrite } from '@/features/encryption/keyring'
import { isSealed, openBytes, readHeader, sealBytes, type EncryptionHeader, type ProjectKey } from '@/lib/crypto/sealing'

/** A folder entry. */
export interface FsEntry {
  name: string
  isFile: boolean
  isDirectory: boolean
}

/** The file operations the repository needs (Tauri's fs plugin has them all). */
export interface ProjectFs {
  exists(path: string): Promise<boolean>
  mkdir(path: string, options?: { recursive?: boolean }): Promise<void>
  readDir(path: string): Promise<FsEntry[]>
  remove(path: string): Promise<void>
  readFile(path: string): Promise<Uint8Array>
  writeFile(path: string, data: Uint8Array): Promise<void>
  readTextFile(path: string): Promise<string>
  writeTextFile(path: string, text: string): Promise<void>
}

/** Reading a sealed file of a project that isn't unlocked. */
export class LockedError extends Error {
  constructor() {
    super('This project is encrypted, and it isn’t unlocked.')
    this.name = 'LockedError'
  }
}

/** What `atomicWrites` needs on top of a ProjectFs: replacing a file by renaming another over it. */
export interface RenamingFs extends ProjectFs {
  rename(from: string, to: string): Promise<void>
}

/** The end of a file's name while it's being written (see `atomicWrites`). */
export const SAVING_SUFFIX = '.saving'

/**
 * `fs` whose writes are all-or-nothing: each file is written beside itself
 * (`name.saving`), then renamed over the old one, so a crash or power cut
 * mid-save leaves the old version or the new one, never half a file. When the
 * rename can't happen (another program holding the file, say), it writes in
 * place instead, as before.
 */
export function atomicWrites(fs: RenamingFs): ProjectFs {
  const writeFile = async (path: string, data: Uint8Array) => {
    const temp = path + SAVING_SUFFIX
    await fs.writeFile(temp, data)
    try {
      await fs.rename(temp, path)
    } catch {
      await fs.writeFile(path, data)
      await fs.remove(temp).catch(() => {})
    }
  }
  return {
    exists: (p) => fs.exists(p),
    mkdir: (p, o) => fs.mkdir(p, o),
    readDir: (p) => fs.readDir(p),
    remove: (p) => fs.remove(p),
    readFile: (p) => fs.readFile(p),
    readTextFile: (p) => fs.readTextFile(p),
    writeFile,
    writeTextFile: (p, text) => writeFile(p, new TextEncoder().encode(text)),
  }
}

/** The name of the file that says a folder is encrypted. */
export const ENCRYPTION_FILE = 'encryption.json'

const join = (...parts: string[]) => parts.join('/').replace(/[\\/]+/g, '/')

/**
 * `fs` with encryption: files are sealed with the key of the encrypted
 * project they're in, if it's unlocked.
 * @param keyFor - Which key a path takes (the keyring's, unless testing).
 */
export function sealedFs(fs: ProjectFs, keyFor: (path: string) => ProjectKey | null = keyForPath): ProjectFs {
  const readFile = async (path: string) => {
    const bytes = await fs.readFile(path)
    if (!isSealed(bytes)) return bytes
    const key = keyFor(path)
    if (!key) throw new LockedError()
    return openBytes(key.key, bytes)
  }
  const writeFile = (path: string, data: Uint8Array) =>
    trackWrite(
      (async () => {
        const key = keyFor(path)
        await fs.writeFile(path, key ? await sealBytes(key.key, data as Uint8Array<ArrayBuffer>) : data)
      })(),
    )
  return {
    exists: (p) => fs.exists(p),
    mkdir: (p, o) => fs.mkdir(p, o),
    readDir: (p) => fs.readDir(p),
    remove: (p) => fs.remove(p),
    readFile,
    writeFile,
    readTextFile: async (p) => new TextDecoder().decode(await readFile(p)),
    writeTextFile: (p, text) => writeFile(p, new TextEncoder().encode(text)),
  }
}

/** A folder's `encryption.json`, or null when it isn't encrypted. */
export async function readEncryptionFile(fs: ProjectFs, root: string): Promise<EncryptionHeader | null> {
  const path = join(root, ENCRYPTION_FILE)
  if (!(await fs.exists(path))) return null
  const header = readHeader(await fs.readTextFile(path))
  if (!header) throw new Error(`“${path}” can’t be read, so this project can’t be unlocked. It may come from a newer Inkwell.`)
  return header
}

// What's Inkwell's in a project or book folder; anything else there (the writer's own files) is left alone.
const DATA_FILES = new Set(['project.json', 'codex.json', 'relationships.json', 'series.json', 'chat.json'])
const DATA_FOLDERS = ['chapters', 'snapshots', 'backups', 'versions', 'images']

/** Every file of the project (or series) in `root`: its own files, its data folders, and each book in books/. */
export async function projectFilesIn(fs: ProjectFs, root: string): Promise<string[]> {
  const out: string[] = []
  const walk = async (dir: string) => {
    for (const e of await fs.readDir(dir)) {
      // A save cut off by a crash can leave `name.saving` behind: never Inkwell's data.
      if (e.isFile && !e.name.endsWith(SAVING_SUFFIX)) out.push(join(dir, e.name))
      else if (e.isDirectory) await walk(join(dir, e.name))
    }
  }
  const book = async (dir: string) => {
    for (const e of await fs.readDir(dir)) {
      if (e.isFile && DATA_FILES.has(e.name)) out.push(join(dir, e.name))
      else if (e.isDirectory && DATA_FOLDERS.includes(e.name)) await walk(join(dir, e.name))
    }
  }
  await book(root)
  const books = join(root, 'books')
  if (await fs.exists(books)) for (const e of await fs.readDir(books)) if (e.isDirectory) await book(join(books, e.name))
  return out
}

/**
 * Write every file of the project in `root` again, opened with `from` and
 * sealed with `to` (null: plain), to turn encryption on or off.
 * @param fs - Plain file access (not `sealedFs`).
 * @throws if a sealed file can't be opened with `from`.
 */
export async function rewriteProjectFiles(fs: ProjectFs, root: string, from: CryptoKey | null, to: CryptoKey | null): Promise<void> {
  for (const path of await projectFilesIn(fs, root)) {
    const bytes = await fs.readFile(path)
    let plain: Uint8Array = bytes
    if (isSealed(bytes)) {
      if (!from) throw new LockedError()
      plain = await openBytes(from, bytes)
    }
    await fs.writeFile(path, to ? await sealBytes(to, plain as Uint8Array<ArrayBuffer>) : plain)
  }
}
