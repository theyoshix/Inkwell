/**
 * Scenes inside chapters: a chapter's text split at its scene breaks, each
 * scene with a key, a one-line summary (`Chapter.sceneSummaries`), its text
 * and word count. Pure, so the outline, timeline and cast strip share it.
 */
import type { JSONContent } from '@tiptap/react'
import type { Chapter, CodexEntry, Id } from '@/domain/types'
import { fallbackSceneId, SCENE_BREAK } from '@/features/editor/sceneBreak'
import { mentionCount } from '@/lib/text/mentions'
import { countWords, docToText } from '@/lib/text/words'

/** The key of the scene before a chapter's first break. */
export const OPENING_SCENE = 'opening'

/** One scene of a chapter. */
export interface Scene {
  /** `opening`, or the id of the break it follows. */
  key: string
  /** Its place in the chapter, from 1. */
  number: number
  summary: string
  /** Plain text, one paragraph per line. */
  text: string
  words: number
}

const cache = new WeakMap<JSONContent, Omit<Scene, 'summary'>[]>()

/** The scenes in a chapter's content (summaries not filled in). */
function split(content: JSONContent): Omit<Scene, 'summary'>[] {
  const known = cache.get(content)
  if (known) return known
  const parts: { key: string; nodes: JSONContent[] }[] = [{ key: OPENING_SCENE, nodes: [] }]
  let ordinal = 0
  for (const node of content.content ?? []) {
    if (node.type === SCENE_BREAK) {
      ordinal++
      parts.push({ key: (node.attrs?.id as string | undefined) || fallbackSceneId(ordinal), nodes: [] })
    } else parts[parts.length - 1].nodes.push(node)
  }
  // A chapter that opens with a break has no opening scene.
  if (parts.length > 1 && parts[0].nodes.length === 0) parts.shift()
  const scenes = parts.map((p, i) => {
    const text = docToText({ type: 'doc', content: p.nodes })
    return { key: p.key, number: i + 1, text, words: countWords(text) }
  })
  cache.set(content, scenes)
  return scenes
}

/** A chapter's scenes, in order, with their summaries. A chapter without breaks is one scene. */
export function chapterScenes(chapter: Pick<Chapter, 'content' | 'sceneSummaries'>): Scene[] {
  return split(chapter.content).map((s) => ({ ...s, summary: chapter.sceneSummaries?.[s.key] ?? '' }))
}

/** A scene's name for lists: "Scene 2", with its summary if it has one. */
export function sceneLabel(scene: Pick<Scene, 'number' | 'summary'>): string {
  return scene.summary.trim() ? `Scene ${scene.number}: ${scene.summary.trim()}` : `Scene ${scene.number}`
}

/**
 * Which scene a position in a chapter's document falls in, counting the
 * breaks before it (0 is the first scene). `breaksBefore` comes from the
 * editor, so the answer matches `chapterScenes` numbering less the opening
 * scene when a chapter opens with a break.
 */
export function sceneIndexAt(content: JSONContent, breaksBefore: number): number {
  const first = content.content?.[0]
  return first?.type === SCENE_BREAK ? Math.max(0, breaksBefore - 1) : breaksBefore
}

/**
 * Who and what a scene mentions: entry ids by mentions, most first. Whoever
 * it's seen through (`pov`) is in it even unnamed, as an "I" would be.
 */
export function sceneCast(scene: Pick<Scene, 'text'>, codex: Record<Id, CodexEntry>, pov?: Id): Id[] {
  const found: [Id, number][] = []
  for (const e of Object.values(codex)) {
    const n = Math.max(mentionCount([e.name, ...e.aliases], scene.text), e.id === pov ? 1 : 0)
    if (n > 0) found.push([e.id, n])
  }
  return found.sort((a, b) => b[1] - a[1]).map(([id]) => id)
}

/** Summaries with one scene's changed; an empty summary is removed. */
export function withSummary(summaries: Record<string, string> | undefined, key: string, summary: string): Record<string, string> {
  const { [key]: _old, ...rest } = summaries ?? {}
  return summary.trim() ? { ...rest, [key]: summary } : rest
}
