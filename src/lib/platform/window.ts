import { isTauri } from './env'

/**
 * Native window controls for the frameless window. No-ops in the browser,
 * where the title bar hides its window buttons.
 */
async function current() {
  const { getCurrentWindow } = await import('@tauri-apps/api/window')
  return getCurrentWindow()
}

/** Window actions for the custom title bar. `available` is false in the browser. */
export const appWindow = {
  available: isTauri,
  async minimize() {
    if (isTauri) await (await current()).minimize()
  },
  async toggleMaximize() {
    if (isTauri) await (await current()).toggleMaximize()
  },
  async close() {
    if (isTauri) await (await current()).close()
  },
  async isMaximized() {
    return isTauri ? (await current()).isMaximized() : false
  },
  /** Calls back on resize (maximize/restore included). Returns an unsubscribe. */
  async onResized(cb: () => void): Promise<() => void> {
    if (!isTauri) return () => {}
    return (await current()).onResized(cb)
  },
}
