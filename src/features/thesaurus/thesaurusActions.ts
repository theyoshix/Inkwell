/** Opening the thesaurus on a word of the open chapter. */
import type { Editor } from '@tiptap/core'
import { speakerAt } from '@/features/dialogue/dialogue'
import { editorBridge } from '@/features/editor/editorBridge'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { isEnglish } from '@/features/spellcheck/languages'
import { spellLanguage, styleRules } from '@/features/style/houseStyle'
import { replaceSpot, spotAt, type Spot } from './spot'
import { useThesaurusStore } from './thesaurusStore'

/** Whether the book is in the one language the thesaurus knows. */
export function bookIsEnglish(): boolean {
  return isEnglish(spellLanguage(useProjectStore.getState().project))
}

/** Open the thesaurus for a word on the page. */
export function showThesaurusFor(editor: Editor, spot: Spot): void {
  const { project } = useProjectStore.getState()
  const chapterId = useWorkspaceStore.getState().activeChapterId
  const line = chapterId ? speakerAt(project, editor.state.doc, chapterId, spot.from) : null
  const speaker = line?.speaker ? project.codex[line.speaker] : undefined
  const voice = speaker?.fields.Voice
  useThesaurusStore.getState().show({
    before: spot.before,
    word: spot.word,
    after: spot.after,
    ...(speaker && { speaker: { name: speaker.name, about: [speaker.summary, voice && `Voice: ${voice}`].filter(Boolean).join(' ') } }),
    style: styleRules(project.houseStyle),
    replace: (text) => {
      const tr = editor.isDestroyed || !editor.isEditable ? null : replaceSpot(editor.state, spot, text)
      if (!tr) return false
      editor.view.dispatch(tr)
      return true
    },
  })
}

/** Open the thesaurus: for the word at the cursor when there's a page open, or empty to look one up. */
export function openThesaurus(): void {
  const editor = useWorkspaceStore.getState().view === 'write' ? editorBridge.get() : null
  const spot = editor?.isEditable && bookIsEnglish() ? spotAt(editor.state) : null
  if (editor && spot) showThesaurusFor(editor, spot)
  else useThesaurusStore.getState().show()
}
