/** Doing what a plain request asks (requests.ts): a card to confirm, or the question with what it needs. */
import { create } from 'zustand'
import type { Chapter } from '@/domain/types'
import { editorBridge } from '@/features/editor/editorBridge'
import { SCENE_BREAK } from '@/features/editor/sceneBreak'
import { chapterScenes, sceneIndexAt } from '@/features/scenes/scenes'
import { ending } from '@/features/sceneDraft/sceneBrief'
import { showFindings } from '@/features/bookRead/bookReadStore'
import { activeRehearsal, goOverRehearsal, sayInRehearsal } from '@/features/rehearsal/rehearse'
import { useCompanionStore } from '@/features/lunaris/companionStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { usePrefsStore } from '@/ui/prefs/prefsStore'
import { docToText } from '@/lib/text/words'
import { AI_ACTIONS } from './actions'
import { useAiStore } from './aiStore'
import { isHelp, plainRequest, type AskKind, type RequestScene } from './requests'

/** Words to put in the message box for the writer to send or change (a line of Help). */
export const useComposerStore = create<{ fill: string }>()(() => ({ fill: '' }))

/** How much of what comes before goes along when she's asked to continue. */
const BEFORE_CHARS = 4000

/** The number of the scene the cursor is in. */
function sceneAtCursor(chapter: Chapter): number {
  const editor = editorBridge.get()
  let breaks = 0
  editor?.state.doc.forEach((node, pos) => {
    if (node.type.name === SCENE_BREAK && pos < editor.state.selection.from) breaks++
  })
  return Math.min(sceneIndexAt(chapter.content, breaks), chapterScenes(chapter).length - 1) + 1
}

/** The project, and where the writer is in it, for reading a request. */
export function requestScene(): RequestScene {
  const { view, activeChapterId, selection } = useWorkspaceStore.getState()
  const { project } = useProjectStore.getState()
  const openChapter = view === 'write' ? (activeChapterId ?? undefined) : undefined
  return {
    project,
    openChapter,
    openScene: openChapter && project.chapters[openChapter] ? sceneAtCursor(project.chapters[openChapter]) : undefined,
    selection,
    companion: useCompanionStore.getState().active().name,
    memory: usePrefsStore.getState().companionMemory,
  }
}

/** Show Inkwell's own list of what the companion can be asked, opening her window if it's hidden. */
export function showHelp(asked = 'What can you do?') {
  const ws = useWorkspaceStore.getState()
  if (!ws.aiPanelOpen) ws.toggleAiPanel()
  useAiStore.getState().answer(asked, { content: 'Say it in the chat, typed or dictated. Click one to try it.', help: true, local: true })
}

/** Ask for a draft, feedback or ideas, with the text it's about. */
function ask(kind: AskKind, scene: RequestScene): boolean {
  if (kind === 'rehearsal') return goOverRehearsal()
  if (kind === 'findings') {
    if (useAiStore.getState().busy) return false
    showFindings()
    return true
  }
  const { send } = useAiStore.getState()
  const chapter = scene.openChapter ? scene.project.chapters[scene.openChapter] : undefined
  const selection = scene.selection.trim() ? scene.selection : undefined
  if (kind === 'brainstorm') {
    void send(AI_ACTIONS.find((a) => a.id === 'brainstorm')!.prompt(''), { wholeChapter: !!chapter })
    return true
  }
  if (!chapter) return false
  if (kind === 'feedback') {
    void send(`Give me brief, specific feedback on this ${selection ? 'passage' : 'chapter'}: what works, pacing, clarity, and anything inconsistent with the story notes.`, selection ? { passage: selection } : { wholeChapter: true })
    return true
  }
  const editor = editorBridge.get()
  const before = kind === 'continueHere' && editor ? editor.state.doc.textBetween(0, editor.state.selection.to, '\n') : (selection ?? docToText(chapter.content))
  if (!before.trim()) return false
  void send(`Continue the story from ${kind === 'continueHere' || selection ? 'here' : 'where this chapter stops'} for one or two paragraphs. Prose only.`, { proseOnly: true, passage: ending(before, BEFORE_CHARS) })
  return true
}

/**
 * Answer a message in Inkwell itself, when it's a call for help or a request
 * it knows.
 * @returns whether it was; if not, it's a message for the model.
 */
export function answerPlainly(message: string): boolean {
  if (isHelp(message)) {
    showHelp(message.trim())
    return true
  }
  // In a rehearsal, what's said is said to the characters.
  if (activeRehearsal()) {
    sayInRehearsal(message)
    return true
  }
  const scene = requestScene()
  const request = plainRequest(message, scene)
  if (!request) return false
  if ('ask' in request) return ask(request.ask, scene)
  useAiStore.getState().answer(message.trim(), { content: request.actions.length > 1 ? "Here's what I'd do, one after the other:" : "Here's what I'd do.", actions: request.actions })
  return true
}
