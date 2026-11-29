import { usePrefsStore } from '../prefs/prefsStore'
import { Dialog } from '../dialog/Dialog'
import { Select } from '../select/Select'
import { useThemeStore } from '../theme/themeStore'
import { FONT_ROLE_LABEL, FONTS, findFont, loadFont, type FontRole } from './fonts'
import { useFontsDialogStore } from './fontsDialogStore'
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
 * Changes apply immediately and are saved in preferences.
 */
export function FontsDialog() {
  const open = useFontsDialogStore((s) => s.open)
  const setOpen = useFontsDialogStore((s) => s.setOpen)
  const overrides = usePrefsStore((s) => s.fonts)
  const theme = useThemeStore((s) => s.theme)
  if (!open) return null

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
    <Dialog
      title="Fonts"
      onClose={() => setOpen(false)}
      width={520}
      initialFocus="action"
      actions={<>
        <button
          disabled={Object.keys(overrides).length === 0}
          onClick={() => usePrefsStore.getState().set({ fonts: {} })}
          data-tip="Use the skin's fonts everywhere"
        >
          Reset all
        </button>
        <button className="primary" onClick={() => setOpen(false)}>Done</button>
      </>}
    >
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
      <p className="muted fonts-note">Fonts are bundled with Inkwell and work offline. A full Settings window will gather these with the other appearance options.</p>
    </Dialog>
  )
}
