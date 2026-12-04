import { describe, expect, it } from 'vitest'
import { getSchema, type JSONContent } from '@tiptap/react'
import { EditorState } from '@tiptap/pm/state'
import { Node as PMNode } from '@tiptap/pm/model'
import { fallbackSceneId, sceneIdsTransaction } from '@/features/editor/sceneBreak'
import { manuscriptSchema } from '@/features/editor/schema'
import { chapterScenes, OPENING_SCENE, sceneCast, sceneIndexAt, sceneLabel, withSummary } from './scenes'

const p = (text: string): JSONContent => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const hr = (id?: string): JSONContent => (id ? { type: 'horizontalRule', attrs: { id } } : { type: 'horizontalRule' })
const doc = (...content: JSONContent[]): JSONContent => ({ type: 'doc', content })

describe('scene ids', () => {
  const schema = getSchema(manuscriptSchema)
  const ids = (d: JSONContent) => {
    const state = EditorState.create({ doc: PMNode.fromJSON(schema, d) })
    const tr = sceneIdsTransaction(state)
    const out: (string | null)[] = []
    ;(tr ? tr.doc : state.doc).forEach((n) => n.type.name === 'horizontalRule' && out.push(n.attrs.id))
    return { tr, out }
  }

  it('gives breaks without one their place as id, and copies a fresh one', () => {
    const { tr, out } = ids(doc(p('a'), hr(), p('b'), hr('x'), p('c'), hr('x'), p('d')))
    expect(out[0]).toBe(fallbackSceneId(1))
    expect(out[1]).toBe('x')
    expect(out[2]).toMatch(/^sc/)
    expect(tr?.getMeta('addToHistory')).toBe(false)
  })

  it('changes nothing when every break has its own id', () => {
    expect(ids(doc(p('a'), hr('x'), p('b'))).tr).toBeNull()
  })

  it('keeps scene breaks through the schema (import and export read them as before)', () => {
    const node = PMNode.fromJSON(schema, doc(p('a'), hr('x'), p('b')))
    expect(node.toJSON().content[1]).toEqual({ type: 'horizontalRule', attrs: { id: 'x' } })
  })
})

describe('chapterScenes', () => {
  it('is one scene without breaks', () => {
    const scenes = chapterScenes({ content: doc(p('One two three.')) })
    expect(scenes).toEqual([{ key: OPENING_SCENE, number: 1, summary: '', text: 'One two three.\n', words: 3 }])
  })

  it('splits at breaks, keyed by their ids (or place), with summaries', () => {
    const scenes = chapterScenes({ content: doc(p('Mira runs.'), hr('b1'), p('Voss waits.'), p('He waits.'), hr(), p('Dawn.')), sceneSummaries: { b1: 'Voss at the gate' } })
    expect(scenes.map((s) => [s.key, s.number, s.words, s.summary])).toEqual([
      [OPENING_SCENE, 1, 2, ''],
      ['b1', 2, 4, 'Voss at the gate'],
      ['#2', 3, 1, ''],
    ])
  })

  it('has no opening scene when the chapter starts with a break', () => {
    const content = doc(hr('a'), p('First.'), hr('b'), p('Second.'))
    expect(chapterScenes({ content }).map((s) => s.key)).toEqual(['a', 'b'])
    // The cursor after one break is in the first scene here.
    expect(sceneIndexAt(content, 1)).toBe(0)
    expect(sceneIndexAt(doc(p('x'), hr('a'), p('y')), 1)).toBe(1)
  })

  it('labels scenes', () => {
    expect(sceneLabel({ number: 2, summary: ' The ferry ' })).toBe('Scene 2: The ferry')
    expect(sceneLabel({ number: 3, summary: '' })).toBe('Scene 3')
  })
})

describe('scene helpers', () => {
  it('finds who is in a scene, most mentioned first', () => {
    const codex = {
      m: { id: 'm', kind: 'character' as const, name: 'Mira', aliases: [], summary: '', fields: {} },
      v: { id: 'v', kind: 'character' as const, name: 'Voss', aliases: ['the captain'], summary: '', fields: {} },
    }
    expect(sceneCast({ text: 'Voss spoke. The captain left. Mira watched.' }, codex)).toEqual(['v', 'm'])
  })

  it('sets and clears summaries', () => {
    expect(withSummary(undefined, 'a', 'Hi')).toEqual({ a: 'Hi' })
    expect(withSummary({ a: 'Hi', b: 'Yo' }, 'a', '  ')).toEqual({ b: 'Yo' })
  })
})
