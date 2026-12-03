// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { fitWithin } from '@/lib/images/images'
import { mapRegionSize } from './regionMaps'
import { REGION_MIN } from './regions'

describe('mapRegionSize', () => {
  it('keeps the width and takes the map’s proportions', () => {
    expect(mapRegionSize({ w: 600, h: 300 }, 2000, 1000)).toEqual({ w: 600, h: 300 })
    expect(mapRegionSize({ w: 400, h: 120 }, 1000, 1500)).toEqual({ w: 400, h: 600 })
  })
  it('grows rather than going below the smallest region', () => {
    const wide = mapRegionSize({ w: 300, h: 300 }, 3000, 300)
    expect(wide.h).toBe(REGION_MIN.h)
    expect(wide.w).toBe(1200)
    expect(mapRegionSize({ w: 100, h: 100 }, 100, 100)).toEqual({ w: REGION_MIN.w, h: REGION_MIN.w })
  })
})

describe('fitWithin', () => {
  it('shrinks to the longest side, keeping proportions, and never enlarges', () => {
    expect(fitWithin(4800, 2400, 2400)).toEqual({ w: 2400, h: 1200 })
    expect(fitWithin(1000, 3000, 2400)).toEqual({ w: 800, h: 2400 })
    expect(fitWithin(800, 600, 2400)).toEqual({ w: 800, h: 600 })
  })
})
