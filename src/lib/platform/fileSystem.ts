/**
 * @module lib/platform/fileSystem
 *
 * Browsing folders for Inkwell's own themed file browser (ui/files): listing
 * a folder, the usual places (home, documents, desktop, downloads), and
 * reading a chosen file. Desktop only; the browser preview has no folders to
 * list, so the browser falls back to the file input there (`canBrowse`).
 *
 * Browsing reaches every drive, through the app's own commands
 * (src-tauri/src/folders.rs): listing a folder gives only names, never what's
 * in the files. Files and folders become readable (and writable) once the
 * writer chooses them (`allowPath`, `readChosenFile`), as the OS dialog does.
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
  const { invoke } = await import('@tauri-apps/api/core')
  const entries = await invoke<{ name: string; is_folder: boolean }[]>('list_folder', { path })
  return sortEntries(entries.map((e) => ({ name: e.name, path: joinPath(path, e.name), isFolder: e.is_folder })))
}

/** The drives there are, for the browser's places ("C:", "D:"; "/" elsewhere). */
export async function listDrives(): Promise<Place[]> {
  const { invoke } = await import('@tauri-apps/api/core')
  const drives = await invoke<string[]>('list_drives')
  return drives.map((d) => ({ label: d.replace(/\\$/, ''), path: d }))
}

/** A folder or file Inkwell may reach outside its own (chosen in the file browser or a system dialog). */
export interface Grant {
  path: string
  folder: boolean
}

/** Every folder and file Inkwell may reach outside its own ([] in the browser). See src-tauri/src/grants.rs. */
export async function listGrants(): Promise<Grant[]> {
  if (!isTauri) return []
  const { invoke } = await import('@tauri-apps/api/core')
  return invoke<Grant[]>('list_grants')
}

/** Forget folders or files: unreachable at once, and gone from the saved list when Inkwell next starts. */
export async function forgetGrants(grants: Grant[]): Promise<void> {
  const { invoke } = await import('@tauri-apps/api/core')
  await invoke('forget_grants', { grants: grants.map((g) => [g.path, g.folder]) })
}

/**
 * The text of a project's own description file (project.json, series.json or
 * encryption.json only), read before the folder is chosen, to mark it in the
 * browser. Null when it isn't there.
 */
export async function peekProjectFile(path: string): Promise<string | null> {
  const { invoke } = await import('@tauri-apps/api/core')
  return invoke<string | null>('peek_project_file', { path })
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

/** Read a file's bytes. Inkwell must already be allowed to (see `readChosenFile`). */
export async function readFileBytes(path: string): Promise<Uint8Array> {
  const fs = await import('@tauri-apps/plugin-fs')
  return fs.readFile(path)
}

/** Read a file the writer chose (or one that has to come with it, like a dictionary's other half): allow it, then read it. */
export async function readChosenFile(path: string): Promise<Uint8Array> {
  await allowPath(path, 'file')
  return readFileBytes(path)
}

/**
 * Let Inkwell read and write what the writer chose in its browser: a folder
 * and everything in it, or one file (the OS dialog does this by itself).
 * Never a whole drive, the home folder, system folders or Inkwell's settings;
 * throws with the reason then.
 */
export async function allowPath(path: string, kind: 'folder' | 'file'): Promise<void> {
  const { invoke } = await import('@tauri-apps/api/core')
  await invoke('allow_path', { path, folder: kind === 'folder' })
}

/** Make a new, empty folder (inside the home folder). Throws with a reason when it can't. */
export async function makeFolder(path: string): Promise<void> {
  const { invoke } = await import('@tauri-apps/api/core')
  await invoke('make_folder', { path })
}

/** Characters Windows doesn't allow in a file or folder name. */
export const BAD_NAME_CHARS = /[<>:"/\\|?*]/

/** Why a file or folder name can't be used, or null when it's fine. */
export function nameProblem(name: string): string | null {
  const trimmed = name.trim()
  if (!trimmed) return 'Give it a name.'
  if (BAD_NAME_CHARS.test(trimmed)) return 'Names can’t have < > : " / \\ | ? or *.'
  if (/^\.+$/.test(trimmed)) return 'That name is taken by the system.'
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i.test(trimmed)) return 'Windows keeps that name for itself.'
  return null
}

/** A file name with its extension, added when it's missing (any case counts). */
export function withExtension(name: string, extension: string): string {
  const trimmed = name.trim().replace(/[. ]+$/, '')
  return trimmed.toLowerCase().endsWith(`.${extension.toLowerCase()}`) ? trimmed : `${trimmed}.${extension}`
}
