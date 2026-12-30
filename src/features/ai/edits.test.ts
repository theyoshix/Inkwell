import { describe, expect, it } from 'vitest'
import { MAX_PASSAGE_CHARS, parseEdits, passageInstructions, splitEdits, wordDiff } from './edits'

describe('passageInstructions', () => {
  it('attaches the passage and the format', () => {
    const text = passageInstructions('Mira ran.')
    expect(text).toContain('"""Mira ran."""')
    expect(text).toContain('```edits')
  })

  it('cuts a very long selection and says so', () => {
    const text = passageInstructions('a'.repeat(MAX_PASSAGE_CHARS + 50))
    expect(text).toContain('the rest was cut')
    expect(text).not.toContain('a'.repeat(MAX_PASSAGE_CHARS + 1))
  })
})

describe('splitEdits', () => {
  const reply = 'Two small fixes.\n```edits\n[{"quote": "teh lantern", "replacement": "the lantern", "note": "typo"}]\n```\nWant more?'

  it('takes the block out of what the chat shows', () => {
    const { text, edits, pending } = splitEdits(reply)
    expect(text).toBe('Two small fixes.\n\nWant more?')
    expect(edits).toEqual([{ quote: 'teh lantern', replacement: 'the lantern', note: 'typo' }])
    expect(pending).toBe(false)
  })

  it('hides a block that is still streaming in', () => {
    const { text, edits, pending } = splitEdits('Two small fixes.\n```edits\n[{"quote": "te')
    expect(text).toBe('Two small fixes.')
    expect(edits).toEqual([])
    expect(pending).toBe(true)
  })

  it('accepts edits in a json block, but leaves other code alone', () => {
    expect(splitEdits('Here:\n```json\n[{"quote": "a", "replacement": "b"}]\n```').edits).toHaveLength(1)
    expect(splitEdits('```json\n[1, 2]\n```').text).toBe('```json\n[1, 2]\n```')
  })

  it('is plain text with no block', () => {
    expect(splitEdits('Just an answer.')).toEqual({ text: 'Just an answer.', edits: [], pending: false })
  })
})

describe('parseEdits', () => {
  it('drops malformed and no-op items, keeps deletions', () => {
    const edits = parseEdits('[{"quote": "x", "replacement": "x"}, {"quote": "", "replacement": "y"}, 5, {"quote": "very ", "replacement": ""}]')
    expect(edits).toEqual([{ quote: 'very ', replacement: '', note: '' }])
  })

  it('returns nothing for unreadable JSON', () => {
    expect(parseEdits('[{"quote": ')).toEqual([])
  })
})

describe('wordDiff', () => {
  it('runs a change through a word or two left between changes', () => {
    expect(wordDiff('He read the road well, as he always did', 'He studied the ash well, as he always did').map((p) => [p.kind, p.text])).toEqual([
      ['same', 'He '],
      ['del', 'read the road '],
      ['add', 'studied the ash '],
      ['same', 'well, as he always did'],
    ])
  })

  const join = (parts: { kind: string; text: string }[], skip: string) => parts.filter((p) => p.kind !== skip).map((p) => p.text).join('')

  it('marks removed and added words, removals first', () => {
    const parts = wordDiff('The quick brown fox', 'The fast brown fox')
    expect(parts).toEqual([
      { kind: 'same', text: 'The ' },
      { kind: 'del', text: 'quick ' },
      { kind: 'add', text: 'fast ' },
      { kind: 'same', text: 'brown fox' },
    ])
  })

  it('gives back both texts', () => {
    const before = 'She walked very slowly to the old door, and then she stopped.'
    const after = 'She crept to the door and stopped.'
    const parts = wordDiff(before, after)
    expect(join(parts, 'add')).toBe(before)
    expect(join(parts, 'del')).toBe(after)
  })
})
