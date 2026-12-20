/**
 * Nothing typed is lost to closing: the window waits for changes the
 * autosave hasn't written yet, and asks before closing if saving fails.
 * Changes are also saved when the writer leaves the window (switching to
 * another app) and, in the browser preview, when the page goes away.
 * Imported once by the app shell.
 */
import { useProjectStore } from '@/features/project/projectStore'
import { saveNow as saveKeptChat } from '@/features/memory/keptChat'
import { appWindow } from '@/lib/platform/window'
import { askConfirm } from '@/ui'

/** Save what's waiting; true when it's safe to close (or the writer says close anyway). */
async function readyToClose(): Promise<boolean> {
  await Promise.all([useProjectStore.getState().saveIfDirty(), saveKeptChat()])
  if (useProjectStore.getState().saveState !== 'error') return true
  return askConfirm({
    title: 'Close without saving?',
    message: "Your latest changes couldn't be saved, so closing now would lose them. Stay to try File, Save as… somewhere else.",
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
