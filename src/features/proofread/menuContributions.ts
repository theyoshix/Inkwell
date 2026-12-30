/**
 * Proofreading in the manuscript's right-click menu: Accept / Dismiss when the
 * pointer is on an underlined issue (top), and the Proofread commands next to
 * the other Lunaris actions (bottom). Imported once by the app shell.
 */
import { recordEditOutcome } from '@/features/ai/aiStore'
import { EDITOR_MENU_SLOT, type EditorMenuContext } from '@/features/editor/editorMenu'
import { contributeToMenu, keysFor, type MenuEntry } from '@/ui'
import { onDecided, proofIssueAt } from './proofreadExtension'
import { useProofreadStore } from './proofreadStore'

onDecided.add(recordEditOutcome)

const clip = (s: string, n = 70) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

contributeToMenu<EditorMenuContext>(
  EDITOR_MENU_SLOT,
  ({ editor, pos }) => {
    const issue = pos === null ? null : proofIssueAt(editor.state, pos)
    if (!issue) return []
    const entries: MenuEntry[] = [
      { kind: 'heading', label: issue.source === 'chat' ? 'Suggested edit' : `Proofreading: ${issue.kind}` },
      { label: clip(issue.message), disabled: true, onSelect: () => {} },
    ]
    if (issue.replacement !== null) {
      entries.push({
        label: issue.replacement ? `Change to “${clip(issue.replacement, 40)}”` : `Delete “${clip(issue.quote, 40)}”`,
        icon: '☾',
        onSelect: () => {
          editor.chain().focus().acceptProofIssue(issue.id).run()
          if (issue.source === 'chat') recordEditOutcome(issue.id, 'accepted')
        },
      })
    }
    entries.push({
      label: 'Dismiss',
      onSelect: () => {
        editor.commands.dismissProofIssue(issue.id)
        if (issue.source === 'chat') recordEditOutcome(issue.id, 'dismissed')
      },
    })
    return entries
  },
  'top',
  'proofread-issue',
)

contributeToMenu<EditorMenuContext>(
  EDITOR_MENU_SLOT,
  ({ selection }) => {
    const running = useProofreadStore.getState().status === 'running'
    const keys = keysFor('lunaris.proofread')
    return [
      { label: 'Proofread selection', icon: '☾', keys, disabled: running || !selection, onSelect: () => void useProofreadStore.getState().run('selection') },
      { label: 'Proofread chapter', icon: '☾', keys: selection ? undefined : keys, disabled: running, onSelect: () => void useProofreadStore.getState().run('chapter') },
    ]
  },
  'bottom',
  'proofread-commands',
)
