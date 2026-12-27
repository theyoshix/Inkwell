import { EditorContent, useEditor } from '@tiptap/react'
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import type { Id } from '@/domain/types'
import { CommentMargin } from '@/features/comments/CommentMargin'
import { useCommentsStore } from '@/features/comments/commentsStore'
import { withShownPictures } from '@/features/editor/pictures'
import { manuscriptSchema } from '@/features/editor/schema'
import { ChapterNotes } from '@/features/notes/ChapterNotes'
import { bookSections, partName } from '@/features/parts/parts'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { Select, useKeys } from '@/ui'
import { countComments, readingTime } from './reading'
import { commentOnReadingSelection, editReadingSelection, forgetReadingChanges, HISTORY_META, noteReadingChange, readingEditor, registerReadingEditor } from './readingActions'
import { useReadingStore } from './readingStore'
import '@/features/editor/editor.css'
import './reading.css'

/**
 * The manuscript's schema, with every change its own undo step: reading mode
 * counts comment changes one by one to undo them in order (readingActions).
 */
const READ_EXTENSIONS = withShownPictures(manuscriptSchema).map((e) => (e.name === 'starterKit' ? e.configure({ undoRedo: { newGroupDelay: 0 } }) : e))

/**
 * Reading mode: the whole manuscript as one read-only page, chapter after
 * chapter, with the comments beside it. Select a passage to comment on it or
 * to open it in the writing view and fix it there.
 */
export function ReadingView() {
  const project = useProjectStore((s) => s.project)
  const shown = useCommentsStore((s) => s.shown)
  const showResolved = useCommentsStore((s) => s.showResolved)
  const scrollRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)

  const words = project.chapterOrder.reduce((n, id) => n + (project.chapters[id]?.wordCount ?? 0), 0)
  const comments = useMemo(
    () =>
      project.chapterOrder.reduce(
        (sum, id) => {
          const c = countComments(project.chapters[id]?.content)
          return { open: sum.open + c.open, resolved: sum.resolved + c.resolved }
        },
        { open: 0, resolved: 0 },
      ),
    [project],
  )

  // Pick up where reading left off; leave no passage selected.
  useLayoutEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = useReadingStore.getState().scrollTop
    return () => {
      useReadingStore.getState().set({ selected: null })
      forgetReadingChanges()
    }
  }, [])

  // Room beside the page only when there's a comment to put there.
  const beside = shown && comments.open + (showResolved ? comments.resolved : 0) > 0
  const narrow = useCommentsStore((s) => s.narrow)
  const goTo = (id: Id) => document.getElementById(`read-${id}`)?.scrollIntoView({ block: 'start' })

  return (
    <div className="read-view">
      <header className="read-header">
        <span className="read-stats">
          {words.toLocaleString()} words · {readingTime(words)} to read
        </span>
        <Select
          value=""
          placeholder="Go to a chapter"
          ariaLabel="Go to a chapter"
          options={project.chapterOrder.map((id, i) => ({ value: id, label: `${i + 1} · ${project.chapters[id]?.title || 'Untitled'}` }))}
          onChange={goTo}
        />
        <span className="write-push" />
        <button className={shown ? 'toggle--on' : ''} aria-pressed={shown} onClick={() => useCommentsStore.getState().set({ shown: !shown })} data-tip={shown ? 'Hide the comments' : 'Show the comments'}>
          Comments{comments.open ? ` ${comments.open}` : ''}
        </button>
        {shown && comments.resolved > 0 && (
          <button className={showResolved ? 'toggle--on' : ''} aria-pressed={showResolved} onClick={() => useCommentsStore.getState().set({ showResolved: !showResolved })}>
            {comments.resolved} resolved
          </button>
        )}
      </header>
      <div className="read-page" ref={scrollRef} onScroll={(e) => useReadingStore.getState().set({ scrollTop: e.currentTarget.scrollTop })}>
        <div className={beside && !narrow ? 'read-content read-content--comments' : 'read-content'} ref={contentRef}>
          <h1 className="read-book">{project.title || 'Untitled'}</h1>
          {project.author && <p className="read-author">{project.author}</p>}
          {bookSections(project).map(({ part, chapterIds }) => (
            <Fragment key={part?.id ?? 'loose'}>
              {part && chapterIds.length > 0 && <h2 className="read-part">{partName(part)}</h2>}
              {chapterIds.map((id) => (
                <ReadChapter key={id} id={id} number={project.chapterOrder.indexOf(id) + 1} beside={beside} />
              ))}
            </Fragment>
          ))}
          <SelectionBar contentRef={contentRef} />
        </div>
      </div>
    </div>
  )
}

