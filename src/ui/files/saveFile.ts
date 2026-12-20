import { isTauri } from '@/lib/platform/env'
import { downloadFile, safeFileName, writeFileAt, type SaveFileRequest } from '@/lib/platform/saveFile'
import { browseForSave } from './fileBrowserStore'

/**
 * Ask where to save (Inkwell's own browser, asking before it replaces a
 * file), then write the file. In the browser preview, a download.
 *
 * @returns Where it was saved (a path, or the file name for browser
 *   downloads), or null if the writer cancelled.
 */
export async function saveFile(req: SaveFileRequest): Promise<string | null> {
  if (!isTauri) return downloadFile(req)
  const path = await browseForSave({ title: `Save ${req.filterName.toLowerCase()}`, fileName: safeFileName(req.fileName), extension: req.extension, filterName: req.filterName })
  if (!path) return null
  await writeFileAt(path, req.data)
  return path
}
