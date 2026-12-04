import { collapseUnchanged, type Comparison } from './compare'
import './snapshots.css'

/**
 * A comparison of two versions of a chapter: added and removed words, then
 * the changed paragraphs (added text marked, removed struck through) with
 * long unchanged stretches folded away.
 * @param since - Leads the summary, e.g. "Since this snapshot".
 */
export function DiffView({ comparison, since }: { comparison: Comparison; since: string }) {
  return (
    <div className="snapshot-preview snapshot-diff">
      <p className="snapshot-diff-summary">
        {since}: <span className="diff-added">+{comparison.addedWords.toLocaleString()} words</span>,{' '}
        <span className="diff-removed">−{comparison.removedWords.toLocaleString()} words</span>
      </p>
      {collapseUnchanged(comparison.paragraphs).map((row, i) =>
        'hidden' in row ? (
          <p key={i} className="snapshot-diff-gap">
            … {row.hidden} unchanged paragraph{row.hidden === 1 ? '' : 's'} …
          </p>
        ) : (
          <p key={i} className={`snapshot-diff-para snapshot-diff-para--${row.paragraph.kind}`}>
            {row.paragraph.parts.map((part, j) =>
              part.kind === 'same' ? <span key={j}>{part.text}</span> : part.kind === 'added' ? <ins key={j}>{part.text}</ins> : <del key={j}>{part.text}</del>,
            )}
          </p>
        ),
      )}
    </div>
  )
}
