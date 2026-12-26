import { describe, expect, it } from 'vitest'
import { acrossWindow, lightFor, realSky, screenAltitude } from './astronomy'
import { resolveSkyPlace, searchPlaces } from './location'

const DEG = Math.PI / 180
const chicago = { lat: 41.85, lon: -87.65, label: 'Chicago' }
const sydney = { lat: -33.87, lon: 151.22, label: 'Sydney' }

describe('acrossWindow', () => {
  it('puts east on the left facing south, and on the right facing north', () => {
    // suncalc azimuth: from south, west positive.
    expect(acrossWindow(-90 * DEG, 40)).toBeCloseTo(0.5 - 1 / 3) // east, north of the equator
    expect(acrossWindow(0, 40)).toBeCloseTo(0.5) // due south
    expect(acrossWindow(90 * DEG, 40)).toBeCloseTo(0.5 + 1 / 3) // west
    expect(acrossWindow(-90 * DEG, -30)).toBeCloseTo(0.5 + 1 / 3) // east, south of the equator
    expect(acrossWindow(180 * DEG, -30)).toBeCloseTo(0.5) // due north
  })
})

describe('light', () => {
  it('is night, twilight and day by the sun', () => {
    expect(lightFor(-30 * DEG, 0, 40)).toMatchObject({ twilight: 0, day: 0 })
    expect(lightFor(-4 * DEG, 0, 40).twilight).toBe(1)
    expect(lightFor(-4 * DEG, 0, 40).day).toBe(0)
    expect(lightFor(40 * DEG, 0, 40)).toMatchObject({ twilight: 0, day: 1 })
    expect(screenAltitude(60 * DEG)).toBeCloseTo(1)
    expect(screenAltitude(0)).toBeCloseTo(0)
  })

  it('follows the real sun: dark at 2 a.m., day at noon, dusk glow toward the west', () => {
    // Chicago, 2024-06-21 (CDT = UTC-5).
    expect(realSky(new Date('2024-06-21T07:00:00Z'), chicago).light.day).toBe(0)
    expect(realSky(new Date('2024-06-21T17:00:00Z'), chicago).light.day).toBe(1)
    // Sunset there is about 20:29; at 20:45 it's twilight, with the sun off to the right (north-west).
    const dusk = realSky(new Date('2024-06-22T01:45:00Z'), chicago).light
    expect(dusk.twilight).toBeGreaterThan(0.5)
    expect(dusk.sunX).toBeGreaterThan(0.7)
  })

  it('puts the sun on its own arc: rising left, highest midway, setting right, below at night', () => {
    // Chicago, 2024-06-21 (CDT = UTC-5): 08:00, 13:00 (near solar noon), 19:00, 02:00.
    const at = (utc: string) => realSky(new Date(utc), chicago).sun
    const morning = at('2024-06-21T13:00:00Z')
    const noon = at('2024-06-21T18:00:00Z')
    const evening = at('2024-06-22T00:00:00Z')
    expect(morning.progress).toBeLessThan(0.4)
    expect(noon.progress).toBeGreaterThan(0.4)
    expect(noon.progress).toBeLessThan(0.6)
    expect(evening.progress).toBeGreaterThan(0.6)
    expect(noon.altitude).toBe(1)
    expect(morning.altitude).toBeGreaterThan(0)
    expect(morning.altitude).toBeLessThan(noon.altitude)
    expect(at('2024-06-21T07:00:00Z').altitude).toBeLessThan(0)
  })
})

describe('realSky moon', () => {
  it('matches a real full moon high at midnight', () => {
    // Full moon 2024-04-23 23:49 UTC; in Chicago it's high in the south around local midnight.
    const sky = realSky(new Date('2024-04-24T05:00:00Z'), chicago)
    expect(sky.phase).toBeGreaterThan(0.48)
    expect(sky.phase).toBeLessThan(0.53)
    expect(sky.arc.altitude).toBeGreaterThan(0.3)
    expect(Math.abs(sky.arc.progress - 0.5)).toBeLessThan(0.15)
  })

  it('lights a first-quarter moon on its right in the north and its left in the south', () => {
    // 2024-04-15/16, first quarter, early evening in each city.
    const north = realSky(new Date('2024-04-16T01:00:00Z'), chicago) // 20:00 CDT
    expect(north.arc.altitude).toBeGreaterThan(0)
    expect(-Math.sin(north.limb)).toBeGreaterThan(0.9) // screen x of the bright limb: right
    const south = realSky(new Date('2024-04-16T09:00:00Z'), sydney) // 19:00 AEST
    expect(south.arc.altitude).toBeGreaterThan(0)
    expect(-Math.sin(south.limb)).toBeLessThan(-0.9) // left
  })

  it('leans the face with the light: north stands square to the lit side', () => {
    // The sun lights the moon along its path, and the moon's axis stands
    // across that path. A sign slip in either angle breaks this somewhere in a
    // month. (Near new and full the light comes from behind or in front, so
    // the bright limb can face any way.)
    for (let day = 0; day < 60; day++) {
      const sky = realSky(new Date(Date.UTC(2024, 3, 1 + day, 3)), day % 2 ? chicago : sydney)
      const lit = (1 - Math.cos(2 * Math.PI * sky.phase)) / 2
      if (lit < 0.2 || lit > 0.8) continue
      // Lit on the moon's east (right, north up) while waxing, its west while waning.
      const east = Math.sin(sky.north - sky.limb)
      expect(sky.phase < 0.5 ? east : -east).toBeGreaterThan(0.95)
    }
  })

  it('stands the moon upright in the north and on its head in the south', () => {
    expect(Math.cos(realSky(new Date('2024-04-24T05:00:00Z'), chicago).north)).toBeGreaterThan(0.8)
    expect(Math.cos(realSky(new Date('2024-04-23T14:00:00Z'), sydney).north)).toBeLessThan(-0.8)
  })

  it('tips an evening crescent toward the set sun below it', () => {
    // Two days after the 2024-04-08 new moon, 20:30 in Chicago: low in the west, sun beneath.
    const sky = realSky(new Date('2024-04-11T01:30:00Z'), chicago)
    expect(sky.arc.progress).toBeGreaterThan(0.75) // west: the right of a south-facing window
    expect(-Math.cos(sky.limb)).toBeGreaterThan(0.8) // screen y (down is +) of the bright limb: pointing down
  })
})

describe('location', () => {
  it('uses the time zone, an old zone name, a picked city or coordinates', () => {
    expect(resolveSkyPlace({ kind: 'timezone' }, 'America/Chicago')).toMatchObject({ lat: 41.85, lon: -87.65 })
    expect(resolveSkyPlace({ kind: 'timezone' }, 'Australia/NSW')).toMatchObject({ lat: -33.87 })
    expect(resolveSkyPlace({ kind: 'place', zone: 'Europe/Paris' }, 'America/Chicago').label).toMatch(/^Paris, /)
    expect(resolveSkyPlace({ kind: 'coords', lat: -12.5, lon: 130.8 }).label).toBe('12.50°S, 130.80°E')
  })

  it('falls back to the offset when the zone has no city', () => {
    const p = resolveSkyPlace({ kind: 'timezone' }, 'Etc/UTC')
    expect(p.lat).toBe(35)
    expect(p.label).toMatch(/^Approximate/)
  })

  it('finds cities by name first', () => {
    expect(searchPlaces('chic')[0][0]).toBe('America/Chicago')
    expect(searchPlaces('new york')[0][0]).toBe('America/New_York')
    expect(searchPlaces('').length).toBeGreaterThan(0)
  })
})
