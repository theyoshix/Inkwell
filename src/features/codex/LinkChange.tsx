import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { addStep, linkAt } from '@/domain/linkSteps'
import type { Id, LinkKind } from '@/domain/types'
import { KindChips } from '@/features/linkKinds/KindChips'
import { useProjectStore } from '@/features/project/projectStore'
import { Select } from '@/ui'
import { useStoryTime, useStoryTimeStore } from './storyTimeStore'
import { chapterShort } from './strip'
import { linkWords } from './ties'
import './links.css'

/**
 * Say how a link changes: from which chapter, and what it is from then on.
 * It starts at the chapter being looked at, with the kind the link has there.
 * Once added, that chapter is shown, so the change is there to see.
 */
export function LinkChange({ link, onClose }: { link: Id; onClose: () => void }) {
  const project = useProjectStore((s) => s.project)
  const asOf = useStoryTime()
  const id = useId()
  const field = useRef<HTMLInputElement>(null)
  const rel = project.relationships.find((r) => r.id === link)
  const free = project.chapterOrder.filter((c) => project.chapters[c] && !rel?.steps?.some((s) => s.chapterId === c))
  const [from, setFrom] = useState<Id | undefined>(() => (asOf && free.includes(asOf) ? asOf : (free.find((c) => project.chapterOrder.indexOf(c) > (asOf ? project.chapterOrder.indexOf(asOf) : 0)) ?? free.at(-1))))
  const [words, setWords] = useState('')
  const [kind, setKind] = useState<LinkKind | undefined>(() => rel && linkAt(rel, project, from ?? null).kind)
  const [problem, setProblem] = useState('')
  // Undone or removed from under it, or every chapter has a change already.
  if (!rel) return null
  if (!from) return <p className="link-add-says">It already changes in every chapter there is. Click a step to change that one.</p>

  const was = linkAt(rel, project, from)
  const add = () => {
    if (!words.trim() && kind === was.kind) return setProblem('Say what they are from then on, or pick another kind.')
    if (words.trim() === was.label && kind === was.kind) return setProblem('That’s what it says already.')
    useProjectStore.getState().change((p) => addStep(p, link, { chapterId: from, label: words, kind }), { label: 'change a link' })
    useStoryTimeStore.getState().pick(from)
    onClose()
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing || (e.key !== 'Enter' && e.key !== 'Escape')) return
    if (e.key === 'Enter' && e.target !== field.current) return
    e.preventDefault()
    e.stopPropagation()
    if (e.key === 'Enter') add()
    else onClose()
  }
  return (
    <div className="link-add link-change" onKeyDown={onKeyDown}>
      <div className="link-change-from">
        <span>From</span>
        <Select ariaLabel="From which chapter" value={from} options={free.map((c) => ({ value: c, label: chapterShort(project.chapterOrder.indexOf(c), project.chapters[c].title) }))} onChange={setFrom} />
      </div>
      <div className="link-add-line">
        <input
          ref={field}
          autoFocus
          value={words}
          placeholder={`After “${linkWords(project, was) || 'plain link'}”: allies, strangers…`}
          aria-label="What they are from then on"
          aria-invalid={!!problem}
          aria-describedby={`${id}-says`}
          spellCheck={false}
          onChange={(e) => {
            setWords(e.target.value)
            setProblem('')
          }}
        />
        <button className="primary" onClick={add}>
          Add
        </button>
      </div>
      <KindChips
        kind={kind}
        onPick={(k) => {
          setKind(k)
          setProblem('')
          field.current?.focus()
        }}
      />
      <p id={`${id}-says`} className={problem ? 'link-add-says link-add-says--wrong' : 'link-add-says'} aria-live="polite">
        {problem || 'Before that chapter it stays as it was. Esc to leave it.'}
      </p>
    </div>
  )
}
