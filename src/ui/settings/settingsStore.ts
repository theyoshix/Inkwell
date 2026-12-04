import { create } from 'zustand'

/** The Settings dialog's sections. */
export type SettingsSection = 'appearance' | 'companion' | 'model' | 'sky' | 'writing' | 'shortcuts' | 'updates'

interface SettingsState {
  /** The open section, or null when Settings is closed. */
  section: SettingsSection | null
  /** Open Settings (at a section), or switch section while open. */
  open: (section?: SettingsSection) => void
  close: () => void
}

/** Whether Settings is open, and at which section. Opened from the app menu, Ctrl+, and Ctrl+/. */
export const useSettingsStore = create<SettingsState>()((set) => ({
  section: null,
  open: (section = 'appearance') => set({ section }),
  close: () => set({ section: null }),
}))
