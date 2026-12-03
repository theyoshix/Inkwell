import type { Editor } from '@tiptap/core'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { useCompanionStore } from '@/features/lunaris/companionStore'
import { collectComments, commentsAt, deleteComment, GAP, stackCards, updateComment, type ProseComment } from './comments'
import { useCommentsStore } from './commentsStore'
import { readerOf } from './commentMark'
import './comments.css'

/** Narrower than this (page and margin together), cards open under their passages instead. */
const NARROW = 600

/** "Today, 14:30", "Yesterday, 09:05", or the date. */
function when(iso: string, now = new Date()): string {
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return ''
  const time = at.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const days = Math.round((day(now) - day(at)) / 86_400_000)
  if (days === 0) return `Today, ${time}`
  if (days === 1) return `Yesterday, ${time}`
  return at.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: at.getFullYear() === now.getFullYear() ? undefined : 'numeric' })
}

/**
 * The comments beside the page: one card per comment, level with its passage.
 * The caret inside a commented passage brings its card forward; the card's
 * passage is highlighted while it's in focus.
 */
export function CommentMargin({ editor, columnsRef }: { editor: Editor; columnsRef: RefObject<HTMLDivElement | null> }) {
  const { showResolved, activeId, editingId, narrow, set } = useCommentsStore()
  const [comments, setComments] = useState(() => collectComments(editor.state.doc))
  const [tops, setTops] = useState<Record<string, number>>({})
  // Bumped when the prose reflows, so the cards are placed again.
  const [layoutTick, setLayoutTick] = useState(0)
  const cardRefs = useRef(new Map<string, HTMLElement>())

  // Comments follow the document; the active one follows the caret.
  useEffect(() => {
    const onUpdate = () => setComments(collectComments(editor.state.doc))
    const onSelection = () => {
      const here = commentsAt(collectComments(editor.state.doc), editor.state.selection.from).find((c) => !c.resolved || useCommentsStore.getState().showResolved)
      useCommentsStore.getState().set({ activeId: here?.id ?? null })
    }
    editor.on('update', onUpdate)
    editor.on('selectionUpdate', onSelection)
    return () => {
      editor.off('update', onUpdate)
      editor.off('selectionUpdate', onSelection)
    }
  }, [editor])

  // Prose reflows (window size, fonts): place the cards again, and check there's room beside the page.
  useEffect(() => {
    const ro = new ResizeObserver(() => {
      setLayoutTick((t) => t + 1)
      const width = columnsRef.current?.parentElement?.clientWidth ?? Infinity
      if ((width < NARROW) !== useCommentsStore.getState().narrow) useCommentsStore.getState().set({ narrow: width < NARROW })
    })
    ro.observe(editor.view.dom)
    if (columnsRef.current?.parentElement) ro.observe(columnsRef.current.parentElement)
    return () => ro.disconnect()
  }, [editor, columnsRef])

  // Narrow: only the comment being read or written, under its passage.
  const shown = useMemo(
    () => comments.filter((c) => (!c.resolved || showResolved) && (!narrow || c.id === activeId || c.id === editingId)),
    [comments, showResolved, narrow, activeId, editingId],
  )
  const resolvedCount = comments.filter((c) => c.resolved).length

  useEffect(() => {
    useCommentsStore.getState().set({ openCount: comments.length - resolvedCount, resolvedCount })
  }, [comments.length, resolvedCount])
  useEffect(() => () => useCommentsStore.getState().set({ openCount: 0, resolvedCount: 0, activeId: null, editingId: null }), [])

  // Level each card with its passage, then push down any that would overlap.
  useLayoutEffect(() => {
    const columns = columnsRef.current
    if (!columns) return
    const origin = columns.getBoundingClientRect().top
    const anchors = shown.map((c) => {
      try {
        return narrow ? editor.view.coordsAtPos(c.to).bottom - origin + GAP : editor.view.coordsAtPos(c.from).top - origin
      } catch {
        return 0
      }
    })
    const heights = shown.map((c) => cardRefs.current.get(c.id)?.offsetHeight ?? 0)
    const placed = stackCards(anchors, heights)
    const next = Object.fromEntries(shown.map((c, i) => [c.id, placed[i]]))
    setTops((prev) => (shown.every((c) => prev[c.id] === next[c.id]) && Object.keys(prev).length === shown.length ? prev : next))
  }, [shown, narrow, editor, columnsRef, layoutTick])

  // The passage in focus is highlighted (a style rule, so the editor's own DOM is left alone).
  const activeCss = activeId && /^[\w-]+$/.test(activeId) ? `.manuscript [data-comment="${activeId}"] { background: var(--comment-active); }` : ''

  return (
    <aside className={narrow ? 'comment-margin comment-margin--under' : 'comment-margin'} aria-label="Comments" data-area="comments">
      {activeCss && <style>{activeCss}</style>}
      {shown.map((c) => (
        <CommentCard
          key={c.id}
          comment={c}
          top={tops[c.id] ?? 0}
          active={c.id === activeId}
          editing={c.id === editingId}
          cardRef={(el) => {
            if (el) cardRefs.current.set(c.id, el)
            else cardRefs.current.delete(c.id)
          }}
          editor={editor}
          onActivate={() => set({ activeId: c.id })}
        />
      ))}
    </aside>
  )
}

