/**
 * The real sky over a place: where the sun and moon are, the moon's phase and
 * which way its lit side faces, from suncalc (offline formulas, accurate to a
 * fraction of a degree, far finer than the screen needs).
 *
 * The screen is a window facing the equator: south from the northern
 * hemisphere (east on the left), north from the southern (east on the right),
 * so the moon crosses it the way it crosses the writer's own sky.
 */
import SunCalc from 'suncalc'
import type { SkyPlace } from './location'

/** Where the moon (or the sun) is on its arc, in screen terms. */
export interface MoonArc {
  /** Across the window, 0 left .. 1 right (a little beyond while low in the far north or south). */
  progress: number
  /** Height, -1..1: 1 is 60° up or higher, 0 the horizon, below 0 down. */
  altitude: number
}

/** The light in the sky, each 0..1 except `sunX`. */
export interface DayLight {
  /** Dawn or dusk: the sun from 8° above to 16° below the horizon, strongest from 2° to -6°. */
  twilight: number
  /** Daylight: the sun up, easing in over its first 10°. */
  day: number
  /** Where the sun is across the window (0 left .. 1 right; beyond = off to that side), for the glow. */
  sunX: number
}

/** The sky at a place and moment. */
export interface RealSky {
  /** 0 new … 0.5 full. */
  phase: number
  arc: MoonArc
  /** The sun on its own arc, in the same screen terms (Solaris shows it). */
  sun: MoonArc
  light: DayLight
  /**
   * Which way the lit side faces, as the zenith angle of the bright limb
   * (radians, anticlockwise from up): 3π/2 = lit on the right.
   */
  limb: number
  /**
   * Which way the moon's north pole points, as a zenith angle (radians,
   * anticlockwise from up): the face leans as the moon crosses the sky, and
   * hangs upside down in the south.
   */
  north: number
}

const DEG = Math.PI / 180
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/**
 * Across the window for an azimuth (suncalc: radians from south, west
 * positive). The window spans about 270°, so a body rising far to the north-
 * east still comes up just inside the left edge.
 */
export function acrossWindow(azimuth: number, lat: number): number {
  // Turned to the way the window faces (south or north), still increasing
  // westward-then-round: facing south west is on the right; facing north,
  // turning from north toward west goes negative, so west lands on the left.
  const facing = lat >= 0 ? azimuth : azimuth - Math.PI
  const az = Math.atan2(Math.sin(facing), Math.cos(facing)) // wrap to -π..π
  return 0.5 + az / (1.5 * Math.PI)
}

/** The moon's (or sun's) height in screen terms: the horizon at 0, 60° and above at 1. */
export function screenAltitude(altitude: number): number {
  return Math.max(-1, Math.min(1, Math.sin(altitude) / Math.sin(60 * DEG)))
}

/** The sky's light for the sun's altitude (radians) and azimuth. */
export function lightFor(sunAltitude: number, sunAzimuth: number, lat: number): DayLight {
  const alt = sunAltitude / DEG
  const r = (v: number) => Math.round(v * 1000) / 1000
  return {
    twilight: r(smooth(-16, -6, alt) * (1 - smooth(2, 8, alt))),
    day: r(smooth(-1, 10, alt)),
    sunX: r(acrossWindow(sunAzimuth, lat)),
  }
}

/**
 * How far the moon's north leans from the sky's north (radians, anticlockwise):
 * its axis stands within 1.5° of the pole of its path round the sun, so the
 * lean is that path's slope where the moon is now (up to 23.4°).
 */
export function lunarAxis(now: Date): number {
  const days = now.getTime() / 86_400_000 - 10_957.5 // since J2000
  const anomaly = (134.963 + 13.064993 * days) * DEG
  const longitude = (218.316 + 13.176396 * days + 6.289 * Math.sin(anomaly)) * DEG
  return -Math.atan(Math.cos(longitude) * Math.tan(23.44 * DEG))
}

/** The real sky over `place` at `now`. */
export function realSky(now: Date, place: SkyPlace): RealSky {
  const moon = SunCalc.getMoonPosition(now, place.lat, place.lon)
  const illum = SunCalc.getMoonIllumination(now)
  const sun = SunCalc.getPosition(now, place.lat, place.lon)
  // suncalc: subtracting the parallactic angle from the limb angle gives the
  // bright limb's zenith angle, anticlockwise.
  const limb = (((illum.angle - moon.parallacticAngle) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
  return {
    phase: illum.phase,
    arc: { progress: acrossWindow(moon.azimuth, place.lat), altitude: screenAltitude(moon.altitude) },
    sun: { progress: acrossWindow(sun.azimuth, place.lat), altitude: screenAltitude(sun.altitude) },
    light: lightFor(sun.altitude, sun.azimuth, place.lat),
    limb,
    north: lunarAxis(now) - moon.parallacticAngle,
  }
}

/** The usual limb for a phase with no place: lit on the right while waxing, the left while waning. */
export function defaultLimb(phase: number): number {
  return phase < 0.5 ? 1.5 * Math.PI : 0.5 * Math.PI
}

/** Today's rise and set times over a place (missing when it doesn't rise or set that day). */
export interface RiseSet {
  sunrise?: Date
  sunset?: Date
  moonrise?: Date
  moonset?: Date
}

/** Sunrise, sunset, moonrise and moonset for the local day containing `now`. */
export function riseAndSet(now: Date, place: SkyPlace): RiseSet {
  const valid = (d: Date | undefined) => (d && !Number.isNaN(d.getTime()) ? d : undefined)
  const sun = SunCalc.getTimes(now, place.lat, place.lon)
  const midnight = new Date(now)
  midnight.setHours(0, 0, 0, 0)
  const moon = SunCalc.getMoonTimes(midnight, place.lat, place.lon)
  return { sunrise: valid(sun.sunrise), sunset: valid(sun.sunset), moonrise: valid(moon.rise), moonset: valid(moon.set) }
}
