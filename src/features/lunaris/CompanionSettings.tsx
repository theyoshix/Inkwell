import { useState } from 'react'
import { useAiStore } from '@/features/ai/aiStore'
import { askConfirm, Switch, usePrefsStore } from '@/ui'
import { PERSONALITY_MAX, renameInText, staleStockName, type Companion, type CompanionLook } from './companion'
import { useCompanionStore } from './companionStore'
import { CompanionPortrait } from './LunarisAvatar'
import './companionSettings.css'

/** Colors a writer can give their companion (the first follows the skin, as Lunaris's red). */
const COLORS = ['var(--field-lunaris)', '#e2555f', '#e8b86d', '#9fd3b5', '#8fb3e8', '#b9a7ff', '#e3a3c7', '#c8c4bc']

const LOOKS: { value: CompanionLook; label: string }[] = [
  { value: 'lunaris', label: "Lunaris's portrait" },
  { value: 'initial', label: 'Their initial' },
  { value: 'none', label: 'No portrait' },
]

const NEW_PERSONALITY =
  'You are [name], a writing companion. Describe who they are and how they talk here: warm or dry, playful or formal, chatty or brief. ' +
  'Mention anything they love about stories.'

/**
 * Settings → Companion: pick who sits in the companion window, or write your
 * own. Stock companions (Lunaris, Minimal) can't be edited; "Make your own"
 * copies one to change. Personality shapes tone only: the story's facts and
 * the writing rules always come first.
 */
export function CompanionSettings() {
  const { activeId, setActive, createFrom } = useCompanionStore()
  const custom = useCompanionStore((s) => s.custom)
  const all = useCompanionStore.getState().all()
  const active = all.find((c) => c.id === activeId) ?? all[0]
  void custom // re-render when the writer's companions change
  const live = usePrefsStore((s) => s.liveCompanion)
  const small = usePrefsStore((s) => s.smallLunaris)

  return (
    <div className="companion-settings">
      <div className="companion-grid" role="radiogroup" aria-label="Companion">
        {all.map((c) => (
          <button key={c.id} role="radio" aria-checked={c.id === active.id} className={c.id === active.id ? 'companion-card companion-card--on' : 'companion-card'} onClick={() => setActive(c.id)}>
            <CompanionPortrait companion={c} mood="happy" size={40} />
            <span className="companion-card-text">
              <span className="companion-card-name">{c.name}</span>
              <span className="muted">{c.stock ? c.tagline : c.tagline || 'Your companion'}</span>
            </span>
          </button>
        ))}
      </div>

      {active.look === 'lunaris' && (
        <div className="companion-live">
          <Switch label={`Small ${active.name}`} checked={small} onChange={(smallLunaris) => usePrefsStore.getState().set({ smallLunaris })} />
          <p className="muted settings-note">
            In her pajamas, sitting on a little shelf with her feet dangling. She watches while you write, naps when you're away and is delighted at your word goal. Click her and she hugs her knees; drag her anywhere; right-click her for paw socks or bare feet.
          </p>
        </div>
      )}
      {active.look === 'lunaris' && (
        <div className="companion-live">
          <Switch label="Live Lunaris (test)" checked={live} onChange={(liveCompanion) => usePrefsStore.getState().set({ liveCompanion })} />
          <p className="muted settings-note">Shows her Vis Anima model at the top of the companion window: she breathes, blinks, shows her moods and talks along with replies. Not finished yet; turn it off if it gets in the way.</p>
        </div>
      )}

      <div className="companion-actions">
        <button onClick={() => createFrom(active.id)}>Make your own from {active.name}</button>
        <button
          onClick={() => {
            const c = createFrom('minimal')
            useCompanionStore.getState().update(c.id, { name: 'New companion', personality: NEW_PERSONALITY, greeting: 'Hello! What are we writing today?', tagline: '' })
          }}
        >
          New companion
        </button>
      </div>

      {active.stock ? (
        <p className="muted settings-note">
          {active.name} ships with Inkwell and can't be changed here. Make your own copy to change their name, voice or look; the original stays available.
        </p>
      ) : (
        <CompanionEditor key={active.id} companion={active} />
      )}
    </div>
  )
}

