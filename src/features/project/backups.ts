/**
 * Rolling backups of a project: a copy of the whole project (minus picture
 * data, which stays in images/) written to `backups/` inside its folder after
 * a save, at most every BACKUP_EVERY_MS, plus one at the first save after
 * opening, so the state you opened is always kept. The last BACKUPS_KEPT
 * stay. Restoring one is a single undo step. Pure rules here; the repository
 * reads and writes the files.
 */
import { mergeCuttings } from '@/features/cuttings/cuttings'
import type { Project } from '@/domain/types'

/** Time between backups while saving. */
export const BACKUP_EVERY_MS = 10 * 60 * 1000
/** Backups kept; older ones are removed. */
export const BACKUPS_KEPT = 10

/** One backup, as listed. */
export interface BackupInfo {
  /** File name without .json, e.g. 2026-12-02_1430-05. */
  name: string
  /** When it was taken. */
  takenAt: Date
}

const pad = (n: number) => String(n).padStart(2, '0')

/** A backup's name for a moment (local time, sortable): `2026-12-02_1430-05`. */
export function backupName(at: Date): string {
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}_${pad(at.getHours())}${pad(at.getMinutes())}-${pad(at.getSeconds())}`
}

/** When a backup was taken, from its name; null for a name that isn't one. */
export function parseBackupName(name: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})_(\d{2})(\d{2})-(\d{2})$/.exec(name)
  if (!m) return null
  const [, y, mo, d, h, mi, s] = m.map(Number)
  return new Date(y, mo - 1, d, h, mi, s)
}

/** Whether a save now should also write a backup (`last` null: none yet this session). */
export function backupDue(last: number | null, now: number): boolean {
  return last === null || now - last >= BACKUP_EVERY_MS
}

/** Backups to remove so only the newest BACKUPS_KEPT remain (names that aren't backups are left alone). */
export function backupsToRemove(names: string[]): string[] {
  const backups = names.filter((n) => parseBackupName(n)).sort()
  return backups.slice(0, Math.max(0, backups.length - BACKUPS_KEPT))
}

/** What goes in a backup (or a tagged version): everything but the picture data (pictures stay as files in images/) and the companion's memories. */
export function toBackup(project: Project): Project {
  // No pictures (they're kept apart), and no companion memories: forgetting one
  // must not leave it on disk in a backup or version.
  const { images: _images, memories: _memories, ...rest } = project
  return rest
}

/**
 * A backup brought back into the open project: its story, with the open
 * project's pictures, word log and dictionary (a backup never takes those away),
 * the cover, the companion's memories and whether the chat is kept (never brought back),
 * every passage in the cuttings drawer, and in a series, the series' list of books as it is now.
 */
export function fromBackup(backup: Project, current: Project): Project {
  // The cover is a picture, so it's the one there now.
  const { cover: _old, ...details } = backup.bookDetails ?? {}
  const { cover } = current.bookDetails ?? {}
  const bookDetails = backup.bookDetails || cover ? { ...details, ...(cover && { cover }) } : undefined
  // The series' list of books stays as it is now (a backup's may be out of date).
  return { ...backup, bookDetails, id: current.id, images: current.images, writingLog: current.writingLog, dictionary: current.dictionary, series: current.series, memories: current.memories, keepChat: current.keepChat, cuttings: mergeCuttings(backup.cuttings, current.cuttings) }
}