/** One chapter on the reading page: its heading, its prose (read-only) and its comments. */
function ReadChapter({ id, number, beside }: { id: Id; number: number; beside: boolean }) {
  const chapter = useProjectStore((s) => s.project.chapters[id])
  const shown = useCommentsStore((s) => s.shown)
  const narrow = useCommentsStore((s) => s.narrow)
  const columnsRef = useRef<HTMLDivElement>(null)
  // The document last sent to (or taken from) the project, so changes aren't echoed back.
  const last = useRef(chapter?.content)

  const editor = useEditor({
    extensions: READ_EXTENSIONS,
    content: chapter?.content,
    editable: false,
    immediatelyRender: true,
    shouldRerenderOnTransaction: false,
    editorProps: { attributes: { class: 'manuscript manuscript--read', 'aria-label': `Chapter ${number}` } },
    // Only comments change here (the prose is read-only). Like the prose, they're
    // undone by the chapter's own editor (see readingActions), not the project's undo.
    onUpdate: ({ editor, transaction }) => {
      const content = editor.getJSON()
      last.current = content
      useProjectStore.getState().updateChapter(id, { content })
      if (!transaction.getMeta(HISTORY_META)) noteReadingChange(id)
    },
    onSelectionUpdate: ({ editor }) => {
      const { from, to, empty } = editor.state.selection
      const store = useReadingStore.getState()
      if (!empty) store.set({ selected: { chapterId: id, from, to } })
      else if (store.selected?.chapterId === id) store.set({ selected: null })
    },
  })

  useEffect(() => {
    registerReadingEditor(id, editor)
    return () => registerReadingEditor(id, null)
  }, [id, editor])

  // The chapter changed from outside (undo, a restore): show it as it is now.
  useEffect(() => {
    if (!chapter || chapter.content === last.current) return
    last.current = chapter.content
    // Not a step of its own: undo here is for comments made while reading.
    editor
      .chain()
      .command(({ tr }) => {
        tr.setMeta('addToHistory', false)
        return true
      })
      .setContent(chapter.content, { emitUpdate: false })
      .run()
  }, [chapter, editor])

  if (!chapter) return null
  return (
    <section className="read-chapter" id={`read-${id}`} aria-label={chapter.title || 'Untitled'}>
      <header className="read-chapter-head">
        <span className="read-chapter-number">Chapter {number}</span>
        <h2>{chapter.title || 'Untitled'}</h2>
        <button className="icon-btn read-write" onClick={() => useWorkspaceStore.getState().openChapter(id)} data-tip="Write this chapter">
          Write →
        </button>
      </header>
      <div ref={columnsRef} className={['write-columns', shown && 'write-columns--marks', beside && !narrow && 'write-columns--comments'].filter(Boolean).join(' ')}>
        <EditorContent editor={editor} className="manuscript-host" />
        {shown && <CommentMargin editor={editor} columnsRef={columnsRef} />}
      </div>
      <ChapterNotes content={chapter.content} />
      {chapter.wordCount === 0 && <p className="read-empty">Nothing written yet.</p>}
    </section>
  )
}

/** Over a selected passage: comment on it, or open it in the writing view to fix it. */
function SelectionBar({ contentRef }: { contentRef: RefObject<HTMLDivElement | null> }) {
  const selected = useReadingStore((s) => s.selected)
  const commentKeys = useKeys('write.comment')
  const [at, setAt] = useState<{ top: number; left: number } | null>(null)

  useLayoutEffect(() => {
    const editor = selected && readingEditor(selected.chapterId)
    const content = contentRef.current
    if (!selected || !editor || !content) return setAt(null)
    try {
      const start = editor.view.coordsAtPos(selected.from)
      const box = content.getBoundingClientRect()
      setAt({ top: start.top - box.top, left: Math.max(0, start.left - box.left) })
    } catch {
      setAt(null)
    }
  }, [selected, contentRef])

  useEffect(() => {
    if (!selected) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') useReadingStore.getState().set({ selected: null })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected])

  if (!selected || !at) return null
  return (
    // Pressing a button mustn't take the selection away first.
    <div className="read-selbar" style={{ top: at.top, left: at.left }} role="toolbar" aria-label="The selected passage" onPointerDown={(e) => e.preventDefault()}>
      <button onClick={() => commentOnReadingSelection()} data-tip="Comment on the passage" data-tip-keys={commentKeys}>
        Comment
      </button>
      <button onClick={() => editReadingSelection()} data-tip="Open it in the writing view, selected">
        Edit in chapter
      </button>
    </div>
  )
}
