import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Icon } from '../icons/Icon'
import { useMenuStore, type MenuAnchor, type MenuEntry, type MenuItem, type Submenu } from './menuStore'
import './menu.css'

const EDGE = 6
/** A submenu opens once the pointer rests on its line, and gives way a little later, so it can be reached at a slant. */
const OPENS_AFTER = 90
const YIELDS_AFTER = 260

/** Where a menu goes: at its anchor, or beside the line of the menu it came from. */
type Spot = MenuAnchor | { type: 'beside'; rect: DOMRect }

function place(anchor: Spot, w: number, h: number) {
  const vw = window.innerWidth
  const vh = window.innerHeight
  let left: number
  let top: number
  if (anchor.type === 'point') {
    left = anchor.x + w > vw - EDGE ? anchor.x - w : anchor.x
    top = anchor.y + h > vh - EDGE ? anchor.y - h : anchor.y
  } else if (anchor.type === 'beside') {
    const r = anchor.rect
    left = r.right + w + 2 > vw - EDGE ? r.left - w - 2 : r.right + 2
    top = r.top - 5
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
/** A line the pointer and keys can land on. */
const isLine = (e: MenuEntry | undefined): e is MenuItem | Submenu => !!e && (e.kind === 'submenu' || isItem(e))
const isOff = (e: MenuItem | Submenu) => e.kind !== 'submenu' && !!e.disabled

/** Renders whichever menu is open. Mounted once by UiLayers. */
export function MenuLayer() {
  const open = useMenuStore((s) => s.open)
  const close = useMenuStore((s) => s.close)
  const ref = useRef<HTMLDivElement>(null)

  /** Close, give focus back (editor commands need it), then run the item. */
  const choose = (item: MenuItem) => {
    dismiss()
    setTimeout(() => item.onSelect(), 0)
  }

  const dismiss = () => {
    const target = open?.returnFocus
    close()
    if (target instanceof HTMLElement) target.focus({ preventScroll: true })
  }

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
  return (
    <div ref={ref} className="menu-layer">
      <MenuList entries={open.entries} anchor={open.anchor} takeFocus choose={choose} dismiss={dismiss} />
    </div>
  )
}

interface MenuListProps {
  entries: MenuEntry[]
  anchor: Spot
  /** Opened from the keyboard, or the first menu: keys go here. */
  takeFocus: boolean
  choose: (item: MenuItem) => void
  /** Close everything. */
  dismiss: () => void
  /** For a submenu: back to the menu it came from. */
  back?: () => void
  onPointerEnter?: () => void
}

/** One menu, and the submenu open from it. */
function MenuList({ entries, anchor, takeFocus, choose, dismiss, back, onPointerEnter }: MenuListProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  const [active, setActive] = useState(-1)
  const [sub, setSub] = useState<{ index: number; rect: DOMRect; keys: boolean } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  useLayoutEffect(() => {
    if (!ref.current) return
    // Its laid-out size: it's still scaled down a touch while it fades in.
    setPos(place(anchor, ref.current.offsetWidth, ref.current.offsetHeight))
    setSub(null)
    const start = back ? (takeFocus ? entries.findIndex((e) => isLine(e) && !isOff(e)) : -1) : anchor.type === 'rect' ? entries.findIndex((e) => isItem(e) && e.checked) : -1
    setActive(start)
    if (takeFocus) ref.current.focus({ preventScroll: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, anchor])

  const openSub = (index: number, keys: boolean) => {
    clearTimeout(timer.current)
    const rect = ref.current?.querySelector(`[data-line="${index}"]`)?.getBoundingClientRect()
    if (rect) setSub({ index, rect, keys })
  }
  /** Do what a line does: open its submenu, or run it. */
  const take = (index: number, keys: boolean) => {
    const entry = entries[index]
    if (!isLine(entry) || isOff(entry)) return
    if (entry.kind === 'submenu') openSub(index, keys)
    else choose(entry)
  }

  const step = (dir: 1 | -1, from = active) => {
    for (let i = 1; i <= entries.length; i++) {
      const next = (from + dir * i + entries.length * 2) % entries.length
      const e = entries[next]
      if (isLine(e) && !isOff(e)) {
        setSub(null)
        return setActive(next)
      }
    }
  }

  const onKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation()
    if (e.key === 'ArrowDown') step(1)
    else if (e.key === 'ArrowUp') step(-1, active === -1 ? entries.length : active)
    else if (e.key === 'Home') step(1, -1)
    else if (e.key === 'End') step(-1, entries.length)
    else if (e.key === 'ArrowRight' && entries[active]?.kind === 'submenu') openSub(active, true)
    else if ((e.key === 'ArrowLeft' || e.key === 'Escape') && back) back()
    else if (e.key === 'Escape' || e.key === 'Tab') dismiss()
    else if (e.key === 'Enter' || e.key === ' ') take(active, true)
    else if (e.key.length === 1) {
      // type-ahead: jump to the next item starting with that letter
      const k = e.key.toLowerCase()
      const starts = (en: MenuEntry) => isLine(en) && !isOff(en) && en.label.toLowerCase().startsWith(k)
      const idx = entries.findIndex((en, i) => i > active && starts(en))
      const to = idx >= 0 ? idx : entries.findIndex(starts)
      if (to >= 0) {
        setSub(null)
        setActive(to)
      }
    } else return
    e.preventDefault()
  }

  const onLine = (index: number) => {
    const entry = entries[index]
    if (!isLine(entry)) return
    if (!isOff(entry)) setActive(index)
    clearTimeout(timer.current)
    if (entry.kind === 'submenu') {
      if (sub?.index !== index) timer.current = setTimeout(() => openSub(index, false), sub ? YIELDS_AFTER : OPENS_AFTER)
    } else if (sub) timer.current = setTimeout(() => setSub(null), YIELDS_AFTER)
  }

  const minWidth = anchor.type === 'rect' && anchor.matchWidth ? anchor.rect.width : undefined
  const hasChecks = entries.some((e) => isItem(e) && e.checked !== undefined)
  const inSub = sub && entries[sub.index]

  return (
    <>
      <div
        ref={ref}
        role="menu"
        tabIndex={-1}
        className={`menu ${pos ? 'menu--shown' : ''}`}
        style={{ ...(pos ?? { left: -9999, top: -9999 }), minWidth }}
        onKeyDown={onKeyDown}
        onPointerEnter={onPointerEnter}
        onContextMenu={(e) => e.preventDefault()}
      >
        {entries.map((entry, i) => {
          if (entry.kind === 'separator') return <div key={i} className="menu-sep" role="separator" />
          if (entry.kind === 'heading') return <div key={i} className="menu-heading">{entry.label}</div>
          const more = entry.kind === 'submenu'
          return (
            <div
              key={i}
              data-line={i}
              role={!more && entry.checked !== undefined ? 'menuitemcheckbox' : 'menuitem'}
              aria-checked={more ? undefined : entry.checked}
              aria-disabled={isOff(entry) || undefined}
              aria-haspopup={more ? 'menu' : undefined}
              aria-expanded={more ? sub?.index === i : undefined}
              className={[
                'menu-item',
                (i === active || i === sub?.index) && 'menu-item--active',
                !more && entry.danger && 'menu-item--danger',
                isOff(entry) && 'menu-item--disabled',
              ].filter(Boolean).join(' ')}
              onPointerEnter={() => onLine(i)}
              onPointerLeave={() => setActive(-1)}
              onClick={() => take(i, false)}
            >
              {hasChecks && <span className="menu-check">{!more && entry.checked ? '✓' : ''}</span>}
              {entry.icon && <span className="menu-icon">{entry.icon}</span>}
              <span className="menu-label">{entry.label}</span>
              {more ? (
                <span className="menu-more"><Icon name="chevronRight" size={13} /></span>
              ) : (
                entry.keys && <kbd className="menu-keys">{entry.keys}</kbd>
              )}
            </div>
          )
        })}
      </div>
      {sub && inSub?.kind === 'submenu' && (
        <MenuList
          key={sub.index}
          entries={inSub.entries}
          anchor={subSpot(sub.rect)}
          takeFocus={sub.keys}
          choose={choose}
          dismiss={dismiss}
          back={() => {
            setActive(sub.index)
            setSub(null)
            ref.current?.focus({ preventScroll: true })
          }}
          onPointerEnter={() => clearTimeout(timer.current)}
        />
      )}
    </>
  )
}

// The same line gives the same spot, so a submenu isn't placed again each time its menu is drawn.
const spots = new WeakMap<DOMRect, Spot>()
function subSpot(rect: DOMRect): Spot {
  const known = spots.get(rect)
  if (known) return known
  const spot: Spot = { type: 'beside', rect }
  spots.set(rect, spot)
  return spot
}
