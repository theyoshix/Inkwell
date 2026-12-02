import { EditorContent, useEditor } from '@tiptap/react'
import Typography from '@tiptap/extension-typography'
import { useEffect } from 'react'
import type { Chapter } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { countWords } from '@/lib/text/words'
import { Proofread } from '@/features/proofread/proofreadExtension'
import { Spellcheck } from '@/features/spellcheck/spellcheckExtension'
import { collectMenuContributions, openMenuAt, textEditEntries, usePrefsStore } from '@/ui'
import { EDITOR_MENU_SLOT, type EditorMenuContext } from './editorMenu'
import { editorBridge } from './editorBridge'
import { FindBar } from './find/FindBar'
import { Find } from './find/findExtension'
import { WritingMode } from './writingModeExtension'
import { CodexNames } from './codexNamesExtension'
import { NameAutocomplete } from './nameAutocompleteExtension'
import { useNamePreview } from './useNamePreview'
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
    extensions: [...manuscriptSchema, Typography, Spellcheck, Proofread, Find, WritingMode, CodexNames, NameAutocomplete],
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

  useEffect(() => {
    editorBridge.register(editor)
    return () => editorBridge.register(null)
  }, [editor])

  return (
    <>
      <FindBar editor={editor} chapterId={chapter.id} />
      <EditorContent
        editor={editor}
        className="manuscript-host"
        data-names={namesShown}
        {...(namesShown === 'off' ? {} : names.handlers)}
        onContextMenu={(e) => {
          e.preventDefault()
          e.stopPropagation()
          const { clientX: x, clientY: y } = e
          // Capture state now: edit commands must see the selection as it was at the click.
          const own = textEditEntries(editor.view.dom)
          const ctx: EditorMenuContext = {
            editor,
            selection: useWorkspaceStore.getState().selection,
            pos: editor.view.posAtCoords({ left: x, top: y })?.pos ?? null,
          }
          // Other features add sections: spelling fixes on top, Lunaris below.
          void collectMenuContributions(EDITOR_MENU_SLOT, ctx).then(({ top, bottom }) =>
            openMenuAt(x, y, [...top, { kind: 'separator' }, ...own, ...bottom]),
          )
        }}
      />
      {names.preview}
    </>
  )
}
