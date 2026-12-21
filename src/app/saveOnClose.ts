/**
 * Nothing typed is lost to closing: the window waits for changes the
 * autosave hasn't written yet (and any save already writing), and asks
 * before closing if saving fails or takes over CLOSE_WAIT_MS. After a crash,
 * with no way to ask, it closes rather than leave the window stuck.
 * Changes are also saved when the writer leaves the window (switching to
 * another app) and, in the browser preview, when the page goes away.
 * Imported once by the app shell.
 */
import { useProjectStore } from '@/features/project/projectStore'
import { saveNow as saveKeptChat } from '@/features/memory/keptChat'
import { appWindow } from '@/lib/platform/window'
import { askConfirm, canAsk } from '@/ui'

/** How long closing waits for saving before asking (a drive that stopped answering). */
export const CLOSE_WAIT_MS = 8000

/** Save what's waiting; true when it's safe to close (or the writer says close anyway). */
export async function readyToClose(): Promise<boolean> {
  const saved = Promise.all([useProjectStore.getState().saveIfDirty(), saveKeptChat()]).then(() => true)
  const timedOut = new Promise<false>((resolve) => setTimeout(() => resolve(false), CLOSE_WAIT_MS))
  const finished = await Promise.race([saved, timedOut])
  const failed = useProjectStore.getState().saveState === 'error'
  if (finished && !failed) return true
  // After a crash there's nothing to ask with: never leave the window unclosable.
  if (!canAsk()) return true
  return askConfirm({
    title: 'Close without saving?',
    message: finished
      ? "Your latest changes couldn't be saved, so closing now would lose them. Stay to try File, Save as… somewhere else."
      : 'Saving is taking a long time (is the drive still there?), so closing now could lose your latest changes.',
    confirmLabel: 'Close anyway',
    danger: true,
  })
}

const unlisten = appWindow.onCloseRequested(readyToClose)
const save = () => void useProjectStore.getState().saveIfDirty()
window.addEventListener('blur', save)
window.addEventListener('pagehide', save)

import.meta.hot?.dispose(() => {
  void unlisten.then((stop) => stop())
  window.removeEventListener('blur', save)
  window.removeEventListener('pagehide', save)
})
