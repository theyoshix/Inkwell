import { useMemo, useState } from 'react'
import { Dialog } from '../dialog/Dialog'
import { usePrefsStore, type SkyLocationPref } from '../prefs/prefsStore'
import { riseAndSet } from './astronomy'
import { placeForZone, placeLabel, resolveSkyPlace, searchPlaces, systemTimeZone } from './location'
import { useSkyLocationDialogStore } from './skyLocationDialogStore'
import './skyLocation.css'


/** A time on the place's own clock (the system's for coordinates). */
function time(d: Date | undefined, zone: string | undefined): string {
  if (!d) return 'not today'
  try {
    return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZone: zone })
  } catch {
    return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  }
}

/** "41.85" or "41,85" → 41.85 within ±max; null if it isn't one. */
function parseDegrees(text: string, max: number): number | null {
  const n = Number(text.trim().replace(',', '.'))
  return text.trim() !== '' && Number.isFinite(n) && Math.abs(n) <= max ? n : null
}

/**
 * Where Selene's sky is seen from: the system time zone's city (default), a
 * city picked from the bundled list, or typed coordinates. Shows today's
 * sunrise, sunset, moonrise and moonset there, so the writer can check it
 * against their own sky. Nothing leaves the machine.
 */
export function SkyLocationDialog() {
  const open = useSkyLocationDialogStore((s) => s.open)
  if (!open) return null
  return <SkyLocationBody onClose={() => useSkyLocationDialogStore.getState().setOpen(false)} />
}

function SkyLocationBody({ onClose }: { onClose: () => void }) {
  const pref = usePrefsStore((s) => s.skyLocation)
  const [mode, setMode] = useState<SkyLocationPref['kind']>(pref.kind)
  const [query, setQuery] = useState('')
  const [lat, setLat] = useState(pref.kind === 'coords' ? String(pref.lat) : '')
  const [lon, setLon] = useState(pref.kind === 'coords' ? String(pref.lon) : '')
  const results = useMemo(() => searchPlaces(query, 40), [query])
  const choose = (next: SkyLocationPref) => usePrefsStore.getState().set({ skyLocation: next })

  const zone = systemTimeZone()
  const zoneRow = placeForZone(zone)
  const place = resolveSkyPlace(pref)
  const [today] = useState(() => new Date())
  const times = riseAndSet(today, place)
  const latN = parseDegrees(lat, 90)
  const lonN = parseDegrees(lon, 180)

  const tab = (kind: SkyLocationPref['kind'], label: string) => (
    <button
      className={mode === kind ? 'toggle--on' : undefined}
      aria-pressed={mode === kind}
      onClick={() => {
        setMode(kind)
        if (kind === 'timezone') choose({ kind: 'timezone' })
      }}
    >
      {label}
    </button>
  )

  return (
    <Dialog
      title="Sky location"
      onClose={onClose}
      width={500}
      initialFocus="action"
      actions={<button className="primary" onClick={onClose}>Done</button>}
    >
      <p className="muted">
        Selene's sun and moon follow the real sky over this place. It stays on this computer: nothing is looked up or sent anywhere.
      </p>
      <div className="sky-loc-modes" role="group" aria-label="Where the sky is seen from">
        {tab('timezone', 'My time zone')}
        {tab('place', 'A city')}
        {tab('coords', 'Coordinates')}
      </div>

      {mode === 'timezone' && (
        <p className="sky-loc-note">
          {zoneRow ? (
            <>From your time zone ({zone}): <strong>{placeLabel(zoneRow)}</strong>.</>
          ) : (
            <>Your time zone ({zone || 'unknown'}) has no city, so the sky is placed by its offset.</>
          )}{' '}
          Close enough for sunrise and moonrise to within about half an hour.
        </p>
      )}

      {mode === 'place' && (
        <div className="sky-loc-search">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search cities, countries or time zones" aria-label="Search places" autoFocus />
          <ul className="sky-loc-results" role="listbox" aria-label="Places">
            {results.map((row) => {
              const selected = pref.kind === 'place' && pref.zone === row[0]
              return (
                <li key={row[0]} role="option" aria-selected={selected}>
                  <button className={selected ? 'sky-loc-result sky-loc-result--on' : 'sky-loc-result'} onClick={() => choose({ kind: 'place', zone: row[0] })}>
                    <span>{placeLabel(row)}</span>
                    {row[4] && <span className="muted">{row[4]}</span>}
                  </button>
                </li>
              )
            })}
            {results.length === 0 && <li className="muted sky-loc-empty">No places match. Try a larger city nearby, or use coordinates.</li>}
          </ul>
          <p className="muted sky-loc-hint">One city per time zone. The nearest listed city is usually close enough; for anywhere else, use coordinates.</p>
        </div>
      )}

      {mode === 'coords' && (
        <div className="sky-loc-coords">
          <label>
            Latitude (north +, south −)
            <input value={lat} onChange={(e) => setLat(e.target.value)} inputMode="decimal" placeholder="41.85" aria-invalid={lat !== '' && latN === null} />
          </label>
          <label>
            Longitude (east +, west −)
            <input value={lon} onChange={(e) => setLon(e.target.value)} inputMode="decimal" placeholder="-87.65" aria-invalid={lon !== '' && lonN === null} />
          </label>
          <button disabled={latN === null || lonN === null} onClick={() => latN !== null && lonN !== null && choose({ kind: 'coords', lat: latN, lon: lonN })}>
            Use these
          </button>
        </div>
      )}

      <div className="sky-loc-now">
        <div>Seen from <strong>{place.label}</strong></div>
        <div className="muted">
          Local time there: sun {time(times.sunrise, place.zone)} to {time(times.sunset, place.zone)} · moon rises {time(times.moonrise, place.zone)}, sets {time(times.moonset, place.zone)}
        </div>
      </div>
    </Dialog>
  )
}
