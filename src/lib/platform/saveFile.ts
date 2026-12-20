/**
 * @module lib/platform/saveFile
 *
 * Writing a file somewhere the writer chose, for exports. Choosing the place
 * is Inkwell's own browser (`saveFile` in ui/files); this is the writing,
 * and the browser preview's download instead.
 */
import { isTauri } from './env'
import { systemSaveDialog } from './systemDialogs'

/** What to save and how to describe it when asking where. */
export interface SaveFileRequest {
  /** Suggested file name, e.g. `My Novel.docx`. */
  fileName: string
  /** Text or binary content. */
  data: string | Uint8Array
  mime: string
  /** The file type, e.g. "Word document". */
  filterName: string
  /** Extension without the dot, e.g. `docx`. */
  extension: string
}

/** A file name without the characters Windows doesn't allow ("Untitled" if nothing's left). */
export const safeFileName = (name: string) => name.replace(/[<>:"/\\|?*]/g, '').trim() || 'Untitled'

/** Write text or bytes to a path Inkwell may write (one the writer chose). Desktop only. */
export async function writeFileAt(path: string, data: string | Uint8Array): Promise<void> {
  const fs = await import('@tauri-apps/plugin-fs')
  if (typeof data === 'string') await fs.writeTextFile(path, data)
  else await fs.writeFile(path, data)
}

/**
 * The browser preview's way to save: a normal download.
 * @returns the file name.
 */
export function downloadFile(req: SaveFileRequest): string {
  const fileName = safeFileName(req.fileName)
  const blob = new Blob([typeof req.data === 'string' ? req.data : new Uint8Array(req.data)], { type: req.mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return fileName
}

/**
 * Save with the OS's own save dialog (the browser preview: a download), for
 * when Inkwell's own windows may be down: the crash screen.
 * @returns where it was saved, or null if cancelled.
 */
export async function saveFileWithSystemDialog(req: SaveFileRequest): Promise<string | null> {
  if (!isTauri) return downloadFile(req)
  const path = await systemSaveDialog(safeFileName(req.fileName), req.filterName, req.extension)
  if (!path) return null
  await writeFileAt(path, req.data)
  return path
}
