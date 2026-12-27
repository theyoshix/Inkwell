/**
 * The story's own calendar: named months and weekdays over the plain numbers
 * story days are. A chapter keeps its number (`Chapter.storyDay`); here it's
 * read as a date ("12 Frostfall 412") and back, and with a birth day on a card
 * its age follows. Kept light: every year is the same length, and there are no
 * leap rules or moons. Pure.
 */
import { newId, type CodexEntry, type Id, type Project, type StoryCalendar, type StoryDate, type StoryMonth } from '@/domain/types'
import { codexAt, type StoryPlace } from '@/features/codex/facts'

/** What dates need of a project. */
type Dated = Pick<Project, 'calendar' | 'dayOne'>

const month = (name: string, days: number): StoryMonth => ({ id: newId('mo'), name, days })
const list = (text: string) => text.split(' ')

/** Calendars to start from. */
export const CALENDAR_STARTS: readonly { id: string; label: string; make: () => StoryCalendar }[] = [
  {
    id: 'even',
    label: 'Twelve months of thirty days',
    make: () => ({
      months: list('First Second Third Fourth Fifth Sixth Seventh Eighth Ninth Tenth Eleventh Twelfth').map((n) => month(`${n} Month`, 30)),
      weekdays: list('Firstday Seconday Thirday Fourthday Fifthday Sixthday Restday'),
      weekdayShift: 0,
    }),
  },
  { id: 'seasons', label: 'Four seasons, no weekdays', make: () => ({ months: list('Spring Summer Autumn Winter').map((n) => month(n, 90)), weekdays: [], weekdayShift: 0 }) },
  {
    id: 'ours',
    label: 'Our own months and weekdays',
    make: () => ({
      months: list('January February March April May June July August September October November December').map((n, i) => month(n, [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][i])),
      weekdays: list('Monday Tuesday Wednesday Thursday Friday Saturday Sunday'),
      weekdayShift: 0,
    }),
  },
]

/** Longest a month can be. */
export const MONTH_DAYS_MAX = 999

/** The remainder that's never negative: the day before a year starts is the last of the one before. */
const mod = (n: number, by: number) => ((n % by) + by) % by

/** Days in a year. */
export function yearLength(calendar: StoryCalendar): number {
  return calendar.months.reduce((sum, m) => sum + m.days, 0)
}

/** The project's calendar, when it has one that can be used. */
export function calendarOf(project: Dated): StoryCalendar | null {
  return project.calendar && yearLength(project.calendar) > 0 ? project.calendar : null
}

/** The date story day 1 falls on: the writer's, or the first day of year 1. */
export function firstDay(project: Dated): StoryDate {
  return project.dayOne ?? { year: 1, month: project.calendar?.months[0]?.id, day: 1 }
}

/** A date as days since the start of year 0. Without a month, or with one since removed, the year's first day. */
function count(calendar: StoryCalendar, date: StoryDate): number {
  const at = calendar.months.findIndex((m) => m.id === date.month)
  const before = calendar.months.slice(0, Math.max(0, at)).reduce((sum, m) => sum + m.days, 0)
  const day = at === -1 ? 1 : Math.min(Math.max(1, date.day ?? 1), calendar.months[at].days)
  return date.year * yearLength(calendar) + before + day - 1
}

/** The date so many days since the start of year 0. */
function dateFrom(calendar: StoryCalendar, days: number): StoryDate {
  const length = yearLength(calendar)
  let left = mod(days, length)
  let at = 0
  while (left >= calendar.months[at].days) left -= calendar.months[at++].days
  return { year: Math.floor(days / length), month: calendar.months[at].id, day: left + 1 }
}

/** The date of a story day; a part of a day ("2.5") is that day. */
export function dateOfDay(project: Dated, storyDay: number): StoryDate | null {
  const calendar = calendarOf(project)
  return calendar && dateFrom(calendar, count(calendar, firstDay(project)) + Math.floor(storyDay) - 1)
}

/** The story day a date falls on. */
export function dayOfDate(project: Dated, date: StoryDate): number | null {
  const calendar = calendarOf(project)
  return calendar && count(calendar, date) - count(calendar, firstDay(project)) + 1
}

