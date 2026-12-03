import { create } from 'zustand'
import type { Id } from '@/domain/types'

interface DialogueState {
  open: boolean
  /** Whose lines are showing: a character, `null` for lines nobody is known to say, `undefined` for the one with most. */
  speaker: Id | null | undefined
  /** Open "Dialogue by character", at one character's lines if given. */
  show: (speaker?: Id | null) => void
  pick: (speaker: Id | null) => void
  close: () => void
}

/** Whether "Dialogue by character" is open, and at whose lines. */
export const useDialogueStore = create<DialogueState>()((set) => ({
  open: false,
  speaker: undefined,
  show: (speaker) => set({ open: true, speaker }),
  pick: (speaker) => set({ speaker }),
  close: () => set({ open: false }),
}))
