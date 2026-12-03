/**
 * The Markdown folder itself: `markdown/` inside the project's folder on the
 * desktop (so it's written wherever the project may be, and goes along into
 * version control with it), or a slot in this browser's storage in the
 * browser preview.
 */
import { isTauri } from '@/lib/platform/env'
import { joinPath } from '@/lib/platform/fileSystem'

/** The folder's name, inside the project's folder. */
export const MARKDOWN_FOLDER = 'markdown'

/** Reading and writing the files of the Markdown folder, by name. */
export interface SyncFolder {
  /** Where it is, to show the writer. */
  where: string
  /** The names of the files in it ([] when it doesn't exist yet). */
  list(): Promise<string[]>
  /** A file's text, or null when there's no such file (or it can't be read). */
  read(name: string): Promise<string | null>
  write(name: string, text: string): Promise<void>
  /** Remove a file (nothing if it's already gone). */
  remove(name: string): Promise<void>
}

/** On the desktop: a real folder beside the project's files. */
function diskFolder(location: string): SyncFolder {
  const dir = joinPath(location, MARKDOWN_FOLDER)
  const fs = () => import('@tauri-apps/plugin-fs')
  return {
    where: dir,
    async list() {
      const f = await fs()
      if (!(await f.exists(dir))) return []
      return (await f.readDir(dir)).filter((e) => e.isFile).map((e) => e.name)
    },
    async read(name) {
      try {
        return await (await fs()).readTextFile(joinPath(dir, name))
      } catch {
        return null
      }
    },
    async write(name, text) {
      const f = await fs()
      await f.mkdir(dir, { recursive: true })
      await f.writeTextFile(joinPath(dir, name), text)
    },
    async remove(name) {
      const f = await fs()
      const path = joinPath(dir, name)
      if (await f.exists(path)) await f.remove(path)
    },
  }
}

/** The browser preview's stand-in: the files as one object in localStorage. */
function storageFolder(location: string): SyncFolder {
  const key = `inkwell:dev-markdown:${location}`
  const load = (): Record<string, string> => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, string>
    } catch {
      return {}
    }
  }
  const store = (files: Record<string, string>) => localStorage.setItem(key, JSON.stringify(files))
  return {
    where: "this browser's storage",
    list: async () => Object.keys(load()),
    read: async (name) => load()[name] ?? null,
    write: async (name, text) => store({ ...load(), [name]: text }),
    remove: async (name) => {
      const { [name]: _gone, ...rest } = load()
      store(rest)
    },
  }
}

/** The Markdown folder of the project at `location`. */
export function syncFolderFor(location: string): SyncFolder {
  return isTauri ? diskFolder(location) : storageFolder(location)
}
