import { useExportDialogStore } from '@/features/export/exportDialogStore'
import { useProjectStore } from '@/features/project/projectStore'
import { projectRepository } from '@/features/project/repository'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useSearchStore } from '@/features/search/searchStore'
import { useStatsStore } from '@/features/stats/statsStore'
import { useSpellStore } from '@/features/spellcheck/spellStore'
import { appWindow } from '@/lib/platform/window'
import { askConfirm, type EffectsLevel, useSkyLocationDialogStore, type MenuEntry, showMessage, systemReducesMotion, THEMES, useFontsDialogStore, usePrefsStore, useThemeStore } from '@/ui'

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
  const theme = useThemeStore.getState().theme
  const themeId = theme.id
  const prefs = usePrefsStore.getState()
  // Windows "Animation effects" off: moving levels show a still frame unless the writer animates anyway.
  const osReducesMotion = systemReducesMotion()
  const heldStill = osReducesMotion && !prefs.animateAnyway
  const effectLevels: { value: EffectsLevel; label: string }[] = [
    { value: 'full', label: 'Full' },
    { value: 'calm', label: 'Calm' },
    { value: 'static', label: 'Still' },
    { value: 'off', label: 'Off' },
  ]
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
    { label: 'Fonts…', onSelect: () => useFontsDialogStore.getState().setOpen(true) },
    // The skin with a real sky: where it's seen from.
    ...(theme.background?.kind === 'moonfield' ? [{ label: 'Sky location…', onSelect: () => useSkyLocationDialogStore.getState().setOpen(true) }] : []),
    // Only skins with an animated background have effects to tune.
    ...(theme.background
      ? [
          { kind: 'separator' } as const,
          { kind: 'heading', label: 'Background effects' } as const,
          ...effectLevels.map((l) => ({
            label: heldStill && (l.value === 'full' || l.value === 'calm') ? `${l.label} (shown still: system reduces motion)` : l.label,
            checked: prefs.effects === l.value,
            onSelect: () => usePrefsStore.getState().set({ effects: l.value }),
          })),
          ...(osReducesMotion
            ? [
                {
                  label: 'Animate even when the system reduces motion',
                  checked: prefs.animateAnyway,
                  onSelect: () => usePrefsStore.getState().set({ animateAnyway: !usePrefsStore.getState().animateAnyway }),
                },
              ]
            : []),
          {
            label: 'Lunaris reacts in the background',
            checked: prefs.lunarisReactions,
            disabled: prefs.effects === 'off' || prefs.effects === 'static' || heldStill,
            onSelect: () => usePrefsStore.getState().set({ lunarisReactions: !usePrefsStore.getState().lunarisReactions }),
          },
        ]
      : []),
    ...(appWindow.available
      ? [{ kind: 'separator' } as const, { label: 'Exit', keys: 'Alt+F4', onSelect: () => void appWindow.close() }]
      : []),
  ]
}
