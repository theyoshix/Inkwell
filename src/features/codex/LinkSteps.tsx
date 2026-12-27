import type { CSSProperties, PointerEvent } from 'react'
import { linkInfo } from '@/domain/linkKinds'
import { stagesOf, stepAt } from '@/domain/linkSteps'
import type { Id, Project, Relationship } from '@/domain/types'
import { LineSwatch } from '@/features/canvas/LineSwatch'
import { linkColorCss } from '@/features/canvas/linkStyle'
import { sinceWords, stageWords } from './linkTime'
import { useStoryTimeStore } from './storyTimeStore'
import { slotAt } from './strip'

/**
 * How a link changes over the book: a bar across its chapters in each
 * stage's color, and the stages underneath. Clicking either looks at that
 * chapter, on the canvas too. Nothing for a link that never changes.
 */
export function LinkSteps({ rel, project, asOf }: { rel: Relationship; project: Project; asOf: Id | null }) {
  const stages = stagesOf(rel, project)
  if (stages.length < 2) return null
  const { chapterOrder } = project
  const now = stepAt(rel, project, asOf)
  const pick = (chapterId: Id | null) => useStoryTimeStore.getState().pick(chapterId)
  const colorAt = (chapterId: Id) => {
    const step = stepAt(rel, project, chapterId)
    return linkColorCss(linkInfo(project, stages.find((s) => s.step?.id === step?.id)!.rel).color)
  }
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    pick(chapterOrder[slotAt(e.clientX - box.left, box.width, chapterOrder.length)])
  }
  return (
    <div className="link-steps">
      {/* The stages below do the same from the keyboard. */}
      <div className="link-steps-bar" aria-hidden onPointerDown={onPointerDown} style={{ '--slot-gap': chapterOrder.length > 40 ? '0px' : '2px' } as CSSProperties}>
        {chapterOrder.map((c) => (
          <span key={c} className={c === asOf ? 'link-steps-here' : undefined} style={{ background: colorAt(c) }} />
        ))}
      </div>
      <ul aria-label="Over the story">
        {stages.map(({ step, rel: stage }) => {
          const elsewhere = !!step && !chapterOrder.includes(step.chapterId)
          return (
            <li key={step?.id ?? 'start'}>
              <button className="dossier-row link-step" aria-pressed={step?.id === now?.id} disabled={elsewhere} data-tip={elsewhere ? 'In another book of the series' : undefined} onClick={() => pick(step?.chapterId ?? null)}>
                <LineSwatch info={linkInfo(project, stage)} />
                <span className="link-step-words">{stageWords(project, { step, rel: stage })}</span>
                <span className="link-step-from">{sinceWords(project, { step, rel: stage })}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
