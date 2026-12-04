// @vitest-environment happy-dom
import { Editor } from '@tiptap/core'
import { afterEach, describe, expect, it } from 'vitest'
import { manuscriptSchema } from '@/features/editor/schema'
import { batchParagraphs, locateQuote, parseIssues, proofreadMessages } from './proofread'
import { Proofread, proofIssueAt, proofIssues } from './proofreadExtension'

describe('batchParagraphs', () => {
  it('groups paragraphs up to the size limit, never splitting one', () => {
    const p = (n: number) => ({ text: 'x'.repeat(n) })
    expect(batchParagraphs([p(40), p(50), p(30), p(200), p(10)], 100)).toEqual([[0, 1], [2], [3], [4]])
  })
})

describe('proofreadMessages', () => {
  it('numbers paragraphs and lists known names', () => {
    const [system, user] = proofreadMessages(['One.', 'Two￼three.'], ['Hollowmere'])
    expect(system.content).toContain('Hollowmere')
    expect(user.content).toBe('[1] One.\n\n[2] Two\nthree.')
  })

  it('gives the house style as rules, and nothing when there is none', () => {
    const [plain] = proofreadMessages(['One.'], [])
    expect(plain.content).not.toContain('house style')
    const [system] = proofreadMessages(['One.'], [], ['Spelling: British English.', 'Preferred spellings: grey (not gray).'])
    expect(system.content).toContain("The book's house style (going against it is an error):\n- Spelling: British English.\n- Preferred spellings: grey (not gray).")
  })
})

describe('parseIssues', () => {
  const good = '[{"p":1,"quote":"teh","replacement":"the","message":"Typo","kind":"spelling"}]'

  it('reads a bare array', () => {
    expect(parseIssues(good, 1)).toEqual([{ p: 1, quote: 'teh', replacement: 'the', message: 'Typo', kind: 'spelling' }])
  })

  it('tolerates reasoning, fences, chatter and an {issues} wrapper', () => {
    expect(parseIssues(`<think>hmm [not this]</think>Sure! \`\`\`json\n${good}\n\`\`\` Hope that helps.`, 1)).toHaveLength(1)
    expect(parseIssues(`{"issues": ${good}}`, 1)).toHaveLength(1)
  })

  it('drops invalid items and no-op fixes, and defaults unknown kinds', () => {
    const reply = JSON.stringify([
      { p: 3, quote: 'x', replacement: 'y', message: 'out of range' },
      { p: 1, quote: '', replacement: 'y', message: 'empty quote' },
      { p: 1, quote: 'same', replacement: 'same', message: 'no-op' },
      { p: 1, quote: 'very', replacement: null, message: 'Weak word', kind: 'vibes' },
    ])
    expect(parseIssues(reply, 2)).toEqual([{ p: 1, quote: 'very', replacement: null, message: 'Weak word', kind: 'grammar' }])
  })

  it('throws when there is no JSON at all', () => {
    expect(() => parseIssues('Looks great to me!', 1)).toThrow()
  })
})

describe('locateQuote', () => {
  it('finds exact, curly-quote-insensitive and case-insensitive matches', () => {
    expect(locateQuote('She said its fine.', 'its fine')).toEqual({ from: 9, to: 17 })
    expect(locateQuote('Mira’s lantern', "Mira's")).toEqual({ from: 0, to: 6 })
    expect(locateQuote('The Tide', 'the tide')).toEqual({ from: 0, to: 8 })
    expect(locateQuote('nothing here', 'missing')).toBeNull()
  })

  it('skips occurrences already taken by other issues', () => {
    expect(locateQuote('a the b the c', 'the', [{ from: 2, to: 5 }])).toEqual({ from: 8, to: 11 })
  })
})

describe('Proofread extension', () => {
  let editor: Editor
  afterEach(() => editor?.destroy())

  const setup = () => {
    editor = new Editor({ extensions: [...manuscriptSchema, Proofread], content: '<p>I seen teh dog.</p>' })
    // "teh" is at text offset 7..10, document positions 8..11.
    editor.commands.addProofIssues([{ id: 'a', from: 8, to: 11, quote: 'teh', replacement: 'the', message: 'Typo', kind: 'spelling' }])
  }

  it('underlines, follows edits elsewhere, and accepts as one step', () => {
    setup()
    editor.commands.insertContentAt(1, 'Yes, ')
    const [issue] = proofIssues(editor.state)
    expect(editor.state.doc.textBetween(issue.from, issue.to)).toBe('teh')
    expect(proofIssueAt(editor.state, issue.from + 1)?.id).toBe('a')

    editor.commands.acceptProofIssue('a')
    expect(editor.getText()).toBe('Yes, I seen the dog.')
    expect(proofIssues(editor.state)).toHaveLength(0)
  })

  it('drops an issue when its text is edited by hand', () => {
    setup()
    editor.commands.insertContentAt({ from: 8, to: 11 }, 'the')
    expect(proofIssues(editor.state)).toHaveLength(0)
  })

  it('dismisses and ignores overlapping additions', () => {
    setup()
    editor.commands.addProofIssues([{ id: 'b', from: 9, to: 11, quote: 'eh', replacement: null, message: 'x', kind: 'style' }])
    expect(proofIssues(editor.state).map((i) => i.id)).toEqual(['a'])
    editor.commands.dismissProofIssue('a')
    expect(editor.getText()).toBe('I seen teh dog.')
    expect(proofIssues(editor.state)).toHaveLength(0)
  })
})
