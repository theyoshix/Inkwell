import { useExportDialogStore } from '@/features/export/exportDialogStore'
import { useProjectStore } from '@/features/project/projectStore'
import { projectRepository } from '@/features/project/repository'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useSearchStore } from '@/features/search/searchStore'
import { useStatsStore } from '@/features/stats/statsStore'
import { useSpellStore } from '@/features/spellcheck/spellStore'
import { appWindow } from '@/lib/platform/window'
import { askConfirm, type MenuEntry, THEMES, useThemeStore } from '@/ui'

/**
 * App-level commands, shared by the title-bar menu and global hotkeys so the
 * two never drift apart.
 */
export const appCommands = {
  newProject: () => useWorkspaceStore.getState().setNewProjectOpen(true),
  openProject: () => void useProjectStore.getState().openProject(),
  save: () => void useProjectStore.getState().saveNow(),
  exportManuscript: () => useExportDialogStore.getState().setOpen(true),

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

/**
 * Entries for the title-bar app menu (☾ Inkwell ▾). Built on each open so
 * checked/disabled states reflect the current project and theme.
 */
export function appMenuEntries(): MenuEntry[] {
  const hasLocation = useProjectStore.getState().location !== null
  const themeId = useThemeStore.getState().theme.id
  return [
    { label: 'New project…', keys: 'Ctrl+N', onSelect: appCommands.newProject },
    { label: 'Open project…', keys: 'Ctrl+O', onSelect: appCommands.openProject },
    { kind: 'separator' },
    { label: 'Save', keys: 'Ctrl+S', disabled: !hasLocation, onSelect: appCommands.save },
    { label: 'Save as…', onSelect: () => void appCommands.saveAs() },
    { label: 'Export…', keys: 'Ctrl+Shift+E', onSelect: appCommands.exportManuscript },
    { kind: 'separator' },
    { label: 'Search project…', keys: 'Ctrl+Shift+F', onSelect: () => useSearchStore.getState().openPanel() },
    { label: 'Writing stats & goals…', onSelect: () => useStatsStore.getState().setDialogOpen(true) },
    { kind: 'separator' },
    {
      label: 'Check spelling as you type',
      checked: useSpellStore.getState().enabled,
      onSelect: () => useSpellStore.getState().setEnabled(!useSpellStore.getState().enabled),
    },
    { kind: 'separator' },
    { kind: 'heading', label: 'Theme' },
    ...THEMES.map((t) => ({
      label: t.name,
      checked: t.id === themeId,
      onSelect: () => useThemeStore.getState().setTheme(t.id),
    })),
    ...(appWindow.available
      ? [{ kind: 'separator' } as const, { label: 'Exit', keys: 'Alt+F4', onSelect: () => void appWindow.close() }]
      : []),
  ]
}