/** Which weekday a date is, or null without weekdays. */
export function weekdayOf(calendar: StoryCalendar, date: StoryDate): number | null {
  return calendar.weekdays.length ? mod(count(calendar, date) + calendar.weekdayShift, calendar.weekdays.length) : null
}

const yearText = (calendar: StoryCalendar, year: number) => `${String(year).replace('-', '−')}${calendar.era ? ` ${calendar.era}` : ''}`

/** "12 Frostfall 412", with its weekday before it if asked. Only the year when that's all there is. */
export function dateText(calendar: StoryCalendar, date: StoryDate, weekday = false): string {
  const m = calendar.months.find((m) => m.id === date.month)
  if (!m) return yearText(calendar, date.year)
  const on = weekday ? weekdayOf(calendar, date) : null
  return [on !== null && calendar.weekdays[on], date.day ?? 1, m.name, yearText(calendar, date.year)].filter(Boolean).join(' ')
}

/** A story day as its date with the weekday, or null without a calendar. */
export function storyDate(project: Dated, storyDay: number | undefined): string | null {
  const date = storyDay === undefined ? null : dateOfDay(project, storyDay)
  return date && dateText(project.calendar!, date, true)
}

/** Text as words to look through: lower case, a space either side of each, commas and full stops gone. */
const asWords = (text: string) => ` ${text.toLowerCase().replaceAll('−', '-').replace(/[,.\s]+/g, ' ').trim()} `

/**
 * Read a date as typed: "12 Frostfall 412", "Frostfall 12, 412", "12 frost"
 * (enough of the name to tell), with or without the weekday and the era. A
 * number alone isn't a date here (see `parseBorn`).
 *
 * @returns The date; its year is missing when none was typed. Null if it can't be read.
 */
export function parseDate(calendar: StoryCalendar, text: string): (Omit<StoryDate, 'year'> & { year?: number }) | null {
  let t = asWords(text)
  const has = (name: string) => !!name.trim() && t.includes(asWords(name))
  const cut = (name: string) => {
    if (has(name)) t = t.replace(asWords(name), ' ')
  }
  // The longest name that's there, or the only one its word begins.
  let m = calendar.months.filter((m) => has(m.name)).sort((a, b) => b.name.length - a.name.length)[0]
  if (m) cut(m.name)
  if (calendar.era) cut(calendar.era)
  calendar.weekdays.forEach(cut)
  if (!m) {
    const word = t.split(' ').find((w) => /^\p{L}/u.test(w))
    const begun = word ? calendar.months.filter((m) => m.name.toLowerCase().startsWith(word)) : []
    if (!word || begun.length !== 1) return null
    m = begun[0]
    cut(word)
  }
  const numbers = t.trim().split(' ').filter(Boolean)
  if (numbers.length > 2 || numbers.some((n) => !/^-?\d{1,6}(st|nd|rd|th)?$/.test(n))) return null
  const [day, year] = numbers.map((n) => parseInt(n, 10))
  if (day !== undefined && (day < 1 || day > m.days)) return null
  return { month: m.id, day: day ?? 1, ...(year !== undefined && { year }) }
}

/** The story day of a date typed on the timeline; without a year, the first such day from story day 1 on. */
export function parseDayAsDate(project: Dated, text: string): number | undefined {
  const calendar = calendarOf(project)
  const date = calendar && parseDate(calendar, text)
  if (!date) return undefined
  if (date.year !== undefined) return dayOfDate(project, { ...date, year: date.year })!
  const start = firstDay(project).year
  const day = dayOfDate(project, { ...date, year: start })!
  return day >= 1 ? day : dayOfDate(project, { ...date, year: start + 1 })!
}

/**
 * When someone was born, as typed: a date with its year, a year alone, or
 * "aged 24", counted back from a date of the story.
 */
export function parseBorn(calendar: StoryCalendar, text: string, now: StoryDate): StoryDate | null {
  const words = asWords(text)
  const aged = /^ aged? (\d{1,6}) $/.exec(words)
  if (aged) return { year: now.year - Number(aged[1]) }
  const bare = (calendar.era ? words.replace(asWords(calendar.era), ' ') : words).trim()
  if (/^-?\d{1,6}$/.test(bare)) return { year: Number(bare) }
  const date = parseDate(calendar, text)
  return date?.year === undefined ? null : { ...date, year: date.year }
}

