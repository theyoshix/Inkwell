import { useState, type KeyboardEvent } from 'react'
import { newId, type Project, type StoryCalendar, type StoryMonth } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { askDelete, Dialog, Icon, Select } from '@/ui'
import { CALENDAR_STARTS, calendarOf, changeCalendar, firstDay, MONTH_DAYS_MAX, onWeekday, startOn, storyDate, weekdayOf, yearLength } from './calendar'
import { useCalendarStore } from './calendarStore'
import './calendar.css'

/** The calendar window (Story → World → Calendar): months, weekdays, and when the book starts. */
export function CalendarDialog() {
  const open = useCalendarStore((s) => s.open)
  return open ? <Calendar /> : null
}

const change = (fn: (project: Project) => Project, label: string, key?: string) => useProjectStore.getState().change(fn, { label, key })
const patch = (next: Partial<StoryCalendar>, key?: string) => change((p) => changeCalendar(p, next), 'change the calendar', key)

/** Chapters shown to try the calendar out on. */
const SAMPLES = 4

function Calendar() {
  const close = useCalendarStore((s) => s.close)
  const calendar = useProjectStore((s) => s.project.calendar)
  return (
    <Dialog title="Calendar" onClose={close} width={600} actions={<button className="primary" onClick={close}>Done</button>}>
      <div className="cal">{calendar ? <Editor calendar={calendar} /> : <Start />}</div>
    </Dialog>
  )
}

/** No calendar yet: what one is for, and one to start from. */
function Start() {
  const [from, setFrom] = useState(CALENDAR_STARTS[0].id)
  return (
    <>
      <p className="muted cal-note">
        Give the story its own months and weekdays, and its story days read as dates: day 47 is “Moonday 12 Frostfall 412”. With a birth date on a character’s card,
        their age follows. The numbers stay as they are.
      </p>
      <div className="cal-row">
        <Select value={from} options={CALENDAR_STARTS.map((s) => ({ value: s.id, label: s.label }))} onChange={setFrom} ariaLabel="Start from" />
        <button className="primary" onClick={() => change((p) => onWeekday({ ...p, calendar: CALENDAR_STARTS.find((s) => s.id === from)!.make() }, 0), 'add a calendar')}>
          Start from this
        </button>
      </div>
      <p className="muted cal-note">You can rename and change everything afterwards.</p>
    </>
  )
}

