import { create } from 'zustand'
import { applyFonts, resolveFonts } from '../fonts/fonts'
import { usePrefsStore } from '../prefs/prefsStore'
import { applyTheme, findTheme, type ThemeDefinition } from './themes'

interface ThemeState {
  theme: ThemeDefinition
  /** Switch skin (saved in preferences). */
  setTheme: (id: string) => void
}

/** Apply a skin together with the writer's font choices. */
function applyAppearance(theme: ThemeDefinition) {
  applyTheme(theme)
  applyFonts(resolveFonts(theme.fonts, usePrefsStore.getState().fonts))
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

// Font choices changed (e.g. from the Fonts dialog): re-apply them.
usePrefsStore.subscribe((state, prev) => {
  if (state.fonts !== prev.fonts) applyAppearance(useThemeStore.getState().theme)
})
