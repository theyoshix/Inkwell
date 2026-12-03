import { create } from 'zustand'

interface NoteEditorState {
  /** The note being written in, by id, or null. */
  id: string | null
  /** It was just added: closing it empty takes it away again. */
  fresh: boolean
  open: (id: string, fresh?: boolean) => void
  close: () => void
}

/** Which note the note editor is open on. */
export const useNoteEditorStore = create<NoteEditorState>()((set) => ({
  id: null,
  fresh: false,
  open: (id, fresh = false) => set({ id, fresh }),
  close: () => set({ id: null, fresh: false }),
}))
