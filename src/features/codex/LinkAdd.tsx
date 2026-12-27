import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { twinLink } from '@/domain/links'
import type { Id, LinkKind, Relationship } from '@/domain/types'
import { KindChips } from '@/features/linkKinds/KindChips'
import { useProjectStore } from '@/features/project/projectStore'
import { addLinkWith } from './relationshipActions'
import './links.css'

interface LinkAddProps {
  from: Id
  to: Id
  /** A link just made without words: the first thing said goes on it, rather than on a second one. */
  unsaid?: Id
  /** The points the writer drew between, if any. */
  sides?: Pick<Relationship, 'fromSide' | 'toSide'>
  onClose: () => void
}

/**
 * Say what links two cards, right where their links are: words, a kind, Enter.
 * It stays open for the next one, so several go in a row; Escape (or Enter
 * with nothing typed) is done.
 */
export function LinkAdd({ from, to, unsaid, sides, onClose }: LinkAddProps) {
  const id = useId()
  const field = useRef<HTMLInputElement>(null)
  const [words, setWords] = useState('')
  const [kind, setKind] = useState<LinkKind | undefined>(undefined)
  const [problem, setProblem] = useState('')
  const [added, setAdded] = useState('')
  const [blank, setBlank] = useState(unsaid)

  const add = () => {
    const said = words.trim()
    if (!said && !kind) return onClose()
    const { project, updateRelationship } = useProjectStore.getState()
    // The link just made, unless it's gone or was given words elsewhere meanwhile.
    const rel = blank ? project.relationships.find((r) => r.id === blank && !r.label && !r.kind) : undefined
    let wrong: string | null
    if (rel) {
      wrong = said && twinLink(project, from, to, said) ? 'They have that link already.' : null
      if (!wrong) updateRelationship(rel.id, { label: said, ...(kind && { kind }) })
    } else wrong = addLinkWith(from, to, said, kind, sides)
    if (wrong) return setProblem(wrong)
    setBlank(undefined)
    setAdded(said ? `Added “${said}”` : 'Added')
    setWords('')
    setKind(undefined)
    field.current?.focus()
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
    <div className="link-add" onKeyDown={onKeyDown}>
      <div className="link-add-line">
        <input
          ref={field}
          autoFocus
          value={words}
          placeholder={blank ? 'What links them? (optional)' : 'What else links them?'}
          aria-label="What links them"
          aria-invalid={!!problem}
          aria-describedby={`${id}-says`}
          spellCheck={false}
          onChange={(e) => {
            setWords(e.target.value)
            setProblem('')
          }}
        />
        <button className="primary" onClick={add}>
          {words.trim() || kind ? 'Add' : 'Done'}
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
        {problem || (added ? `${added}. Another, or Esc when you're done.` : 'Enter adds it and stays for the next one.')}
      </p>
    </div>
  )
}
