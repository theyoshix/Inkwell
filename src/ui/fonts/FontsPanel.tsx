import { usePrefsStore } from '../prefs/prefsStore'
import { Select } from '../select/Select'
import { useThemeStore } from '../theme/themeStore'
import { FONT_ROLE_LABEL, FONTS, findFont, loadFont, type FontRole } from './fonts'
import './fonts.css'

const ROLES: FontRole[] = ['ui', 'display', 'manuscript']
const DEFAULT = 'skin-default'

const SAMPLE: Record<FontRole, string> = {
  ui: 'Chapters · Snapshots · Export',
  display: 'THE EMBER LANTERN',
  manuscript: 'Mira pulled her hood low as the gates of Hollowmere fell behind her.',
}

/**
 * Choose a font for each role (interface, headings, manuscript), with a live
 * sample. "Skin default" follows whatever the current skin picks.
 * Changes apply immediately and are saved in preferences. Shown in Settings.
 */
export function FontsPanel() {
  const overrides = usePrefsStore((s) => s.fonts)
  const theme = useThemeStore((s) => s.theme)

  const choose = (role: FontRole, id: string) => {
    if (id === DEFAULT) {
      usePrefsStore.getState().resetFont(role)
      return
    }
    const font = findFont(id)
    if (font) void loadFont(font)
    usePrefsStore.getState().set({ fonts: { ...usePrefsStore.getState().fonts, [role]: id } })
  }

  return (
    <div className="fonts-panel">
      {ROLES.map((role) => {
        const skinFont = findFont(theme.fonts[role])
        const chosen = findFont(overrides[role])
        const shown = chosen ?? skinFont
        return (
          <div key={role} className="fonts-row">
            <label>
              {FONT_ROLE_LABEL[role]}
              <Select
                value={chosen ? chosen.id : DEFAULT}
                options={[
                  { value: DEFAULT, label: `${theme.name} default (${skinFont?.label ?? 'system'})` },
                  ...FONTS.map((f) => ({ value: f.id, label: `${f.label} · ${f.style}` })),
                ]}
                onChange={(id) => choose(role, id)}
                ariaLabel={`${FONT_ROLE_LABEL[role]} font`}
              />
            </label>
            <p className={`fonts-sample fonts-sample--${role}`} style={{ fontFamily: shown?.family }}>{SAMPLE[role]}</p>
          </div>
        )
      })}
      <div className="fonts-foot">
        <p className="muted fonts-note">Fonts are bundled with Inkwell and work offline.</p>
        <button disabled={Object.keys(overrides).length === 0} onClick={() => usePrefsStore.getState().set({ fonts: {} })} data-tip="Use the skin's fonts everywhere">
          Reset fonts
        </button>
      </div>
    </div>
  )
}
