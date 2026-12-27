import { describe, expect, it } from 'vitest'
import type { CanvasNote, CodexEntry, Relationship } from '@/domain/types'
import { buildContext, countMentions, formatEntry, formatNote, linkedNotes, NOTE_CONTEXT_MAX, noteLabel } from './buildContext'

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

describe('linked notes', () => {
  const note = (id: string, text: string): CanvasNote => ({ id, text })
  const link = (from: string, to: string): Relationship => ({ id: `${from}-${to}`, from, to, label: '' })
  const notes = { n1: note('n1', 'Plan: the ferry burns'), n2: note('n2', 'Mira lies here'), n3: note('n3', '  '), n4: note('n4', 'Elsewhere') }

  it("finds a chapter's notes, either way round, once each, skipping empty ones", () => {
    const relationships = [link('n2', 'ch1'), link('ch1', 'n1'), link('ch1', 'n3'), link('ch2', 'n4'), link('n2', 'ch1'), link('ch1', 'a')]
    expect(linkedNotes({ notes, relationships }, 'ch1').map((n) => n.id)).toEqual(['n2', 'n1'])
    expect(linkedNotes({ notes: undefined, relationships }, 'ch1')).toEqual([])
  })

  it('joins lines and cuts long notes', () => {
    expect(formatNote(note('x', 'One\n  two'))).toBe('- One / two')
    expect(formatNote(note('x', 'y'.repeat(900))).length).toBe(NOTE_CONTEXT_MAX + 2)
    expect(noteLabel(note('x', 'A rather long first line about the ferry\nsecond'))).toBe('“A rather long first line abou…”')
  })

  it('places notes after the selection and before passing mentions, in their own section', () => {
    const codex = [entry('a', 'Mira'), entry('b', 'Voss')]
    const ctx = buildContext({ codex, chapterText: 'Mira. Voss.', selection: 'Voss', notes: [notes.n1, notes.n2] })
    expect(ctx.includedNotes.map((n) => n.id)).toEqual(['n1', 'n2'])
    expect(ctx.text).toContain("The writer's own notes linked to this chapter")
    expect(ctx.text).toContain('- Plan: the ferry burns')
    // A tight budget keeps the selection's entry and the first note, before Mira.
    const room = buildContext({ codex: [codex[1]], chapterText: '', selection: 'Voss', notes: [notes.n1] }).tokens
    const tight = buildContext({ codex, chapterText: 'Mira.', selection: 'Voss', notes: [notes.n1], tokenBudget: room })
    expect(tight.included.map((e) => e.id)).toEqual(['b'])
    expect(tight.includedNotes.map((n) => n.id)).toEqual(['n1'])
    expect(tight.dropped.map((e) => e.id)).toEqual(['a'])
  })

  it('sends no notes section without notes', () => {
    expect(buildContext({ codex: [], chapterText: '', selection: '' }).text).not.toContain('notes linked')
  })
})

describe('notes on linked pairs', () => {
  const codex = [entry('a', 'Mira'), entry('b', 'Voss'), entry('c', 'Tam')]
  const links = [{ id: 'r1', from: 'a', to: 'b', label: '', note: 'She never\ntold him.' }, { id: 'r2', from: 'a', to: 'c', label: '', note: 'Old debt.' }]

  it('go along when both of them do', () => {
    const { text } = buildContext({ codex, links, chapterText: 'Mira saw Voss.', selection: '' })
    expect(text).toContain('- Mira and Voss: She never / told him.')
    expect(text).not.toContain('Old debt.')
  })

  it('stay behind when there is no room left', () => {
    const { tokens } = buildContext({ codex, chapterText: 'Mira saw Voss.', selection: '' })
    expect(buildContext({ codex, links, chapterText: 'Mira saw Voss.', selection: '', tokenBudget: tokens }).text).not.toContain('told him')
  })
})

describe('formatEntry', () => {
  it('labels an entry by its kind’s name, the book’s own kinds too', () => {
    const fireball: CodexEntry = { id: 'f', kind: 'kind_spell', name: 'Fireball', aliases: [], summary: 'Hot.', fields: {} }
    const kinds = [{ id: 'kind_spell' as const, label: 'Spell', color: 'rose' as const, shape: 'circle' as const, fields: [] }]
    expect(formatEntry(fireball, kinds)).toBe('- [spell] Fireball: Hot.')
    expect(formatEntry({ ...fireball, kind: 'character' })).toBe('- [character] Fireball: Hot.')
  })
})
