import { create } from 'zustand'
import { applyTheme, DEFAULT_THEME_ID, findTheme, type ThemeDefinition } from './themes'

const STORAGE_KEY = 'inkwell:theme'

interface ThemeState {
  theme: ThemeDefinition
  setTheme: (id: string) => void
}

function initialThemeId(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? DEFAULT_THEME_ID
  } catch {
    return DEFAULT_THEME_ID
  }
}

/** The active skin. App preference, not project data. */
export const useThemeStore = create<ThemeState>()((set) => {
  const theme = findTheme(initialThemeId())
  applyTheme(theme)
  return {
    theme,
    setTheme(id) {
      const next = findTheme(id)
      applyTheme(next)
      try {
        localStorage.setItem(STORAGE_KEY, next.id)
      } catch {
        // storage unavailable: theme still applies for this session
      }
      set({ theme: next })
    },
  }
})
