/** Doing what a plain request asks (requests.ts): a card to confirm, or the question with what it needs. */
import { create } from 'zustand'
import { editorBridge } from '@/features/editor/editorBridge'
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

/** The project, and where the writer is in it, for reading a request. */
export function requestScene(): RequestScene {
  const { view, activeChapterId, selection } = useWorkspaceStore.getState()
  return {
    project: useProjectStore.getState().project,
    openChapter: view === 'write' ? (activeChapterId ?? undefined) : undefined,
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

/** The end of the text, from the start of a paragraph when there's one near. */
function ending(text: string): string {
  const cut = text.trimEnd().slice(-BEFORE_CHARS)
  return cut.length < text.trimEnd().length ? cut.slice(cut.indexOf('\n') + 1) || cut : cut
}

/** Ask for a draft, feedback or ideas, with the text it's about. */
function ask(kind: AskKind, scene: RequestScene): boolean {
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
  void send(`Continue the story from ${kind === 'continueHere' || selection ? 'here' : 'where this chapter stops'} for one or two paragraphs. Prose only.`, { proseOnly: true, passage: ending(before) })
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
  const scene = requestScene()
  const request = plainRequest(message, scene)
  if (!request) return false
  if ('ask' in request) return ask(request.ask, scene)
  useAiStore.getState().answer(message.trim(), { content: "Here's what I'd do.", actions: [request.action] })
  return true
}
