import { useMemo } from 'react'
import type { BookFinding, FindingKind } from '@/domain/types'
import { useComposerStore } from '@/features/ai/askRequest'
import { useFloatingCards } from '@/features/codex/pinnedCards'
import { useProjectStore } from '@/features/project/projectStore'
import { openFindings, stillThere } from './bookRead'
import { dismissFinding, goToPlace, noteFinding, restoreFindings, useBookReadStore } from './bookReadStore'
import './bookRead.css'

const KIND: Record<FindingKind, string> = { contradiction: 'Contradiction', card: 'Not what the card says', hole: 'Plot hole', thread: 'Dropped thread' }

/** The whole-book read-through while it runs, in the companion's panel; and why it stopped, if it did. */
export function BookReadPanel() {
  const { status, doing, progress, error, stop, reset } = useBookReadStore()
  if (status === 'idle') return null
  return (
    <section className="proof" aria-label="Reading the whole book">
      <div className="proof-head">
        <strong>Whole book</strong>
        <span className="muted">
          {status === 'running' ? `${doing}${progress.total ? ` · ${Math.min(99, Math.floor((progress.done / progress.total) * 100))}%` : ''}` : status === 'stopped' ? 'Stopped. The chapters read so far are kept for next time.' : ''}
        </span>
        {status === 'running' ? (
          <button className="icon-btn" onClick={stop} data-tip="The chapters read so far are kept: ask again to go on from there">
            Stop
          </button>
        ) : (
          <button className="icon-btn" onClick={reset} aria-label="Close" data-tip="Close">
            ×
          </button>
        )}
      </div>
      {status === 'error' && <p className="proof-error">{error} The chapters read so far are kept.</p>}
    </section>
  )
}

/** What the last read of the whole book found, in the chat: each with the passages it's about, to look at, note in the margin or set aside. */
export function FindingsCard({ name }: { name: string }) {
  const project = useProjectStore((s) => s.project)
  const findings = useMemo(() => openFindings(project), [project])
  const aside = project.bookRead?.findings.filter((f) => f.status === 'dismissed').length ?? 0
  if (!findings.length && !aside) return null
  return (
    <section className="ai-actions" aria-label="What the read-through found">
      {findings.length > 0 && (
        <ul className="ai-actions-list book-finds">
          {findings.map((f) => (
            <Find key={f.id} finding={f} name={name} />
          ))}
        </ul>
      )}
      {aside > 0 && (
        <span className="ai-action-foot">
          <span className="muted">{aside} set aside</span>
          <button onClick={() => restoreFindings(project)}>Bring back</button>
        </span>
      )}
    </section>
  )
}

function Find({ finding, name }: { finding: BookFinding; name: string }) {
  const project = useProjectStore((s) => s.project)
  const entry = finding.entryId ? project.codex[finding.entryId] : undefined
  const there = finding.places.map((p) => stillThere(project, p))
  const several = project.chapterOrder.length > 1
  return (
    <li className="ai-action">
      <span className="book-find-kind">{KIND[finding.kind]}</span>
      <span className="book-find-note">{finding.note}</span>
      <span className="book-find-places">
        {finding.places.map((p, i) => (
          <button key={i} className="book-find-place" onClick={() => void goToPlace(p.chapterId, there[i] ? p.quote : '')} data-tip={there[i] ? 'Show it in the chapter' : 'These words have changed since: opens the chapter'}>
            {several && <span className="muted">{project.chapterOrder.indexOf(p.chapterId) + 1} · </span>}
            {p.quote ? there[i] ? `“${p.quote}”` : <s>“{p.quote}”</s> : project.chapters[p.chapterId]?.title || 'Untitled'}
          </button>
        ))}
        {entry && (
          <button className="book-find-place" onClick={() => useFloatingCards.getState().pin(entry.id)} data-tip="Show the card">
            {entry.name}’s card
          </button>
        )}
      </span>
      <span className="ai-action-foot">
        {finding.status === 'noted' ? (
          <span className="muted">In the margin</span>
        ) : (
          <button disabled={!finding.places.some((p, i) => p.quote && there[i])} onClick={() => void noteFinding(finding)} data-tip="Leave this as a comment in the margin">
            Note it
          </button>
        )}
        <button onClick={() => useComposerStore.setState({ fill: `${finding.note} How could I fix that?` })} data-tip={`Puts it in the message box, to ask ${name}`}>
          Ask
        </button>
        <button onClick={() => dismissFinding(finding.id)} data-tip="It’s meant, or it’s wrong: later reads leave it out too">
          Set aside
        </button>
      </span>
    </li>
  )
}
