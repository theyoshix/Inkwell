import { useEffect } from 'react'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { proofIssues } from '@/features/proofread/proofreadExtension'
import { useLiveEditor } from '@/features/editor/useLiveEditor'
import { useAiStore, type ChatEdit, type ConversationTurn } from './aiStore'
import { wordDiff } from './edits'
import { placeEdits } from './placeEdits'

/** Where an edit stands, as the card shows it. */
type Shown = 'waiting' | 'pending' | 'accepted' | 'dismissed' | 'missing' | 'gone'

const STATUS_LABEL: Partial<Record<Shown, string>> = {
  accepted: 'Accepted',
  dismissed: 'Dismissed',
  missing: "Couldn't find this in the text",
  gone: 'No longer in the text',
}

/**
 * The edits a reply proposed, to review: each as a word diff (removed words
 * struck, added ones marked) with its note, Accept and Dismiss, plus Accept
 * all. They are marked in the chapter they were asked about while it's open;
 * nothing changes until accepted, and an accepted edit is one Ctrl+Z away.
 */
export function EditsCard({ turn, name }: { turn: ConversationTurn & { edits: ChatEdit[] }; name: string }) {
  const editor = useLiveEditor()
  const activeChapterId = useWorkspaceStore((s) => s.activeChapterId)
  const view = useWorkspaceStore((s) => s.view)
  const chapterTitle = useProjectStore((s) => (turn.chapterId ? s.project.chapters[turn.chapterId]?.title : undefined))
  const here = !!editor && view === 'write' && !!turn.chapterId && activeChapterId === turn.chapterId
  const setStatus = useAiStore((s) => s.setEditStatus)

  const marked = new Set(here && editor ? proofIssues(editor.state).filter((i) => i.source === 'chat').map((i) => i.id) : [])
  const shown = (e: ChatEdit): Shown => e.status ?? (marked.has(e.id) ? 'pending' : here ? 'gone' : 'waiting')

  // In their chapter: mark the edits still waiting for an answer (again, after the chapter was closed and opened).
  useEffect(() => {
    if (!here || !editor) return
    const present = new Set(proofIssues(editor.state).map((i) => i.id))
    const toPlace = turn.edits.filter((e) => !e.status && !present.has(e.id))
    if (!toPlace.length) return
    const missing = placeEdits(editor, toPlace, turn.near)
    if (missing.length) setStatus(turn.id, missing, 'missing')
    // Only when the chapter (re)opens or new edits arrive; marks the writer edits away stay gone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [here, editor, turn.edits.length])

  const pending = turn.edits.filter((e) => shown(e) === 'pending')
  const accept = (ids: string[]) => {
    if (!editor || !ids.length) return
    editor.chain().focus().acceptProofIssues(ids).run()
    setStatus(turn.id, ids, 'accepted')
    // The button that had focus is gone now: put it back in the prose, so Ctrl+Z is right there.
    requestAnimationFrame(() => {
      if (!editor.isDestroyed) editor.view.focus()
    })
  }
  const dismiss = (id: string) => {
    editor?.commands.dismissProofIssue(id)
    setStatus(turn.id, [id], 'dismissed')
  }
  const reveal = (id: string) => {
    const issue = editor ? proofIssues(editor.state).find((i) => i.id === id) : undefined
    if (editor && issue) editor.chain().focus().setTextSelection({ from: issue.from, to: issue.to }).scrollIntoView().run()
  }

  return (
    <section className="ai-edits" aria-label={`Edits ${name} suggests`}>
      <header className="ai-edits-head">
        <span>
          {turn.edits.length === 1 ? 'One suggested edit' : `${turn.edits.length} suggested edits`}
        </span>
        {here && pending.length > 1 && (
          <button onClick={() => accept(pending.map((e) => e.id))} data-tip="One step: Ctrl+Z undoes them together">
            Accept all
          </button>
        )}
      </header>
      {!here && turn.chapterId && turn.edits.some((e) => !e.status) && (
        <button className="ai-edits-open" onClick={() => turn.chapterId && useWorkspaceStore.getState().openChapter(turn.chapterId)}>
          {chapterTitle ? `Open “${chapterTitle}” to review` : 'Open the chapter to review'}
        </button>
      )}
      <ol className="ai-edits-list">
        {turn.edits.map((e) => {
          const state = shown(e)
          return (
            <li key={e.id} className={`ai-edit ai-edit--${state}`}>
              <button className="ai-edit-diff" disabled={state !== 'pending'} onClick={() => reveal(e.id)} data-tip={state === 'pending' ? 'Show in the text' : undefined}>
                {wordDiff(e.quote, e.replacement).map((part, n) =>
                  part.kind === 'same' ? <span key={n}>{part.text}</span> : part.kind === 'del' ? <del key={n}>{part.text}</del> : <ins key={n}>{part.text}</ins>,
                )}
              </button>
              {e.note && <span className="ai-edit-note">{e.note}</span>}
              <span className="ai-edit-foot">
                {state === 'pending' ? (
                  <>
                    <button onClick={() => accept([e.id])}>Accept</button>
                    <button onClick={() => dismiss(e.id)}>Dismiss</button>
                  </>
                ) : (
                  STATUS_LABEL[state] && <span className="muted">{STATUS_LABEL[state]}</span>
                )}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
