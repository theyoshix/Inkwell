import type { Editor } from '@tiptap/react'
import { useEffect, useReducer, useSyncExternalStore } from 'react'
import { editorBridge } from '@/features/editor/editorBridge'
import { proofIssues, type ProofIssue } from './proofreadExtension'
import { useProofreadStore } from './proofreadStore'
import './proofread.css'

/** The mounted chapter editor, re-rendering on each of its transactions. */
function useLiveEditor(): Editor | null {
  // An external-store read, so an editor registered before this subscribes is still seen.
  const editor = useSyncExternalStore(editorBridge.subscribe, editorBridge.get)
  const [, rerender] = useReducer((n: number) => n + 1, 0)
  useEffect(() => {
    if (!editor) return
    editor.on('transaction', rerender)
    return () => void editor.off('transaction', rerender)
  }, [editor])
  return editor && !editor.isDestroyed ? editor : null
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/**
 * Proofreading results in the Lunaris panel: progress while a run is going,
 * then every underlined issue with Accept / Dismiss, plus anything Lunaris
 * reported that couldn't be placed in the text.
 */
export function ProofreadPanel() {
  const editor = useLiveEditor()
  const run = useProofreadStore()
  if (!editor) return null
  const issues = proofIssues(editor.state)
  if (run.status === 'idle' && !issues.length) return null

  const reveal = (issue: ProofIssue) => {
    editor.chain().focus().setTextSelection({ from: issue.from, to: issue.to }).scrollIntoView().run()
  }

  const notes = [
    run.skipped > 0 && `${plural(run.skipped, 'paragraph')} changed while Lunaris was reading, so ${run.skipped === 1 ? 'its' : 'their'} notes were dropped.`,
    run.unreadable > 0 && `${plural(run.unreadable, 'reply')} couldn't be read. Try again, or a larger model.`,
  ].filter(Boolean)

  return (
    <section className="proof" aria-label="Proofreading">
      <div className="proof-head">
        <strong>Proofreading</strong>
        {run.status === 'running' ? (
          <>
            <span className="muted">Reading {run.progress.done + 1} of {run.progress.total}…</span>
            <button className="icon-btn" onClick={run.stop}>Stop</button>
          </>
        ) : (
          <>
            <span className="muted">{issues.length ? plural(issues.length, 'note') : run.status === 'done' ? 'No problems found' : ''}</span>
            <button
              className="icon-btn"
              data-tip="Remove every underline"
              onClick={() => { editor.commands.clearProofIssues(); run.reset() }}
            >
              Clear
            </button>
          </>
        )}
      </div>

      {run.error && <p className="proof-error">{run.error}</p>}
      {notes.map((n) => <p key={n as string} className="proof-note muted">{n}</p>)}

      {issues.length > 0 && (
        <ul className="proof-list">
          {issues.map((i) => (
            <li key={i.id} className={`proof-item proof-item--${i.kind}`}>
              <button className="proof-text" onClick={() => reveal(i)} data-tip="Show in the text">
                <span className="proof-quote">{i.quote}</span>
                {i.replacement !== null && <> → <span className="proof-fix">{i.replacement || '(delete)'}</span></>}
                <span className="proof-message">{i.message}</span>
              </button>
              <span className="proof-actions">
                {i.replacement !== null && (
                  <button className="icon-btn" onClick={() => editor.chain().focus().acceptProofIssue(i.id).run()} aria-label="Accept" data-tip="Accept">✓</button>
                )}
                <button className="icon-btn" onClick={() => editor.commands.dismissProofIssue(i.id)} aria-label="Dismiss" data-tip="Dismiss">×</button>
              </span>
            </li>
          ))}
        </ul>
      )}

      {run.unplaced.length > 0 && (
        <details className="proof-unplaced">
          <summary>{plural(run.unplaced.length, 'note')} couldn't be matched to the text</summary>
          <ul>
            {run.unplaced.map((u, n) => (
              <li key={n}>
                <q>{u.quote}</q>{u.replacement !== null && <> → <q>{u.replacement}</q></>}: {u.message}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
