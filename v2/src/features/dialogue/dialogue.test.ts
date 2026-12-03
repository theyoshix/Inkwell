import { describe, expect, it } from 'vitest'
import type { Chapter, CodexEntry, Project } from '@/domain/types'
import { textToDoc } from '@/lib/text/words'
import { dialogueLines, lineKey, linesBySpeaker, quoteParts, setSpeaker, voiceStats } from './dialogue'

const character = (id: string, name: string, aliases: string[] = []): CodexEntry =>
  ({ id, kind: 'character', name, aliases, summary: '', tags: [], fields: {} }) as unknown as CodexEntry
const chapter = (id: string, text: string): Chapter => ({ id, title: `Ch ${id}`, synopsis: '', status: 'draft', wordCount: 1, content: textToDoc(text) })
const project = (chapters: Chapter[], extra: Partial<Project> = {}): Project => ({
  formatVersion: 2, id: 'p', title: 'T', author: '',
  chapterOrder: chapters.map((c) => c.id),
  chapters: Object.fromEntries(chapters.map((c) => [c.id, c])),
  codex: { mira: character('mira', 'Mira'), voss: character('voss', 'Voss', ['the captain']), lantern: { ...character('lantern', 'Lantern'), kind: 'item' } as CodexEntry },
  relationships: [], canvas: { positions: {} }, ...extra,
})
const said = (text: string) => quoteParts(text).map((p) => text.slice(p.from, p.to))
const who = (p: Project) => dialogueLines(p).map((l) => `${l.speaker ?? '?'}/${l.how}: ${l.text}`)

describe('quoted parts', () => {
  it('reads curly, straight, guillemet and single quotes, leaving apostrophes alone', () => {
    expect(said('“Come,” she said. “Now.”')).toEqual(['Come,', 'Now.'])
    expect(said('"Go," he said. "It\'s late."')).toEqual(['Go,', "It's late."])
    expect(said('«Non», dit-il.')).toEqual(['Non'])
    expect(said('‘The dogs’ bowls are empty,’ she said, ‘and it’s cold.’')).toEqual(['The dogs’ bowls are empty,', 'and it’s cold.'])
    expect(said('Mira’s lantern dimmed.')).toEqual([])
  })

  it('end an unclosed quote at the paragraph end, and skip empty ones', () => {
    expect(said('“This goes on and on')).toEqual(['This goes on and on'])
    expect(said('He said “ ” and nothing else.')).toEqual([])
  })
})

describe('who speaks', () => {
  it('from a speech tag, a lone name in the narration, or the nearest of several', () => {
    const p = project([
      chapter('a', [
        '“Hold the light,” said Voss.',
        'Mira frowned. “Why me?”',
        '“Because,” the captain snapped.',
        'Mira looked past Voss at the marsh. “Fine.”',
      ].join('\n\n')),
    ])
    expect(who(p)).toEqual([
      'voss/tag: Hold the light,',
      'mira/beat: Why me?',
      'voss/tag: Because,',
      'mira/guess: Fine.',
    ])
  })

  it('carry a back-and-forth between two, until a scene break or a quiet stretch', () => {
    const doc = {
      type: 'doc',
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: '“Ready?” Mira asked.' }] },
        { type: 'paragraph', content: [{ type: 'text', text: '“Always,” said Voss.' }] },
        { type: 'paragraph', content: [{ type: 'text', text: '“Liar.”' }] },
        { type: 'paragraph', content: [{ type: 'text', text: '“Maybe.”' }] },
        { type: 'horizontalRule', attrs: { id: 's1' } },
        { type: 'paragraph', content: [{ type: 'text', text: '“Who’s there?”' }] },
      ],
    }
    const p = project([{ ...chapter('a', ''), content: doc }])
    expect(who(p)).toEqual(['mira/tag: Ready?', 'voss/tag: Always,', 'mira/guess: Liar.', 'voss/guess: Maybe.', '?/none: Who’s there?'])
    const quiet = project([chapter('b', '“Ready?” Mira asked.\n\n“Always,” said Voss.\n\nThe wind rose.\n\nNobody moved.\n\n“Liar.”')])
    expect(who(quiet).at(-1)).toBe('?/none: Liar.')
  })

  it("join a paragraph's parts into one line, with its place in the document", () => {
    const p = project([chapter('a', 'Intro.\n\n“Come,” Mira said. “Now.”')])
    const [line] = dialogueLines(p)
    expect(line).toMatchObject({ text: 'Come, … Now.', words: 2, speaker: 'mira', how: 'tag' })
    // Positions: "Intro." is 8 long as a node; the second paragraph's text starts at 9.
    expect([line.from, line.to]).toEqual([9 + 1, 9 + '“Come,” Mira said. “Now'.length + 1])
  })

  it("follow the writer's corrections, and forget them on request", () => {
    let p = project([chapter('a', '“Hold the light,” said Voss.')])
    const key = lineKey('a', 'Hold the light,')
    expect(dialogueLines(p)[0].key).toBe(key)
    p = setSpeaker(p, key, 'mira')
    expect(who(p)).toEqual(['mira/set: Hold the light,'])
    p = setSpeaker(p, key, null)
    expect(who(p)).toEqual(['?/set: Hold the light,'])
    p = setSpeaker(p, key, undefined)
    expect(p.dialogueSpeakers).toBeUndefined()
    expect(who(p)).toEqual(['voss/tag: Hold the light,'])
  })
})

describe('voices', () => {
  it('group lines by speaker and count them', () => {
    const p = project([chapter('a', '“Why?” Mira asked.\n\n“Go now!” said Voss.\n\n“Fine, I will go,” Mira said.')])
    const by = linesBySpeaker(dialogueLines(p))
    expect([...by.keys()]).toEqual(['mira', 'voss'])
    expect(voiceStats(by.get('mira')!)).toEqual({ lines: 2, words: 5, perLine: 2.5, questions: 0.5, exclamations: 0 })
  })
})
