import type { Editor } from '@tiptap/react'
import { useEffect, useMemo } from 'react'
import type { EditorEdit, EditorEditRun, Id } from '@/domain/types'
import { useLiveEditor } from '@/features/editor/useLiveEditor'
import { useProjectStore } from '@/features/project/projectStore'
import { Icon } from '@/ui'
import { placedEdits } from './editsExtension'
import { quoteOf } from './findEdit'
import { waiting, waitingByChapter } from './review'
import { acceptEdits, finishReview, followHistory, placeWaiting, rejectEdits, reviewChapter, takeBack } from './reviewActions'
import { useReviewStore } from './reviewStore'
import './editorEdits.css'

/** How much of the text either side of a change the bar shows. */
const BESIDE = 48

/** A change as words out and words in, with paragraph ends marked. */
export function EditWords({ quote, insert }: { quote: string; insert: EditorEditRun[][] }) {
  const put = insert.map((line) => line.map((r) => r.text).join('')).join(' ¶ ').trim()
  const out = quote.replaceAll('\n', ' ¶ ')
  return (
    <>
      {out && <del>{out}</del>}
      {put && <ins>{put}</ins>}
    </>
  )
}

/**
 * Going through an editor's changes in the open chapter: the one being looked
 * at with the words round it, Accept and Reject, and on to the next, here and
 * then in the next chapter that has any. Nothing when there's no review on.
 */
export function EditsBar({ chapterId }: { chapterId: Id }) {
  const review = useProjectStore((s) => s.project.editorEdits)
  if (!review) return null
  return <Bar chapterId={chapterId} review={review} />
}

