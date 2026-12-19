import { describe, expect, it } from 'vitest'
import { liveStreak, partOfDay, updateGreeting, welcomeGreeting } from './greeting'
import type { RecentProject } from './recentProjects'

const lunaris = { name: 'Lunaris', persona: true }
const plain = { name: 'Assistant', persona: false }
const at = (iso: string) => new Date(iso)
const project = (over: Partial<RecentProject> = {}): RecentProject => ({
  location: 'C:/Books/Ember',
  kind: 'project',
  encrypted: false,
  title: 'Ember',
  words: 1200,
  chapters: 3,
  lastOpened: '2026-12-18T20:00:00',
  ...over,
})

describe('the welcome greeting', () => {
  it('knows the part of the day', () => {
    expect(['03:00', '09:00', '14:00', '21:00'].map((t) => partOfDay(at(`2026-12-19T${t}:00`)))).toEqual(['night', 'morning', 'afternoon', 'evening'])
  })

  it('greets a writer with nothing open yet, plainly for a companion without a character', () => {
    expect(welcomeGreeting({ who: lunaris, now: at('2026-12-19T10:00:00') }).text).toMatch(/A blank page\. What shall we write\?$/)
    expect(welcomeGreeting({ who: plain, now: at('2026-12-19T10:00:00') }).text).toBe('Welcome back. Start a project, or open one.')
  })

  it('says where the writer left off', () => {
    const g = welcomeGreeting({ who: lunaris, recent: project({ chapterTitle: 'Ashfall' }), now: at('2026-12-19T10:00:00') })
    expect(g.text).toMatch(/^(Good morning!|Morning!) “Ember” is right where you left it, in “Ashfall”\.$/)
    expect(g.mood).toBe('greeting')
  })

  it('keeps the same line all day and changes it the next', () => {
    const say = (iso: string) => welcomeGreeting({ who: lunaris, recent: project(), now: at(iso) }).text
    expect(say('2026-12-19T08:00:00')).toBe(say('2026-12-19T11:00:00'))
    expect(say('2026-12-19T08:00:00')).not.toBe(say('2026-12-20T08:00:00'))
  })

  it('cheers a streak that still stands, and only that', () => {
    const now = at('2026-12-19T19:00:00')
    expect(liveStreak({ streak: 4, streakDay: '2026-12-18' }, now)).toBe(4)
    expect(liveStreak({ streak: 4, streakDay: '2026-12-16' }, now)).toBe(0)
    const g = welcomeGreeting({ who: lunaris, recent: project({ streak: 4, streakDay: '2026-12-19' }), now })
    expect(g.text).toContain('4 days in a row on “Ember”')
    expect(g.mood).toBe('happy')
  })

  it('notices a long absence, a moved folder, and a locked project', () => {
    const now = at('2026-12-19T15:00:00')
    expect(welcomeGreeting({ who: lunaris, recent: project({ lastOpened: '2026-11-20T10:00:00' }), now }).text).toBe("It's been a while! “Ember” has been waiting for you.")
    const gone = welcomeGreeting({ who: lunaris, recent: project(), gone: true, now })
    expect(gone.text).toContain("I can't find “Ember” where it was.")
    expect(gone.mood).toBe('concerned')
    expect(welcomeGreeting({ who: lunaris, recent: project({ title: null, encrypted: true }), now }).text).toContain('Your locked project')
  })

  it('offers an update in her voice, or plainly', () => {
    expect(updateGreeting(lunaris, '2.0.0-alpha.3').text).toContain('Inkwell 2.0.0-alpha.3 is ready! Want me to install it?')
    expect(updateGreeting(plain, '2.0.0-alpha.3').text).toBe('Inkwell 2.0.0-alpha.3 is ready to install. Your work is saved first.')
  })
})
