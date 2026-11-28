/**
 * Core domain model. Everything persisted to disk is described here, so the
 * on-disk format and the UI never drift apart.
 */
import type { JSONContent } from '@tiptap/react'

/** Stable identifier for chapters, codex entries, relationships and projects (e.g. `ch_1a2b3c4d`). */
export type Id = string

/** Where a chapter is in the writing process. Drives the binder's status dot. */
export type ChapterStatus = 'draft' | 'revising' | 'done'

/** Intended emotional tone of a chapter. Optional; passed to Lunaris as context. */
export type ChapterMood =
  | 'tense'
  | 'melancholy'
  | 'euphoric'
  | 'mysterious'
  | 'dread'
  | 'wonder'

/** One chapter of the manuscript. Its `content` is saved to its own file on disk. */
export interface Chapter {
  id: Id
  title: string
  synopsis: string
  status: ChapterStatus
  mood?: ChapterMood
  /** TipTap document. Stored as JSON (not HTML) so it round-trips losslessly. */
  content: JSONContent
  wordCount: number
}

/** Anything the AI and the writer can reference: people, things, places, lore. */
export type CodexKind = 'character' | 'item' | 'location' | 'faction' | 'lore'

/**
 * A codex entry: a character, item, place, faction or piece of lore.
 * The context engine sends relevant entries to Lunaris (see buildContext).
 */
export interface CodexEntry {
  id: Id
  kind: CodexKind
  name: string
  /** Other names the entry is mentioned by in prose (nicknames, titles). */
  aliases: string[]
  summary: string
  /** Free-form details, e.g. "Voice & Tone", "Ruling Power", "Climate". */
  fields: Record<string, string>
  /** Always include in AI context, regardless of mentions. */
  pinned?: boolean
}

/** A labelled link between two codex entries, drawn as an edge on the canvas. */
export interface Relationship {
  id: Id
  from: Id
  to: Id
  label: string
}

/** Where cards sit on the workspace canvas. Missing ids get auto-placed. */
export interface CanvasLayout {
  positions: Record<Id, { x: number; y: number }>
}

/** A whole project as held in memory. See repository.ts for how it's split into files on disk. */
export interface Project {
  formatVersion: 2
  id: Id
  title: string
  author: string
  /** Manuscript order. Chapter bodies live in their own files on disk. */
  chapterOrder: Id[]
  chapters: Record<Id, Chapter>
  codex: Record<Id, CodexEntry>
  relationships: Relationship[]
  canvas: CanvasLayout
  /** Words the spellchecker accepts in this project only (invented names, slang). */
  dictionary?: string[]
}

/**
 * Create a short random id.
 *
 * @param prefix - Type tag, e.g. `ch` (chapter), `cx` (codex), `prj` (project).
 * @returns e.g. `ch_1a2b3c4d`.
 */
export function newId(prefix: string): Id {
  return `${prefix}_${crypto.randomUUID().slice(0, 8)}`
}
