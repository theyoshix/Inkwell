import { describe, expect, it } from 'vitest'
import type { CodexEntry } from '@/domain/types'
import { buildContext, countMentions } from './buildContext'

const entry = (id: string, name: string, aliases: string[] = [], summary = 'x'): CodexEntry => ({
  id, kind: 'character', name, aliases, summary, fields: {},
})

describe('countMentions', () => {
  it('matches names and aliases as whole words, case-insensitively', () => {
    const voss = entry('v', 'Captain Voss', ['Voss'])
    // Two mentions: "Captain Voss" counts once, not again for its alias "Voss".
    expect(countMentions(voss, 'Captain Voss frowned. voss sighed.')).toBe(2)
    expect(countMentions(voss, 'Vossberg is a town.')).toBe(0)
  })
})

describe('buildContext', () => {
  const codex = [entry('a', 'Mira'), entry('b', 'Voss'), entry('c', 'Nobody')]

  it('includes only mentioned or pinned entries, selection first', () => {
    const ctx = buildContext({
      codex,
      chapterText: 'Mira ran. Mira hid. Voss followed.',
      selection: 'Voss followed.',
      pinnedIds: [],
    })
    expect(ctx.included.map((e) => e.id)).toEqual(['b', 'a'])
  })

  it('always includes pinned entries', () => {
    const ctx = buildContext({ codex, chapterText: '', selection: '', pinnedIds: ['c'] })
    expect(ctx.included.map((e) => e.id)).toEqual(['c'])
  })

  it('drops the least relevant entries when over budget', () => {
    const big = [entry('a', 'Mira', [], 'y'.repeat(400)), entry('b', 'Voss', [], 'z'.repeat(400))]
    const ctx = buildContext({ codex: big, chapterText: 'Mira Mira Voss', selection: '', tokenBudget: 150 })
    expect(ctx.included.map((e) => e.id)).toEqual(['a'])
    expect(ctx.dropped.map((e) => e.id)).toEqual(['b'])
  })
})
