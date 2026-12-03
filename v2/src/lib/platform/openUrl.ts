/**
 * @module lib/platform/openUrl
 *
 * Open a web page in the writer's own browser (a research link). Desktop:
 * the opener plugin, which the capabilities limit to http and https.
 * Browser preview: a new tab, with no way back to Inkwell's page.
 */
import { isTauri } from './env'

/**
 * Open an http or https address in the system browser.
 * @throws When the address isn't http or https (nothing else is ever opened).
 */
export async function openUrl(url: string): Promise<void> {
  const { protocol } = new URL(url)
  if (protocol !== 'http:' && protocol !== 'https:') throw new Error(`Only web addresses open, not ${protocol}`)
  if (isTauri) {
    const opener = await import('@tauri-apps/plugin-opener')
    await opener.openUrl(url)
    return
  }
  window.open(url, '_blank', 'noopener,noreferrer')
}
