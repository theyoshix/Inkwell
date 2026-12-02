import { create } from 'zustand'
import { canBrowse } from '@/lib/platform/fileSystem'
import { pickFile } from '@/lib/platform/pickFile'

/** A chosen file. `path` is empty when it came from the browser preview's file input. */
export interface BrowsedFile {
  name: string
  path: string
  bytes: Uint8Array
}

/** What a file browser asks for. */
export interface BrowseRequest {
  title: string
  /** Extensions without the dot; other files are hidden (and counted). */
  extensions: readonly string[]
  /** For the system-dialog fallback's type filter, e.g. "Manuscripts". */
  filterName: string
  /** The open button's label. */
  confirmLabel?: string
  /**
   * A line about the chosen file under the list, e.g. "84,210 words · 32
   * chapters". Throwing says the file can't be used (its message is shown and
   * Open stays off).
   */
  describe?: (file: BrowsedFile) => string | Promise<string>
}

interface FileBrowserState {
  request: (BrowseRequest & { resolve: (file: BrowsedFile | null) => void }) | null
  close: (file: BrowsedFile | null) => void
}

/** The open file browser, if any (FileBrowser.tsx renders it). */
export const useFileBrowserStore = create<FileBrowserState>()((set, get) => ({
  request: null,
  close: (file) => {
    get().request?.resolve(file)
    set({ request: null })
  },
}))

/**
 * Choose a file with Inkwell's own themed browser: usual places, breadcrumbs,
 * only the files that fit, and a preview of the chosen one. In the browser
 * preview (no folders to list) it's the file input instead.
 * @returns the file, or null if cancelled.
 */
export function browseForFile(req: BrowseRequest): Promise<BrowsedFile | null> {
  if (!canBrowse) {
    return pickFile({ title: req.title, filterName: req.filterName, extensions: [...req.extensions] }).then((f) => (f ? { ...f, path: '' } : null))
  }
  return new Promise((resolve) => useFileBrowserStore.setState({ request: { ...req, resolve } }))
}
