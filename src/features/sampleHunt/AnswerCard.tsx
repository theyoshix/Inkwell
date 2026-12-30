import { useMemo } from 'react'
import { goToPlace } from '@/features/bookRead/bookReadStore'
import { useProjectStore } from '@/features/project/projectStore'
import { huntResults, type HuntResult } from './planted'

const STATE: Record<HuntResult['state'], string> = { found: 'Found', fixed: 'Fixed', hidden: 'Not found yet' }
const GROUPS = [
  { kind: 'story', title: 'In the story' },
  { kind: 'wording', title: 'In the wording of chapter 7' },
] as const

/** The answers to the sample story's hidden mistakes, in the chat: what each is, where, and whether it's been found or fixed. */
export function AnswerCard() {
  const project = useProjectStore((s) => s.project)
  const results = useMemo(() => huntResults(project), [project])
  return (
    <section className="ai-actions" aria-label="The hidden mistakes">
      {GROUPS.map((g) => (
        <div key={g.kind} className="hunt-group" role="group" aria-label={g.title}>
          <h4>{g.title}</h4>
          <ul className="ai-actions-list book-finds">
            {results
              .filter((m) => m.kind === g.kind)
              .map((m) => (
                <li key={m.id} className="ai-action">
                  <span className="book-find-note">{m.answer}</span>
                  <span className="book-find-places">
                    {m.state !== 'fixed' &&
                      m.places.map((p) => (
                        <button key={p.quote} className="book-find-place" onClick={() => void goToPlace(p.chapterId, p.quote)} data-tip="Show it in the chapter">
                          <span className="muted">{project.chapterOrder.indexOf(p.chapterId) + 1} · </span>“{p.quote}”
                        </button>
                      ))}
                  </span>
                  {/* Proofreading marks the text, so there's only "fixed" to go by. */}
                  {(m.kind === 'story' || m.state === 'fixed') && <span className="muted hunt-state">{STATE[m.state]}</span>}
                </li>
              ))}
          </ul>
        </div>
      ))}
    </section>
  )
}
