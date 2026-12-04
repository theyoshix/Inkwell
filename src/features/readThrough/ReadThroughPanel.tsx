import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useReadThroughStore } from './readThroughStore'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/**
 * A read-through's progress and outcome, in the companion's panel: reading
 * part n of m (Stop), then how many notes she left in the margin, with a way
 * to remove them all. Shown for the chapter that was read.
 */
export function ReadThroughPanel() {
  const run = useReadThroughStore()
  const chapterId = useWorkspaceStore((s) => s.activeChapterId)
  if (run.status === 'idle' || run.chapterId !== chapterId) return null

  const notes = [
    run.unplaced > 0 && `${plural(run.unplaced, 'note')} didn't match the text (it may have changed while she read), so ${run.unplaced === 1 ? 'it was' : 'they were'} left out.`,
    run.unreadable > 0 && `${plural(run.unreadable, 'part')} couldn't be read back. Try again, or a larger model.`,
  ].filter(Boolean)

  return (
    <section className="proof" aria-label="Read-through">
      <div className="proof-head">
        <strong>Read-through</strong>
        {run.status === 'running' ? (
          <>
            <span className="muted">{run.progress.total ? `Reading part ${Math.min(run.progress.done + 1, run.progress.total)} of ${run.progress.total}…` : 'Opening the chapter…'}</span>
            <button className="icon-btn" onClick={run.stop}>Stop</button>
          </>
        ) : (
          <>
            <span className="muted">
              {run.status === 'error' ? '' : run.added.length ? `${plural(run.added.length, 'note')} in the margin` : 'Nothing she wanted to note'}
            </span>
            {run.added.length > 0 && (
              <button className="icon-btn" onClick={run.removeNotes} data-tip={`Remove the notes ${run.reader} left this time (Ctrl+Z brings them back)`}>
                Remove
              </button>
            )}
            <button className="icon-btn" onClick={run.reset} aria-label="Close" data-tip="Close this summary (the notes stay)">×</button>
          </>
        )}
      </div>
      {run.error && <p className="proof-error">{run.error}</p>}
      {notes.map((n) => <p key={n as string} className="proof-note muted">{n}</p>)}
    </section>
  )
}
