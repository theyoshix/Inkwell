import { create } from 'zustand'
import { applyFonts, resolveFonts } from '../fonts/fonts'
import { applyComfort } from '../comfort/comfort'
import { usePrefsStore } from '../prefs/prefsStore'
import { findSkin } from './customSkins'
import { applyTheme, type ThemeDefinition } from './themes'

interface ThemeState {
  /** The skin shown now: the chosen one, or the skin editor's draft while it's open. */
  theme: ThemeDefinition
  /** True while the skin editor shows a draft instead of the chosen skin. */
  previewing: boolean
  /** Switch skin (saved in preferences). */
  setTheme: (id: string) => void
  /**
   * Show a skin without choosing it (the skin editor's live preview); null
   * goes back to the chosen skin.
   */
  preview: (theme: ThemeDefinition | null) => void
}

/** Apply a skin together with the writer's font and reading-comfort choices. */
function applyAppearance(theme: ThemeDefinition) {
  applyTheme(theme)
  applyFonts(resolveFonts(theme.fonts, usePrefsStore.getState().fonts))
  applyComfort(usePrefsStore.getState().comfort)
}

/** The chosen skin, built-in or the writer's own. */
const chosen = () => {
  const { skin, customSkins } = usePrefsStore.getState()
  return findSkin(skin, customSkins)
}

/**
 * The active skin. The choice itself lives in preferences (prefsStore); this
 * store keeps the resolved definition and applies tokens and fonts.
 */
export const useThemeStore = create<ThemeState>()((set) => {
  const theme = chosen()
  applyAppearance(theme)
  return {
    theme,
    previewing: false,
    setTheme(id) {
      const next = findSkin(id, usePrefsStore.getState().customSkins)
      usePrefsStore.getState().set({ skin: next.id })
      applyAppearance(next)
      set({ theme: next, previewing: false })
    },
    preview(draft) {
      const next = draft ?? chosen()
      applyAppearance(next)
      set({ theme: next, previewing: !!draft })
    },
  }
})

usePrefsStore.subscribe((state, prev) => {
  const { theme, previewing } = useThemeStore.getState()
  // The writer's skins changed (saved, renamed, deleted): show the chosen one as it is now.
  if (state.customSkins !== prev.customSkins && !previewing) {
    const next = chosen()
    applyAppearance(next)
    useThemeStore.setState({ theme: next })
    return
  }
  // Font or comfort choices changed (Settings → Appearance): re-apply them.
  if (state.fonts !== prev.fonts || state.comfort !== prev.comfort) applyAppearance(theme)
})
