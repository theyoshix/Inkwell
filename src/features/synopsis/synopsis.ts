/**
 * The synopsis builder: chapter synopses and scene summaries gathered into a
 * one-page synopsis, a longer one and a start on a blurb, without a model.
 * What's kept is the writer's text (`Project.synopses`); gathering only ever
 * offers a new version. Pure.
 */
import type { Chapter, Id, Project, SynopsisKind } from '@/domain/types'
import { bookSections } from '@/features/parts/parts'
import { sceneEyes, povContext } from '@/features/pov/pov'
import { splitSentences } from '@/features/readAloud/sentences'
import { chapterScenes, withSummary } from '@/features/scenes/scenes'
import { countWords, docToText } from '@/lib/text/words'

/** One length of synopsis. */
export interface SynopsisForm {
  id: SynopsisKind
  name: string
  about: string
  /** About how many words it should come to. */
  words: number
}

/** The three lengths, in the order they're shown. */
export const SYNOPSIS_FORMS: readonly SynopsisForm[] = [
  { id: 'page', name: 'One page', about: 'The whole story, ending included, on a page. What most agents and publishers ask for.', words: 500 },
  { id: 'long', name: 'Longer', about: 'The whole story chapter by chapter, for when more is asked for, or for yourself.', words: 2000 },
  { id: 'blurb', name: 'Blurb', about: 'What goes on the back of the book: enough to make someone want it, and never how it ends.', words: 150 },
]

/** One length by id. */
export const synopsisForm = (id: SynopsisKind): SynopsisForm => SYNOPSIS_FORMS.find((f) => f.id === id)!

/** Keep the text of one length; an empty one is removed. */
export function setSynopsis(project: Project, kind: SynopsisKind, text: string): Project {
  const { [kind]: _was, ...rest } = project.synopses ?? {}
  if (text.trim()) return { ...project, synopses: { ...rest, [kind]: text } }
  const { synopses: _all, ...bare } = project
  return Object.keys(rest).length ? { ...bare, synopses: rest } : bare
}

/** One line, ending like a sentence. */
function tidy(text: string): string {
  const line = text.trim().replace(/\s+/g, ' ')
  return line && !/[.!?…]["'”’»)]*$/.test(line) ? `${line}.` : line
}

/** What a chapter has to gather: its synopsis or its scene summaries, whichever says more ('' for neither). */
export function chapterMaterial(chapter: Chapter): string {
  const synopsis = tidy(chapter.synopsis)
  const scenes = chapterScenes(chapter).map((s) => tidy(s.summary)).filter(Boolean).join(' ')
  return countWords(scenes) > countWords(synopsis) ? scenes : synopsis
}

const sentences = (text: string) => splitSentences(text).map((s) => text.slice(s.from, s.to).trim()).filter(Boolean)

/** Words a gathered paragraph reaches before the next chapter starts a new one. */
const PARAGRAPH_WORDS = 90

/** Join chapters' texts into paragraphs, never running one part of the book into the next. */
function paragraphs(project: Project, textOf: Map<Id, string>): string {
  const out: string[] = []
  for (const section of bookSections(project)) {
    let open = ''
    for (const id of section.chapterIds) {
      const text = textOf.get(id)
      if (!text) continue
      open = open ? `${open} ${text}` : text
      if (countWords(open) >= PARAGRAPH_WORDS) {
        out.push(open)
        open = ''
      }
    }
    if (open) out.push(open)
  }
  return out.join('\n\n')
}

/**
 * Gather one length from the chapters, in order:
 * - the longer one takes everything, a paragraph a chapter;
 * - the page takes every chapter's first sentence, then a sentence more from
 *   each in turn while they fit;
 * - the blurb takes sentences from the first quarter of the book only, so it
 *   can't give the ending away.
 *
 * '' when no chapter has a synopsis or scene summaries.
 */
export function gatherSynopsis(project: Project, kind: SynopsisKind): string {
  const chapters = project.chapterOrder.flatMap((id) => (project.chapters[id] ? [project.chapters[id]] : []))
  const material = chapters.map((c) => ({ id: c.id, text: chapterMaterial(c) }))
  if (kind === 'long') return material.map((m) => m.text).filter(Boolean).join('\n\n')

  const limit = synopsisForm(kind).words
  if (kind === 'blurb') {
    // The first quarter of the chapters, whether or not they all have something.
    const opening = material.slice(0, Math.max(1, Math.ceil(material.length / 4))).flatMap((m) => sentences(m.text))
    const kept: string[] = []
    for (const s of opening) {
      if (kept.length && countWords([...kept, s].join(' ')) > limit) break
      kept.push(s)
    }
    return kept.join(' ')
  }

  const split = material.map((m) => ({ id: m.id, all: sentences(m.text), taken: Math.min(1, sentences(m.text).length) }))
  let words = split.reduce((n, c) => n + countWords(c.all.slice(0, c.taken).join(' ')), 0)
  for (let grew = true; grew; ) {
    grew = false
    for (const c of split) {
      const next = c.all[c.taken]
      if (!next || words + countWords(next) > limit) continue
      words += countWords(next)
      c.taken++
      grew = true
    }
  }
  return paragraphs(project, new Map(split.map((c) => [c.id, c.all.slice(0, c.taken).join(' ')])))
}

/** Something a synopsis is missing: a chapter with nothing to gather, or a scene without its summary. */
export interface Gap {
  /** The chapter's id, with the scene's key after it for a scene. */
  key: string
  chapterId: Id
  sceneKey?: string
  /** "3 · The Glass Marsh", and ", scene 2" for a scene. */
  label: string
  /** Its prose, for the companion to read. '' when nothing's written yet. */
  text: string
  /** Whose eyes it's seen through, so an "I" has a name. */
  pov?: string
}

/** Chapters with neither a synopsis nor scene summaries, in order. */
export function chapterGaps(project: Project): Gap[] {
  return project.chapterOrder.flatMap((id, i) => {
    const c = project.chapters[id]
    if (!c || chapterMaterial(c)) return []
    return [{ key: id, chapterId: id, label: chapterLabel(c, i), text: docToText(c.content).trim(), pov: povContext(c, project.codex)?.text }]
  })
}

/** Written scenes without a summary, in chapters with more than one scene. */
export function sceneGaps(project: Project): Gap[] {
  return project.chapterOrder.flatMap((id, i) => {
    const c = project.chapters[id]
    const scenes = c ? chapterScenes(c) : []
    if (scenes.length < 2) return []
    return scenes
      .filter((s) => !s.summary.trim() && s.words > 0)
      .map((s) => ({ key: `${id} ${s.key}`, chapterId: id, sceneKey: s.key, label: `${chapterLabel(c, i)}, scene ${s.number}`, text: s.text.trim(), pov: sceneEyes(c, project.codex, s.key)?.name.trim() || undefined }))
  })
}

const chapterLabel = (c: Chapter, i: number) => `${i + 1} · ${c.title.trim() || 'Untitled chapter'}`

/** Fill gaps with the texts kept for them: chapters' synopses and scenes' summaries. */
export function fillGaps(project: Project, filled: { gap: Pick<Gap, 'chapterId' | 'sceneKey'>; text: string }[]): Project {
  const chapters = { ...project.chapters }
  for (const { gap, text } of filled) {
    const c = chapters[gap.chapterId]
    if (!c || !text.trim()) continue
    chapters[gap.chapterId] = gap.sceneKey === undefined ? { ...c, synopsis: text.trim() } : { ...c, sceneSummaries: withSummary(c.sceneSummaries, gap.sceneKey, text.trim().replace(/\s+/g, ' ')) }
  }
  return { ...project, chapters }
}
