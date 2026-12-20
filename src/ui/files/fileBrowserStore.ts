import { create } from 'zustand'
import { canBrowse, type Place } from '@/lib/platform/fileSystem'
import { pickFile } from '@/lib/platform/pickFile'

/** A chosen file. `path` is empty when it came from the browser preview's file input. */
export interface BrowsedFile {
  name: string
  path: string
  bytes: Uint8Array
}

/** What every kind of browsing has. */
interface BrowseCommon {
  title: string
  /** The choose button's label. */
  confirmLabel?: string
  /** Where to start, when the writer hasn't been anywhere yet for this kind of browsing. */
  start?: string
  /** Extra places at the top of the sidebar, e.g. Inkwell's projects folder. */
  places?: readonly Place[]
}

/** Opening a file (Import). */
export interface BrowseRequest extends BrowseCommon {
  /** Extensions without the dot; other files are hidden (and counted). */
  extensions: readonly string[]
  /** For the system-dialog fallback's type filter, e.g. "Manuscripts". */
  filterName: string
  /**
   * A line about the chosen file under the list, e.g. "84,210 words · 32
   * chapters". Throwing says the file can't be used (its message is shown and
   * Open stays off).
   */
  describe?: (file: BrowsedFile) => string | Promise<string>
}

/** What a folder is, for the list: a mark on its row. */
export interface FolderNote {
  /** Shown beside the folder's name, e.g. "The Ember Lantern · 3 chapters". */
  text: string
}

/** Choosing a folder (New project, Open, Save as). */
export interface FolderBrowseRequest extends BrowseCommon {
  /**
   * What a folder holds, read without opening it: a note marks its row (with
   * a book), null leaves it plain. Called for each folder in the list.
   */
  describeFolder?: (path: string) => Promise<FolderNote | null>
  /**
   * Why this folder can't be chosen (Choose stays off and says so), or null.
   * `note` is what describeFolder said about it.
   */
  check?: (path: string, note: FolderNote | null) => string | null
  /** Marked folders are what's being looked for: double-click chooses one rather than going in. */
  chooseMarked?: boolean
}

/** Saving a file (exports). */
export interface SaveBrowseRequest extends BrowseCommon {
  /** The suggested name, with or without its extension. */
  fileName: string
  /** Without the dot, e.g. "docx". Added to the name when it's missing. */
  extension: string
  /** The file type, e.g. "Word document". */
  filterName: string
}

/** The open browser's request, by kind, with what it answers with. */
export type OpenBrowse =
  | (BrowseRequest & { kind: 'file'; resolve: (file: BrowsedFile | null) => void })
  | (FolderBrowseRequest & { kind: 'folder'; resolve: (path: string | null) => void })
  | (SaveBrowseRequest & { kind: 'save'; resolve: (path: string | null) => void })

interface FileBrowserState {
  request: OpenBrowse | null
  /** Counts requests, so each opens a fresh browser. */
  seq: number
  /** Answer the open request (null when cancelled) and close the browser. */
  close: (answer: BrowsedFile | string | null) => void
}

/** The open file browser, if any (FileBrowser.tsx renders it). */
export const useFileBrowserStore = create<FileBrowserState>()((set, get) => ({
  request: null,
  seq: 0,
  close: (answer) => {
    const req = get().request
    set({ request: null })
    if (!req) return
    if (req.kind === 'file') req.resolve(answer !== null && typeof answer === 'object' ? answer : null)
    else req.resolve(typeof answer === 'string' ? answer : null)
  },
}))

/** Cancel whatever was open (a new request replaces it), then open this one. */
function open(req: OpenBrowse) {
  useFileBrowserStore.getState().close(null)
  useFileBrowserStore.setState((s) => ({ request: req, seq: s.seq + 1 }))
}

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
  return new Promise((resolve) => open({ ...req, kind: 'file', resolve }))
}

/**
 * Choose a folder with the themed browser, with New folder, and project
 * folders marked (see `describeFolder`). Inkwell may then read and write in
 * it (as the OS dialog allows what it picks). Desktop only.
 * @returns the folder's path, or null if cancelled.
 */
export function browseForFolder(req: FolderBrowseRequest): Promise<string | null> {
  return new Promise((resolve) => open({ ...req, kind: 'folder', resolve }))
}

/**
 * Choose where to save a file with the themed browser: a folder and a name,
 * asking before it replaces a file. Inkwell may then write it. Desktop only.
 * @returns the file's path, or null if cancelled.
 */
export function browseForSave(req: SaveBrowseRequest): Promise<string | null> {
  return new Promise((resolve) => open({ ...req, kind: 'save', resolve }))
}
