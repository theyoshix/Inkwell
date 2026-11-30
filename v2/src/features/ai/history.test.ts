import { describe, expect, it } from 'vitest'
import { alternate } from './history'

describe('alternate', () => {
  it('opens with the writer when the companion spoke first (an aside)', () => {
    expect(alternate([{ role: 'assistant', content: 'Voss is missing.' }, { role: 'user', content: 'Where?' }])).toEqual([
      { role: 'user', content: '*keeps writing*' },
      { role: 'assistant', content: 'Voss is missing.' },
      { role: 'user', content: 'Where?' },
    ])
  })

  it('joins turns in a row from the same side', () => {
    expect(alternate([
      { role: 'user', content: 'Hi' },
      { role: 'assistant', content: 'Hello!' },
      { role: 'assistant', content: 'Target reached.' },
      { role: 'user', content: 'Thanks' },
    ])).toEqual([
      { role: 'user', content: 'Hi' },
      { role: 'assistant', content: 'Hello!\n\nTarget reached.' },
      { role: 'user', content: 'Thanks' },
    ])
  })

  it('leaves an ordinary conversation alone', () => {
    const chat = [{ role: 'user' as const, content: 'a' }, { role: 'assistant' as const, content: 'b' }]
    expect(alternate(chat)).toEqual(chat)
  })
})
