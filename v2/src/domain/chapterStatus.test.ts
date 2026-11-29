import { describe, expect, it } from 'vitest'
import { moodFromOption, moodLabel, MOOD_OPTIONS, NO_MOOD, parseWordTarget } from './chapterStatus'

describe('moods', () => {
  it('maps the "No mood" option to no field and back', () => {
    expect(MOOD_OPTIONS[0]).toEqual({ value: NO_MOOD, label: 'No mood' })
    expect(moodFromOption(NO_MOOD)).toBeUndefined()
    expect(moodFromOption('dread')).toBe('dread')
    expect(moodLabel('wonder')).toBe('Wonder')
  })
})

describe('parseWordTarget', () => {
  it('reads the ways writers type numbers', () => {
    expect(parseWordTarget('3000')).toBe(3000)
    expect(parseWordTarget('3,000')).toBe(3000)
    expect(parseWordTarget(' 1 500 ')).toBe(1500)
    expect(parseWordTarget('2.5k')).toBe(2500)
    expect(parseWordTarget('4K')).toBe(4000)
  })

  it('treats empty, zero and nonsense as no target', () => {
    expect(parseWordTarget('')).toBeUndefined()
    expect(parseWordTarget('0')).toBeUndefined()
    expect(parseWordTarget('-5')).toBeUndefined()
    expect(parseWordTarget('lots')).toBeUndefined()
  })
})
