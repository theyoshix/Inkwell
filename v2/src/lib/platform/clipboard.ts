/**
 * @module lib/platform/clipboard
 *
 * Clipboard access that never shows a permission prompt.
 *
 * In the desktop app, reads go through Tauri's clipboard-manager plugin, which
 * reads the OS clipboard from Rust. `navigator.clipboard.readText()` would
 * instead trigger WebView2's native "allow clipboard access?" bar.
 * In the browser preview we fall back to the web API (the browser may prompt).
 */
import { isTauri } from './env'

/**
 * Read plain text from the system clipboard.
 *
 * @returns The clipboard text, or `''` if it's empty, not text, or unreadable.
 */
export async function readClipboardText(): Promise<string> {
  try {
    if (isTauri) {
      const { readText } = await import('@tauri-apps/plugin-clipboard-manager')
      return (await readText()) ?? ''
    }
    return await navigator.clipboard.readText()
  } catch {
    return ''
  }
}

/**
 * Write plain text to the system clipboard.
 *
 * @param text - Text to place on the clipboard.
 * @returns `true` on success.
 */
export async function writeClipboardText(text: string): Promise<boolean> {
  try {
    if (isTauri) {
      const { writeText } = await import('@tauri-apps/plugin-clipboard-manager')
      await writeText(text)
    } else {
      await navigator.clipboard.writeText(text)
    }
    return true
  } catch {
    return false
  }
}
