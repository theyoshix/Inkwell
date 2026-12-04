/**
 * @module lib/platform/updater
 *
 * Newer versions of the desktop app: the updater plugin asks the update
 * server (GitHub Releases, see tauri.conf.json) for `latest.json`, and an
 * update installs only if it carries the updater key's signature. The browser
 * preview has no updates: the page is always the newest.
 */
import { isTauri } from './env'

/** Whether this build can update itself (the desktop app only). */
export const updatesSupported = isTauri

/** A newer version offered by the update server. */
export interface AvailableUpdate {
  /** The new version, e.g. "2.0.1". */
  version: string
  /** The version running now. */
  currentVersion: string
  /** When it was published (ISO date), if the server says. */
  date?: string
  /** Its release notes, if any (plain text or Markdown). */
  notes?: string
  /**
   * Download and install it. `onProgress` gets the fraction done, or null
   * while the size is unknown. On Windows the installer closes Inkwell to
   * install, so this may not return there.
   */
  install(onProgress: (fraction: number | null) => void): Promise<void>
}

/**
 * Ask the update server whether there's a newer version.
 * @returns the update, or null when this is the newest (and always in the browser).
 * @throws When the server can't be reached or its answer isn't valid.
 */
export async function findUpdate(): Promise<AvailableUpdate | null> {
  if (!isTauri) return null
  const { check } = await import('@tauri-apps/plugin-updater')
  const update = await check()
  if (!update) return null
  return {
    version: update.version,
    currentVersion: update.currentVersion,
    date: update.date,
    notes: update.body,
    async install(onProgress) {
      let total = 0
      let done = 0
      await update.downloadAndInstall((e) => {
        if (e.event === 'Started') {
          total = e.data.contentLength ?? 0
          onProgress(total ? 0 : null)
        } else if (e.event === 'Progress') {
          done += e.data.chunkLength
          onProgress(total ? Math.min(1, done / total) : null)
        } else onProgress(1)
      })
    },
  }
}

/** Restart Inkwell (after an update has installed). Does nothing in the browser. */
export async function restartApp(): Promise<void> {
  if (!isTauri) return
  const { relaunch } = await import('@tauri-apps/plugin-process')
  await relaunch()
}
