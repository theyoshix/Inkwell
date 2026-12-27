// @vitest-environment happy-dom
import { Editor, type JSONContent } from '@tiptap/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  globalThis.fetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
})
const model = vi.hoisted(() => ({ replies: [] as string[], asked: [] as string[] }))
vi.mock('@/features/ai/providers', async (original) => ({
  ...(await original<typeof import('@/features/ai/providers')>()),
  createProvider: () => ({
    async *streamChat({ messages }: { messages: { content: string }[] }) {
      model.asked.push(messages.map((m) => m.content).join('\n'))
      yield model.replies.shift() ?? ''
    },
  }),
}))

import type { Chapter, Project } from '@/domain/types'
import { useAiStore } from '@/features/ai/aiStore'
import { answerPlainly } from '@/features/ai/askRequest'
import { planAction } from '@/features/ai/chatActions'
import { plainRequest } from '@/features/ai/requests'
import { runActions } from '@/features/ai/runActions'
import { editorBridge } from '@/features/editor/editorBridge'
import { manuscriptSchema } from '@/features/editor/schema'
import { useProjectStore } from '@/features/project/projectStore'
import { createProjectFromTemplate } from '@/features/project/templates'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { draftScene } from './draftScene'
import { draftParagraphs, holdsDraft, placeDraft } from './placeDraft'
import { cleanDraft, sceneBrief, sceneMessages, type SceneBrief } from './sceneBrief'

const para = (text = ''): JSONContent => ({ type: 'paragraph', ...(text && { content: [{ type: 'text', text }] }) })
const brk = (id: string): JSONContent => ({ type: 'horizontalRule', attrs: { id } })

/** The sample book, its second chapter in three scenes: written, planned, planned. */
function planned(patch: Partial<Chapter> = {}): Project {
  const p = structuredClone(createProjectFromTemplate('sample', 'The Ember Lantern', 'Ana'))
  const id = p.chapterOrder[1]
  const voss = Object.values(p.codex).find((e) => e.name.includes('Voss'))!
  p.chapters[id] = {
    ...p.chapters[id],
    target: 2400,
    content: { type: 'doc', content: [para('Voss read the ash.'), brk('b'), para(), para(), brk('c'), para()] },
    sceneSummaries: { opening: 'Voss finds the trail.', b: 'Mira hides the lantern in the marsh.', c: 'Voss burns the letter.' },
    scenePov: { c: voss.id },
    ...patch,
  }
  return p
}
const second = (p: Project) => p.chapterOrder[1]
const brief = (p: Project, scene?: number, more = {}) => sceneBrief(p, { chapterId: second(p), scene, ...more }) as SceneBrief & { problem?: string }

describe('what a scene is drafted from', () => {
  it('takes its summary, cast, point of view, length and the scenes beside it', () => {
    const p = planned()
    const b = brief(p, 2)
    expect(b).toMatchObject({ sceneKey: 'b', label: 'scene 2 of “Ashfall”', plan: 'Mira hides the lantern in the marsh.', written: 0, words: 800, before: 'Voss finds the trail.', after: 'Voss burns the letter.' })
    expect(b.cast.map((e) => e.name)).toContain('Mira')
    expect(brief(p, 3).pov?.name).toContain('Voss')
    // The last scene leads into the next chapter.
    expect(brief(p, 3).after).toBe(p.chapters[p.chapterOrder[2]].synopsis)
  })

  it('adds what the writer said, or goes by that alone', () => {
    expect(brief(planned(), 2, { brief: 'End on the light.', words: 300 })).toMatchObject({ plan: 'Mira hides the lantern in the marsh.\nEnd on the light.', words: 300 })
    expect(brief(planned({ sceneSummaries: {} }), 2, { brief: 'She drops it.' }).plan).toBe('She drops it.')
  })

  it('goes by the synopsis for a chapter that is one scene, and says when it can’t', () => {
    const one = planned({ content: { type: 'doc', content: [para()] }, sceneSummaries: undefined, synopsis: 'Voss picks up her trail.' })
    expect(brief(one)).toMatchObject({ plan: 'Voss picks up her trail.', label: '“Ashfall”' })
    expect(brief(planned()).problem).toMatch(/has 3 scenes. Say which/)
    expect(brief(planned(), 9).problem).toMatch(/3 scenes/)
    expect(brief(planned({ sceneSummaries: {} }), 2).problem).toMatch(/no summary/)
  })

  it('asks to carry on from what’s written', () => {
    const p = planned()
    const ask = (n: number) => sceneMessages(brief(p, n), { context: '', before: 'Text.' })[1].content
    expect(ask(1)).toContain('Carry on from where the text stops')
    expect(ask(2)).toContain('The text just before the scene')
    expect(ask(2)).toContain('about 800 words')
  })
})

describe('the draft', () => {
  it('is cleaned to prose alone', () => {
    expect(cleanDraft('<think>Hmm.</think>\n# The Marsh\n\nMira knelt.\n\n***\n\n“Go,” she said.')).toBe('Mira knelt.\n\n“Go,” she said.')
    expect(cleanDraft('Scene 2: The Marsh\n\nMira knelt.')).toBe('Mira knelt.')
    expect(cleanDraft('“Go.”')).toBe('“Go.”')
  })

  it('is known again in the scene it was put in', () => {
    expect(holdsDraft('Before.\nIt was hers.\nShe left.\n', 'It was *hers*.\n\nShe left.')).toBe(true)
    expect(holdsDraft('Before.\n', 'It was *hers*.')).toBe(false)
  })

  it('becomes paragraphs, with italics', () => {
    expect(draftParagraphs('It was *hers*.\n\n2 * 3 * 4')).toEqual([
      { type: 'paragraph', content: [{ type: 'text', text: 'It was ' }, { type: 'text', text: 'hers', marks: [{ type: 'italic' }] }, { type: 'text', text: '.' }] },
      para('2 * 3 * 4'),
    ])
  })
})

