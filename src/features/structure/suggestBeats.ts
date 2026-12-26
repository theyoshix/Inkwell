/**
 * The companion suggesting which chapter hits which beat: the prompt (chapter
 * titles, synopses and scene summaries, never the prose) and reading the
 * reply. Suggestions are only offered; the writer places each one.
 */
import type { Id, Project } from '@/domain/types'
import type { ChatMessage } from '@/features/ai/providers'
import { extractJson } from '@/features/proofread/proofread'
import { chapterScenes } from '@/features/scenes/scenes'
import { beatName, chapterPositions, percent, type Structure } from './structures'

/** One suggestion: a chapter for a beat, and why. */
export interface BeatSuggestion {
  beatId: string
  chapterId: Id
  why: string
}

/** Longest synopsis or scene summary sent, in characters. */
const SUMMARY_MAX = 400

const clip = (text: string) => {
  const t = text.trim().replace(/\s+/g, ' ')
  return t.length > SUMMARY_MAX ? `${t.slice(0, SUMMARY_MAX - 1)}…` : t
}

/** The messages asking which chapter hits each beat of `structure`. */
export function beatMessages(project: Project, structure: Structure): ChatMessage[] {
  const at = chapterPositions(project)
  const chapters = project.chapterOrder.flatMap((id, i) => {
    const c = project.chapters[id]
    if (!c) return []
    const scenes = chapterScenes(c).filter((s) => s.summary.trim())
    const lines = [`${i + 1}. "${c.title}" (at ${percent(at[id] ?? 0)} of the book)`]
    if (c.synopsis.trim()) lines.push(`   Synopsis: ${clip(c.synopsis)}`)
    for (const s of scenes) lines.push(`   Scene ${s.number}: ${clip(s.summary)}`)
    return [lines.join('\n')]
  })
  const system = [
    'You help a novelist see the shape of their book. Given its chapters and a story structure, say which chapter hits each beat, from what the chapters are about rather than where they fall.',
    "Leave out beats no chapter clearly hits yet; a draft often doesn't have them all. A chapter may hit more than one beat.",
    'Reply with only a JSON array and no other text. Each item: {"beat": "the beat id", "chapter": the chapter number, "why": "a short reason, under 20 words"}',
  ].join('\n')
  const user = [
    `Structure: ${structure.name}. Its beats:`,
    ...structure.beats.map((b) => `- ${b.id}: ${beatName(b)}${b.about.trim() ? `, ${b.about}` : ''} (usually around ${percent(b.at)})`),
    '',
    'Chapters:',
    ...chapters,
  ].join('\n')
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ]
}

/**
 * Read the model's reply: one suggestion per beat of `structure` (the first
 * given), for chapters that exist. Throws when the reply isn't JSON.
 */
export function parseBeatSuggestions(reply: string, project: Project, structure: Structure): BeatSuggestion[] {
  const data = extractJson(reply)
  const list = Array.isArray(data) ? data : []
  const beats = new Set(structure.beats.map((b) => b.id))
  const out = new Map<string, BeatSuggestion>()
  for (const item of list) {
    if (!item || typeof item !== 'object') continue
    const { beat, chapter, why } = item as { beat?: unknown; chapter?: unknown; why?: unknown }
    const number = typeof chapter === 'string' ? Number.parseInt(chapter, 10) : chapter
    if (typeof beat !== 'string' || !beats.has(beat) || out.has(beat) || typeof number !== 'number' || !Number.isInteger(number)) continue
    const chapterId = project.chapterOrder[number - 1]
    if (!chapterId || !project.chapters[chapterId]) continue
    out.set(beat, { beatId: beat, chapterId, why: typeof why === 'string' ? why.trim() : '' })
  }
  // In the structure's order.
  return structure.beats.flatMap((b) => (out.has(b.id) ? [out.get(b.id)!] : []))
}
