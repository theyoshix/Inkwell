/**
 * @module lib/platform/saveFile
 *
 * "Save a file somewhere the user chooses", for exports.
 *
 * Desktop: the OS save dialog, then the fs plugin writes the bytes. (The
 * dialog plugin adds the chosen path to the fs scope.) Browser preview: a normal
 * download.
 */
import { isTauri } from './env'

/** What to save and how to describe it in the save dialog. */
export interface SaveFileRequest {
  /** Suggested file name, e.g. `My Novel.docx`. */
  fileName: string
  /** Text or binary content. */
  data: string | Uint8Array
  mime: string
  /** Shown in the dialog's type filter, e.g. "Word document". */
  filterName: string
  /** Extension without the dot, e.g. `docx`. */
  extension: string
}

/** Characters Windows doesn't allow in file names. */
const safeName = (name: string) => name.replace(/[<>:"/\\|?*]/g, '').trim() || 'Untitled'

/**
 * Ask where to save, then write the file.
 *
 * @returns Where it was saved (a path, or the file name for browser
 *   downloads), or null if the user cancelled.
 */
export async function saveFile(req: SaveFileRequest): Promise<string | null> {
  const fileName = safeName(req.fileName)
  if (isTauri) {
    const { save } = await import('@tauri-apps/plugin-dialog')
    const fs = await import('@tauri-apps/plugin-fs')
    const path = await save({ defaultPath: fileName, filters: [{ name: req.filterName, extensions: [req.extension] }] })
    if (!path) return null
    if (typeof req.data === 'string') await fs.writeTextFile(path, req.data)
    else await fs.writeFile(path, req.data)
    return path
  }

  const blob = new Blob([typeof req.data === 'string' ? req.data : new Uint8Array(req.data)], { type: req.mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return fileName
}
