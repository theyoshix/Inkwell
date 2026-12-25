/**
 * Whether the About window is open (Help → About Inkwell).
 * @module features/about/aboutStore
 */
import { create } from 'zustand'

/** The About window's state. */
export const useAboutStore = create<{ open: boolean }>(() => ({ open: false }))
