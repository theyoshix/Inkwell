import { describe, expect, it } from 'vitest'
import { referenceTargets, createNameMatcher } from '@/features/ai/references'
import { buildGraph } from '@/features/canvas/buildGraph'
import { findAppearances } from '@/features/canvas/storyMap'
import { appearancesOf } from '@/features/codex/dossier'
import { findNewNames } from '@/lib/text/names'
import { docToText } from '@/lib/text/words'
import { bigProject } from './bigProject'

/** Median time of a few runs, in ms. */
function time(fn: () => void, runs = 5): number {
  const t: number[] = []
  for (let i = 0; i < runs; i++) {
    const start = performance.now()
    fn()
    t.push(performance.now() - start)
  }
  return t.sort((a, b) => a - b)[Math.floor(runs / 2)]
}

/**
 * Speed on a big book (40 chapters, ~100k words, 150 entries). The limits are
 * generous (slow CI machines) but catch anything that grows out of hand;
 * timings are printed for comparing runs.
 */
describe('a 100k-word project', () => {
  const project = bigProject()
  const chapter = project.chapters[project.chapterOrder[10]]
  const results: Record<string, number> = {}

  it('stays quick on the paths that run as you type or move', () => {
    const apps = findAppearances(project)
    // Fresh project objects with the same chapters: what happens after each keystroke elsewhere.
    results['who appears where (whole book, first time)'] = time(() => findAppearances({ ...bigProject() }), 1)
    results['who appears where (after a change elsewhere)'] = time(() => findAppearances({ ...project }))
    const edited = { ...project, chapters: { ...project.chapters, [chapter.id]: { ...chapter } } }
    results['who appears where (one chapter edited)'] = time(() => findAppearances({ ...edited, chapters: { ...edited.chapters, [chapter.id]: { ...chapter } } }))
    const { cx5 } = project.codex
    results['who appears where (an entry edited)'] = time(() => findAppearances({ ...project, codex: { ...project.codex, cx5: { ...cx5, summary: 'New.' } } }))
    results['canvas graph'] = time(() => buildGraph(project, { appearances: apps }))
    results['canvas graph with a card in focus'] = time(() => buildGraph(project, { appearances: apps, focusId: 'cx5' }))
    results['dossier: where they appear'] = time(() => appearancesOf(project.codex.cx5, project, apps))
    const match = createNameMatcher(referenceTargets(project))
    const text = docToText(chapter.content)
    results['names in one chapter (matcher built)'] = time(() => match(text))
    results['name matcher, compiled'] = time(() => createNameMatcher(referenceTargets(project)))
    results['new names in one chapter'] = time(() => findNewNames(text, Object.values(project.codex).flatMap((e) => [e.name, ...e.aliases])))
    console.table(Object.fromEntries(Object.entries(results).map(([k, v]) => [k, `${v.toFixed(1)} ms`])))

    expect(project.chapterOrder).toHaveLength(40)
    expect(results['names in one chapter (matcher built)']).toBeLessThan(50)
    expect(results['canvas graph']).toBeLessThan(200)
    expect(results['who appears where (one chapter edited)']).toBeLessThan(50)
    expect(results['who appears where (an entry edited)']).toBeLessThan(50)
  })
})
