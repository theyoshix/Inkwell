import { create } from 'zustand'
import { applyFonts, resolveFonts } from '../fonts/fonts'
import { applyComfort } from '../comfort/comfort'
import { usePrefsStore } from '../prefs/prefsStore'
import { applyTheme, findTheme, type ThemeDefinition } from './themes'

interface ThemeState {
  theme: ThemeDefinition
  /** Switch skin (saved in preferences). */
  setTheme: (id: string) => void
}

/** Apply a skin together with the writer's font and reading-comfort choices. */
function applyAppearance(theme: ThemeDefinition) {
  applyTheme(theme)
  applyFonts(resolveFonts(theme.fonts, usePrefsStore.getState().fonts))
  applyComfort(usePrefsStore.getState().comfort)
}

/**
 * The active skin. The choice itself lives in preferences (prefsStore); this
 * store keeps the resolved definition and applies tokens and fonts.
 */
export const useThemeStore = create<ThemeState>()((set) => {
  const theme = findTheme(usePrefsStore.getState().skin)
  applyAppearance(theme)
  return {
    theme,
    setTheme(id) {
      const next = findTheme(id)
      usePrefsStore.getState().set({ skin: next.id })
      applyAppearance(next)
      set({ theme: next })
    },
  }
})

// Font or comfort choices changed (Settings → Appearance): re-apply them.
usePrefsStore.subscribe((state, prev) => {
  if (state.fonts !== prev.fonts || state.comfort !== prev.comfort) applyAppearance(useThemeStore.getState().theme)
})