interface CardProps {
  comment: ProseComment
  top: number
  active: boolean
  editing: boolean
  editor: Editor
  cardRef: (el: HTMLElement | null) => void
  onActivate: () => void
}

function CommentCard({ comment, top, active, editing, editor, cardRef, onActivate }: CardProps) {
  const set = useCommentsStore((s) => s.set)
  const companion = useCompanionStore((s) => s.all().find((c) => c.id === comment.author)?.name ?? 'Companion')
  const reader = readerOf(comment.author)
  const author = comment.author === 'writer' ? 'You' : reader ? `${reader} (reader)` : companion

  return (
    <article
      ref={cardRef}
      className={['comment-card', active && 'comment-card--active', comment.resolved && 'comment-card--resolved', reader ? 'comment-card--reader' : comment.author !== 'writer' && 'comment-card--companion'].filter(Boolean).join(' ')}
      style={{ top }}
      onPointerDown={onActivate}
    >
      <header className="comment-head">
        <span className="comment-author">{author}</span>
        <span className="comment-when">{when(comment.created)}</span>
      </header>
      {editing ? (
        <CommentEditor comment={comment} editor={editor} />
      ) : (
        <>
          <p className={comment.text ? 'comment-text' : 'comment-text muted'}>{comment.text || 'No note yet.'}</p>
          <div className="comment-actions comment-actions--quiet">
            <button className="icon-btn" onClick={() => set({ editingId: comment.id })} data-tip="Edit the comment">Edit</button>
            <button
              className="icon-btn"
              onClick={() => updateComment(editor, comment.id, { resolved: !comment.resolved })}
              data-tip={comment.resolved ? 'Show it in the margin again' : 'Done with it: hide it from the margin'}
            >
              {comment.resolved ? 'Reopen' : 'Resolve'}
            </button>
            <button className="icon-btn" onClick={() => deleteComment(editor, comment.id)} data-tip="Delete the comment; the prose stays (Ctrl+Z brings it back)">
              Delete
            </button>
          </div>
        </>
      )}
    </article>
  )
}

/** Writing or changing a comment's note: Ctrl+Enter saves, Escape cancels. */
function CommentEditor({ comment, editor }: { comment: ProseComment; editor: Editor }) {
  const set = useCommentsStore((s) => s.set)
  const [draft, setDraft] = useState(comment.text)

  const save = () => {
    const text = draft.trim()
    if (!text) deleteComment(editor, comment.id)
    else if (text !== comment.text) updateComment(editor, comment.id, { text })
    set({ editingId: null })
    editor.commands.focus()
  }
  const cancel = () => {
    // A new comment left empty goes away rather than stay blank.
    if (!comment.text) deleteComment(editor, comment.id)
    set({ editingId: null })
    editor.commands.focus()
  }

  return (
    <>
      <textarea
        className="comment-input"
        autoFocus
        rows={3}
        value={draft}
        placeholder="Write a comment…"
        aria-label="Comment"
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation()
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault()
            save()
          } else if (e.key === 'Escape') {
            e.preventDefault()
            cancel()
          }
        }}
      />
      <div className="comment-actions">
        <button onClick={cancel}>Cancel</button>
        <button className="primary" onClick={save} data-tip-keys="Ctrl+Enter">
          {comment.text ? 'Save' : 'Comment'}
        </button>
      </div>
    </>
  )
}
