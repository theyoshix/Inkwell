import { getSchema } from '@tiptap/react'
import { describe, expect, it } from 'vitest'
import { findAppearances } from '@/features/canvas/storyMap'
import { manuscriptSchema } from '@/features/editor/schema'
import { chapterScenes } from '@/features/scenes/scenes'
import { buildTimeline } from '@/features/timeline/timeline'
import { countWords, docToText } from '@/lib/text/words'
import { createSampleProject } from './sampleProject'

const p = createSampleProject()
const chapters = p.chapterOrder.map((id) => p.chapters[id])

describe('the sample story', () => {
  it('is text the editor can open, counted right', () => {
    const schema = getSchema(manuscriptSchema)
    for (const c of chapters) {
      expect(() => schema.nodeFromJSON(c.content).check()).not.toThrow()
      expect(c.wordCount).toBe(countWords(docToText(c.content)))
      expect(docToText(c.content)).not.toContain('*')
    }
    expect(chapters.reduce((n, c) => n + c.wordCount, 0)).toBeGreaterThan(1200)
  })

  it('points only at things that are there', () => {
    const scenes = new Set(chapters.flatMap((c) => chapterScenes(c).map((s) => `${c.id} ${s.key}`)))
    for (const c of chapters) {
      expect(p.parts!.some((x) => x.id === c.part)).toBe(true)
      expect(p.codex[c.pov!]).toBeDefined()
      for (const t of [...c.threads!, ...Object.keys(c.plotNotes!), ...Object.values(c.sceneThreads ?? {}).flat()]) expect(p.threads![t]).toBeDefined()
      for (const key of [c.sceneSummaries, c.scenePov, c.sceneThreads].flatMap((o) => Object.keys(o ?? {}))) expect(scenes).toContain(`${c.id} ${key}`)
    }
    for (const r of p.relationships) for (const id of [r.from, r.to]) expect(p.codex[id]).toBeDefined()
    expect(Object.keys(p.canvas.positions).sort()).toEqual([...p.chapterOrder, ...Object.keys(p.codex)].sort())
  })

  it('has something in every view: everyone turns up in the text, and the timeline has a flashback', () => {
    const { byEntry } = findAppearances(p)
    for (const e of Object.values(p.codex)) expect(byEntry[e.id]?.length ?? 0, e.name).toBeGreaterThan(0)
    expect(buildTimeline(p).placed.filter((c) => c.flashback).map((c) => c.title)).toEqual(['The Locked Room'])
  })

  it('makes nothing up about the writer, and leaves the first chapter a sentence short of its target', () => {
    expect(p.writingLog).toBeUndefined()
    const short = chapters[0].target! - chapters[0].wordCount
    expect(short).toBeGreaterThan(0)
    expect(short).toBeLessThan(20)
  })
})
