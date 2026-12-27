import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { linkInfo } from '@/domain/linkKinds'
import type { Chapter, CodexEntry, Id, Project } from '@/domain/types'
import { CardFace } from '@/features/canvas/cards'
import { fanStep } from '@/features/canvas/linkFan'
import { linkStyleVars } from '@/features/canvas/linkStyle'
import type { Appearances } from '@/features/canvas/storyMap'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { openContextMenu, openMenuBelow } from '@/ui'
import { LinkAdd } from './LinkAdd'
import { LinkChange } from './LinkChange'
import { LinkSteps } from './LinkSteps'
import { PairNote } from './PairNote'
import { relationshipMenu } from './relationshipActions'
import { slotAt } from './strip'
import { linkWords, meetingIn, pairChapters, type Tie } from './ties'
import type { Other } from './otherCard'
import { openAtMention } from './useChapterPick'
import './links.css'

/** The form open under a pair's links: another link (`unsaid` is one just made, waiting for words), or how the link `change` changes later. */
export interface LinkForm {
  unsaid?: Id
  change?: Id
}

interface PairViewProps {
  entry: CodexEntry
  other: Other
  tie: Tie
  project: Project
  apps: Appearances
  /** The chapter it's looked at in (null: the start). `tie` has its links as they stand there. */
  asOf: Id | null
  adding: LinkForm | null
  onAdd: (form: LinkForm | null) => void
  /** Go to the other card. */
  onGo: (() => void) | null
}

/** Room for each line in the fan, px. */
const ROW = 27

/**
 * An entry and somebody it's linked with: both faces with every link fanned
 * out between them (click one for its label, kind, color and the rest), who
 * the other is, how a link changes over the story, the writer's note on the two of them, and the chapters they
 * share with the line where they meet.
 */
