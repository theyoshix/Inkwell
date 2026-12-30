import { usePrefsStore } from '../prefs/prefsStore'
import { COMFORT_STEPS } from './comfort'

/** How big the whole interface is: a row of sizes, applied at once. In Settings → Appearance and the first run. */
export function InterfaceSize() {
  const comfort = usePrefsStore((s) => s.comfort)
  return (
    <div className="segmented" role="radiogroup" aria-label="Interface size">
      {COMFORT_STEPS.uiScale.map((s) => (
        <button key={s.value} role="radio" aria-checked={comfort.uiScale === s.value} className={comfort.uiScale === s.value ? 'segmented-on' : undefined} onClick={() => usePrefsStore.getState().set({ comfort: { ...comfort, uiScale: s.value } })}>
          {s.label}
        </button>
      ))}
    </div>
  )
}
