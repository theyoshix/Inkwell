import { useExportDialogStore } from '@/features/export/exportDialogStore'
import { startImport } from '@/features/import/importStore'
import { useProjectStore } from '@/features/project/projectStore'
import { projectRepository } from '@/features/project/repository'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { askConfirm, showMessage } from '@/ui'
import { usePaletteStore } from './palette/paletteStore'

/**
 * App-level commands, shared by the title-bar menu and global hotkeys so the
 * two never drift apart.
 */
export const appCommands = {
  newProject: () => useWorkspaceStore.getState().setNewProjectOpen(true),
  async openProject() {
    try {
      await useProjectStore.getState().openProject()
    } catch (err) {
      await showMessage({ title: "Couldn't open project", message: err instanceof Error ? err.message : String(err) })
    }
  },
  save: () => void useProjectStore.getState().saveNow(),
  exportManuscript: () => useExportDialogStore.getState().setOpen(true),
  importManuscript: () => void startImport(),
  commandPalette: () => usePaletteStore.getState().setOpen(true),

  async saveAs() {
    const location = await projectRepository.pickFolder('Choose an empty folder for this project')
    if (!location) return
    if (await projectRepository.projectExists(location)) {
      const ok = await askConfirm({
        title: 'Replace project?',
        message: 'That folder already holds an Inkwell project. Saving here will overwrite it.',
        confirmLabel: 'Overwrite',
        danger: true,
      })
      if (!ok) return
    }
    useProjectStore.setState({ location })
    await useProjectStore.getState().saveNow()
  },
}
