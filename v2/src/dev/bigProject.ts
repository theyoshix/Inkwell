/**
 * A big made-up project for speed checks: 40 chapters, about 100,000 words,
 * 150 codex entries mentioned throughout, links and notes. Deterministic, so
 * timings compare run to run. Used by scale.test.ts; never shipped.
 */
import type { Chapter, CodexEntry, CodexKind, Project } from '@/domain/types'

const KINDS: CodexKind[] = ['character', 'location', 'item', 'faction', 'lore']
const SYLLABLES = ['ka', 'ren', 'vo', 'mira', 'sel', 'tor', 'ash', 'wyn', 'dal', 'ore', 'bel', 'quin', 'zar', 'eth', 'lun']
const FILLER = 'the road ran on through ash and rain while the lantern hummed and nobody spoke of what they had seen at the gate'.split(' ')

/** A small deterministic random number generator. */
function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

/** The big project. */
export function bigProject(chapters = 40, wordsPerChapter = 2500, entries = 150): Project {
  const rand = rng(7)
  const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)]
  const name = () => {
    const n = 2 + Math.floor(rand() * 2)
    const w = Array.from({ length: n }, () => pick(SYLLABLES)).join('')
    return w[0].toUpperCase() + w.slice(1)
  }
  const codex: Record<string, CodexEntry> = {}
  const names: string[] = []
  for (let i = 0; i < entries; i++) {
    const n = `${name()}${i}`
    names.push(n)
    codex[`cx${i}`] = { id: `cx${i}`, kind: KINDS[i % KINDS.length], name: n, aliases: i % 3 === 0 ? [`Old ${n}`] : [], summary: `${n} matters to the story.`, fields: {} }
  }
  const chapterOrder: string[] = []
  const chapterMap: Record<string, Chapter> = {}
  for (let c = 0; c < chapters; c++) {
    const paras = []
    let words = 0
    while (words < wordsPerChapter) {
      const sentence: string[] = []
      for (let w = 0; w < 18; w++) sentence.push(rand() < 0.06 ? pick(names) : pick(FILLER))
      const text = `${sentence.join(' ')}.`
      paras.push({ type: 'paragraph', content: [{ type: 'text', text: text[0].toUpperCase() + text.slice(1) }] })
      words += 18
    }
    const id = `ch${c}`
    chapterOrder.push(id)
    chapterMap[id] = { id, title: `Chapter ${c + 1}`, synopsis: '', status: 'draft', wordCount: words, content: { type: 'doc', content: paras } }
  }
  return {
    formatVersion: 2,
    id: 'big',
    title: 'Big',
    author: '',
    chapterOrder,
    chapters: chapterMap,
    codex,
    relationships: Array.from({ length: 120 }, (_, i) => ({ id: `r${i}`, from: `cx${i}`, to: `cx${(i * 7 + 3) % entries}`, label: '' })).filter((r) => r.from !== r.to),
    notes: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`n${i}`, { id: `n${i}`, text: `Remember ${names[i]}.` }])),
    canvas: { positions: {} },
  }
}
