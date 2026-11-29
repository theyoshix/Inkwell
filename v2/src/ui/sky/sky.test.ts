import { describe, expect, it } from 'vitest'
import { moonLitPath } from './moonPath'
import { illumination, lunarPhase, moonVisibility, phaseName } from './sky'

/** Distance between two phases on the cycle (0.98 and 0.02 are close). */
const cyc = (a: number, b: number) => Math.min(Math.abs(a - b), 1 - Math.abs(a - b))

describe('lunarPhase', () => {
  it('matches real moons', () => {
    // New moon: the total solar eclipse of 2024-04-08, 18:21 UTC.
    expect(cyc(lunarPhase(new Date(Date.UTC(2024, 3, 8, 18, 21))), 0)).toBeLessThan(0.01)
    // Full moon: 2024-04-23, 23:49 UTC.
    expect(cyc(lunarPhase(new Date(Date.UTC(2024, 3, 23, 23, 49))), 0.5)).toBeLessThan(0.01)
    // Before the reference epoch still lands in 0..1.
    const p = lunarPhase(new Date(Date.UTC(1990, 0, 1)))
    expect(p).toBeGreaterThanOrEqual(0)
    expect(p).toBeLessThan(1)
  })
})

describe('phases', () => {
  it('names and lights phases', () => {
    expect(phaseName(0)).toBe('New moon')
    expect(phaseName(0.25)).toBe('First quarter')
    expect(phaseName(0.5)).toBe('Full moon')
    expect(phaseName(0.9)).toBe('Waning crescent')
    expect(illumination(0)).toBeCloseTo(0)
    expect(illumination(0.5)).toBeCloseTo(1)
    expect(illumination(0.25)).toBeCloseTo(0.5)
  })
})

describe('moonLitPath', () => {
  it('draws nothing at new moon and a full disc at full moon', () => {
    expect(moonLitPath(0, 8, 8, 7)).toBe('')
    // Full: left half (top → bottom, counter-clockwise) closed by the right half (bottom → top, counter-clockwise).
    expect(moonLitPath(0.5, 8, 8, 7)).toBe('M 8 1 A 7 7 0 0 0 8 15 A 7 7 0 0 0 8 1 Z')
  })

  it('lights the right side when waxing and the left when waning', () => {
    // First quarter: right half, straight terminator (rx ≈ 0).
    expect(moonLitPath(0.25, 8, 8, 7)).toMatch(/^M 8 1 A 7 7 0 0 1 8 15 A [\d.e-]+ 7 0 0 [01] 8 1 Z$/)
    // Last quarter: left half (outer sweep 0).
    expect(moonLitPath(0.75, 8, 8, 7)).toMatch(/^M 8 1 A 7 7 0 0 0 8 15 /)
  })

  it('bulges the terminator toward the light for a crescent, away for a gibbous', () => {
    // Waxing crescent: inner arc sweeps 0 (through the right side).
    expect(moonLitPath(0.1, 8, 8, 7)).toContain('0 0 0 8 1 Z')
    // Waxing gibbous: inner arc sweeps 1 (through the left side).
    expect(moonLitPath(0.4, 8, 8, 7)).toContain('0 0 1 8 1 Z')
  })
})

describe('moonVisibility', () => {
  it('fades in at the horizon', () => {
    expect(moonVisibility(-0.5)).toBe(0)
    expect(moonVisibility(0)).toBeGreaterThan(0)
    expect(moonVisibility(0)).toBeLessThan(0.3)
    expect(moonVisibility(0.5)).toBe(1)
  })
})

