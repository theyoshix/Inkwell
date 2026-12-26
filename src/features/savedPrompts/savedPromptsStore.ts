import { create } from 'zustand'
import { readSavedPrompts, type SavedPrompt } from './savedPrompts'

/** What the dialog has open: a prompt being written (no id yet, or an existing one's), or null for the list. */
export type PromptDraft = Omit<SavedPrompt, 'id'> & { id?: string }

interface SavedPromptsState {
  /** The writer's prompts, in the order they were added. */
  prompts: SavedPrompt[]
  /** The dialog is open. */
  open: boolean
  draft: PromptDraft | null
  /** Why the last one called couldn't be asked, shown over the message box until something changes. */
  note: string
  /** Add a prompt, or replace the one with its id. */
  save: (prompt: SavedPrompt) => void
  remove: (id: string) => void
  /** Open the dialog, on the list or straight on a prompt to write. */
  show: (draft?: PromptDraft | null) => void
  setDraft: (draft: PromptDraft | null) => void
  setNote: (note: string) => void
  close: () => void
}

const KEY = 'inkwell:saved-prompts'

function load(): SavedPrompt[] {
  try {
    return readSavedPrompts(JSON.parse(localStorage.getItem(KEY) ?? '[]'))
  } catch {
    return []
  }
}

function keep(prompts: SavedPrompt[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(prompts))
  } catch {
    // storage full or unavailable: they last until the app closes
  }
}

/** The writer's saved prompts (on this computer, for every book) and their dialog. */
export const useSavedPromptsStore = create<SavedPromptsState>()((set, get) => ({
  prompts: load(),
  open: false,
  draft: null,
  note: '',
  save(prompt) {
    const { prompts } = get()
    const next = prompts.some((p) => p.id === prompt.id) ? prompts.map((p) => (p.id === prompt.id ? prompt : p)) : [...prompts, prompt]
    set({ prompts: next })
    keep(next)
  },
  remove(id) {
    const next = get().prompts.filter((p) => p.id !== id)
    set({ prompts: next })
    keep(next)
  },
  show: (draft = null) => set({ open: true, draft }),
  setDraft: (draft) => set({ draft }),
  setNote: (note) => set({ note }),
  close: () => set({ open: false, draft: null }),
}))
