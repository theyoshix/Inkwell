/**
 * @module lib/platform/pickFile
 *
 * "Let the user choose a file and read it", e.g. an EPUB cover image.
 *
 * Desktop: the OS open dialog, then the fs plugin reads the bytes (the dialog
 * adds the chosen path to the fs scope). Browser preview: a file input.
 * The OS picker is used until Inkwell's own themed file browser exists
 * (see docs/plans/file-browser.md).
 */
import { isTauri } from './env'

/** A file the user picked. */
export interface PickedFile {
  name: string
  bytes: Uint8Array
}

/** What the picker should offer. */
export interface PickFileRequest {
  title: string
  /** Shown in the dialog's type filter, e.g. "Images". */
  filterName: string
  /** Extensions without the dot, e.g. `['jpg', 'png']`. */
  extensions: string[]
}

/**
 * Ask for one file and read it.
 * @returns the file, or null if the user cancelled.
 */
export async function pickFile(req: PickFileRequest): Promise<PickedFile | null> {
  if (isTauri) {
    const { open } = await import('@tauri-apps/plugin-dialog')
    const fs = await import('@tauri-apps/plugin-fs')
    const path = await open({ title: req.title, multiple: false, directory: false, filters: [{ name: req.filterName, extensions: req.extensions }] })
    if (typeof path !== 'string') return null
    return { name: path.split(/[\\/]/).pop() ?? path, bytes: await fs.readFile(path) }
  }

  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = req.extensions.map((e) => `.${e}`).join(',')
    input.onchange = async () => {
      const file = input.files?.[0]
      resolve(file ? { name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) } : null)
    }
    input.oncancel = () => resolve(null)
    input.click()
  })
}
