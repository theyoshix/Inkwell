import { describe, expect, it } from 'vitest'
import { companionPrompt, copyCompanion, CRAFT_RULES, LUNARIS, MINIMAL, moodOfReply, PERSONALITY_MAX, readCompanions } from './companion'

describe('companionPrompt', () => {
  it('puts the personality first and the fixed craft rules last', () => {
    const p = companionPrompt({ ...LUNARIS, sampleLines: '"Ooh, a twist!"' })
    expect(p.startsWith('You are Lunaris')).toBe(true)
    expect(p).toContain('Examples of how you talk:\n"Ooh, a twist!"')
    expect(p.trimEnd().endsWith(`- ${CRAFT_RULES[CRAFT_RULES.length - 1]}`)).toBe(true)
  })

  it('caps a long personality so the story keeps its room', () => {
    const p = companionPrompt({ ...MINIMAL, personality: 'x'.repeat(5000) })
    expect(p.split('\n')[0].length).toBe(PERSONALITY_MAX)
  })
})

describe('companions', () => {
  it('copies a stock companion into an editable one', () => {
    const c = copyCompanion(LUNARIS, 'custom-1')
    expect(c).toMatchObject({ id: 'custom-1', name: 'Lunaris (yours)', look: 'lunaris' })
    expect(c.stock).toBeUndefined()
    // A copy of Minimal gets a portrait (its initial).
    expect(copyCompanion(MINIMAL, 'custom-2').look).toBe('initial')
  })

  it('reads saved companions safely', () => {
    const read = readCompanions([
      { id: 'custom-1', name: 'Wren', personality: 'Dry and wry.', color: '#c08040', look: 'initial' },
      { id: 'custom-2', name: 'Bad color', color: 'url(javascript:alert(1))' },
      { id: 'lunaris', name: 'Impostor' }, // stock ids can't be overridden
      { name: 'No id' },
      'junk',
    ])
    expect(read.map((c) => c.id)).toEqual(['custom-1', 'custom-2'])
    expect(read[0]).toMatchObject({ name: 'Wren', color: '#c08040', look: 'initial' })
    expect(read[1].color).toBe('var(--accent)')
    expect(readCompanions('junk')).toEqual([])
  })
})

describe('moodOfReply', () => {
  it('reads mannerisms first, then the kind of reply', () => {
    expect(moodOfReply('*tilts ears curiously* Who sent the letter?')).toBe('curious')
    expect(moodOfReply('*grins* That twist works.')).toBe('happy')
    expect(moodOfReply('*frowns* This contradicts chapter 2.')).toBe('concerned')
    expect(moodOfReply('Where does Voss go next?')).toBe('curious')
    expect(moodOfReply('The pacing holds up.')).toBe('happy')
    expect(moodOfReply('She ran.', { prose: true })).toBe('focused')
    expect(moodOfReply('', { error: true })).toBe('concerned')
  })
})

describe('renaming a copy', () => {
  it('notices the old name in their text and swaps it as a whole word', async () => {
    const { staleStockName, renameInText } = await import('./companion')
    const wren = { ...copyCompanion(LUNARIS, 'custom-1'), name: 'Wren' }
    expect(staleStockName(wren)).toBe('Lunaris')
    const fixed = { ...wren, ...renameInText(wren, 'Lunaris', 'Wren') }
    expect(fixed.greeting).toContain("I'm Wren.")
    expect(fixed.personality.startsWith('You are Wren, Inkwell’s writing companion')).toBe(true)
    expect(staleStockName(fixed)).toBeNull()
    // Still named after her: nothing to offer.
    expect(staleStockName(copyCompanion(LUNARIS, 'custom-2'))).toBeNull()
  })
})