/** Edit one of the writer's companions. Changes save as you type. */
function CompanionEditor({ companion }: { companion: Companion }) {
  const update = (patch: Partial<Companion>) => useCompanionStore.getState().update(companion.id, patch)
  const [heard, setHeard] = useState<{ text: string; error?: boolean } | null>(null)
  const [hearing, setHearing] = useState(false)

  const hear = async () => {
    setHearing(true)
    setHeard(null)
    try {
      setHeard({ text: (await useAiStore.getState().previewVoice(useCompanionStore.getState().active())) || '(no reply)' })
    } catch (err) {
      setHeard({ text: `Couldn't reach your model: ${err instanceof Error ? err.message : String(err)}. Check Settings → Model.`, error: true })
    } finally {
      setHearing(false)
    }
  }

  const stale = companion.name.trim() ? staleStockName(companion) : null

  return (
    <div className="companion-editor">
      <label>
        Name
        <input value={companion.name} maxLength={40} onChange={(e) => update({ name: e.target.value })} />
      </label>
      {stale && (
        <div className="companion-stale">
          <span>Their greeting or personality still says “{stale}”.</span>
          <button onClick={() => update(renameInText(companion, stale, companion.name.trim()))}>Use “{companion.name.trim()}” instead</button>
        </div>
      )}
      <label>
        One line about them (for this list)
        <input value={companion.tagline} maxLength={120} onChange={(e) => update({ tagline: e.target.value })} />
      </label>
      <label>
        Greeting (what they say first)
        <textarea rows={2} value={companion.greeting} maxLength={400} onChange={(e) => update({ greeting: e.target.value })} />
      </label>
      <label>
        <span className="companion-label-row">
          Personality
          <span className="muted">
            {companion.personality.length.toLocaleString()} / {PERSONALITY_MAX.toLocaleString()}
          </span>
        </span>
        <textarea rows={6} value={companion.personality} maxLength={PERSONALITY_MAX} onChange={(e) => update({ personality: e.target.value })} />
        <span className="muted settings-note">Who they are and how they talk. It shapes their tone only: your story's facts and the writing rules always come first.</span>
      </label>
      <label>
        <span className="companion-label-row">
          Sample lines (optional)
          <span className="muted">
            {companion.sampleLines.length.toLocaleString()} / {PERSONALITY_MAX.toLocaleString()}
          </span>
        </span>
        <textarea rows={3} value={companion.sampleLines} maxLength={PERSONALITY_MAX} placeholder={'"Ooh, a twist! Who knew?"\n"Hmm. Voss would never say that."'} onChange={(e) => update({ sampleLines: e.target.value })} />
        <span className="muted settings-note">A few lines in their voice. Smaller local models copy examples better than descriptions.</span>
      </label>

      <div className="companion-field">
        <span className="companion-field-label">Look</span>
        <div className="segmented" role="radiogroup" aria-label="Look">
          {LOOKS.map((l) => (
            <button key={l.value} role="radio" aria-checked={companion.look === l.value} className={companion.look === l.value ? 'segmented-on' : undefined} onClick={() => update({ look: l.value })}>
              {l.label}
            </button>
          ))}
        </div>
      </div>
      <div className="companion-field">
        <span className="companion-field-label">Color</span>
        <div className="companion-colors" role="radiogroup" aria-label="Color">
          {COLORS.map((c, i) => (
            <button
              key={c}
              role="radio"
              aria-checked={companion.color === c}
              aria-label={i === 0 ? "The skin's Lunaris red" : c}
              data-tip={i === 0 ? "The skin's Lunaris red" : undefined}
              className={companion.color === c ? 'companion-swatch companion-swatch--on' : 'companion-swatch'}
              style={{ background: c }}
              onClick={() => update({ color: c })}
            />
          ))}
        </div>
      </div>

      <div className="companion-hear">
        <button disabled={hearing} onClick={() => void hear()}>
          {hearing ? 'Listening…' : `Hear ${companion.name || 'them'}`}
        </button>
        {heard && (
          <div className={heard.error ? 'companion-heard companion-heard--error' : 'companion-heard'} style={{ '--companion': companion.color } as React.CSSProperties}>
            {heard.text}
          </div>
        )}
      </div>

      <div className="companion-danger">
        <button
          className="danger"
          onClick={async () => {
            const ok = await askConfirm({ title: `Delete ${companion.name}?`, message: 'This companion and their personality will be removed. Conversations are not affected.', confirmLabel: 'Delete', danger: true })
            if (ok) useCompanionStore.getState().remove(companion.id)
          }}
        >
          Delete {companion.name}
        </button>
      </div>
    </div>
  )
}
