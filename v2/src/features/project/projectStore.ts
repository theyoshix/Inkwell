import { create } from 'zustand'
import type { Chapter, CodexEntry, Id, Project, Relationship, WritingGoals } from '@/domain/types'
import { newId } from '@/domain/types'
import { projectRepository } from './repository'
import { createSampleProject } from './sampleProject'

/** Save indicator states. `unsaved` means the project has no folder yet. */
export type SaveState = 'unsaved' | 'dirty' | 'saving' | 'saved' | 'error'

interface ProjectState {
  project: Project
  /** Folder on disk, or null for the in-memory sample project. */
  location: string | null
  saveState: SaveState
  saveError?: string

  openProject: () => Promise<void>
  /** Start a new project. `location` null keeps it in memory until "Save as…". */
  createProject: (project: Project, location: string | null) => Promise<void>
  saveNow: () => Promise<void>

  addChapter: (title?: string) => Id
  updateChapter: (id: Id, patch: Partial<Omit<Chapter, 'id'>>) => void
  /** Move a chapter so it ends up at `toIndex` in the order (Move up / Move down). */
  moveChapter: (id: Id, toIndex: number) => void
  /**
   * Drag and drop: put a chapter just before the chapter now at `beforeIndex`
   * (or at the end when it equals the chapter count), as the drop line shows.
   */
  moveChapterBefore: (id: Id, beforeIndex: number) => void
  deleteChapter: (id: Id) => void

  upsertCodexEntry: (entry: CodexEntry) => void
  /** Remove an entry, its relationships and its canvas position. */
  deleteCodexEntry: (id: Id) => void
  /**
   * Link two codex entries ("Voss → Hunts → Mira").
   * @returns the new id, or null for a self-link, a missing entry or an exact duplicate.
   */
  addRelationship: (from: Id, to: Id, label: string) => Id | null
  /** Change a relationship's label or direction. */
  updateRelationship: (id: Id, patch: Partial<Omit<Relationship, 'id'>>) => void
  deleteRelationship: (id: Id) => void
  /** Teach the spellchecker a word for this project only. No-op if already there. */
  addToProjectDictionary: (word: string) => void
  setCardPosition: (id: Id, pos: { x: number; y: number }) => void
  /** Replace the writing goals. Empty fields remove that goal. */
  setGoals: (goals: WritingGoals) => void
  /** Add `words` (may be negative) to the writing log for `day` (`YYYY-MM-DD`). */
  logWords: (day: string, words: number) => void
}

const AUTOSAVE_MS = 1500
let saveTimer: ReturnType<typeof setTimeout> | undefined

/**
 * The open project and every change to it. All edits go through `mutate`,
 * which schedules an autosave 1.5 s after the last change.
 */
export const useProjectStore = create<ProjectState>()((set, get) => {
  /** Apply a change to the project and schedule an autosave. */
  const mutate = (fn: (p: Project) => Project) => {
    set((s) => ({ project: fn(s.project), saveState: s.location ? 'dirty' : 'unsaved' }))
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => void get().saveNow(), AUTOSAVE_MS)
  }

  return {
    project: createSampleProject(),
    location: null,
    saveState: 'unsaved',

    async openProject() {
      const result = await projectRepository.pickAndOpen()
      if (!result) return
      clearTimeout(saveTimer)
      set({ project: result.project, location: result.location, saveState: 'saved', saveError: undefined })
    },

    async createProject(project, location) {
      clearTimeout(saveTimer)
      set({ project, location, saveState: location ? 'dirty' : 'unsaved', saveError: undefined })
      await get().saveNow()
    },

    async saveNow() {
      const { project, location } = get()
      if (!location) return // sample project: nowhere to write yet
      set({ saveState: 'saving' })
      try {
        await projectRepository.save(project, location)
        set({ saveState: 'saved', saveError: undefined })
      } catch (err) {
        set({ saveState: 'error', saveError: String(err) })
      }
    },

    addChapter(title = 'Untitled chapter') {
      const id = newId('ch')
      mutate((p) => ({
        ...p,
        chapterOrder: [...p.chapterOrder, id],
        chapters: {
          ...p.chapters,
          [id]: { id, title, synopsis: '', status: 'draft', content: { type: 'doc', content: [{ type: 'paragraph' }] }, wordCount: 0 },
        },
      }))
      return id
    },

    updateChapter(id, patch) {
      mutate((p) => ({ ...p, chapters: { ...p.chapters, [id]: { ...p.chapters[id], ...patch } } }))
    },

    moveChapter(id, toIndex) {
      mutate((p) => {
        const order = p.chapterOrder.filter((c) => c !== id)
        order.splice(Math.max(0, Math.min(toIndex, order.length)), 0, id)
        return { ...p, chapterOrder: order }
      })
    },

    moveChapterBefore(id, beforeIndex) {
      const from = get().project.chapterOrder.indexOf(id)
      if (from === -1) return
      // Taking the chapter out shifts everything after it up by one.
      get().moveChapter(id, from < beforeIndex ? beforeIndex - 1 : beforeIndex)
    },

    deleteChapter(id) {
      mutate((p) => {
        const { [id]: _removed, ...chapters } = p.chapters
        const { [id]: _pos, ...positions } = p.canvas.positions
        return { ...p, chapters, chapterOrder: p.chapterOrder.filter((c) => c !== id), canvas: { positions } }
      })
    },

    upsertCodexEntry(entry) {
      mutate((p) => ({ ...p, codex: { ...p.codex, [entry.id]: entry } }))
    },

    deleteCodexEntry(id) {
      mutate((p) => {
        const { [id]: _removed, ...codex } = p.codex
        const { [id]: _pos, ...positions } = p.canvas.positions
        const relationships = p.relationships.filter((r) => r.from !== id && r.to !== id)
        return { ...p, codex, relationships, canvas: { positions } }
      })
    },

    addRelationship(from, to, label) {
      const { project } = get()
      const text = label.trim()
      if (from === to || !project.codex[from] || !project.codex[to]) return null
      if (project.relationships.some((r) => r.from === from && r.to === to && r.label === text)) return null
      const id = newId('rel')
      mutate((p) => ({ ...p, relationships: [...p.relationships, { id, from, to, label: text }] }))
      return id
    },

    updateRelationship(id, patch) {
      mutate((p) => ({
        ...p,
        relationships: p.relationships.map((r) => (r.id === id ? { ...r, ...patch, label: (patch.label ?? r.label).trim() } : r)),
      }))
    },

    deleteRelationship(id) {
      mutate((p) => ({ ...p, relationships: p.relationships.filter((r) => r.id !== id) }))
    },

    addToProjectDictionary(word) {
      if (get().project.dictionary?.includes(word)) return
      mutate((p) => ({ ...p, dictionary: [...(p.dictionary ?? []), word].sort() }))
    },

    setCardPosition(id, pos) {
      mutate((p) => ({ ...p, canvas: { positions: { ...p.canvas.positions, [id]: pos } } }))
    },

    setGoals(goals) {
      const clean: WritingGoals = {}
      if (goals.projectWords && goals.projectWords > 0) clean.projectWords = Math.round(goals.projectWords)
      if (goals.dailyWords && goals.dailyWords > 0) clean.dailyWords = Math.round(goals.dailyWords)
      if (goals.deadline) clean.deadline = goals.deadline
      mutate((p) => ({ ...p, goals: clean }))
    },

    logWords(day, words) {
      if (!words) return
      mutate((p) => ({ ...p, writingLog: { ...p.writingLog, [day]: (p.writingLog?.[day] ?? 0) + words } }))
    },
  }
})
