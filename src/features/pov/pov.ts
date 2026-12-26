/**
 * Point of view: whose eyes a chapter is seen through, and any scene of it
 * that's seen through someone else's. Always a codex entry, by id. One that
 * has since been deleted counts as nobody, so undoing the delete brings the
 * point of view back with it. Pure, so the cards, outline, page and companion
 * share it.
 */
import { isBuiltinKind } from '@/domain/kinds'
import type { Chapter, CodexEntry, Id, Project } from '@/domain/types'
import { chapterScenes, sceneLabel } from '@/features/scenes/scenes'

type Seen = Pick<Chapter, 'pov' | 'scenePov'>
type Codex = Record<Id, CodexEntry>

/**
 * Whose eyes were chosen for a chapter, or for one scene of it by key
 * (undefined for a scene that follows its chapter).
 */
export function povOf(chapter: Seen, codex: Codex, sceneKey?: string): CodexEntry | undefined {
  const id = sceneKey === undefined ? chapter.pov : chapter.scenePov?.[sceneKey]
  return id ? codex[id] : undefined
}

/** Whose eyes a scene is really seen through: its own choice, else its chapter's. */
export function sceneEyes(chapter: Seen, codex: Codex, sceneKey: string): CodexEntry | undefined {
  return povOf(chapter, codex, sceneKey) ?? povOf(chapter, codex)
}

/** Everyone a chapter is seen through, in the order its scenes come, each once. */
export function chapterPovs(chapter: Seen & Pick<Chapter, 'content'>, codex: Codex): CodexEntry[] {
  const own = povOf(chapter, codex)
  if (!chapter.scenePov) return own ? [own] : []
  const seen = chapterScenes(chapter).flatMap((s) => sceneEyes(chapter, codex, s.key) ?? [])
  return [...new Set(seen)]
}

/** Choose whose eyes a chapter (or one scene, by key) is seen through; null for nobody's, or a scene that follows its chapter. */
export function setPov(project: Project, chapterId: Id, entryId: Id | null, sceneKey?: string): Project {
  const chapter = project.chapters[chapterId]
  if (!chapter) return project
  const next: Chapter = { ...chapter }
  if (sceneKey === undefined) {
    if (entryId) next.pov = entryId
    else delete next.pov
  } else {
    const { [sceneKey]: _old, ...rest } = chapter.scenePov ?? {}
    const all = entryId ? { ...rest, [sceneKey]: entryId } : rest
    if (Object.keys(all).length) next.scenePov = all
    else delete next.scenePov
  }
  return { ...project, chapters: { ...project.chapters, [chapterId]: next } }
}

/**
 * Who a point of view can be picked from: whoever already has one in the book
 * (most chapters first), then the other characters, then entries of the
 * book's own kinds (a ship, a god). Unnamed entries are left out.
 */
export function povChoices(project: Pick<Project, 'chapters' | 'codex'>): CodexEntry[] {
  const uses = new Map<Id, number>()
  for (const c of Object.values(project.chapters)) for (const e of chapterPovs(c, project.codex)) uses.set(e.id, (uses.get(e.id) ?? 0) + 1)
  const rank = (e: CodexEntry) => (uses.has(e.id) ? 0 : e.kind === 'character' ? 1 : 2)
  return Object.values(project.codex)
    .filter((e) => e.name.trim() && (uses.has(e.id) || e.kind === 'character' || !isBuiltinKind(e.kind)))
    .sort((a, b) => rank(a) - rank(b) || (uses.get(b.id) ?? 0) - (uses.get(a.id) ?? 0) || a.name.localeCompare(b.name))
}

/** What the companion is told about a chapter's point of view. */
export interface PovContext {
  /** Whose eyes, by id: their entries are always worth sending ("I" never says a name). */
  ids: Id[]
  /** One line: "Mira; Scene 2: The bridge, Voss". */
  text: string
}

/** A chapter's point of view for the companion; undefined when none is chosen. */
export function povContext(chapter: Chapter, codex: Codex): PovContext | undefined {
  const povs = chapterPovs(chapter, codex)
  if (!povs.length) return undefined
  const name = (e: CodexEntry) => e.name.trim() || 'someone unnamed'
  const own = povOf(chapter, codex)
  const scenes = chapterScenes(chapter).flatMap((s) => {
    const e = povOf(chapter, codex, s.key)
    return e && e !== own ? [`${sceneLabel(s)}, ${name(e)}`] : []
  })
  return { ids: povs.map((e) => e.id), text: [...(own ? [name(own)] : []), ...scenes].join('; ') }
}
