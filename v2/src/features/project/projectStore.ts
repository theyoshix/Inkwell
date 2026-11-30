import { create } from 'zustand'
import type { CanvasLayout, CanvasRegion, Chapter, CodexEntry, Id, Project, Relationship, WritingGoals } from '@/domain/types'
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
  /** Remove an entry, its links and its canvas positions. */
  deleteCodexEntry: (id: Id) => void
  /**
   * Link any two cards (entries and chapters alike), optionally between
   * given sides. The label may be empty.
   * @returns the new id, or null for a self-link, a missing card, or a pair
   * that's already linked (either way round).
   */
  addRelationship: (from: Id, to: Id, label: string, sides?: Pick<Relationship, 'fromSide' | 'toSide'>) => Id | null
  /** Change a relationship's label or direction. */
  updateRelationship: (id: Id, patch: Partial<Omit<Relationship, 'id'>>) => void
  deleteRelationship: (id: Id) => void
  /** Add a note to the canvas; returns its id. */
  addNote: (text?: string) => Id
  updateNote: (id: Id, text: string) => void
  /** Remove a note, its links and its canvas positions. */
  deleteNote: (id: Id) => void
  /** Add a region at a place on the canvas; returns its id. */
  addRegion: (box: { x: number; y: number; w: number; h: number }, label?: string) => Id
  updateRegion: (id: Id, patch: Partial<Omit<CanvasRegion, 'id'>>) => void
  /** Move and resize a region as one change. */
  setRegionBox: (id: Id, box: { x: number; y: number; w: number; h: number }) => void
  /** Remove a region (the cards in it stay). */
  deleteRegion: (id: Id) => void
  /** Teach the spellchecker a word for this project only. No-op if already there. */
  addToProjectDictionary: (word: string) => void
  /** Remember that a spotted word isn't a name, so it isn't offered for the codex again. */
  markNotAName: (name: string) => void
  /** Place a card in the free layout. */
  setCardPosition: (id: Id, pos: { x: number; y: number }) => void
  /** Organize the canvas by chapter, or go back to the free layout (which organizing never changes). */
  setOrganized: (organized: boolean) => void
  /**
   * Give a card (entry or chapter) an image, or remove it (null). Images no
   * card uses any more are dropped from the project.
   */
  setCardImage: (cardId: Id, image: { id: Id; data: string } | null) => void
  /**
   * Place several cards at once (a group drag) as one change, in the free
   * layout or (`organized`) the storyline's. One change means one undo step,
   * and no card is left at its old position for the canvas to snap back to.
   */
  placeCards: (positions: Record<Id, { x: number; y: number }>, organized?: boolean) => void
  /** Replace the writing goals. Empty fields remove that goal. */
  setGoals: (goals: WritingGoals) => void
  /** Add `words` (may be negative) to the writing log for `day` (`YYYY-MM-DD`). */
  logWords: (day: string, words: number) => void
}

const AUTOSAVE_MS = 1500
let saveTimer: ReturnType<typeof setTimeout> | undefined

