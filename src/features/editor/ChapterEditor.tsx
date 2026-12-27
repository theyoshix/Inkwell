import { EditorContent, useEditor } from '@tiptap/react'
import { useEffect, useRef } from 'react'
import { CommentMargin } from '@/features/comments/CommentMargin'
import { useCommentsStore } from '@/features/comments/commentsStore'
import type { Chapter } from '@/domain/types'
import { EditableSceneBreak } from '@/features/scenes/editableSceneBreak'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { countWords } from '@/lib/text/words'
import { Proofread } from '@/features/proofread/proofreadExtension'
import { ReadAloud } from '@/features/readAloud/readAloudExtension'
import { RhythmStrip } from '@/features/rhythm/RhythmStrip'
import { EditorEdits } from '@/features/editorEdits/editsExtension'
import { Spellcheck } from '@/features/spellcheck/spellcheckExtension'
import { WordWatch } from '@/features/wordwatch/wordWatchExtension'
import { collectMenuContributions, openMenuAt, textEditEntries, usePrefsStore } from '@/ui'
import { EDITOR_MENU_SLOT, type EditorMenuContext } from './editorMenu'
import { editorBridge } from './editorBridge'
import { FindBar } from './find/FindBar'
import { Find } from './find/findExtension'
import { WritingMode } from './writingModeExtension'
import { useWritingModeStore } from './writingModeStore'
import { CodexNames } from './codexNamesExtension'
import { NameAutocomplete } from './nameAutocompleteExtension'
import { useNamePreview } from './useNamePreview'
import { SceneBreak } from './sceneBreak'
import { ChapterNotes } from '@/features/notes/ChapterNotes'
import { NoteEditor } from '@/features/notes/NoteEditor'
import { useNoteEditorStore } from '@/features/notes/noteEditorStore'
import { ProseTypography } from './typography'
import { manuscriptSchema } from './schema'
import './editor.css'

/**
 * The writing surface. Mount with `key={chapter.id}` so each chapter gets a
 * fresh editor (and its own undo history).
 */
export function ChapterEditor({ chapter }: { chapter: Chapter }) {
  const updateChapter = useProjectStore((s) => s.updateChapter)
  const setSelection = useWorkspaceStore((s) => s.setSelection)

  const editor = useEditor({
    // The scene break with its summary field; the rest of the schema as everywhere else.
    extensions: [...manuscriptSchema.map((e) => (e === SceneBreak ? EditableSceneBreak : e)), ProseTypography, Spellcheck, Proofread, Find, WritingMode, CodexNames, NameAutocomplete, WordWatch, ReadAloud, EditorEdits],
    content: chapter.content,
    immediatelyRender: true,
    shouldRerenderOnTransaction: false,
    editorProps: { attributes: { class: 'manuscript', spellcheck: 'false' } /* our Spellcheck extension replaces the webview's */ },
    onUpdate: ({ editor }) => {
      updateChapter(chapter.id, {
        content: editor.getJSON(),
        wordCount: countWords(editor.getText()),
      })
    },
    onSelectionUpdate: ({ editor }) => {
      const { from, to } = editor.state.selection
      setSelection(from === to ? '' : editor.state.doc.textBetween(from, to, '\n\n'))
    },
  })

  // Names from the codex: hover for a preview, Ctrl+click to pin (see NamePreview.tsx).
  const names = useNamePreview()
  const namesShown = usePrefsStore((s) => s.proseNames)

  // Comments in the margin beside the page; focus mode keeps the page alone.
  const columnsRef = useRef<HTMLDivElement>(null)
  const focus = useWritingModeStore((s) => s.focus)
  const margin = useCommentsStore((s) => s.shown) && !focus
  const rhythm = usePrefsStore((s) => s.sentenceRhythm) && !focus
  const marginUsed = useCommentsStore((s) => !s.narrow && (s.openCount > 0 || (s.showResolved && s.resolvedCount > 0) || s.editingId !== null))

  useEffect(() => {
    editorBridge.register(editor)
    return () => {
      editorBridge.register(null)
      useNoteEditorStore.getState().close()
    }
  }, [editor])
  const content = useProjectStore((s) => s.project.chapters[chapter.id]?.content)

  return (
    <>
      <FindBar editor={editor} chapterId={chapter.id} />
      <div ref={columnsRef} className={['write-columns', margin && 'write-columns--marks', margin && marginUsed && 'write-columns--comments', rhythm && 'write-columns--rhythm'].filter(Boolean).join(' ')}>
      <EditorContent
        editor={editor}
        className="manuscript-host"
        data-names={namesShown}
        {...(namesShown === 'off' ? {} : names.handlers)}
        onContextMenu={(e) => {
          e.preventDefault()
          e.stopPropagation()
          // From the keyboard (the context menu key, Shift+F10) the point may be anywhere, often 0,0: open at the caret.
          const page = editor.view.dom.getBoundingClientRect()
          const fromKeys = e.clientX < page.left || e.clientX > page.right || e.clientY < page.top || e.clientY > page.bottom
          const caret = fromKeys ? editor.view.coordsAtPos(editor.state.selection.head) : null
          const x = caret ? caret.left : e.clientX
          const y = caret ? caret.bottom : e.clientY
          // Capture state now: edit commands must see the selection as it was at the click.
          const own = textEditEntries(editor.view.dom)
          const ctx: EditorMenuContext = {
            editor,
            selection: useWorkspaceStore.getState().selection,
            pos: caret ? editor.state.selection.head : (editor.view.posAtCoords({ left: x, top: y })?.pos ?? null),
          }
          // Other features add sections: spelling fixes on top, Lunaris below.
          void collectMenuContributions(EDITOR_MENU_SLOT, ctx).then(({ top, bottom }) =>
            openMenuAt(x, y, [...top, { kind: 'separator' }, ...own, ...bottom]),
          )
        }}
      />
      {rhythm && <RhythmStrip editor={editor} />}
      {margin && <CommentMargin editor={editor} columnsRef={columnsRef} />}
      </div>
      <ChapterNotes content={content} editor={editor} />
      <NoteEditor editor={editor} />
      {names.preview}
    </>
  )
}
