import { describe, expect, it } from 'vitest'
import { isTypingKey } from '@/features/editor/typing'
import { HUSH_AFTER, mouseMoved, NOT_HUSHED, typed } from './hush'

/** Typing a key every 200 ms. */
const type = (from: number, ms: number, h = NOT_HUSHED) => {
  for (let t = from; t <= from + ms; t += 200) h = typed(h, t)
  return h
}

describe('stepping back while typing', () => {
  it('begins after a moment of typing, not with one word', () => {
    expect(type(1000, 1000).on).toBe(false)
    expect(type(1000, HUSH_AFTER + 200).on).toBe(true)
    // Two short bursts with a gap between aren't one long one.
    expect(type(9000, 1000, type(1000, 1000)).on).toBe(false)
  })

  it('lasts through a pause, and ends when the mouse really moves', () => {
    const on = type(1000, 3000)
    expect(typed(on, 11_000).on).toBe(true)
    expect(mouseMoved(on, 3).on).toBe(true)
    expect(mouseMoved(mouseMoved(on, 7), 7).on).toBe(false)
  })

  it('counts keys that change the text, not shortcuts or arrows', () => {
    const key = (k: string, more = {}) => isTypingKey({ key: k, ctrlKey: false, metaKey: false, altKey: false, ...more })
    expect([key('a'), key(' '), key('Enter'), key('Backspace')]).toEqual([true, true, true, true])
    expect([key('s', { ctrlKey: true }), key('ArrowLeft'), key('Shift')]).toEqual([false, false, false])
  })
})