describe('saying it', () => {
  const p = planned()
  const read = (message: string, patch = {}) => {
    const r = plainRequest(message, { project: p, openChapter: second(p), openScene: 2, selection: '', companion: 'Lunaris', memory: false, ...patch })
    return r && 'actions' in r ? r.actions : r
  }
  const scene = (n: number, more = {}) => [{ action: 'draft_scene', chapter: 'Ashfall', scene: n, ...more }]

  it('knows this scene, a numbered one and the next', () => {
    expect(read('Draft this scene')).toEqual(scene(2))
    expect(read('Could you write scene three for me?')).toEqual(scene(3))
    expect(read('Draft the next scene, please.')).toEqual(scene(3))
    expect(read('Write me a first draft of scene 1 of Ashfall in about 500 words', { openChapter: undefined })).toEqual(scene(1, { words: 500 }))
  })

  it('takes what happens after a colon, as written', () => {
    expect(read('Draft this scene: Mira hides it. End on “Go.”')).toEqual(scene(2, { brief: 'Mira hides it. End on “Go.”' }))
  })

  it('drafts a chapter’s planned scenes, one card each', () => {
    expect(read('Build me a draft of this chapter')).toEqual([...scene(2), ...scene(3)])
    expect(read('Draft chapter 1')).toEqual([{ action: 'draft_scene', chapter: 'The Lantern Road' }])
  })

  it('leaves the rest to the model', () => {
    for (const m of ['Draft this scene from the point of view of Voss', 'Write a scene where Mira drowns', 'Should I draft this scene?', 'Write a letter to Voss', 'Draft this']) expect(read(m), m).toBeNull()
  })

  it('says on the card what goes into it', () => {
    const plan = planAction(p, { action: 'draft_scene', scene: 3 }, true, [], second(p))
    expect(plan).toMatchObject({ ok: true, title: 'Draft scene 3 of “Ashfall”' })
    expect(plan.ok && plan.detail).toMatch(/Voss burns the letter\.\nSeen through .*Voss.*About 800 words/)
    expect(planAction(p, { action: 'draft_scene' }, true, [])).toMatchObject({ ok: false })
  })
})

describe('in the chat', () => {
  let editor: Editor | undefined
  const turns = () => useAiStore.getState().turns
  const settled = () => vi.waitFor(() => expect(useAiStore.getState().busy).toBe(false))

  beforeEach(async () => {
    editor?.destroy()
    localStorage.clear()
    model.asked = []
    model.replies = []
    useAiStore.setState({ turns: [], busy: false })
    const p = planned()
    await useProjectStore.getState().createProject(p, 'localStorage')
    useWorkspaceStore.setState({ view: 'write', activeChapterId: second(p), selection: '', aiPanelOpen: true })
    editor = new Editor({ extensions: manuscriptSchema, content: p.chapters[second(p)].content })
    editorBridge.register(editor)
  })
  const lines = () => editor!.getJSON().content!.map((n) => (n.type === 'horizontalRule' ? '---' : (n.content ?? []).map((c) => (c as JSONContent).text).join('')))

  it('drafts once confirmed, each scene following the one before, and changes nothing itself', async () => {
    answerPlainly('Draft this chapter')
    expect(model.asked).toEqual([])
    model.replies = ['Mira knelt in the reeds.', 'Voss struck a match.']
    expect(runActions('g', turns()[1].actions!.map((a) => a.action))).toEqual([null, null])
    await vi.waitFor(() => expect(turns().filter((t) => t.draftOf).map((t) => t.content)).toEqual(['Mira knelt in the reeds.', 'Voss struck a match.']))
    await settled()
    expect(model.asked[0]).toContain('Voss read the ash.')
    expect(model.asked[1]).toContain('Mira knelt in the reeds.')
    expect(lines()).toEqual(['Voss read the ash.', '---', '', '', '---', ''])
  })

  it('goes in its own scene, in place of blank lines or after the text, as one step to undo', async () => {
    const id = useWorkspaceStore.getState().activeChapterId!
    expect(await placeDraft(id, 'b', 'Mira knelt.\n\nShe waited.')).toBe(true)
    expect(lines()).toEqual(['Voss read the ash.', '---', 'Mira knelt.', 'She waited.', '---', ''])
    editor!.commands.undo()
    expect(lines()).toEqual(['Voss read the ash.', '---', '', '', '---', ''])
    await placeDraft(id, 'opening', 'He stood.')
    expect(lines()[1]).toBe('He stood.')
    expect(await placeDraft(id, 'gone', 'No.')).toBe(false)
  })

  it('says why when it can’t, and shows a failure as one', async () => {
    const chapterId = useWorkspaceStore.getState().activeChapterId!
    expect(draftScene({ chapterId })).toMatch(/Say which/)
    expect(draftScene({ chapterId, scene: 2 })).toBeNull()
    await settled()
    expect(turns().at(-1)).toMatchObject({ error: true })
  })
})
