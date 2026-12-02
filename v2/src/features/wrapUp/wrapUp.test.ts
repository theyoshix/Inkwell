import { describe, expect, it } from 'vitest'
import { chapterChanges, describeChanges, parseWrapUp, worthWrapping, wrapUpMessages, wrapUpNote, WRAP_UP_MIN_WORDS } from './wrapUp'

const words = (n: number, w = 'word') => Array.from({ length: n }, () => w).join(' ')

describe('chapterChanges', () => {
  it('finds nothing when the text is the same, even reordered blank lines aside', () => {
    expect(chapterChanges('One.\nTwo.\n', 'One.\n\nTwo.\n')).toEqual({ changes: [], words: 0 })
  })

  it('pairs an edited paragraph as changed and counts only the words that differ', () => {
    const c = chapterChanges('Same.\nThe cat sat on the mat.\n', 'Same.\nThe dog sat on the mat.\n')
    expect(c.changes).toEqual([{ kind: 'changed', before: 'The cat sat on the mat.', after: 'The dog sat on the mat.' }])
    expect(c.words).toBe(2)
  })

  it('reports new and cut paragraphs', () => {
    expect(chapterChanges('Keep.\nGone now.\n', 'Keep.\n').changes).toEqual([{ kind: 'removed', text: 'Gone now.' }])
    const added = chapterChanges('Keep.\n', 'Keep.\nA whole new line here.\n')
    expect(added.changes).toEqual([{ kind: 'added', text: 'A whole new line here.' }])
    expect(added.words).toBe(5)
  })

  it('counts repeated paragraphs properly', () => {
    expect(chapterChanges('Ha.\n', 'Ha.\nHa.\n').changes).toEqual([{ kind: 'added', text: 'Ha.' }])
  })

  it('is worth wrapping only past the threshold', () => {
    expect(worthWrapping(chapterChanges('', words(WRAP_UP_MIN_WORDS - 1)))).toBe(false)
    expect(worthWrapping(chapterChanges('', words(WRAP_UP_MIN_WORDS)))).toBe(true)
  })
})

describe('describeChanges', () => {
  it('labels each kind', () => {
    const text = describeChanges([
      { kind: 'added', text: 'A' },
      { kind: 'removed', text: 'B' },
      { kind: 'changed', before: 'C', after: 'D' },
    ])
    expect(text).toBe('New:\nA\n\nCut:\nB\n\nWas:\nC\nNow:\nD')
  })

  it('stays within the limit and says how much was left out', () => {
    const text = describeChanges(
      [
        { kind: 'added', text: 'x'.repeat(30) },
        { kind: 'added', text: 'y'.repeat(30) },
        { kind: 'added', text: 'z'.repeat(30) },
      ],
      50,
    )
    expect(text).toContain('x'.repeat(30))
    expect(text).not.toContain('y')
    expect(text).toContain('2 more changes')
  })

  it('sends part of a first change that is too long on its own', () => {
    expect(describeChanges([{ kind: 'added', text: 'x'.repeat(100) }], 20).startsWith('New:\nxxxx')).toBe(true)
  })
})

describe('wrapUpMessages', () => {
  it('opens with the persona and sends only the changes', () => {
    const [system, user] = wrapUpMessages('You are Lunaris.', 'The Ferry', [{ kind: 'added', text: 'She crossed at dawn.' }])
    expect(system.content.startsWith('You are Lunaris.')).toBe(true)
    expect(system.content).toContain('two short lines')
    expect(user.content).toContain('Chapter: The Ferry')
    expect(user.content).toContain('She crossed at dawn.')
  })
})

describe('parseWrapUp', () => {
  it('keeps two lines, without markers, quotes or headings', () => {
    expect(parseWrapUp('## Summary\n- You rewrote the ferry scene.\n2. "Mara still owes the boatman."\nExtra line.')).toEqual([
      'You rewrote the ferry scene.',
      'Mara still owes the boatman.',
    ])
  })

  it('cuts very long lines', () => {
    const [line] = parseWrapUp('a'.repeat(500))
    expect(line.length).toBeLessThanOrEqual(240)
    expect(line.endsWith('…')).toBe(true)
  })

  it('returns nothing for an empty reply', () => {
    expect(parseWrapUp('  \n ')).toEqual([])
  })
})

it('wrapUpNote heads the note with the chapter and day', () => {
  expect(wrapUpNote('The Ferry', '2026-12-02', ['One.', 'Two.'])).toBe('The Ferry, 2026-12-02\nOne.\nTwo.')
})
