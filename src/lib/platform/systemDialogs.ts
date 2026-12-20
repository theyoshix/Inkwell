/**
 * @module lib/platform/systemDialogs
 *
 * The OS's own folder and save dialogs, kept as the fallback behind
 * Inkwell's themed browser ("Use the system dialog…"): they reach anywhere,
 * and allow Inkwell to read and write what they pick.
 * Desktop only.
 */

/**
 * The OS folder picker. Inkwell may then read and write everything inside
 * the chosen folder.
 * @returns the folder, or null if cancelled.
 */
export async function systemFolderDialog(title: string): Promise<string | null> {
  const { open } = await import('@tauri-apps/plugin-dialog')
  // recursive: projects keep chapters, snapshots and backups in subfolders.
  const dir = await open({ directory: true, recursive: true, title })
  return typeof dir === 'string' ? dir : null
}

/**
 * The OS save dialog, for one file of one type.
 * @returns where to save, or null if cancelled.
 */
export async function systemSaveDialog(fileName: string, filterName: string, extension: string): Promise<string | null> {
  const { save } = await import('@tauri-apps/plugin-dialog')
  return save({ defaultPath: fileName, filters: [{ name: filterName, extensions: [extension] }] })
}
