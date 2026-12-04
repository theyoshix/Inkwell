/**
 * Say so when saving fails. The save state is otherwise just a dot by the
 * book's name (and the left panel can be collapsed), so a failure could go
 * unnoticed while the writer keeps working. Shown once when saving starts
 * failing, not again for each autosave that fails after it. Imported once by
 * the app shell.
 */
import { useProjectStore } from '@/features/project/projectStore'
import { showMessage } from '@/ui'

const unsubscribe = useProjectStore.subscribe((s, prev) => {
  if (s.saveState === 'error' && prev.saveState !== 'error') {
    void showMessage({
      title: "Couldn't save",
      message: `${s.saveError ?? 'Saving failed.'} Your work is still open here. Check that the project folder can be written to, or use File, Save as… to save somewhere else. Saving tries again with your next change.`,
    })
  }
})

import.meta.hot?.dispose(unsubscribe)
