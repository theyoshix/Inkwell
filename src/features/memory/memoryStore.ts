import { create } from 'zustand'
import type { CompanionMemory } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { usePrefsStore } from '@/ui/prefs/prefsStore'
import { memoryPrompt, withEdited, withMemory, type MemoryPlace } from './memory'

const KEY = 'inkwell:memory'

function load(): CompanionMemory[] {
  try {
    const raw = localStorage.getItem(KEY)
    const list = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(list) ? list.filter((m): m is CompanionMemory => !!m && typeof m.id === 'string' && typeof m.text === 'string') : []
  } catch {
    return []
  }
}

interface MemoryState {
  /** What she remembers about you, in every book. Kept on this computer only. */
  you: CompanionMemory[]
  setYou: (you: CompanionMemory[]) => void
}

/** The "about you" memories (the book's are in the project). See memory.ts. */
export const useMemoryStore = create<MemoryState>()((set) => ({
  you: load(),
  setYou(you) {
    if (you.length) localStorage.setItem(KEY, JSON.stringify(you))
    else localStorage.removeItem(KEY)
    set({ you })
  },
}))

const bookList = () => useProjectStore.getState().project.memories ?? []
const put = (place: MemoryPlace, list: CompanionMemory[]) =>
  place === 'book' ? useProjectStore.getState().setMemories(list) : useMemoryStore.getState().setYou(list)
const listOf = (place: MemoryPlace) => (place === 'book' ? bookList() : useMemoryStore.getState().you)

/** Remember `text` about this book or about you. @returns false when there was nothing new to keep. */
export function remember(place: MemoryPlace, text: string): boolean {
  const before = listOf(place)
  const after = withMemory(before, text)
  if (after === before) return false
  put(place, after)
  return true
}

/** Change a memory's text; an empty text forgets it. */
export function editMemory(place: MemoryPlace, id: string, text: string): void {
  put(place, withEdited(listOf(place), id, text))
}

/** Forget one memory. */
export function forgetMemory(place: MemoryPlace, id: string): void {
  put(place, listOf(place).filter((m) => m.id !== id))
}

/** Forget everything about you, and everything about the open book. */
export function forgetEverything(): void {
  useMemoryStore.getState().setYou([])
  useProjectStore.getState().setMemories([])
}

/** The memory section of the chat's system prompt: '' when memory is off or empty. */
export function memoryContext(): string {
  if (!usePrefsStore.getState().companionMemory) return ''
  return memoryPrompt(bookList(), useMemoryStore.getState().you)
}