export function PairView({ entry, other, tie, project, apps, asOf, adding, onAdd, onGo }: PairViewProps) {
  const menuOf = (id: Id) => relationshipMenu({ id }, { another: () => onAdd({}), change: () => onAdd({ change: id }), asOf })
  const changing = tie.links.flatMap((r) => project.relationships.find((x) => x.id === r.id && x.steps?.length) ?? [])
  // The top link in the middle, the others out from it by turns, as on the canvas.
  const rows = tie.links.map((rel, i) => ({ rel, step: -fanStep(i) })).sort((a, b) => a.step - b.step)
  const height = Math.max(58, rows.length * ROW + 14)
  const middle = height / 2
  return (
    <div className="pair">
      <div className="pair-fan" style={{ height }}>
        <EntryFace entry={entry} project={project} />
        <div className="pair-lines">
          <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden>
            {rows.map(({ rel }, row) => {
              // Bent so its middle passes under its words.
              const y = middle + (((row - (rows.length - 1) / 2) * ROW + 7) * 4) / 3
              return <path key={rel.id} d={`M0,${middle} C33,${y} 67,${y} 100,${middle}`} vectorEffect="non-scaling-stroke" style={linkStyleVars(linkInfo(project, rel)) as CSSProperties} />
            })}
          </svg>
          <ul>
            {rows.map(({ rel }, row) => {
              const words = linkWords(project, rel)
              return (
                <li key={rel.id} style={{ top: middle + (row - (rows.length - 1) / 2) * ROW - 6 }}>
                  <button
                    className={words ? 'pair-link' : 'pair-link pair-link--unsaid'}
                    aria-haspopup="menu"
                    aria-label={`${words || 'A link without words'}${rel.kind && rel.label ? `, ${linkInfo(project, rel).label}` : ''}: change it`}
                    data-tip="Its label, kind and color, or remove it"
                    onClick={(e) => openMenuBelow(e.currentTarget, menuOf(rel.id))}
                    onContextMenu={(e) => openContextMenu(e, menuOf(rel.id))}
                  >
                    {words || 'no words yet'}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
        {other.entry ? <EntryFace entry={other.entry} project={project} /> : <span className="link-num pair-num" aria-hidden>{other.number || '✎'}</span>}
      </div>
      {changing.map((rel) => (
        <LinkSteps key={rel.id} rel={rel} project={project} asOf={asOf} />
      ))}
      {other.about && <p className="pair-about">{other.about}</p>}
      <PairNote from={entry.id} to={tie.otherId} names={`${entry.name.trim() || 'this entry'} and ${other.name}`} />
      {other.entry && <Together entry={entry} other={other.entry} project={project} apps={apps} />}
      {adding &&
        (adding.change ? (
          <LinkChange key={adding.change} link={adding.change} onClose={() => onAdd(null)} />
        ) : (
          <LinkAdd from={entry.id} to={tie.otherId} unsaid={adding.unsaid} onClose={() => onAdd(null)} />
        ))}
      {(!adding || onGo) && (
        <div className="pair-do">
          {!adding && (
            <>
              <button className="dossier-quiet" onClick={() => onAdd({})}>
                + Another link
              </button>
              <button
                className="dossier-quiet"
                data-tip="Rivals until chapter 12, then allies"
                onClick={(e) =>
                  tie.links.length === 1
                    ? onAdd({ change: tie.links[0].id })
                    : openMenuBelow(e.currentTarget, [{ kind: 'heading', label: 'Which one changes?' }, ...tie.links.map((r) => ({ label: linkWords(project, r) || 'No words yet', onSelect: () => onAdd({ change: r.id }) }))])
                }
              >
                + It changes later
              </button>
            </>
          )}
          {onGo && (
            <button className="dossier-quiet pair-go" onClick={onGo}>
              {other.entry ? `Go to ${other.name}` : `Open chapter ${other.number}`} →
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function EntryFace({ entry, project }: { entry: CodexEntry; project: Project }) {
  return <CardFace kind={entry.kind} name={entry.name || '?'} image={entry.image ? project.images?.[entry.image] : undefined} size={40} />
}

/** The chapters two entries share: a bar for each chapter, tall where both are in it, and the line where they meet in the one picked. */
function Together({ entry, other, project, apps }: { entry: CodexEntry; other: CodexEntry; project: Project; apps: Appearances }) {
  const activeChapterId = useWorkspaceStore((s) => s.activeChapterId)
  const slots = useRef<HTMLDivElement>(null)
  const chapters = useMemo(() => pairChapters(project, apps, entry.id, other.id), [project, apps, entry.id, other.id])
  const shared = chapters.filter((c) => c.who === 'both')
  const [picked, setPicked] = useState<Id | null>(null)
  const here = shared.find((c) => c.chapterId === picked) ?? shared.find((c) => c.chapterId === activeChapterId) ?? shared.at(-1)
  if (chapters.length === 0) return null
  if (!here) return <p className="dossier-empty">Not in a chapter together yet.</p>

  const at = shared.indexOf(here)
  /** The shared chapter nearest to where the pointer is: the bars are thin in a long book. */
  const pickUnder = (e: PointerEvent<HTMLDivElement>) => {
    const box = slots.current?.getBoundingClientRect()
    if (!box) return
    const slot = slotAt(e.clientX - box.left, box.width, chapters.length)
    const near = shared.toSorted((a, b) => Math.abs(chapters.indexOf(a) - slot) - Math.abs(chapters.indexOf(b) - slot))[0]
    setPicked(near.chapterId)
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const to = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? at - 1 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? at + 1 : e.key === 'Home' ? 0 : e.key === 'End' ? shared.length - 1 : null
    if (to === null) return
    e.preventDefault()
    setPicked(shared[Math.min(shared.length - 1, Math.max(0, to))].chapterId)
  }
  const title = here.title.trim() || 'Untitled'
  return (
    <div className="pair-together">
      <p className="pair-count">
        Together in {shared.length} of {chapters.length} {chapters.length === 1 ? 'chapter' : 'chapters'}
      </p>
      {chapters.length > 1 && (
        <div
          ref={slots}
          className="pair-slots"
          role="slider"
          tabIndex={0}
          aria-label={`Chapters with both ${entry.name.trim() || 'this entry'} and ${other.name.trim() || 'the other'}`}
          aria-valuemin={1}
          aria-valuemax={shared.length}
          aria-valuenow={at + 1}
          aria-valuetext={`Chapter ${here.index + 1}, ${title}`}
          style={{ '--slots': chapters.length, '--slot-gap': chapters.length > 90 ? '0px' : chapters.length > 40 ? '1px' : '2px' } as CSSProperties}
          onPointerDown={pickUnder}
          onKeyDown={onKeyDown}
        >
          {chapters.map((c) => (
            <span
              key={c.chapterId}
              className={`pair-slot pair-slot--${c.who}${c === here ? ' pair-slot--here' : ''}`}
              data-tip={`Ch ${c.index + 1}${c.title.trim() ? `: ${c.title.trim()}` : ''} · ${c.who === 'both' ? 'both' : c.who === 'neither' ? 'neither' : `only ${(c.who === 'first' ? entry : other).name.trim() || 'one of them'}`}`}
            />
          ))}
        </div>
      )}
      <Meet key={here.chapterId} entry={entry} other={other} chapter={project.chapters[here.chapterId]} index={here.index} />
    </div>
  )
}

/** One chapter they're both in: its title, and the line that names them both. Clicking opens it there. */
function Meet({ entry, other, chapter, index }: { entry: CodexEntry; other: CodexEntry; chapter: Chapter; index: number }) {
  const meeting = useMemo(() => meetingIn(chapter, entry, other), [chapter, entry, other])
  const title = chapter.title.trim() || 'Untitled'
  return (
    <button
      className="dossier-row pair-meet"
      aria-label={`Open chapter ${index + 1}, ${title}${meeting ? ', where they meet' : ''}`}
      data-tip={meeting ? 'Open the chapter where they meet' : 'Open the chapter'}
      onClick={() => openAtMention(chapter.id, meeting?.name, meeting?.nth)}
    >
      <span className="pair-meet-head">
        <span className="strip-num">{index + 1}</span>
        <span className="strip-title">{title}</span>
        <span className="strip-go">Open →</span>
      </span>
      {meeting ? <span className="pair-line">{meeting.line}</span> : <span className="strip-note">Both are in it, but never named in the same paragraph.</span>}
    </button>
  )
}
