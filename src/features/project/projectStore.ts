import { kindInfo, kindNoun } from '@/domain/kinds'
import { create } from 'zustand'
import { usedImagesOnly } from '@/domain/images'
import type { CanvasLayout, CanvasRegion, Chapter, CodexEntry, CompanionMemory, Id, IdeasBoard, Project, Relationship, WritingGoals } from '@/domain/types'
import { newId } from '@/domain/types'
import { carryOn, emptyHistory, record, redo as redoStep, settle, undo as undoStep, type History } from './history'
import { backupDue, backupName, fromBackup, toBackup } from './backups'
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
  /** Undo and redo (see history.ts). Cleared when another project is opened. */
  history: History

  /** Undo the last change outside the prose. False when there's nothing to undo. */
  undo: () => boolean
  /** Redo the last undone change. False when there's nothing to redo. */
  redo: () => boolean
  /** Let the next change join the last step (a new card, then the name it's given). */
  carryOnStep: () => void
  /** Stop the last step carrying on (a new card kept without a name). */
  settleStep: () => void
  /** Bring back a backup of this project (see backups.ts), as one undo step. */
  restoreBackup: (backup: Project) => void

  openProject: () => Promise<void>
  /**
   * Open the project or series in a folder chosen before (the project
   * library). Resolves false if the writer cancelled unlocking it.
   */
  openFolder: (dir: string) => Promise<boolean>
  /**
   * Open another book of the open book's series: this one is saved first (and
   * stays open if that fails), the other saved once opened (so the series
   * reopens it next time). Throws when saving this one or opening fails.
   */
  openBook: (bookId: Id) => Promise<void>
  /** Start a new project. `location` null keeps it in memory until "Save as…". */
  createProject: (project: Project, location: string | null) => Promise<void>
  saveNow: () => Promise<void>
  /** Save now if there are changes the autosave hasn't written yet (closing, leaving the window). */
  saveIfDirty: () => Promise<void>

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
  /** Replace what the companion remembers about this book (features/memory). Not an undo step: undo never brings a memory back. */
  setMemories: (memories: CompanionMemory[]) => void
  /** Keep this book's companion conversation between sessions, or stop (features/memory/keptChat.ts). */
  setKeepChat: (on: boolean) => void
  /**
   * Add to the cuttings or mark one (features/cuttings/cuttings.ts). Not an undo step:
   * the page's own undo brings the words back, and the drawer keeps its copy.
   * (Deleting one is a step, through `change`.)
   */
  setCuttings: (fn: (project: Project) => Project) => void
  updateNote: (id: Id, text: string) => void
  /** Remove a note, its links and its canvas positions. */
  deleteNote: (id: Id) => void
  /**
   * Change the ideas board (see features/ideas/ideas.ts for the changes).
   * @param step - What it's called for undo, and a merge key for repeated small changes.
   */
  updateIdeas: (fn: (board: IdeasBoard) => IdeasBoard, step: { label: string; key?: string }) => void
  /**
   * Change the project with a pure function (plot threads, structure beats; see
   * features/threads and features/structure), as one undo step.
   */
  change: (fn: (project: Project) => Project, step: { label: string; key?: string }) => void
  /** Add a region at a place on the canvas; returns its id. */
  addRegion: (box: { x: number; y: number; w: number; h: number }, label?: string) => Id
  updateRegion: (id: Id, patch: Partial<Omit<CanvasRegion, 'id'>>) => void
  /** Give a region a map (an image, added to the project), sized to fit it, or take its map off (null). */
  setRegionMap: (id: Id, map: { id: Id; data: string } | null, size?: { w: number; h: number }) => void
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

/** Autosave: this long after the last change… */
export const AUTOSAVE_MS = 1500
/** …but never later than this after the first unsaved one, however steadily you type. */
export const AUTOSAVE_MAX_MS = 10_000
let saveTimer: ReturnType<typeof setTimeout> | undefined
// When the oldest change not yet saved was made (0: none waiting).
let pendingSince = 0
// The save writing now (and any queued after it); saves never overlap.
let saveChain: Promise<void> = Promise.resolve()
// When this session last wrote a backup of the open project (null: not yet, so the first save writes one).
let lastBackupAt: number | null = null

/** A canvas layout without one card's positions (it was deleted). */
function withoutCard(canvas: CanvasLayout, id: Id): CanvasLayout {
  const { [id]: _free, ...positions } = canvas.positions
  const { [id]: _organized, ...organizedPositions } = canvas.organizedPositions ?? {}
  return { ...canvas, positions, organizedPositions }
}

