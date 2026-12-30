import { usePrefsStore } from '../prefs/prefsStore'
import { Select } from '../select/Select'
import { COMFORT_DEFAULTS, COMFORT_STEPS, type ComfortPrefs } from './comfort'
import './comfort.css'

const ROWS: { key: keyof ComfortPrefs; label: string }[] = [
  { key: 'pageScale', label: 'Page text size' },
  { key: 'lineHeight', label: 'Line spacing' },
  { key: 'letterSpacing', label: 'Letter spacing' },
  { key: 'pageWidth', label: 'Page width' },
]

/**
 * Reading comfort in Settings → Appearance: how the page's text is set, with a
 * sample paragraph set the way the page will be. Changes apply at once. (The
 * interface's own size is InterfaceSize.)
 */
export function ComfortPanel() {
  const comfort = usePrefsStore((s) => s.comfort)
  const set = (key: keyof ComfortPrefs, value: number) => usePrefsStore.getState().set({ comfort: { ...usePrefsStore.getState().comfort, [key]: value } })
  const normal = ROWS.every(({ key }) => comfort[key] === COMFORT_DEFAULTS[key])
  return (
    <div className="comfort-panel">
      <div className="comfort-grid">
        {ROWS.map(({ key, label }) => (
          <label key={key}>
            {label}
            <Select
              value={String(comfort[key])}
              options={COMFORT_STEPS[key].map((s) => ({ value: String(s.value), label: s.label }))}
              onChange={(v) => set(key, Number(v))}
              ariaLabel={label}
            />
          </label>
        ))}
      </div>
      {/* Set like the page: the manuscript font with the chosen size and spacing. */}
      <p className="comfort-sample">
        Mira pulled her hood low as the gates of Hollowmere fell behind her. The Ember Lantern hummed against her ribs, warm as a second heart,
        and the road ran east into the rain.
      </p>
      <div className="comfort-foot">
        <button disabled={normal} onClick={() => usePrefsStore.getState().set({ comfort: { ...COMFORT_DEFAULTS, uiScale: comfort.uiScale } })}>
          Back to normal
        </button>
      </div>
    </div>
  )
}
