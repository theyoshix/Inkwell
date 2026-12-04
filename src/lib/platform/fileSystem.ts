/**
 * @module lib/platform/fileSystem
 *
 * Browsing folders for Inkwell's own themed file browser (ui/files): listing
 * a folder, the usual places (home, documents, desktop, downloads), and
 * reading a chosen file. Desktop only; the browser preview has no folders to
 * list, so the browser falls back to the file input there (`canBrowse`).
 *
 * Reading is limited to the user's home folder (the fs scope in
 * src-tauri/capabilities/default.json); writing still only happens where the
 * writer chose to save.
 */
import { isTauri } from './env'

/** One thing in a folder. */
export interface FolderEntry {
  name: string
  path: string
  isFolder: boolean
}

/** A place in the sidebar. */
export interface Place {
  label: string
  path: string
}

/** Whether folders can be browsed here (the desktop app), or only a file input (the browser preview). */
export const canBrowse = isTauri

/** The separator a path uses (Windows paths use backslashes). */
export const sepOf = (path: string) => (path.includes('\\') || /^[a-z]:/i.test(path) ? '\\' : '/')

/** A child path. */
export function joinPath(dir: string, name: string): string {
  const sep = sepOf(dir)
  return dir.endsWith(sep) ? `${dir}${name}` : `${dir}${sep}${name}`
}

/** The folder a path is in, or null at the top (a drive or "/"). */
export function parentOf(path: string): string | null {
  const sep = sepOf(path)
  const trimmed = path.length > 1 && path.endsWith(sep) && !/^[a-z]:\\$/i.test(path) ? path.slice(0, -1) : path
  if (/^[a-z]:\\?$/i.test(trimmed) || trimmed === '/') return null
  const i = trimmed.lastIndexOf(sep)
  if (i < 0) return null
  const parent = trimmed.slice(0, i)
  // "C:" alone isn't a folder; "C:\" is.
  return /^[a-z]:$/i.test(parent) ? `${parent}\\` : parent || '/'
}

/** The breadcrumbs of a path, top first: each folder's name and full path. */
export function crumbsOf(path: string): Place[] {
  const out: Place[] = []
  for (let p: string | null = path; p; p = parentOf(p)) {
    const sep = sepOf(p)
    const name = p === '/' ? '/' : /^[a-z]:\\?$/i.test(p) ? p.replace(/\\$/, '') : p.slice(p.replace(new RegExp(`\\${sep}$`), '').lastIndexOf(sep) + 1)
    out.unshift({ label: name, path: p })
  }
  return out
}

/** Whether a file name has one of these extensions (any case). */
export const hasExtension = (name: string, extensions: readonly string[]) => extensions.includes(name.split('.').pop()?.toLowerCase() ?? '')

/** Folders first, then files, each alphabetical; hidden ones (".git") left out. */
export function sortEntries(entries: FolderEntry[]): FolderEntry[] {
  return entries
    .filter((e) => !e.name.startsWith('.') && !/^(desktop\.ini|thumbs\.db|ntuser\.)/i.test(e.name))
    .sort((a, b) => (a.isFolder === b.isFolder ? a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }) : a.isFolder ? -1 : 1))
}

/** What's in a folder. Throws when it can't be read (permissions, gone). */
export async function listFolder(path: string): Promise<FolderEntry[]> {
  const fs = await import('@tauri-apps/plugin-fs')
  const entries = await fs.readDir(path)
  return sortEntries(entries.map((e) => ({ name: e.name, path: joinPath(path, e.name), isFolder: e.isDirectory })))
}

/** Home, Documents, Desktop and Downloads, where this machine has them. */
export async function usualPlaces(): Promise<Place[]> {
  const path = await import('@tauri-apps/api/path')
  const found = await Promise.all(
    ([
      ['Home', path.homeDir],
      ['Documents', path.documentDir],
      ['Desktop', path.desktopDir],
      ['Downloads', path.downloadDir],
    ] as const).map(async ([label, dir]) => {
      try {
        const place: Place = { label, path: await dir() }
        return place
      } catch {
        return null
      }
    }),
  )
  return found.filter((p): p is Place => p !== null)
}

/** Read a file's bytes. */
export async function readFileBytes(path: string): Promise<Uint8Array> {
  const fs = await import('@tauri-apps/plugin-fs')
  return fs.readFile(path)
}