/** How old someone is on a date. `about`: only the year they were born is known. Below 0, they aren't born yet. */
export function ageOn(calendar: StoryCalendar, born: StoryDate, now: StoryDate): { years: number; about: boolean } {
  if (!calendar.months.some((m) => m.id === born.month)) return { years: now.year - born.year, about: true }
  return { years: Math.floor((count(calendar, now) - count(calendar, born)) / yearLength(calendar)), about: false }
}

/** The date a chapter's ages are counted at; one with no story day counts as story day 1. Null without a calendar. */
export function chapterDay(project: Dated & Pick<Project, 'chapters'>, chapterId: Id | null): StoryDate | null {
  return dateOfDay(project, (chapterId ? project.chapters[chapterId]?.storyDay : undefined) ?? 1)
}

/** An entry's age at a chapter, in words: "24", "about 24", "not born yet". Null without a calendar or a birth day. */
export function ageAt(project: Dated & Pick<Project, 'chapters'>, entry: Pick<CodexEntry, 'born'>, chapterId: Id | null): string | null {
  const calendar = calendarOf(project)
  if (!calendar || !entry.born) return null
  const { years, about } = ageOn(calendar, entry.born, chapterDay(project, chapterId)!)
  if (years < 0) return 'not born yet'
  return about ? `about ${years}` : String(years)
}

/** An entry with an Age among its details, when it follows from the calendar. A detail of that name the writer has wins. */
export function withAge(project: Dated & Pick<Project, 'chapters'>, entry: CodexEntry, chapterId: Id | null): CodexEntry {
  const age = ageAt(project, entry, chapterId)
  return !age || Object.keys(entry.fields).some((f) => f.trim().toLowerCase() === 'age') ? entry : { ...entry, fields: { Age: age, ...entry.fields } }
}

/** Every entry as it stands at a chapter, ages and all: what the companion is told. */
export function codexWithAges(project: Pick<Project, 'codex' | 'chapters'> & Dated & StoryPlace, chapterId: Id | null): CodexEntry[] {
  return codexAt(project, chapterId).map((entry) => withAge(project, entry, chapterId))
}

/** When a chapter happens, in words for the companion: "Moonday 12 Frostfall 412, dusk". Undefined without a calendar or a day. */
export function chapterDate(project: Dated & Pick<Project, 'chapters'>, chapterId: Id | null | undefined): string | undefined {
  const chapter = chapterId ? project.chapters[chapterId] : undefined
  const date = storyDate(project, chapter?.storyDay)
  return date ? [date, chapter?.storyTime?.trim()].filter(Boolean).join(', ') : undefined
}

/** The weekday story day 1 is on (0 when that can't be said). */
const startWeekday = (project: Project) => (calendarOf(project) ? (weekdayOf(project.calendar!, firstDay(project)) ?? 0) : 0)

/**
 * The project with its calendar changed. Story day 1 stays the weekday it was,
 * so a longer month doesn't move the whole story along the week.
 */
export function changeCalendar(project: Project, patch: Partial<StoryCalendar>): Project {
  if (!project.calendar) return project
  const calendar = { ...project.calendar, ...patch }
  const start = project.dayOne
  // Its month taken out: story day 1 moves to the first of what's left.
  const dayOne = start && !calendar.months.some((m) => m.id === start.month) ? { year: start.year, month: calendar.months[0]?.id, day: 1 } : start
  return onWeekday({ ...project, calendar, dayOne }, startWeekday(project))
}

/** The project with story day 1 on a date, staying on the weekday it was. */
export function startOn(project: Project, date: StoryDate): Project {
  return onWeekday({ ...project, dayOne: date }, startWeekday(project))
}

/** The project with story day 1 a certain weekday. */
export function onWeekday(project: Project, weekday: number): Project {
  const calendar = calendarOf(project)
  const n = calendar?.weekdays.length
  if (!calendar || !n) return project
  return { ...project, calendar: { ...calendar, weekdayShift: mod(Math.min(weekday, n - 1) - count(calendar, firstDay(project)), n) } }
}

/** Every name the calendar uses, for the spellchecker. */
export function calendarNames(calendar: StoryCalendar | undefined): string[] {
  return calendar ? [...calendar.months.map((m) => m.name), ...calendar.weekdays, calendar.era ?? ''] : []
}
