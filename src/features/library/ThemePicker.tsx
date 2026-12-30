import { useEffect, useRef, useState } from 'react'
import { SkinCard } from '@/features/skinEditor/SkinCard'
import { chooseSkin } from '@/features/skinEditor/skinEditorStore'
import { Icon, THEMES, useThemeStore } from '@/ui'
import { FIRST_THEMES, themeColumns, wheelStep } from './firstThemes'

/** Once the page and the cards have slid into place (library.css). */
const OPENED_MS = 420

/**
 * The first run's themes: four in a square (dark over light, each beside its
 * plain one), and an arrow that slides out the rest in a strip two rows high,
 * scrolled sideways, with the wheel too. The arrows then go on and back; back from the start
 * folds it up again.
 */
export function ThemePicker({ open, onOpen }: { open: boolean; onOpen: (open: boolean) => void }) {
  const theme = useThemeStore((s) => s.theme)
  const strip = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState({ start: true, end: false })
  const all = themeColumns(THEMES)
  const more = all.length - FIRST_THEMES.length

  const look = () => {
    const el = strip.current
    if (el) setAt({ start: el.scrollLeft < 4, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 4 })
  }
  // Opened: with little room, scroll so that some of the rest shows; opened on a theme further along, show that one.
  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => {
      const chosen = strip.current?.querySelector<HTMLElement>('[aria-checked="true"]')
      const cards = strip.current?.querySelectorAll<HTMLElement>('.skin-card')
      const show = chosen && cards && [...cards].indexOf(chosen) >= FIRST_THEMES.length ? chosen : cards?.[FIRST_THEMES.length]
      show?.scrollIntoView?.({ inline: 'nearest', block: 'nearest', behavior: 'smooth' })
      look()
    }, OPENED_MS)
    return () => clearTimeout(t)
  }, [open])

  // The wheel goes along the strip. (Not React's onWheel, which can't stop the page from scrolling too.)
  useEffect(() => {
    const el = strip.current
    if (!el || !open) return
    const wheel = (e: WheelEvent) => {
      const by = wheelStep(e, el)
      if (!by) return
      e.preventDefault()
      el.scrollLeft += by
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [open])

  /** On or back by the whole columns in view, less one to keep your place, ending on a column's edge. */
  const page = (way: -1 | 1) => {
    const el = strip.current
    const cards = el?.querySelectorAll<HTMLElement>('.skin-card')
    if (!el || !cards || cards.length < 3) return
    const column = cards[2].offsetLeft - cards[0].offsetLeft
    const by = Math.max(1, Math.floor(el.clientWidth / column) - 1)
    el.scrollTo({ left: (Math.round(el.scrollLeft / column) + way * by) * column, behavior: 'smooth' })
  }

  return (
    <div className={open ? 'theme-picker theme-picker--open' : 'theme-picker'}>
      {open && (
        <button className="theme-picker-arrow" onClick={() => (at.start ? onOpen(false) : page(-1))} aria-label={at.start ? 'Fewer themes' : 'Back'} data-tip={at.start ? 'Fewer themes' : 'Back'}>
          <Icon name="chevronLeft" size={18} />
        </button>
      )}
      <div className="theme-picker-strip" role="radiogroup" aria-label="Theme" ref={strip} onScroll={look}>
        {(open ? all : all.slice(0, FIRST_THEMES.length)).map((t) => (
          <SkinCard key={t.id} theme={t} selected={t.id === theme.id} onSelect={() => void chooseSkin(t.id)} />
        ))}
      </div>
      <button className="theme-picker-arrow" disabled={open && at.end} onClick={() => (open ? page(1) : onOpen(true))} aria-label={open ? 'More themes' : `${more} more themes`} data-tip={open ? 'More themes' : `${more} more themes`}>
        <Icon name="chevronRight" size={18} />
      </button>
    </div>
  )
}
