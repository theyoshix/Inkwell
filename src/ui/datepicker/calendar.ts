/**
 * Calendar arithmetic for the DatePicker, on local `YYYY-MM-DD` strings.
 * Pure functions so they're easy to test; no time zones involved, because a
 * calendar day is what the writer means.
 */

/** A local calendar day as `YYYY-MM-DD`. */
export type DayString = string

/** `date` (local) as `YYYY-MM-DD`. */
export function toDay(date: Date): DayString {
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${m}-${d}`
}

/** Local midnight of a `YYYY-MM-DD` day, or null if it isn't a real date. */
export function fromDay(day: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day)
  if (!m) return null
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return toDay(date) === day ? date : null
}

/** The day `n` days after `day` (negative for before). */
export function shiftDays(day: DayString, n: number): DayString {
  const d = fromDay(day)!
  d.setDate(d.getDate() + n)
  return toDay(d)
}

/**
 * The same day `n` months later, clamped to the month's last day
 * (Jan 31 + 1 month = Feb 28 or 29).
 */
export function shiftMonths(day: DayString, n: number): DayString {
  const d = fromDay(day)!
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1)
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  target.setDate(Math.min(d.getDate(), last))
  return toDay(target)
}

/** One cell of a month grid. */
export interface GridDay {
  day: DayString
  /** False for the leading/trailing days from neighbouring months. */
  inMonth: boolean
}

/**
 * Six weeks of days covering the month of `day`, starting on `weekStart`
 * (0 = Sunday, 1 = Monday). Always 42 cells so the popup never changes height.
 */
export function monthGrid(day: DayString, weekStart: number): GridDay[] {
  const d = fromDay(day)!
  const first = new Date(d.getFullYear(), d.getMonth(), 1)
  const lead = (first.getDay() - weekStart + 7) % 7
  const start = toDay(new Date(first.getFullYear(), first.getMonth(), 1 - lead))
  return Array.from({ length: 42 }, (_, i) => {
    const cell = shiftDays(start, i)
    return { day: cell, inMonth: fromDay(cell)!.getMonth() === first.getMonth() }
  })
}

/** First day of the week for a locale (0 = Sunday, 1 = Monday), Sunday if unknown. */
export function weekStartFor(locale: string): number {
  try {
    const loc = new Intl.Locale(locale) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number }
      weekInfo?: { firstDay: number }
    }
    const firstDay = loc.getWeekInfo?.().firstDay ?? loc.weekInfo?.firstDay
    return firstDay ? firstDay % 7 : 0 // Intl uses 1 = Monday … 7 = Sunday
  } catch {
    return 0
  }
}