/** What a change is called for undo ("Undo delete chapter"), and its merge key; false = not undoable (prose, logs). */
type StepInfo = { label: string; key?: string } | false

// Changes made in the same synchronous action join one undo step.
let tickOpen = false

/**
 * The open project and every change to it. All edits go through `mutate`,
 * which records an undo step and schedules an autosave 1.5 s after the last change
 * (and no more than 10 s after the first unsaved one, for steady typing).
 */
export const useProjectStore = create<ProjectState>()((set, get) => {
  const scheduleSave = () => {
    clearTimeout(saveTimer)
    const now = Date.now()
    if (!pendingSince) pendingSince = now
    const wait = Math.max(0, Math.min(AUTOSAVE_MS, pendingSince + AUTOSAVE_MAX_MS - now))
    saveTimer = setTimeout(() => void get().saveNow(), wait)
  }

  /** Apply a change to the project, record it for undo (unless `step` is false), and schedule an autosave. */
  const mutate = (fn: (p: Project) => Project, step: StepInfo) => {
    set((s) => {
      const project = fn(s.project)
      if (project === s.project) return {}
      const history = step ? record(s.history, s.project, step.label, { key: step.key, now: Date.now(), sameTick: tickOpen }) : s.history
      return { project, history, saveState: s.location ? 'dirty' : 'unsaved' }
    })
    if (step && !tickOpen) {
      tickOpen = true
      queueMicrotask(() => (tickOpen = false))
    }
    scheduleSave()
  }

  /** Show an undone or redone project. */
  const travel = (result: { project: Project; history: History } | null): boolean => {
    if (!result) return false
    set((s) => ({ project: result.project, history: result.history, saveState: s.location ? 'dirty' : 'unsaved' }))
    scheduleSave()
    return true
  }

  /** Save the open project now if it has changes waiting for the autosave (after any save already writing). */
  const saveBeforeLeaving = async () => {
    await saveChain
    const { location, saveState } = get()
    if (location && saveState === 'dirty') await get().saveNow()
  }

  /** One save: what's open when it runs. */
  const writeOnce = async () => {
    const { project, location } = get()
    if (!location) return // sample project: nowhere to write yet
    clearTimeout(saveTimer)
    pendingSince = 0
    set({ saveState: 'saving' })
    try {
      await projectRepository.save(project, location)
      // Changes made while it was writing aren't in this save: still dirty (their autosave is scheduled).
      set((s) => ({ saveState: s.project === project ? 'saved' : 'dirty', saveError: undefined }))
      // A backup now and then (and at the first save after opening). A failed backup never fails the save.
      const now = Date.now()
      if (backupDue(lastBackupAt, now)) {
        lastBackupAt = now
        void projectRepository.writeBackup(location, backupName(new Date(now)), toBackup(project)).catch(() => {
          lastBackupAt = null
        })
      }
    } catch (err) {
      set({ saveState: 'error', saveError: String(err) })
    }
  }

  return {
    project: createSampleProject(),
    location: null,
    saveState: 'unsaved',
    history: emptyHistory(),

    undo: () => travel(undoStep(get().history, get().project)),
    redo: () => travel(redoStep(get().history, get().project)),
    carryOnStep: () => set((s) => ({ history: carryOn(s.history) })),
    settleStep: () => set((s) => ({ history: settle(s.history) })),
    restoreBackup: (backup) => mutate((p) => fromBackup(backup, p), { label: 'restore a backup' }),

    async openProject() {
      // Changes not yet autosaved go to the project being left, not nowhere
      // (first: reopening the same project then reads them back).
      await saveBeforeLeaving()
      const result = await projectRepository.pickAndOpen()
      if (!result) return
      clearTimeout(saveTimer)
      lastBackupAt = null
      set({ project: result.project, location: result.location, saveState: 'saved', saveError: undefined, history: emptyHistory() })
    },

    async openFolder(dir) {
      // Changes not yet autosaved go to the project being left, not nowhere
      // (first: reopening the same project then reads them back).
      await saveBeforeLeaving()
      const result = await projectRepository.openFolder(dir)
      if (!result) return false
      clearTimeout(saveTimer)
      lastBackupAt = null
      set({ project: result.project, location: result.location, saveState: 'saved', saveError: undefined, history: emptyHistory() })
      return true
    },

    async openBook(bookId) {
      const { project, location } = get()
      if (!location || !project.series || bookId === project.id) return
      clearTimeout(saveTimer)
      await get().saveNow()
      if (get().saveState === 'error') throw new Error(`This book couldn't be saved, so it stays open: ${get().saveError ?? 'unknown error'}`)
      const result = await projectRepository.openBook(location, bookId)
      lastBackupAt = null
      set({ project: result.project, location: result.location, saveState: 'dirty', saveError: undefined, history: emptyHistory() })
      // Saved straight away, so the series remembers it as the book open last.
      await get().saveNow()
    },

    async createProject(project, location) {
      clearTimeout(saveTimer)
      lastBackupAt = null
      set({ project, location, saveState: location ? 'dirty' : 'unsaved', saveError: undefined, history: emptyHistory() })
      await get().saveNow()
    },

    saveIfDirty: () => saveBeforeLeaving(),

    saveNow() {
      // One save at a time: two writing the same files at once could mix them.
      const run = saveChain.then(writeOnce)
      saveChain = run
      return run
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
      }), { label: 'add chapter' })
      return id
    },

    updateChapter(id, patch) {
      // The editor saves prose and word counts as you type; its own undo covers those.
      const proseOnly = Object.keys(patch).every((k) => k === 'content' || k === 'wordCount')
      mutate((p) => ({ ...p, chapters: { ...p.chapters, [id]: { ...p.chapters[id], ...patch } } }), proseOnly ? false : { label: 'edit chapter', key: `chapter:${id}` })
    },

    moveChapter(id, toIndex) {
      mutate((p) => {
        const order = p.chapterOrder.filter((c) => c !== id)
        order.splice(Math.max(0, Math.min(toIndex, order.length)), 0, id)
        return { ...p, chapterOrder: order }
      }, { label: 'move chapter' })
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
      }, { label: 'delete chapter' })
    },

    upsertCodexEntry(entry) {
      const isNew = !get().project.codex[entry.id]
      const noun = kindNoun(kindInfo(get().project, entry.kind))
      mutate((p) => ({ ...p, codex: { ...p.codex, [entry.id]: entry } }), { label: isNew ? `add ${noun}` : `edit ${noun}`, key: `entry:${entry.id}` })
    },

    deleteCodexEntry(id) {
      mutate((p) => {
        const { [id]: _removed, ...codex } = p.codex
        const relationships = p.relationships.filter((r) => r.from !== id && r.to !== id)
        return { ...p, codex, relationships, canvas: withoutCard(p.canvas, id) }
      }, { label: `delete ${get().project.codex[id] ? kindNoun(kindInfo(get().project, get().project.codex[id].kind)) : 'entry'}` })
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
      mutate((p) => ({ ...p, relationships: [...p.relationships, { id, from, to, label: text, ...(fromSide && { fromSide }), ...(toSide && { toSide }) }] }), { label: 'link cards' })
      return id
    },

    updateRelationship(id, patch) {
      mutate((p) => ({
        ...p,
        relationships: p.relationships.map((r) => (r.id === id ? { ...r, ...patch, label: (patch.label ?? r.label).trim() } : r)),
      }), { label: 'edit link', key: `link:${id}` })
    },

    deleteRelationship(id) {
      mutate((p) => ({ ...p, relationships: p.relationships.filter((r) => r.id !== id) }), { label: 'remove link' })
    },

    setMemories(memories) {
      mutate((p) => ({ ...p, memories: memories.length ? memories : undefined }), false)
    },

    setKeepChat(on) {
      mutate((p) => (!!p.keepChat === on ? p : { ...p, keepChat: on || undefined }), false)
    },

    addNote(text = '') {
      const id = newId('nt')
      mutate((p) => ({ ...p, notes: { ...p.notes, [id]: { id, text } } }), { label: 'add note' })
      return id
    },

    updateNote(id, text) {
      mutate((p) => (p.notes?.[id] ? { ...p, notes: { ...p.notes, [id]: { ...p.notes[id], text } } } : p), { label: 'edit note', key: `note:${id}` })
    },

    deleteNote(id) {
      mutate((p) => {
        const { [id]: _removed, ...notes } = p.notes ?? {}
        const relationships = p.relationships.filter((r) => r.from !== id && r.to !== id)
        return { ...p, notes, relationships, canvas: withoutCard(p.canvas, id) }
      }, { label: 'delete note' })
    },

    change(fn, step) {
      mutate((p) => fn(p), step)
    },

    updateIdeas(fn, step) {
      mutate((p) => {
        const board = p.ideas ?? { cards: {}, positions: {}, links: [] }
        const next = fn(board)
        return next === board ? p : { ...p, ideas: next }
      }, step)
    },

    addRegion(box, label = '') {
      const id = newId('rg')
      mutate((p) => ({
        ...p,
        regions: { ...p.regions, [id]: { id, label, color: 'plain', size: { w: box.w, h: box.h } } },
        canvas: { ...p.canvas, positions: { ...p.canvas.positions, [id]: { x: box.x, y: box.y } } },
      }), { label: 'add region' })
      return id
    },

    updateRegion(id, patch) {
      mutate((p) => (p.regions?.[id] ? { ...p, regions: { ...p.regions, [id]: { ...p.regions[id], ...patch } } } : p), { label: 'edit region', key: `region:${id}` })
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
        { label: 'move region' },
      )
    },

    deleteRegion(id) {
      mutate((p) => {
        const { [id]: _removed, ...regions } = p.regions ?? {}
        // Its map goes with it (undo brings both back).
        const next = { ...p, regions, canvas: withoutCard(p.canvas, id) }
        return { ...next, images: usedImagesOnly(next) }
      }, { label: 'delete region' })
    },

    setRegionMap(id, map, size) {
      mutate((p) => {
        const region = p.regions?.[id]
        if (!region) return p
        const images = { ...p.images, ...(map && { [map.id]: map.data }) }
        const { map: _old, mapStrength: _strength, ...plain } = region
        const changed = map ? { ...region, map: map.id, size: size ?? region.size } : plain
        const next = { ...p, images, regions: { ...p.regions, [id]: changed } }
        return { ...next, images: usedImagesOnly(next) }
      }, { label: map ? 'set map' : 'remove map' })
    },

    setCuttings(fn) {
      mutate(fn, false)
      // What could be redone was before this passage was cut, and would lose it.
      set((s) => ({ history: { ...s.history, future: [] } }))
    },

    markNotAName(name) {
      if (get().project.notNames?.some((n) => n.toLowerCase() === name.toLowerCase())) return
      mutate((p) => ({ ...p, notNames: [...(p.notNames ?? []), name].sort() }), { label: 'mark not a name' })
    },

    addToProjectDictionary(word) {
      if (get().project.dictionary?.includes(word)) return
      mutate((p) => ({ ...p, dictionary: [...(p.dictionary ?? []), word].sort() }), false)
    },

    setCardPosition(id, pos) {
      mutate((p) => ({ ...p, canvas: { ...p.canvas, positions: { ...p.canvas.positions, [id]: pos } } }), { label: 'move card' })
    },

    setOrganized(organized) {
      mutate((p) => ({ ...p, canvas: { ...p.canvas, organized } }), { label: organized ? 'turn on Storyline' : 'turn off Storyline' })
    },

    setCardImage(cardId, image) {
      mutate((p) => {
        const images = { ...p.images, ...(image && { [image.id]: image.data }) }
        const imageId = image?.id
        const codex = p.codex[cardId] ? { ...p.codex, [cardId]: { ...p.codex[cardId], image: imageId } } : p.codex
        const chapters = p.chapters[cardId] ? { ...p.chapters, [cardId]: { ...p.chapters[cardId], image: imageId } } : p.chapters
        // Keep only images something still shows (faces, strips, maps).
        const next = { ...p, codex, chapters, images }
        return { ...next, images: usedImagesOnly(next) }
      }, { label: image ? 'set image' : 'remove image' })
    },

    placeCards(positions, organized = false) {
      if (Object.keys(positions).length === 0) return
      mutate((p) =>
        organized
          ? { ...p, canvas: { ...p.canvas, organizedPositions: { ...p.canvas.organizedPositions, ...positions } } }
          : { ...p, canvas: { ...p.canvas, positions: { ...p.canvas.positions, ...positions } } },
        { label: Object.keys(positions).length > 1 ? 'move cards' : 'move card' },
      )
    },

    setGoals(goals) {
      const clean: WritingGoals = {}
      if (goals.projectWords && goals.projectWords > 0) clean.projectWords = Math.round(goals.projectWords)
      if (goals.dailyWords && goals.dailyWords > 0) clean.dailyWords = Math.round(goals.dailyWords)
      if (goals.deadline) clean.deadline = goals.deadline
      mutate((p) => ({ ...p, goals: clean }), { label: 'change goals', key: 'goals' })
    },

    logWords(day, words) {
      if (!words) return
      mutate((p) => ({ ...p, writingLog: { ...p.writingLog, [day]: (p.writingLog?.[day] ?? 0) + words } }), false)
    },
  }
})