function Bar({ chapterId, review }: { chapterId: Id; review: EditorEdit[] }) {
  const editor = useLiveEditor()
  const chapters = useProjectStore((s) => s.project.chapters)
  const order = useProjectStore((s) => s.project.chapterOrder)
  const activeId = useReviewStore((s) => s.activeId)
  const last = useReviewStore((s) => s.last)
  const here = useMemo(() => review.filter((e) => !e.status && e.chapterId === chapterId), [review, chapterId])

  // Which changes wait here, as one string: they're placed again when it changes, not at every keystroke.
  const waitingIds = here.map((e) => e.id).join(' ')
  useEffect(() => {
    if (editor) placeWaiting(editor, waiting(useProjectStore.getState().project, chapterId))
  }, [editor, chapterId, waitingIds])
  useEffect(() => {
    if (!editor) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const follow = ({ transaction }: { transaction: Parameters<typeof followHistory>[1] }) => {
      followHistory(editor, transaction)
      if (!transaction.docChanged) return
      // Once the typing stops, look again for any that went from view: their words may be back.
      clearTimeout(timer)
      timer = setTimeout(() => {
        const left = waiting(useProjectStore.getState().project, chapterId)
        if (placedEdits(editor.state).length < left.length) placeWaiting(editor, left)
      }, 800)
    }
    editor.on('transaction', follow)
    return () => {
      clearTimeout(timer)
      editor.off('transaction', follow)
      if (!editor.isDestroyed) placeWaiting(editor, [])
    }
  }, [editor, chapterId])

  const placed = editor ? placedEdits(editor.state) : []
  const at = Math.max(0, placed.findIndex((e) => e.id === activeId))
  const active = placed[at]
  const edit = active && here.find((e) => e.id === active.id)
  const shownId = active?.id
  // Bring the change into view when the writer goes to it (not just for opening the chapter).
  useEffect(() => {
    if (editor && activeId && shownId) editor.view.dom.querySelector(`[data-edit="${shownId}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [editor, activeId, shownId])

  const go = (i: number) => placed.length && useReviewStore.setState({ activeId: placed[(i + placed.length) % placed.length].id })
  const decide = (accept: boolean) => {
    if (!editor || !active) return
    const next = placed[at + 1] ?? placed[at - 1]
    if (accept) acceptEdits(editor, [active.id])
    else rejectEdits([active.id])
    useReviewStore.setState({ activeId: next?.id ?? null })
  }
  const acceptAll = () => {
    if (editor) acceptEdits(editor, placed.map((e) => e.id))
  }

  const others = waitingByChapter({ chapters, chapterOrder: order, editorEdits: review }).filter((c) => c.chapterId !== chapterId)
  // The next one down the book, or back round to the first.
  const next = others.find((c) => order.indexOf(c.chapterId) > order.indexOf(chapterId)) ?? others[0]
  const lost = here.length - placed.length
  const authors = [...new Set(review.map((e) => e.author))]

  return (
    <div className="edits-bar" role="group" aria-label="Your editor’s changes">
      {shownId && <style>{`.manuscript [data-edit="${shownId}"] { background: var(--accent-soft); }`}</style>}
      <div className="edits-bar-row">
        <span className="edits-bar-title">{authors.length === 1 ? `${authors[0]}’s changes` : edit ? edit.author : 'Changes'}</span>
        {placed.length > 0 ? (
          <span className="edits-bar-step">
            <button className="icon-btn" aria-label="Previous change" data-tip="Previous change" disabled={placed.length < 2} onClick={() => go(at - 1)}><Icon name="chevronLeft" size={16} /></button>
            {at + 1} of {placed.length}
            <button className="icon-btn" aria-label="Next change" data-tip="Next change" disabled={placed.length < 2} onClick={() => go(at + 1)}><Icon name="chevronRight" size={16} /></button>
          </span>
        ) : (
          <span className="muted">{here.length ? 'None of the rest can be found here' : others.length ? 'None left in this chapter' : 'All done'}</span>
        )}
        <span className="edits-bar-gap" />
        {lost > 0 && (
          <button className="edits-bar-quiet" onClick={() => useReviewStore.getState().show()} data-tip="The words they change aren’t here any more. See what they were">
            {lost} not found
          </button>
        )}
        {last && editor && <button className="edits-bar-quiet" onClick={() => takeBack(editor)}>Undo {last.accepted ? 'accept' : 'reject'}</button>}
        {placed.length > 1 && <button onClick={acceptAll} data-tip="Every change left in this chapter, as one step to undo">Accept all {placed.length}</button>}
        {!placed.length && next && (
          <button className="primary" onClick={() => reviewChapter(next.chapterId)}>
            On to “{chapters[next.chapterId].title || 'Untitled'}” ({next.count})
          </button>
        )}
        {!here.length && !next && <button className="primary" onClick={finishReview}>Finish</button>}
      </div>
      {edit && editor && (
        <div className="edits-bar-row edits-bar-row--change">
          <p className="edits-words"><Excerpt editor={editor} from={active.from} to={active.to} edit={edit} /></p>
          <button className="primary" onClick={() => decide(true)}>Accept</button>
          <button onClick={() => decide(false)}>Reject</button>
        </div>
      )}
    </div>
  )
}

/** A change with a little of its paragraph either side. */
function Excerpt({ editor, from, to, edit }: { editor: Editor; from: number; to: number; edit: EditorEdit }) {
  const { doc } = editor.state
  const [$from, $to] = [doc.resolve(from), doc.resolve(to)]
  const before = $from.parent.isTextblock ? doc.textBetween($from.start(), from) : ''
  const after = $to.parent.isTextblock ? doc.textBetween(to, $to.end()) : ''
  // Whole words only, with "…" for the rest.
  const lead = before.length > BESIDE ? `…${before.slice(-BESIDE).replace(/^\S*\s/, '')}` : before
  const trail = after.length > BESIDE ? `${after.slice(0, BESIDE).replace(/\s\S*$/, '')}…` : after
  return <>{lead}<EditWords quote={quoteOf(edit)} insert={edit.insert} />{trail}</>
}
