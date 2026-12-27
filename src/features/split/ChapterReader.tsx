import { EditorContent, useEditor, type JSONContent } from '@tiptap/react'
import { useEffect, useRef } from 'react'
import type { Id } from '@/domain/types'
import { withShownPictures } from '@/features/editor/pictures'
import { manuscriptSchema } from '@/features/editor/schema'
import { ChapterNotes } from '@/features/notes/ChapterNotes'
import { useProjectStore } from '@/features/project/projectStore'

const READ_EXTENSIONS = withShownPictures(manuscriptSchema)

/**
 * A chapter to read beside the one being written: its text as on the page,
 * read-only (select and copy freely), with its notes under it. Mount with
 * `key={chapterId}`.
 */
export function ChapterReader({ chapterId }: { chapterId: Id }) {
  const chapter = useProjectStore((s) => s.project.chapters[chapterId])
  const shown = useRef<JSONContent | undefined>(chapter?.content)
  const editor = useEditor({
    extensions: READ_EXTENSIONS,
    content: chapter?.content,
    editable: false,
    immediatelyRender: true,
    shouldRerenderOnTransaction: false,
    editorProps: { attributes: { class: 'manuscript manuscript--beside', 'aria-label': `${chapter?.title || 'Untitled'}, to read` } },
  })

  // Changed elsewhere (a snapshot restored, a replace across the book): show it as it is now.
  useEffect(() => {
    if (!chapter || chapter.content === shown.current) return
    shown.current = chapter.content
    editor.commands.setContent(chapter.content, { emitUpdate: false })
  }, [chapter, editor])

  if (!chapter) return null
  return (
    <div className="split-reader">
      <EditorContent editor={editor} className="manuscript-host" />
      {chapter.wordCount === 0 && <p className="split-empty">Nothing written yet.</p>}
      <ChapterNotes content={chapter.content} />
    </div>
  )
}
