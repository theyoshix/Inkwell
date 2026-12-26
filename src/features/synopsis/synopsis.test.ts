import { describe, expect, it } from 'vitest'
import type { JSONContent } from '@tiptap/react'
import type { Project } from '@/domain/types'
import { createProjectFromTemplate } from '@/features/project/templates'
import { READING_COPY } from '@/features/export/options'
import { countWords } from '@/lib/text/words'
import { cleanReply, draftMessages, gapPieces, inPieces, pieceGoal, tightenMessages, tightenPieces } from './askSynopsis'
import { chapterGaps, chapterMaterial, fillGaps, gatherSynopsis, sceneGaps, setSynopsis } from './synopsis'
import { synopsisDocx } from './synopsisDocx'

const para = (text: string): JSONContent => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const doc = (...content: JSONContent[]): JSONContent => ({ type: 'doc', content })
const scenes = doc(para('One.'), { type: 'horizontalRule', attrs: { id: 'b1' } }, para('Two.'))

/** A book whose chapters have these synopses. */
function book(...synopses: string[]): Project {
  const p = createProjectFromTemplate('sample', 'Test', 'A. Writer')
  const base = p.chapters[p.chapterOrder[0]]
  const ids = synopses.map((_, i) => `c${i + 1}`)
  return { ...p, parts: undefined, chapterOrder: ids, chapters: Object.fromEntries(synopses.map((synopsis, i) => [ids[i], { ...base, id: ids[i], title: `T${i + 1}`, synopsis, part: undefined, pov: undefined, scenePov: undefined, sceneSummaries: undefined, content: doc(para(`Prose ${i + 1}.`)) }])) }
}
const patch = (p: Project, id: string, c: object): Project => ({ ...p, chapters: { ...p.chapters, [id]: { ...p.chapters[id], ...c } } })

describe('gathering a synopsis', () => {
  it('takes the synopsis or the scene summaries, whichever says more', () => {
    const p = patch(book('Mira  leaves'), 'c1', { content: scenes })
    expect(chapterMaterial(p.chapters.c1)).toBe('Mira leaves.')
    const q = patch(p, 'c1', { sceneSummaries: { opening: 'Mira packs the lantern', b1: 'She goes!' } })
    expect(chapterMaterial(q.chapters.c1)).toBe('Mira packs the lantern. She goes!')
  })

  it('at length, gives each chapter a paragraph and skips blank ones', () => {
    expect(gatherSynopsis(book('One.', '', 'Three.'), 'long')).toBe('One.\n\nThree.')
    expect(gatherSynopsis(book('', ' '), 'long')).toBe('')
    expect(gatherSynopsis(book('', ' '), 'page')).toBe('')
  })

  it('on a page, keeps every chapter and stays near the length', () => {
    const sentence = (n: number) => `Chapter ${n} ${'word '.repeat(17)}end.`
    const long = book(...Array.from({ length: 20 }, (_, i) => [1, 2, 3].map(() => sentence(i + 1)).join(' ')))
    const page = gatherSynopsis(long, 'page')
    expect(countWords(page)).toBeLessThanOrEqual(500)
    expect(countWords(page)).toBeGreaterThan(450)
    for (let i = 1; i <= 20; i++) expect(page).toContain(`Chapter ${i} `)
    expect(page.split('\n\n').length).toBeGreaterThan(2)
  })

  it('on a page, starts a new paragraph where a part does', () => {
    const p = book('One.', 'Two.', 'Three.')
    const parted = patch({ ...p, parts: [{ id: 'pt', title: 'Two' }] }, 'c3', { part: 'pt' })
    expect(gatherSynopsis(p, 'page')).toBe('One. Two. Three.')
    expect(gatherSynopsis(parted, 'page')).toBe('One. Two.\n\nThree.')
  })

  it('for a blurb, only reads the opening', () => {
    expect(gatherSynopsis(book('A.', 'B.', 'C.', 'D.', 'She dies.'), 'blurb')).toBe('A. B.')
  })
})

