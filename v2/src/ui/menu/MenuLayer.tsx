import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useMenuStore, type MenuAnchor, type MenuEntry, type MenuItem } from './menuStore'
import './menu.css'

const EDGE = 6

function place(anchor: MenuAnchor, w: number, h: number) {
  const vw = window.innerWidth
  const vh = window.innerHeight
  let left: number
  let top: number
  if (anchor.type === 'point') {
    left = anchor.x + w > vw - EDGE ? anchor.x - w : anchor.x
    top = anchor.y + h > vh - EDGE ? anchor.y - h : anchor.y
  } else {
    const r = anchor.rect
    left = r.left
    top = r.bottom + h + 4 > vh - EDGE ? r.top - h - 4 : r.bottom + 4
  }
  return {
    left: Math.max(EDGE, Math.min(left, vw - w - EDGE)),
    top: Math.max(EDGE, Math.min(top, vh - h - EDGE)),
  }
}

const isItem = (e: MenuEntry | undefined): e is MenuItem => !!e && (e.kind ?? 'item') === 'item'

/** Renders whichever menu is open. Mounted once by UiLayers. */
export function MenuLayer() {
  const open = useMenuStore((s) => s.open)
  const close = useMenuStore((s) => s.close)
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  const [active, setActive] = useState(-1)

  const entries = open?.entries ?? []

  /** Close, give focus back (editor commands need it), then run the item. */
  const choose = (item: MenuItem) => {
    if (item.disabled) return
    const target = open?.returnFocus
    close()
    if (target instanceof HTMLElement) target.focus({ preventScroll: true })
    setTimeout(() => item.onSelect(), 0)
  }

  const dismiss = () => {
    const target = open?.returnFocus
    close()
    if (target instanceof HTMLElement) target.focus({ preventScroll: true })
  }

  useLayoutEffect(() => {
    if (!open || !ref.current) return setPos(null)
    const { width, height } = ref.current.getBoundingClientRect()
    setPos(place(open.anchor, width, height))
    setActive(open.anchor.type === 'rect' ? entries.findIndex((e) => isItem(e) && e.checked) : -1)
    ref.current.focus({ preventScroll: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      // Clicks on the owner (e.g. a select button) toggle it themselves.
      if (!ref.current?.contains(t) && !open.owner?.contains(t)) close()
    }
    const onBlur = () => close()
    document.addEventListener('pointerdown', onDown, true)
    window.addEventListener('blur', onBlur)
    window.addEventListener('resize', onBlur)
    return () => {
      document.removeEventListener('pointerdown', onDown, true)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('resize', onBlur)
    }
  }, [open, close])

  if (!open) return null

  const step = (dir: 1 | -1) => {
    for (let i = 1; i <= entries.length; i++) {
      const next = (active + dir * i + entries.length * 2) % entries.length
      const e = entries[next]
      if (isItem(e) && !e.disabled) return setActive(next)
    }
  }

  const onKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation()
    if (e.key === 'ArrowDown') step(1)
    else if (e.key === 'ArrowUp') step(-1)
    else if (e.key === 'Home') { setActive(-1); step(1) }
    else if (e.key === 'End') { setActive(entries.length); step(-1) }
    else if (e.key === 'Escape' || e.key === 'Tab') dismiss()
    else if (e.key === 'Enter' || e.key === ' ') {
      const item = entries[active]
      if (isItem(item)) choose(item)
    } else if (e.key.length === 1) {
      // type-ahead: jump to the next item starting with that letter
      const k = e.key.toLowerCase()
      const idx = entries.findIndex((en, i) => i > active && isItem(en) && !en.disabled && en.label.toLowerCase().startsWith(k))
      const wrap = entries.findIndex((en) => isItem(en) && !en.disabled && en.label.toLowerCase().startsWith(k))
      if (idx >= 0 || wrap >= 0) setActive(idx >= 0 ? idx : wrap)
    } else return
    e.preventDefault()
  }

  const minWidth = open.anchor.type === 'rect' && open.anchor.matchWidth ? open.anchor.rect.width : undefined
  const hasChecks = entries.some((e) => isItem(e) && e.checked !== undefined)

  return (
    <div
      ref={ref}
      role="menu"
      tabIndex={-1}
      className={`menu ${pos ? 'menu--shown' : ''}`}
      style={{ ...(pos ?? { left: -9999, top: -9999 }), minWidth }}
      onKeyDown={onKeyDown}
      onContextMenu={(e) => e.preventDefault()}
    >
      {entries.map((entry, i) => {
        if (entry.kind === 'separator') return <div key={i} className="menu-sep" role="separator" />
        if (entry.kind === 'heading') return <div key={i} className="menu-heading">{entry.label}</div>
        return (
          <div
            key={i}
            role={entry.checked !== undefined ? 'menuitemcheckbox' : 'menuitem'}
            aria-checked={entry.checked}
            aria-disabled={entry.disabled}
            className={[
              'menu-item',
              i === active && 'menu-item--active',
              entry.danger && 'menu-item--danger',
              entry.disabled && 'menu-item--disabled',
            ].filter(Boolean).join(' ')}
            onPointerEnter={() => !entry.disabled && setActive(i)}
            onPointerLeave={() => setActive(-1)}
            onClick={() => choose(entry)}
          >
            {hasChecks && <span className="menu-check">{entry.checked ? '✓' : ''}</span>}
            {entry.icon && <span className="menu-icon">{entry.icon}</span>}
            <span className="menu-label">{entry.label}</span>
            {entry.keys && <kbd className="menu-keys">{entry.keys}</kbd>}
          </div>
        )
      })}
    </div>
  )
}
