import { useMemo, type CSSProperties } from 'react'
import type { Id, Project } from '@/domain/types'
import { findAppearances } from '@/features/canvas/storyMap'
import { castByChapter, chapterLengths, presenceStep, type ChapterLength } from './pacing'

const fmt = (n: number) => Math.round(n).toLocaleString()
const plural = (n: number, word: string) => `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`

/** The shading steps' meaning, for the legend. */
const STEPS = ['1', '2–3', '4–6', '7+'] as const

/**
 * Pacing, in the stats dialog: how long each chapter runs, split into its
 * scenes, and who appears in which chapter. Click a chapter to open it.
 */
export function PacingSection({ project, onOpen }: { project: Project; onOpen: (chapterId: Id) => void }) {
  const lengths = useMemo(() => chapterLengths(project), [project])
  const cast = useMemo(() => castByChapter(project, findAppearances(project)), [project])
  const chapters = lengths.chapters
  if (chapters.length === 0) return null
  const max = Math.max(lengths.longest, 1)
  const label = (c: ChapterLength) => `${c.number} · ${c.title}`

  return (
    <section className="stats-section">
      <h3>Pacing</h3>
      <h4 className="stats-subhead">Chapter lengths</h4>
      <div
        className="stats-chart stats-pacing"
        role="group"
        aria-label={`Words per chapter. Average ${fmt(lengths.average)}; longest ${fmt(lengths.longest)}.`}
      >
        {lengths.average > 0 && (
          <div className="stats-goal-line" style={{ bottom: `${(lengths.average / max) * 100}%` }} data-tip={`Average: ${fmt(lengths.average)} words`} />
        )}
        {chapters.map((c) => {
          const scenes = c.scenes.length > 1 ? `, ${plural(c.scenes.length, 'scene')}` : ''
          return (
            <button
              key={c.chapterId}
              className="stats-bar-slot stats-pacing-slot"
              onClick={() => onOpen(c.chapterId)}
              aria-label={`${label(c)}: ${plural(c.words, 'word')}${scenes}. Open it.`}
              data-tip={`${label(c)}: ${plural(c.words, 'word')}${scenes}`}
            >
              <span className="stats-pacing-bar" style={{ height: `${(c.words / max) * 100}%` }}>
                {c.scenes.map((w, i) => (
                  <span key={i} className="stats-pacing-scene" style={{ flexGrow: w }} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
      <div className="stats-axis">
        <span>Chapter 1</span>
        <span>{chapters.length > 1 ? `Chapter ${chapters.length}` : ''}</span>
      </div>

      <h4 className="stats-subhead">Who appears where</h4>
      {cast.length === 0 ? (
        <p className="stats-line muted">Characters show here once their names turn up in the chapters.</p>
      ) : (
        <>
          <div className="stats-cast" role="table" aria-label="Character mentions per chapter" style={{ '--chapters': chapters.length } as CSSProperties}>
            {cast.map((row) => (
              <div key={row.entryId} className="stats-cast-row" role="row">
                <span
                  className="stats-cast-name"
                  role="rowheader"
                  data-tip={`In ${row.chapters} of ${chapters.length} chapters${row.longestAway ? `; away for ${plural(row.longestAway, 'chapter')} at most` : ''}`}
                >
                  {row.name}
                </span>
                <span className="stats-cast-cells">
                  {row.counts.map((n, i) => {
                    const c = chapters[i]
                    const tip = `${row.name} in ${label(c)}: ${n ? plural(n, 'mention') : 'absent'}`
                    return <span key={c.chapterId} role="cell" aria-label={tip} data-tip={tip} className={`stats-cast-cell stats-cast-cell--${presenceStep(n)}`} />
                  })}
                </span>
              </div>
            ))}
          </div>
          <div className="stats-cast-legend" aria-hidden>
            Mentions
            {STEPS.map((s, i) => (
              <span key={s} className="stats-cast-key">
                <span className={`stats-cast-cell stats-cast-cell--${i + 1}`} /> {s}
              </span>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
