import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { placeList, type ListSpot } from './placeList'
import '../menu/menu.css'
import './pick.css'

/** One thing to pick in a SearchPick. */
export interface PickOption {
  /** Unique among the options offered together. */
  id: string
  label: string
  /** Quiet words after the label: what it is, or why it can't be picked. */
  hint?: string
  icon?: ReactNode
  disabled?: boolean
  /** What picking it does. The field closes afterwards. */
  onPick: () => void
}

/** Options that belong together, under a heading if it needs one. */
export interface PickGroup {
  heading?: string
  options: PickOption[]
}

interface SearchPickProps {
  /** What the button says while the search is closed ("+ Link to…"). */
  label: string
  /** Names the search field for screen readers. */
  ariaLabel: string
  placeholder: string
  tip?: string
  className?: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** What to offer for the text typed so far ("" at first). */
  find: (query: string) => PickGroup[]
}

/**
 * A button that turns into a search field: type to narrow a list, pick from
 * it, or make what isn't there (offer that as an option too). For choices too
 * long for a `Select`, or that can grow.
 *
 * Arrows move, Enter picks, Escape puts the button back. The best match is
 * ready to pick as soon as something is typed (unless it can't be picked: the
 * next best is somebody else); until then nothing is, so Enter on an empty
 * field just closes it. The keyboard goes back to the
 * button afterwards, unless picking moved it somewhere better.
 */
export function SearchPick({ label, tip, className = '', open, onOpenChange, ...field }: SearchPickProps) {
  const button = useRef<HTMLButtonElement>(null)
  const refocus = useRef(false)
  useEffect(() => {
    if (open || !refocus.current) return
    refocus.current = false
    if (!document.activeElement || document.activeElement === document.body) button.current?.focus()
  }, [open])

  if (!open) {
    return (
      <button ref={button} className={`pick-button ${className}`} data-tip={tip} onClick={() => onOpenChange(true)}>
        {label}
      </button>
    )
  }
  return (
    <PickField
      {...field}
      onClose={(byHand) => {
        refocus.current = byHand
        onOpenChange(false)
      }}
    />
  )
}

/** The open search: its field, and the list under it. */
function PickField({ ariaLabel, placeholder, find, onClose }: Pick<SearchPickProps, 'ariaLabel' | 'placeholder' | 'find'> & { onClose: (byHand: boolean) => void }) {
  const id = useId()
  const field = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  // The option moved to by hand; null: the best match, once something is typed.
  const [moved, setMoved] = useState<number | null>(null)
  const [spot, setSpot] = useState<ListSpot | null>(null)

  const groups = find(query).filter((g) => g.options.length > 0)
  const options = groups.flatMap((g) => g.options)
  const current = moved !== null && moved < options.length ? moved : query.trim() && options.length && !options[0].disabled ? 0 : -1

  // The list hangs from the field, wherever scrolling or a resize has put it.
  useLayoutEffect(() => {
    const place = () => {
      const box = field.current?.getBoundingClientRect()
      if (!box) return
      const next = placeList(box, { w: window.innerWidth, h: window.innerHeight })
      setSpot((was) => (was && JSON.stringify(was) === JSON.stringify(next) ? was : next))
    }
    place()
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [])

  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [current])

  const step = (by: 1 | -1) => {
    for (let i = 1; i <= options.length; i++) {
      // Up from nothing picked starts at the end.
      const next = (current + by * i + (current === -1 && by === -1 ? 1 : 0) + options.length * 2) % options.length
      if (!options[next].disabled) return setMoved(next)
    }
  }
  const pick = (option: PickOption) => {
    if (option.disabled) return
    option.onPick()
    onClose(true)
  }
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // A word still being composed (Japanese, say) keeps its own Enter and arrows.
    if (e.nativeEvent.isComposing) return
    if (e.key === 'ArrowDown') step(1)
    else if (e.key === 'ArrowUp') step(-1)
    else if (e.key === 'Escape') onClose(true)
    else if (e.key === 'Enter') {
      if (options[current]) pick(options[current])
      else if (!query.trim()) onClose(true)
    } else return
    e.preventDefault()
    e.stopPropagation()
  }

  return (
    <>
      <input
        ref={field}
        className="pick-field"
        autoFocus
        role="combobox"
        aria-expanded={options.length > 0}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={options[current] ? `${id}-${current}` : undefined}
        aria-label={ariaLabel}
        placeholder={placeholder}
        spellCheck={false}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setMoved(null)
        }}
        onKeyDown={onKeyDown}
        // Going elsewhere closes it; the window losing focus doesn't (the field still has it when you come back).
        onBlur={(e) => document.activeElement !== e.currentTarget && onClose(false)}
      />
      {spot &&
        createPortal(
          <div
            ref={list}
            id={`${id}-list`}
            role="listbox"
            aria-label={ariaLabel}
            className="menu menu--shown pick-list"
            style={spot}
            // The keyboard stays in the field while the list is clicked or scrolled.
            onMouseDown={(e) => e.preventDefault()}
          >
            {options.length === 0 && <div className="pick-empty">Nothing by that name.</div>}
            {groups.map((g, i) => (
              <div key={g.heading ?? i} role="group" aria-label={g.heading}>
                {g.heading && <div className="menu-heading" aria-hidden>{g.heading}</div>}
                {g.options.map((o) => {
                  const index = options.indexOf(o)
                  return (
                    <div
                      key={o.id}
                      id={`${id}-${index}`}
                      role="option"
                      aria-selected={index === current}
                      aria-disabled={o.disabled}
                      className={['menu-item', index === current && 'menu-item--active', o.disabled && 'menu-item--disabled'].filter(Boolean).join(' ')}
                      onPointerMove={() => !o.disabled && index !== current && setMoved(index)}
                      onClick={() => pick(o)}
                    >
                      {o.icon && <span className="menu-icon">{o.icon}</span>}
                      <span className="menu-label">{o.label}</span>
                      {o.hint && <span className="pick-hint">{o.hint}</span>}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>,
          document.body,
        )}
    </>
  )
}
