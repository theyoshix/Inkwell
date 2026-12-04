import { describe, expect, it } from 'vitest'
import { NOTES_PER_BATCH, parseNotes, readThroughMessages } from './readThrough'

const ctx = { persona: 'You are Lunaris.', title: 'Ashfall', synopsis: 'Voss picks up her trail.', cast: [{ name: 'Captain Voss', summary: 'A hunter.' }], part: 1, parts: 2 }

describe('readThroughMessages', () => {
  it('speaks as the companion and numbers the paragraphs', () => {
    const [system, user] = readThroughMessages({ ...ctx, focus: 'pacing' }, ['First.', 'Second.'])
    expect(system.content.startsWith('You are Lunaris.')).toBe(true)
    expect(system.content).toContain(`At most ${NOTES_PER_BATCH} notes`)
    expect(user.content).toContain('“Ashfall”: Voss picks up her trail.')
    expect(user.content).toContain('part 1 of 2')
    expect(user.content).toContain('Captain Voss (A hunter.)')
    expect(user.content).toContain('look for: pacing')
    expect(user.content).toContain('[1] First.\n\n[2] Second.')
  })
})

describe('parseNotes', () => {
  it('reads notes, in a fence or wrapped in an object', () => {
    expect(parseNotes('```json\n[{"p": 2, "quote": "the ash", "note": "Lovely image."}]\n```', 2)).toEqual([{ p: 2, quote: 'the ash', note: 'Lovely image.' }])
    expect(parseNotes('{"notes": [{"p": 1, "quote": "x y z", "comment": "Hm?"}]}', 1)).toEqual([{ p: 1, quote: 'x y z', note: 'Hm?' }])
  })

  it('drops bad items and keeps to the limit', () => {
    const many = Array.from({ length: 6 }, (_, i) => ({ p: 1, quote: `q${i}`, note: 'n' }))
    expect(parseNotes(JSON.stringify([{ p: 9, quote: 'a', note: 'b' }, { p: 1, quote: '', note: 'b' }, { p: 1, quote: 'a' }]), 2)).toEqual([])
    expect(parseNotes(JSON.stringify(many), 1)).toHaveLength(NOTES_PER_BATCH)
  })

  it('cuts a long note at a sentence', () => {
    const note = `${'A sentence here. '.repeat(50)}`
    const [n] = parseNotes(JSON.stringify([{ p: 1, quote: 'a', note }]), 1)
    expect(n.note.length).toBeLessThanOrEqual(600)
    expect(n.note.endsWith('.')).toBe(true)
  })

  it('throws when there is no list at all', () => {
    expect(() => parseNotes('I loved it!', 1)).toThrow()
  })
})
