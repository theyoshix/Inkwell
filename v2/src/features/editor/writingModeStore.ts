import { create } from 'zustand'

/** How the writing view presents itself. UI-only; never saved into the project. */
interface WritingModeState {
  /** Focus mode: binder and Lunaris hidden, just the page. Lasts for the session. */
  focus: boolean
  /** Keep the line being written in the middle of the screen. Remembered. */
  typewriter: boolean
  /** In focus mode, fade every paragraph but the current one. Remembered. */
  dimOthers: boolean
  toggleFocus: () => void
  setFocus: (on: boolean) => void
  toggleTypewriter: () => void
  toggleDimOthers: () => void
}

const KEY = 'inkwell:writing-mode'

function load(): Pick<WritingModeState, 'typewriter' | 'dimOthers'> {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<WritingModeState> | null
    return { typewriter: saved?.typewriter === true, dimOthers: saved?.dimOthers !== false }
  } catch {
    return { typewriter: false, dimOthers: true }
  }
}

function save(s: Pick<WritingModeState, 'typewriter' | 'dimOthers'>) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ typewriter: s.typewriter, dimOthers: s.dimOthers }))
  } catch {
    // storage unavailable
  }
}

/** Focus mode, typewriter scrolling and paragraph dimming. */
export const useWritingModeStore = create<WritingModeState>()((set, get) => ({
  focus: false,
  ...load(),
  toggleFocus: () => set({ focus: !get().focus }),
  setFocus: (focus) => set({ focus }),
  toggleTypewriter: () => {
    set({ typewriter: !get().typewriter })
    save(get())
  },
  toggleDimOthers: () => {
    set({ dimOthers: !get().dimOthers })
    save(get())
  },
}))
