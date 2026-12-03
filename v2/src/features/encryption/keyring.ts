/**
 * The keys of encrypted projects unlocked this session, by the folder their
 * `encryption.json` is in: a project's own folder, or a series' top folder
 * (one key for the world and every book). Kept in memory only.
 *
 * The project repository asks this module for the key of any path it reads
 * or writes (`keyForPath`), and to unlock a project it's opening
 * (`requestUnlock`, answered by the Unlock dialog).
 */
import type { EncryptionHeader, ProjectKey } from '@/lib/crypto/sealing'

/** The keys by root folder (paths with forward slashes, no slash at the end). */
const roots = new Map<string, ProjectKey>()

/** The encryption of the project open now, and which project (or series) it belongs to. */
let active: (ProjectKey & { projectId: string; seriesId?: string }) | null = null

/** A path with forward slashes and no slash at the end. */
export const normalizePath = (path: string) => path.replace(/[\\/]+/g, '/').replace(/\/+$/, '')

/** Keep a root folder's key (null forgets it). */
export function setRootKey(root: string, key: ProjectKey | null): void {
  if (key) roots.set(normalizePath(root), key)
  else roots.delete(normalizePath(root))
}

/** The key of the root folder a path is in, if that root is unlocked. */
export function keyForPath(path: string): ProjectKey | null {
  const p = normalizePath(path)
  for (const [root, key] of roots) if (p === root || p.startsWith(`${root}/`)) return key
  return null
}

/** The key kept for exactly this root folder. */
export const keyForRoot = (root: string): ProjectKey | null => roots.get(normalizePath(root)) ?? null

/** Set (or clear) the encryption of the project open now. */
export function setActiveEncryption(value: typeof active): void {
  active = value
}

/** The encryption of the project open now, if it's encrypted. */
export const activeEncryption = () => active

/**
 * The open project's key when `project` is that project moved or copied to
 * a new folder (Save as, made into a series, a new book of its series), so
 * the copy is encrypted too.
 */
export function carriedKey(project: { id: string; series?: { id: string } }): ProjectKey | null {
  if (!active) return null
  const same = project.id === active.projectId || (!!project.series && project.series.id === active.seriesId)
  return same ? { key: active.key, header: active.header } : null
}

/** What the Unlock dialog is asked. */
export interface UnlockRequest {
  /** The project's or series' folder name, to say which one. */
  name: string
  header: EncryptionHeader
}

type UnlockHandler = (request: UnlockRequest) => Promise<ProjectKey | null>
let handler: UnlockHandler | null = null

/** Register what asks the writer for a password (the Unlock dialog; tests use their own). */
export function setUnlockHandler(h: UnlockHandler | null): void {
  handler = h
}

/**
 * Ask the writer to unlock a project being opened.
 * @returns its key, or null if they cancelled.
 */
export function requestUnlock(request: UnlockRequest): Promise<ProjectKey | null> {
  if (!handler) return Promise.reject(new Error('This project is encrypted, and there’s no way to ask for its password here.'))
  return handler(request)
}

/** Project writes in progress (sealed or plain), so turning encryption on or off can wait for them. */
const writing = new Set<Promise<unknown>>()

/** Note a project write in progress; resolves as it does. */
export function trackWrite<T>(write: Promise<T>): Promise<T> {
  writing.add(write)
  const done = () => void writing.delete(write)
  write.then(done, done)
  return write
}

/**
 * Wait for every project write in progress. Turning encryption on or off
 * changes the key first and then waits, so no write still holding the old
 * choice lands after its files are rewritten.
 */
export async function writesSettled(): Promise<void> {
  while (writing.size) await Promise.allSettled([...writing])
}

/** Forget every key (tests). */
export function clearKeyring(): void {
  roots.clear()
  active = null
}
