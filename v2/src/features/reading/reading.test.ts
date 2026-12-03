import { describe, expect, it } from 'vitest'
import { countComments, readingTime } from './reading'

const comment = (id: string, resolved = false) => ({ type: 'comment', attrs: { id, text: 'note', author: 'writer', created: '', resolved } })

describe('reading mode', () => {
  it('says how long the words take to read', () => {
    expect(readingTime(100)).toBe('under a minute')
    expect(readingTime(3000)).toBe('about 12 min')
    expect(readingTime(15000)).toBe('about 1 h')
    expect(readingTime(47_000)).toBe('about 3 h 8 min')
  })

  it('counts each comment once, open and resolved apart', () => {
    const doc = {
      type: 'doc',
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'one ', marks: [comment('a')] }, { type: 'text', text: 'two', marks: [comment('a'), { type: 'bold' }] }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'three', marks: [comment('b', true)] }, { type: 'text', text: 'four', marks: [comment('c')] }] },
      ],
    }
    expect(countComments(doc)).toEqual({ open: 2, resolved: 1 })
    expect(countComments(undefined)).toEqual({ open: 0, resolved: 0 })
  })
})