function Editor({ calendar }: { calendar: StoryCalendar }) {
  const project = useProjectStore((s) => s.project)
  const start = firstDay(project)
  const { months, weekdays } = calendar
  const placed = project.chapterOrder.map((id) => project.chapters[id]).filter((c) => c?.storyDay !== undefined).slice(0, SAMPLES)
  const samples = placed.length ? placed.map((c) => ({ key: c.id, day: c.storyDay!, title: c.title })) : [{ key: 'some', day: 47, title: '' }]
  const usable = calendarOf(project)

  const setMonth = (id: string, next: Partial<StoryMonth>) => patch({ months: months.map((m) => (m.id === id ? { ...m, ...next } : m)) }, `calendar:${id}`)
  const moveUp = (at: number) => patch({ months: months.with(at - 1, months[at]).with(at, months[at - 1]) })
  const remove = async () => {
    const ok = await askDelete({ title: 'Remove the calendar?', message: 'Chapters keep their story days. Birth dates stay on the cards, unseen, unless a calendar comes back with the same months.', confirmLabel: 'Remove', danger: true })
    if (ok) change((p) => ({ ...p, calendar: undefined, dayOne: undefined }), 'remove the calendar')
  }

  return (
    <>
      <section aria-label="Months">
        <h3 className="cal-head">
          Months <span className="muted">{yearLength(calendar)} days in a year</span>
        </h3>
        <ul className="cal-months">
          {months.map((m, i) => (
            <li key={m.id} className="cal-row">
              <Field value={m.name} label={`Name of month ${i + 1}`} keep={(name) => name && setMonth(m.id, { name })} />
              <Field className="cal-number" value={String(m.days)} label={`Days in ${m.name}`} keep={(t) => /^\d{1,3}$/.test(t) && Number(t) > 0 && setMonth(m.id, { days: Math.min(MONTH_DAYS_MAX, Number(t)) })} />
              <span className="muted cal-days">days</span>
              <button className="icon-btn" disabled={i === 0} onClick={() => moveUp(i)} aria-label={`Move ${m.name} earlier`} data-tip="Earlier in the year">
                <Icon name="chevronUp" size={14} />
              </button>
              <button className="icon-btn" disabled={months.length === 1} onClick={() => patch({ months: months.filter((o) => o.id !== m.id) })} aria-label={`Remove ${m.name}`} data-tip={months.length === 1 ? 'A year needs a month' : 'Remove this month'}>
                <Icon name="close" size={14} />
              </button>
            </li>
          ))}
        </ul>
        <button onClick={() => patch({ months: [...months, { id: newId('mo'), name: `Month ${months.length + 1}`, days: months.at(-1)?.days ?? 30 }] })}>Add a month</button>
      </section>

      <div className="cal-pair">
        <label>
          Weekdays, with commas between
          <Field value={weekdays.join(', ')} label="Weekdays" placeholder="None" keep={(t) => patch({ weekdays: t.split(',').map((w) => w.trim()).filter(Boolean) })} />
        </label>
        <label>
          After the year
          <Field value={calendar.era ?? ''} label="After the year" placeholder="AC, of the Third Age…" keep={(era) => patch({ era: era || undefined })} />
        </label>
      </div>

      <section aria-label="Story day 1">
        <h3 className="cal-head">Story day 1 is</h3>
        <div className="cal-row">
          {weekdays.length > 0 && (
            <Select value={String(weekdayOf(calendar, start) ?? 0)} options={weekdays.map((w, i) => ({ value: String(i), label: w }))} onChange={(v) => change((p) => onWeekday(p, Number(v)), 'change the calendar')} ariaLabel="Weekday of story day 1" />
          )}
          <Field
            className="cal-number"
            value={String(start.day ?? 1)}
            label="Day of the month of story day 1"
            keep={(t) => {
              const most = months.find((m) => m.id === start.month)?.days ?? 1
              if (/^\d{1,3}$/.test(t) && Number(t) >= 1) change((p) => startOn(p, { ...start, day: Math.min(most, Number(t)) }), 'change the calendar')
            }}
          />
          <Select value={start.month ?? months[0].id} options={months.map((m) => ({ value: m.id, label: m.name }))} onChange={(month) => change((p) => startOn(p, { ...start, month, day: Math.min(start.day ?? 1, months.find((m) => m.id === month)!.days) }), 'change the calendar')} ariaLabel="Month of story day 1" />
          <Field className="cal-year" value={String(start.year)} label="Year of story day 1" keep={(t) => /^-?\d{1,6}$/.test(t) && change((p) => startOn(p, { ...start, year: Number(t) }), 'change the calendar')} />
          {calendar.era && <span className="muted">{calendar.era}</span>}
        </div>
      </section>

      {usable && (
        <ul className="cal-samples" aria-label="How it reads">
          {samples.map((s) => (
            <li key={s.key}>
              <span className="muted">Day {s.day}</span> <span>{storyDate(project, s.day)}</span> <span className="muted cal-chapter">{s.title}</span>
            </li>
          ))}
        </ul>
      )}
      <button className="cal-remove" onClick={() => void remove()}>Remove the calendar</button>
    </>
  )
}

/** A field kept on Enter or leaving it; what can't be used goes back to what it was. */
function Field({ value, label, keep, className, placeholder }: { value: string; label: string; keep: (text: string) => unknown; className?: string; placeholder?: string }) {
  const [typed, setTyped] = useState<string | null>(null)
  const done = () => {
    if (typed !== null && typed.trim() !== value) keep(typed.trim())
    setTyped(null)
  }
  return (
    <input
      className={className}
      value={typed ?? value}
      placeholder={placeholder}
      aria-label={label}
      onChange={(e) => setTyped(e.target.value)}
      onBlur={done}
      onKeyDown={(e: KeyboardEvent) => {
        if (e.key !== 'Enter') return
        e.preventDefault()
        done()
      }}
    />
  )
}
