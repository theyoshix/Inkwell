import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { fromDay, monthGrid, shiftDays, shiftMonths, toDay, weekStartFor, type DayString } from './calendar'
import './datepicker.css'

interface DatePickerProps {
  /** `YYYY-MM-DD`, or '' for no date. */
  value: DayString | ''
  /** Called with the chosen day, or '' when cleared. */
  onChange: (value: DayString | '') => void
  placeholder?: string
  ariaLabel?: string
  /** Earliest day that can be picked (`YYYY-MM-DD`). */
  min?: DayString
  /** Offer "Clear". Default true. */
  clearable?: boolean
  className?: string
}

const POP_WIDTH = 260
const POP_HEIGHT = 300

/**
 * Themed replacement for `<input type="date">`: a button showing the date and
 * a calendar popup. Keyboard: arrows move by day/week, PageUp/PageDown by
 * month (with Shift, by year), Home/End to the week's ends, Enter picks,
 * Esc closes. The week starts on the locale's first day.
 */
export function DatePicker({ value, onChange, placeholder = 'Pick a date', ariaLabel, min, clearable = true, className }: DatePickerProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  /** The button the calendar hangs from while open; null when closed. */
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const selected = value && fromDay(value) ? value : ''
  const label = selected ? fromDay(selected)!.toLocaleDateString(undefined, { dateStyle: 'medium' }) : ''

  const close = (refocus = true) => {
    setAnchor(null)
    if (refocus) buttonRef.current?.focus()
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`select datepicker ${className ?? ''}`}
        aria-haspopup="dialog"
        aria-expanded={anchor !== null}
        aria-label={ariaLabel ? `${ariaLabel}${label ? `: ${label}` : ''}` : undefined}
        onClick={(e) => {
          const el = e.currentTarget
          setAnchor((a) => (a ? null : el))
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !anchor) {
            e.preventDefault()
            setAnchor(e.currentTarget)
          }
        }}
      >
        <span className={label ? '' : 'muted'}>{label || placeholder}</span>
        <span className="select-caret" aria-hidden>▾</span>
      </button>
      {anchor && (
        <Calendar
          anchor={anchor}
          value={selected}
          min={min}
          clearable={clearable}
          onPick={(day) => {
            onChange(day)
            close()
          }}
          onClose={close}
        />
      )}
    </>
  )
}

interface CalendarProps {
  anchor: HTMLElement
  value: DayString | ''
  min?: DayString
  clearable: boolean
  onPick: (day: DayString | '') => void
  onClose: (refocus?: boolean) => void
}

