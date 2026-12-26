/** Asking a saved prompt, with what it works on. */
import { useAiStore } from '@/features/ai/aiStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { docToText } from '@/lib/text/words'
import type { PromptCall } from './savedPrompts'
import { useSavedPromptsStore } from './savedPromptsStore'

/** What a prompt still needs before it can be asked, in words for the writer; null when it's ready. */
function missing({ prompt }: PromptCall): string | null {
  const { selection, activeChapterId } = useWorkspaceStore.getState()
  if (prompt.on === 'selection' && !selection.trim()) return `“${prompt.name}” works on a passage. Select one, then ask again.`
  if (prompt.on === 'chapter') {
    const chapter = activeChapterId ? useProjectStore.getState().project.chapters[activeChapterId] : undefined
    if (!chapter) return `“${prompt.name}” works on a chapter. Open one, then ask again.`
    if (!docToText(chapter.content).trim()) return `“${prompt.name}” works on a chapter, and this one is empty so far.`
  }
  return null
}

/**
 * Ask a saved prompt in the chat, opening the companion's window if it's
 * hidden. When something's missing, says what over the message box instead.
 * @returns whether it was asked.
 */
export function runSavedPrompt(call: PromptCall): boolean {
  const { setNote } = useSavedPromptsStore.getState()
  const ws = useWorkspaceStore.getState()
  if (!ws.aiPanelOpen) ws.toggleAiPanel()
  if (useAiStore.getState().busy) return false
  const problem = missing(call)
  setNote(problem ?? '')
  if (problem) return false
  const { prompt, extra } = call
  void useAiStore.getState().send(extra ? `${prompt.text}\n\n${extra}` : prompt.text, {
    proseOnly: prompt.draft,
    passage: prompt.on === 'selection' ? ws.selection : undefined,
    wholeChapter: prompt.on === 'chapter',
  })
  return true
}
