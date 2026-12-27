import { describe, expect, it } from 'vitest'
import type { Project } from '@/domain/types'
import { ACTION_TOOLS, actionFromCall, actionInstructions, findChapter, findEntry, parseActions, planAction, planActions, splitActions, type ChatAction } from './chatActions'

const project = {
  formatVersion: 2, id: 'p', title: 'T', author: '',
  chapterOrder: ['c1', 'c2'],
  chapters: {
    c1: { id: 'c1', title: 'The Lantern Road', synopsis: '', status: 'draft', content: { type: 'doc' }, wordCount: 0 },
    c2: { id: 'c2', title: 'Ashfall', synopsis: '', status: 'draft', content: { type: 'doc' }, wordCount: 0 },
  },
  codex: {
    e1: { id: 'e1', kind: 'character', name: 'Mira', aliases: [], summary: '', fields: {} },
    e2: { id: 'e2', kind: 'character', name: 'Captain Voss', aliases: ['Voss'], summary: '', fields: {} },
  },
  relationships: [{ id: 'r1', from: 'e1', to: 'c1', label: '' }],
  canvas: { positions: {} },
} as unknown as Project

describe('actionInstructions', () => {
  it('lists every action and the fence', () => {
    const text = actionInstructions()
    for (const a of ['add_entry', 'update_entry', 'link', 'add_note', 'open_chapter', 'proofread']) expect(text).toContain(`"${a}"`)
    expect(text).toContain('```actions')
  })
})

describe('splitActions', () => {
  it('takes the block out of what the chat shows', () => {
    const { text, actions } = splitActions('Adding her now.\n```actions\n[{"action": "add_entry", "name": "Wren", "kind": "person"}]\n```')
    expect(text).toBe('Adding her now.')
    expect(actions).toEqual([{ action: 'add_entry', name: 'Wren', kind: 'character', summary: '', aliases: [] }])
  })

  it('hides a block still streaming in', () => {
    expect(splitActions('Sure.\n```actions\n[{"act')).toEqual({ text: 'Sure.', actions: [], pending: true })
  })
})

describe('parseActions', () => {
  it('reads one object or a list, and maps kind words', () => {
    expect(parseActions('{"action": "add_entry", "name": "Hollowmere", "kind": "place"}')[0]).toMatchObject({ kind: 'location' })
    expect(parseActions('[{"action": "add_note", "text": "x"}, {"action": "proofread"}]')).toHaveLength(2)
  })

  it('drops unknown and empty actions', () => {
    expect(parseActions('[{"action": "delete_everything"}, {"action": "add_note", "text": " "}, {"action": "update_entry", "name": "Mira"}]')).toEqual([])
  })

  it('returns nothing for unreadable JSON', () => {
    expect(parseActions('[{"action": ')).toEqual([])
  })
})

describe('finding names', () => {
  it('finds entries by name or alias, any case', () => {
    expect(findEntry(project, 'voss')?.id).toBe('e2')
    expect(findEntry(project, 'MIRA')?.id).toBe('e1')
  })

  it('finds chapters by title or number', () => {
    expect(findChapter(project, 'ashfall')?.id).toBe('c2')
    expect(findChapter(project, 'Chapter 1')?.id).toBe('c1')
  })
})

describe('planAction', () => {
  it('says what will happen', () => {
    expect(planAction(project, { action: 'add_entry', name: 'Wren', kind: 'character', summary: 'A courier.', aliases: [] })).toEqual({ ok: true, title: 'Add character “Wren”', detail: 'A courier.' })
    expect(planAction(project, { action: 'link', from: 'Voss', to: 'Ashfall', label: 'hunts' })).toEqual({ ok: true, title: 'Link “Captain Voss” and “Ashfall”', detail: 'As “hunts”' })
  })

  it("says why it can't", () => {
    expect(planAction(project, { action: 'add_entry', name: 'mira', kind: 'character', summary: '', aliases: [] })).toMatchObject({ ok: false, problem: '“Mira” is already in the codex.' })
    expect(planAction(project, { action: 'link', from: 'Mira', to: 'The Lantern Road', label: '' })).toMatchObject({ ok: false, problem: 'They are already linked.' })
    expect(planAction(project, { action: 'update_entry', name: 'Wren', aliases: ['W'], details: {} })).toMatchObject({ ok: false })
    expect(planAction(project, { action: 'proofread', scope: 'chapter' }, false)).toMatchObject({ ok: false })
  })
})

describe('read_through', () => {
  it('reads the open chapter, or one by name', () => {
    expect(parseActions('{"action": "read_through", "focus": "pacing"}')).toEqual([{ action: 'read_through', focus: 'pacing' }])
    expect(planAction(project, { action: 'read_through', chapter: 'chapter 2' }, false)).toMatchObject({ ok: true, title: 'Read “Ashfall” and leave notes' })
    expect(planAction(project, { action: 'read_through' }, false)).toMatchObject({ ok: false })
    expect(planAction(project, { action: 'read_through', chapter: 'Nowhere' })).toMatchObject({ ok: false })
  })
})

describe('planActions', () => {
  it('lets a link wait for an entry the same reply adds', () => {
    const plans = planActions(project, [
      { action: 'add_entry', name: 'Wren', kind: 'character', summary: '', aliases: [] },
      { action: 'link', from: 'Wren', to: 'Mira', label: 'owes' },
    ])
    expect(plans[1]).toMatchObject({ ok: true, waitsFor: 'Wren' })
  })

  it('stops waiting once the add is skipped', () => {
    const actions: ChatAction[] = [
      { action: 'add_entry', name: 'Wren', kind: 'character', summary: '', aliases: [] },
      { action: 'link', from: 'Wren', to: 'Mira', label: '' },
    ]
    expect(planActions(project, actions, true, [false, true])[1]).toMatchObject({ ok: false })
  })
})

describe('actionFromCall', () => {
  it('reads a native tool call like a block item', () => {
    expect(actionFromCall({ name: 'add_entry', args: { name: 'Hollowmere', kind: 'location' } })).toEqual({ action: 'add_entry', name: 'Hollowmere', kind: 'location', summary: '', aliases: [] })
    expect(actionFromCall({ name: 'delete_everything', args: {} })).toBeNull()
  })

  it('offers every action as a tool', () => {
    expect(ACTION_TOOLS.map((t) => t.name).sort()).toEqual(['add_entry', 'add_ideas', 'add_note', 'draft_scene', 'link', 'open_chapter', 'proofread', 'read_book', 'read_through', 'rehearse', 'summarize', 'update_entry'])
  })
})
