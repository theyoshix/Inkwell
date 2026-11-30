import { describe, expect, it } from 'vitest'
import { tidy, TIDY_GAP } from './tidy'

const card = (id: string, x: number, y: number, w = 100, h = 40) => ({ id, x, y, w, h })

describe('tidy', () => {
  it('leaves a single card alone', () => {
    expect(tidy([card('a', 5, 5)], 'row')).toEqual({})
  })

  it('lines cards up in a row in their left-to-right order', () => {
    const out = tidy([card('b', 300, 80), card('a', 10, 20), card('c', 600, 0)], 'row')
    expect(out).toEqual({ a: { x: 10, y: 0 }, b: { x: 10 + 100 + TIDY_GAP, y: 0 }, c: { x: 10 + 2 * (100 + TIDY_GAP), y: 0 } })
  })

  it('stacks cards in a column in their top-to-bottom order', () => {
    const out = tidy([card('b', 50, 200, 100, 60), card('a', 0, 10)], 'column')
    expect(out).toEqual({ a: { x: 0, y: 10 }, b: { x: 0, y: 10 + 40 + TIDY_GAP } })
  })

  it('lays cards out in a grid in reading order', () => {
    const cards = [card('d', 300, 200), card('a', 0, 0), card('c', 0, 210), card('b', 310, 5)]
    const out = tidy(cards, 'grid')
    const cell = { w: 100 + TIDY_GAP, h: 40 + TIDY_GAP }
    expect(out).toEqual({ a: { x: 0, y: 0 }, b: { x: cell.w, y: 0 }, c: { x: 0, y: cell.h }, d: { x: cell.w, y: cell.h } })
  })

  it('aligns edges and centres without moving the other way', () => {
    const cards = [card('a', 10, 0, 100), card('b', 40, 100, 200)]
    expect(tidy(cards, 'align-left')).toEqual({ a: { x: 10, y: 0 }, b: { x: 10, y: 100 } })
    expect(tidy(cards, 'align-top')).toEqual({ a: { x: 10, y: 0 }, b: { x: 40, y: 0 } })
    // Selection spans 10..240, so the centre line is at 125.
    expect(tidy(cards, 'align-center-x')).toEqual({ a: { x: 75, y: 0 }, b: { x: 25, y: 100 } })
  })

  it('spreads cards evenly between the outermost two', () => {
    const out = tidy([card('a', 0, 0), card('b', 150, 30), card('c', 500, 0)], 'spread-x')
    // Span 0..600, cards use 300, two gaps of 150.
    expect(out).toEqual({ a: { x: 0, y: 0 }, b: { x: 250, y: 30 }, c: { x: 500, y: 0 } })
  })
})
