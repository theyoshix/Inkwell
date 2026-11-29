import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { EDITOR_MENU_SLOT, type EditorMenuContext } from '@/features/editor/editorMenu'
import { contributeToMenu } from '@/ui'
import { AI_ACTIONS } from './actions'
import { useAiStore } from './aiStore'

/** Lunaris actions in the manuscript's right-click menu. */
contributeToMenu<EditorMenuContext>(EDITOR_MENU_SLOT, ({ selection }) => {
  const busy = useAiStore.getState().busy
  return [
    { kind: 'heading', label: 'Lunaris' },
    ...AI_ACTIONS.filter((a) => a.needsSelection).map((a) => ({
      label: a.label,
      icon: '☾',
      disabled: busy || !selection,
      onSelect: () => {
        if (!useWorkspaceStore.getState().aiPanelOpen) useWorkspaceStore.getState().toggleAiPanel()
        void useAiStore.getState().send(a.prompt(selection), { proseOnly: a.proseOnly })
      },
    })),
  ]
}, 'bottom', 'lunaris-actions')
