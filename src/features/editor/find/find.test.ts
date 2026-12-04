// @vitest-environment happy-dom
import { Editor } from '@tiptap/core'
import { afterEach, describe, expect, it } from 'vitest'
import { manuscriptSchema } from '../schema'
import { Find, findKey, findMatches } from './findExtension'

let editor: Editor | undefined
afterEach(() => editor?.destroy())

function makeEditor(html: string) {
  editor = new Editor({ extensions: [...manuscriptSchema, Find], content: html })
  return editor
}

const texts = (e: Editor) => findKey.getState(e.state)!.matches.map((m) => e.state.doc.textBetween(m.from, m.to))

describe('findMatches', () => {
  it('matches case-insensitively by default, per paragraph', () => {
    const e = makeEditor('<p>The cat sat.</p><p>Cats and the CAT.</p>')
    expect(findMatches(e.state.doc, { query: 'cat', caseSensitive: false, wholeWord: false })).toHaveLength(3)
  })

  it('honours match case and whole words', () => {
    const e = makeEditor('<p>The cat sat.</p><p>Cats and the CAT.</p>')
    expect(findMatches(e.state.doc, { query: 'cat', caseSensitive: true, wholeWord: false })).toHaveLength(1)
    expect(findMatches(e.state.doc, { query: 'cat', caseSensitive: false, wholeWord: true })).toHaveLength(2)
  })

  it('treats the query literally, not as a regex', () => {
    const e = makeEditor('<p>Wait... what? (yes)</p>')
    expect(findMatches(e.state.doc, { query: '(yes)', caseSensitive: false, wholeWord: false })).toHaveLength(1)
    expect(findMatches(e.state.doc, { query: '.', caseSensitive: false, wholeWord: false })).toHaveLength(3)
  })
})

describe('find commands', () => {
  it('steps through matches and replaces the current one', () => {
    const e = makeEditor('<p>one cat, two cat, three cat</p>')
    e.commands.setFindOptions({ query: 'cat', caseSensitive: false, wholeWord: false })
    expect(texts(e)).toEqual(['cat', 'cat', 'cat'])
    e.commands.findStep(1)
    expect(findKey.getState(e.state)!.current).toBe(1)
    e.commands.replaceCurrent('dog')
    expect(e.getText()).toBe('one cat, two dog, three cat')
    expect(findKey.getState(e.state)!.matches).toHaveLength(2)
  })

  it('does not loop when the replacement contains the query', () => {
    const e = makeEditor('<p>cat cat</p>')
    e.commands.setFindOptions({ query: 'cat', caseSensitive: false, wholeWord: false })
    e.commands.replaceCurrent('cats')
    e.commands.replaceCurrent('cats')
    expect(e.getText()).toBe('cats cats')
  })

  it('replaces all in one undo step', () => {
    const e = makeEditor('<p>a cat</p><p>the cat</p>')
    e.commands.setFindOptions({ query: 'cat', caseSensitive: false, wholeWord: false })
    e.commands.replaceAll('fox')
    expect(e.getText({ blockSeparator: '|' })).toBe('a fox|the fox')
    e.commands.undo()
    expect(e.getText({ blockSeparator: '|' })).toBe('a cat|the cat')
  })
})
