/**
 * What the companion says on the welcome screen. Written here, from what the
 * library already knows (the time, the last project, its streak), so opening
 * Inkwell never waits on, or sends anything to, a model. Lines change by the
 * day, not on every render.
 */
import { addDays, localDay } from '@/features/stats/stats'
import { openedAgo, type RecentProject } from './recentProjects'

/** A line, and the mood to say it in (a Vis Anima mood: a state or an expression, with a gesture where one fits). */
export interface Greeting {
  text: string
  mood: string
}

/** Who's greeting: a companion with a character speaks as themselves; Minimal (no portrait) speaks plainly. */
export interface Greeter {
  name: string
  persona: boolean
}

/** Part of the day, by the local clock. Night is midnight to five. */
export function partOfDay(now: Date): 'morning' | 'afternoon' | 'evening' | 'night' {
  const h = now.getHours()
  if (h < 5) return 'night'
  if (h < 12) return 'morning'
  if (h < 18) return 'afternoon'
  return 'evening'
}

/** The same choice all day, a different one tomorrow. */
function pick<T>(list: readonly T[], now: Date): T {
  const day = Math.floor(new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() / 86_400_000)
  return list[Math.abs(day) % list.length]
}

const HELLO: Record<ReturnType<typeof partOfDay>, readonly string[]> = {
  morning: ['Good morning!', 'Morning!'],
  afternoon: ['Good afternoon!', 'Hello again!'],
  evening: ['Good evening!', 'Evening!'],
  night: ['Up late?', 'Burning the midnight oil?'],
}

/** A whole number of days since an ISO date (0 for today), or null if unreadable. */
function daysSince(iso: string, now: Date): number | null {
  const ago = openedAgo(iso, now)
  if (!ago) return null
  if (ago === 'Today') return 0
  if (ago === 'Yesterday') return 1
  const then = new Date(iso)
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  return Math.round((day(now) - day(then)) / 86_400_000)
}

/** A streak that still stands: kept today or yesterday (the day isn't over yet). */
export function liveStreak(r: Pick<RecentProject, 'streak' | 'streakDay'>, now: Date): number {
  if (!r.streak || !r.streakDay) return 0
  const today = localDay(now)
  return r.streakDay === today || r.streakDay === addDays(today, -1) ? r.streak : 0
}

/**
 * The welcome line (after the first run, whose steps say their own): a hello
 * for the time of day, and the last project: where it was left, a streak
 * worth keeping, a long absence, or that its folder is gone.
 */
export function welcomeGreeting({ who, recent, gone, now }: { who: Greeter; recent?: RecentProject; gone?: boolean; now: Date }): Greeting {
  const hello = who.persona ? pick(HELLO[partOfDay(now)], now) : 'Welcome back.'
  if (!recent) return { text: who.persona ? `${hello} A blank page. What shall we write?` : `${hello} Start a project, or open one.`, mood: 'curious' }

  const title = recent.title ? `“${recent.title}”` : null
  if (gone) return { text: `${hello} I can't find ${title ?? 'your last project'} where it was. Was it moved?`, mood: 'concerned' }
  if (!title) return { text: `${hello} Your locked project is right where you left it.`, mood: 'greeting' }

  const away = daysSince(recent.lastOpened, now)
  if (away !== null && away >= 14) return { text: who.persona ? `It's been a while! ${title} has been waiting for you.` : `${title} is where you left it.`, mood: 'happy' }

  const streak = liveStreak(recent, now)
  if (streak >= 2) return { text: `${hello} ${streak} days in a row on ${title}. Shall we keep it going?`, mood: 'happy' }

  const where = recent.chapterTitle ? `, in “${recent.chapterTitle}”` : ''
  return { text: `${hello} ${title} is right where you left it${where}.`, mood: 'greeting' }
}

/** The welcome screen's offer of a new version: she brings it up herself, before the writer's into their work. */
export function updateGreeting(who: Greeter, version: string): Greeting {
  return who.persona
    ? { text: `Oh, Inkwell ${version} is ready! Want me to install it? I'll save everything first.`, mood: 'happy' }
    : { text: `Inkwell ${version} is ready to install. Your work is saved first.`, mood: 'idle' }
}