function Calendar({ anchor, value, min, clearable, onPick, onClose }: CalendarProps) {
  const popRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const [today] = useState(() => toDay(new Date()))
  // Start on the chosen day, else today, but never on a day before `min`: those
  // are disabled, can't take focus, and would leave the keyboard with nowhere to go.
  const [cursor, setCursor] = useState<DayString>(() => {
    const start = value || today
    return min && start < min ? min : start
  })
  const [pos] = useState(() => {
    const r = anchor.getBoundingClientRect()
    const below = r.bottom + 4 + POP_HEIGHT <= window.innerHeight
    return {
      left: Math.max(8, Math.min(r.left, window.innerWidth - POP_WIDTH - 8)),
      top: below ? r.bottom + 4 : Math.max(8, r.top - 4 - POP_HEIGHT),
    }
  })
  const weekStart = weekStartFor(navigator.language)
  const grid = monthGrid(cursor, weekStart)
  const month = fromDay(cursor)!
  const tooEarly = (day: DayString) => !!min && day < min

  // Keep keyboard focus on the cursor day as it moves. preventScroll: focusing
  // must not scroll the page behind, which would close the popup (see below).
  useLayoutEffect(() => {
    gridRef.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true })
  }, [cursor])

  // Click outside, resize or scroll closes it (without stealing focus back).
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (!popRef.current?.contains(t) && !anchor.contains(t)) onClose(false)
    }
    const dismiss = () => onClose(false)
    // The popup is positioned once, so if what's behind it scrolls it would float loose.
    const onScroll = (e: Event) => {
      if (!popRef.current?.contains(e.target as Node)) dismiss()
    }
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', dismiss)
    return () => {
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', dismiss)
    }
  }, [anchor, onClose])

  const onGridKey = (e: KeyboardEvent) => {
    const moves: Record<string, () => DayString> = {
      ArrowLeft: () => shiftDays(cursor, -1),
      ArrowRight: () => shiftDays(cursor, 1),
      ArrowUp: () => shiftDays(cursor, -7),
      ArrowDown: () => shiftDays(cursor, 7),
      PageUp: () => shiftMonths(cursor, e.shiftKey ? -12 : -1),
      PageDown: () => shiftMonths(cursor, e.shiftKey ? 12 : 1),
      Home: () => shiftDays(cursor, -((fromDay(cursor)!.getDay() - weekStart + 7) % 7)),
      End: () => shiftDays(cursor, 6 - ((fromDay(cursor)!.getDay() - weekStart + 7) % 7)),
    }
    const move = moves[e.key]
    if (move) {
      e.preventDefault()
      const next = move()
      setCursor(min && next < min ? min : next)
    }
  }

  const weekdays = grid.slice(0, 7).map((g) => fromDay(g.day)!.toLocaleDateString(undefined, { weekday: 'narrow' }))
  const weekdayNames = grid.slice(0, 7).map((g) => fromDay(g.day)!.toLocaleDateString(undefined, { weekday: 'long' }))

  return createPortal(
    <div
      ref={popRef}
      className="datepicker-pop"
      role="dialog"
      aria-label="Choose a date"
      style={{ left: pos.left, top: pos.top, width: POP_WIDTH }}
      onKeyDown={(e) => {
        // Portals bubble React events to the owner: keep Escape from also closing a parent dialog.
        e.stopPropagation()
        if (e.key === 'Escape') {
          e.preventDefault()
          onClose()
        }
      }}
    >
      <div className="datepicker-head">
        <button type="button" className="icon-btn" onClick={() => setCursor(shiftMonths(cursor, -1))} aria-label="Previous month" data-tip="Previous month" data-tip-keys="PgUp">‹</button>
        <span aria-live="polite">{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>
        <button type="button" className="icon-btn" onClick={() => setCursor(shiftMonths(cursor, 1))} aria-label="Next month" data-tip="Next month" data-tip-keys="PgDn">›</button>
      </div>
      <div className="datepicker-grid" role="grid" ref={gridRef} onKeyDown={onGridKey}>
        <div role="row" className="datepicker-row">
          {weekdays.map((w, i) => (
            <span key={i} role="columnheader" className="datepicker-weekday" aria-label={weekdayNames[i]}>{w}</span>
          ))}
        </div>
        {Array.from({ length: 6 }, (_, week) => (
          <div role="row" className="datepicker-row" key={week}>
            {grid.slice(week * 7, week * 7 + 7).map((g) => (
              <button
                key={g.day}
                type="button"
                role="gridcell"
                tabIndex={g.day === cursor ? 0 : -1}
                aria-selected={g.day === value}
                aria-label={fromDay(g.day)!.toLocaleDateString(undefined, { dateStyle: 'full' })}
                disabled={tooEarly(g.day)}
                className={[
                  'datepicker-day',
                  !g.inMonth && 'datepicker-day--outside',
                  g.day === today && 'datepicker-day--today',
                  g.day === value && 'datepicker-day--selected',
                ].filter(Boolean).join(' ')}
                onClick={() => onPick(g.day)}
                onFocus={() => g.day !== cursor && setCursor(g.day)}
              >
                {fromDay(g.day)!.getDate()}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="datepicker-foot">
        <button type="button" disabled={tooEarly(today)} onClick={() => onPick(today)}>Today</button>
        {clearable && value && <button type="button" onClick={() => onPick('')}>Clear</button>}
      </div>
    </div>,
    document.body,
  )
}