/** A canvas layout without one card's positions (it was deleted). */
function withoutCard(canvas: CanvasLayout, id: Id): CanvasLayout {
  const { [id]: _free, ...positions } = canvas.positions
  const { [id]: _organized, ...organizedPositions } = canvas.organizedPositions ?? {}
  return { ...canvas, positions, organizedPositions }
}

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
        const relationships = p.relationships.filter((r) => r.from !== id && r.to !== id)
        return { ...p, chapters, relationships, chapterOrder: p.chapterOrder.filter((c) => c !== id), canvas: withoutCard(p.canvas, id) }
      })
    },

    upsertCodexEntry(entry) {
      mutate((p) => ({ ...p, codex: { ...p.codex, [entry.id]: entry } }))
    },

    deleteCodexEntry(id) {
      mutate((p) => {
        const { [id]: _removed, ...codex } = p.codex
        const relationships = p.relationships.filter((r) => r.from !== id && r.to !== id)
        return { ...p, codex, relationships, canvas: withoutCard(p.canvas, id) }
      })
    },

    addRelationship(from, to, label, sides = {}) {
      const { project } = get()
      const text = label.trim()
      const exists = (id: Id) => !!(project.codex[id] || project.chapters[id] || project.notes?.[id])
      if (from === to || !exists(from) || !exists(to)) return null
      // One link per pair: links have no direction, so B to A duplicates A to B.
      if (project.relationships.some((r) => (r.from === from && r.to === to) || (r.from === to && r.to === from))) return null
      const id = newId('rel')
      const { fromSide, toSide } = sides
      mutate((p) => ({ ...p, relationships: [...p.relationships, { id, from, to, label: text, ...(fromSide && { fromSide }), ...(toSide && { toSide }) }] }))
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

    addNote(text = '') {
      const id = newId('nt')
      mutate((p) => ({ ...p, notes: { ...p.notes, [id]: { id, text } } }))
      return id
    },

    updateNote(id, text) {
      mutate((p) => (p.notes?.[id] ? { ...p, notes: { ...p.notes, [id]: { ...p.notes[id], text } } } : p))
    },

    deleteNote(id) {
      mutate((p) => {
        const { [id]: _removed, ...notes } = p.notes ?? {}
        const relationships = p.relationships.filter((r) => r.from !== id && r.to !== id)
        return { ...p, notes, relationships, canvas: withoutCard(p.canvas, id) }
      })
    },

    addRegion(box, label = '') {
      const id = newId('rg')
      mutate((p) => ({
        ...p,
        regions: { ...p.regions, [id]: { id, label, color: 'plain', size: { w: box.w, h: box.h } } },
        canvas: { ...p.canvas, positions: { ...p.canvas.positions, [id]: { x: box.x, y: box.y } } },
      }))
      return id
    },

    updateRegion(id, patch) {
      mutate((p) => (p.regions?.[id] ? { ...p, regions: { ...p.regions, [id]: { ...p.regions[id], ...patch } } } : p))
    },

    setRegionBox(id, box) {
      mutate((p) =>
        p.regions?.[id]
          ? {
              ...p,
              regions: { ...p.regions, [id]: { ...p.regions[id], size: { w: box.w, h: box.h } } },
              canvas: { ...p.canvas, positions: { ...p.canvas.positions, [id]: { x: box.x, y: box.y } } },
            }
          : p,
      )
    },

    deleteRegion(id) {
      mutate((p) => {
        const { [id]: _removed, ...regions } = p.regions ?? {}
        return { ...p, regions, canvas: withoutCard(p.canvas, id) }
      })
    },

    markNotAName(name) {
      if (get().project.notNames?.some((n) => n.toLowerCase() === name.toLowerCase())) return
      mutate((p) => ({ ...p, notNames: [...(p.notNames ?? []), name].sort() }))
    },

    addToProjectDictionary(word) {
      if (get().project.dictionary?.includes(word)) return
      mutate((p) => ({ ...p, dictionary: [...(p.dictionary ?? []), word].sort() }))
    },

    setCardPosition(id, pos) {
      mutate((p) => ({ ...p, canvas: { ...p.canvas, positions: { ...p.canvas.positions, [id]: pos } } }))
    },

    setOrganized(organized) {
      mutate((p) => ({ ...p, canvas: { ...p.canvas, organized } }))
    },

    setCardImage(cardId, image) {
      mutate((p) => {
        const images = { ...p.images, ...(image && { [image.id]: image.data }) }
        const imageId = image?.id
        const codex = p.codex[cardId] ? { ...p.codex, [cardId]: { ...p.codex[cardId], image: imageId } } : p.codex
        const chapters = p.chapters[cardId] ? { ...p.chapters, [cardId]: { ...p.chapters[cardId], image: imageId } } : p.chapters
        // Keep only images some card still shows.
        const used = new Set([...Object.values(codex), ...Object.values(chapters)].map((c) => c.image).filter(Boolean))
        return { ...p, codex, chapters, images: Object.fromEntries(Object.entries(images).filter(([id]) => used.has(id))) }
      })
    },

    placeCards(positions, organized = false) {
      if (Object.keys(positions).length === 0) return
      mutate((p) =>
        organized
          ? { ...p, canvas: { ...p.canvas, organizedPositions: { ...p.canvas.organizedPositions, ...positions } } }
          : { ...p, canvas: { ...p.canvas, positions: { ...p.canvas.positions, ...positions } } },
      )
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
