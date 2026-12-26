/**
 * The sky's state: the real moon's phase and place over the writer's location
 * (see astronomy.ts, location.ts), the light of the time of day, and how full
 * the sky is with today's writing. A clock here and the stats feature keep it current; the
 * title-bar moon, the moonlit panels and the Moonfield read it. Phase convention:
 * 0 = new moon, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter.
 */
import { create } from 'zustand'
import { usePrefsStore } from '../prefs/prefsStore'
import { realSky, type DayLight, type MoonArc, type RealSky } from './astronomy'
import { resolveSkyPlace, type SkyPlace } from './location'

/** Days in a synodic month (new moon to new moon). */
export const SYNODIC_DAYS = 29.530588853
/** A known new moon: 2000-01-06 18:14 UTC. */
const NEW_MOON_EPOCH = Date.UTC(2000, 0, 6, 18, 14)

/** The real moon's phase at `date` (0 new … 0.5 full … back to 1). */
export function lunarPhase(date: Date): number {
  const days = (date.getTime() - NEW_MOON_EPOCH) / 86_400_000
  const p = (days / SYNODIC_DAYS) % 1
  return p < 0 ? p + 1 : p
}

/** How lit the disc is, 0..1, for a phase. */
export function illumination(phase: number): number {
  return (1 - Math.cos(2 * Math.PI * phase)) / 2
}

/** The phase's common name. */
export function phaseName(phase: number): string {
  const p = ((phase % 1) + 1) % 1
  if (p < 0.03 || p > 0.97) return 'New moon'
  if (p < 0.22) return 'Waxing crescent'
  if (p < 0.28) return 'First quarter'
  if (p < 0.47) return 'Waxing gibbous'
  if (p < 0.53) return 'Full moon'
  if (p < 0.72) return 'Waning gibbous'
  if (p < 0.78) return 'Last quarter'
  return 'Waning crescent'
}

export type { DayLight, MoonArc } from './astronomy'

/** How visible the moon is at a screen altitude: fades in just after rising, out just before setting. */
export function moonVisibility(altitude: number): number {
  const t = Math.min(1, Math.max(0, (altitude + 0.05) / 0.17))
  return t * t * (3 - 2 * t)
}

/** The place the sky is seen from, per the writer's preference. */
export function skyPlace(): SkyPlace {
  return resolveSkyPlace(usePrefsStore.getState().skyLocation)
}

/** The sky's whole state over a place at a moment (pure; the clock below keeps the store current). */
export function skyAt(now: Date, place: SkyPlace = skyPlace()): RealSky {
  return realSky(now, place)
}

interface SkyState {
  /** Moon phase, 0..1 (see top of file). */
  phase: number
  /** The moon's place in its daily arc. */
  arc: MoonArc
  /** The sun's place in its daily arc. */
  sun: MoonArc
  /** Dawn, dusk and day. */
  light: DayLight
  /** Which way the moon's lit side faces (bright limb's zenith angle, radians; see astronomy.ts). */
  limb: number
  /** Which way the moon's north pole points (zenith angle, radians; see astronomy.ts). */
  north: number
  /** How full the sky is with today's writing, 0..1. */
  fill: number
  /** What the sky means right now, for tooltips ("Tonight's moon: … · 420 words today"). */
  caption: string
  setSky: (sky: Partial<Pick<SkyState, 'phase' | 'arc' | 'sun' | 'light' | 'limb' | 'north' | 'fill' | 'caption'>>) => void
}

/** The sky's current state. The clock and the stats feature write it; the moon, moonlight and Moonfield read it. */
export const useSkyStore = create<SkyState>()((set) => ({
  ...skyAt(new Date()),
  fill: 0,
  caption: '',
  setSky: (sky) => set(sky),
}))

let clockTimer: ReturnType<typeof setInterval> | null = null

function tickSky() {
  useSkyStore.getState().setSky(skyAt(new Date()))
}

/**
 * Keep the moon's phase, arc and the day's light current (once a minute: the
 * moon crosses the sky in about 12 hours, so that's a few pixels at a time,
 * and the renderers ease between).
 * @returns a function that stops it.
 */
export function startSkyClock(): () => void {
  tickSky()
  if (clockTimer) clearInterval(clockTimer)
  clockTimer = setInterval(tickSky, 60_000)
  // A new place moves the whole sky at once.
  const unsubscribe = usePrefsStore.subscribe((s, prev) => {
    if (s.skyLocation !== prev.skyLocation) tickSky()
  })
  return () => {
    if (clockTimer) clearInterval(clockTimer)
    clockTimer = null
    unsubscribe()
  }
}
