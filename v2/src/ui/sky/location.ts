/**
 * Where the sky is seen from, resolved to coordinates. By default the system
 * time zone's principal city (good to within a few hundred km: sunrise and
 * moonrise to within about half an hour, and the right hemisphere); the
 * writer can pick a city or type coordinates. All offline: no location
 * services, nothing sent anywhere.
 */
import type { SkyLocationPref } from '../prefs/prefsStore'
import { PLACES, ZONE_ALIASES, type PlaceRow } from './places'

/** A resolved place to see the sky from. */
export interface SkyPlace {
  lat: number
  lon: number
  /** For people: "Chicago, United States", "41.85°N, 87.65°W". */
  label: string
  /** The place's time zone, for showing its local times (absent for typed coordinates: the system's clock). */
  zone?: string
}

const byZone = new Map(PLACES.map((p) => [p[0], p]))

/** The system's time zone (IANA name), or '' if unknown. */
export function systemTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''
  } catch {
    return ''
  }
}

/** The place row for a time zone (old names included), if it has one. */
export function placeForZone(zone: string): PlaceRow | undefined {
  return byZone.get(zone) ?? byZone.get(ZONE_ALIASES[zone] ?? '')
}

let regionNames: Intl.DisplayNames | null | undefined
/** A country's name from its code, in the system language. */
function countryName(code: string): string {
  if (regionNames === undefined) {
    try {
      regionNames = new Intl.DisplayNames(undefined, { type: 'region' })
    } catch {
      regionNames = null
    }
  }
  return regionNames?.of(code) ?? code
}

/** A place's city name: the zone's last part ("America/Argentina/Buenos_Aires" → "Buenos Aires"). */
export function cityName(row: PlaceRow): string {
  return row[0].split('/').at(-1)!.replace(/_/g, ' ')
}

/** "Chicago, United States". */
export function placeLabel(row: PlaceRow): string {
  return `${cityName(row)}, ${countryName(row[1])}`
}

/** "41.85°N, 87.65°W". */
export function coordsLabel(lat: number, lon: number): string {
  return `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'E' : 'W'}`
}

/**
 * Coordinates for a sky location preference. A time zone with no city (such
 * as UTC) falls back to the longitude its offset implies, at mid-northern
 * latitude.
 */
export function resolveSkyPlace(pref: SkyLocationPref, timeZone = systemTimeZone(), now = new Date()): SkyPlace {
  if (pref.kind === 'coords') return { lat: pref.lat, lon: pref.lon, label: coordsLabel(pref.lat, pref.lon) }
  const row = placeForZone(pref.kind === 'place' ? pref.zone : timeZone)
  if (row) return { lat: row[2], lon: row[3], label: placeLabel(row), zone: row[0] }
  const lon = Math.max(-180, Math.min(180, -now.getTimezoneOffset() / 4))
  return { lat: 35, lon, label: `Approximate (${coordsLabel(35, lon)})` }
}

/** Places matching a search (city, country, zone or note), best first, at most `limit`. */
export function searchPlaces(query: string, limit = 50): PlaceRow[] {
  const q = query.trim().toLowerCase()
  if (!q) return PLACES.slice(0, limit)
  const scored: [number, PlaceRow][] = []
  for (const row of PLACES) {
    const city = cityName(row).toLowerCase()
    const rest = `${countryName(row[1])} ${row[0]} ${row[4]}`.toLowerCase()
    const score = city.startsWith(q) ? 0 : city.includes(q) ? 1 : rest.includes(q) ? 2 : -1
    if (score >= 0) scored.push([score, row])
  }
  return scored.sort((a, b) => a[0] - b[0] || cityName(a[1]).localeCompare(cityName(b[1]))).slice(0, limit).map((s) => s[1])
}