describe('what is missing', () => {
  it('finds chapters with nothing and scenes without summaries, and fills them', () => {
    const p = patch(patch(book('', 'Two.', ''), 'c2', { content: scenes }), 'c3', { content: doc() })
    expect(chapterGaps(p).map((g) => [g.label, g.text])).toEqual([['1 · T1', 'Prose 1.'], ['3 · T3', '']])
    const [first, second] = sceneGaps(p)
    expect(second).toMatchObject({ label: '2 · T2, scene 2', text: 'Two.' })
    const filled = fillGaps(p, [{ gap: chapterGaps(p)[0], text: ' She goes. ' }, { gap: first, text: 'A\nline' }, { gap: second, text: ' ' }])
    expect(filled.chapters.c1.synopsis).toBe('She goes.')
    expect(Object.values(filled.chapters.c2.sceneSummaries!)).toEqual(['A line'])
    expect(sceneGaps(filled)).toHaveLength(1)
  })

  it('keeps one text per length and leaves nothing behind when cleared', () => {
    const p = setSynopsis(setSynopsis(book('One.'), 'page', 'P'), 'blurb', 'B')
    expect(p.synopses).toEqual({ page: 'P', blurb: 'B' })
    expect('synopses' in setSynopsis(setSynopsis(p, 'page', ''), 'blurb', ' ')).toBe(false)
  })
})

describe('asking the companion', () => {
  it('reads a long chapter in pieces without losing any', () => {
    const text = Array.from({ length: 40 }, (_, i) => `${i} ${'x'.repeat(400)}`).join('\n')
    const pieces = gapPieces({ text }, 2048)
    expect(pieces.length).toBeGreaterThan(1)
    expect(pieces.join('\n')).toBe(text)
    expect(inPieces('a'.repeat(25), 10).map((x) => x.length)).toEqual([10, 10, 5])
    const user = draftMessages({ label: '1 · T1', pov: 'Mira' }, pieces[1], { n: 2, of: 5, soFar: 'So far.' })[1].content
    expect(user).toContain('part 2 of 5')
    expect(user).toContain('So far.')
    expect(user).toContain('Mira')
  })

  it('shares the length out between pieces, and never asks for the ending in a blurb', () => {
    const whole = Array.from({ length: 10 }, () => 'word '.repeat(100).trim()).join('\n\n')
    const pieces = tightenPieces(whole, 2048)
    const goals = pieces.map((x) => pieceGoal('page', x, whole))
    expect(goals.reduce((a, b) => a + b)).toBeCloseTo(500, -2)
    expect(pieceGoal('long', 'word '.repeat(300), 'word '.repeat(300))).toBe(300)
    expect(tightenMessages('blurb', 'T', 'x', 150, { n: 1, of: 1 })[0].content).toContain('Never give away the ending')
    expect(tightenMessages('page', 'T', 'x', 500, { n: 1, of: 1 })[0].content).toContain('the ending included')
  })

  it('cleans a reply down to the text', () => {
    expect(cleanReply('<think>hm</think>**Synopsis:** Mira leaves.')).toBe('Mira leaves.')
    expect(cleanReply('"Mira leaves."')).toBe('Mira leaves.')
    expect(cleanReply('"Go," she says. "Now."')).toBe('"Go," she says. "Now."')
    expect(cleanReply('Summary judgment comes early.')).toBe('Summary judgment comes early.')
    expect(cleanReply('## Synopsis\n\nMira leaves.')).toBe('Mira leaves.')
  })
})

it('saves as a Word document that starts on the first page', async () => {
  const { unzipSync, strFromU8 } = await import('fflate')
  const xml = strFromU8(unzipSync(await synopsisDocx({ title: 'The Ember Lantern', author: 'A. Writer' }, 'Synopsis', 'One & two.\n\nThree.', READING_COPY))['word/document.xml'])
  expect(xml).toContain('Synopsis by A. Writer')
  expect(xml).toContain('One &amp; two.')
  expect(xml).not.toContain('pageBreakBefore')
})
