import { describe, expect, it } from 'vitest'
import type { BookFinding, Project } from '@/domain/types'
import { plainRequest } from '@/features/ai/requests'
import { createSampleProject } from '@/features/project/sampleProject'
import { createProjectFromTemplate } from '@/features/project/templates'
import { docToText, textToDoc } from '@/lib/text/words'
import { smallStory } from '@/testing/smallStory'
import { ASK_ANSWERS, huntResults, huntScore, isSampleStory, PLANTED, ROUGH_CHAPTER, type Planted } from './planted'

const find = (m: Planted, places = m.places): BookFinding => ({ id: m.id, kind: 'contradiction', note: 'x', places })
const withFinds = (findings: BookFinding[]): Project => ({ ...createSampleProject(), bookRead: { notes: {}, findings } })
const states = (p: Project) => Object.fromEntries(huntResults(p).map((m) => [m.id, m.state]))
const story = PLANTED.filter((m) => m.kind === 'story')

describe('the mistakes hidden in the sample story', () => {
  it('are each in the text, word for word and once', () => {
    const p = createSampleProject()
    for (const m of PLANTED) for (const { chapterId, quote } of m.places) expect(docToText(p.chapters[chapterId].content).split(quote), quote).toHaveLength(2)
    expect(story).toHaveLength(5)
    const wording = PLANTED.filter((m) => m.kind === 'wording')
    expect(wording).toHaveLength(5)
    expect(wording.every((m) => m.places.every((x) => x.chapterId === ROUGH_CHAPTER))).toBe(true)
    expect(p.codex.cx_mira.fields.Looks).toContain('short black hair')
    expect(p.codex.cx_pim.fields.Age).toBe('11')
    // The letter turns up once and never again.
    expect(p.chapterOrder.slice(3).some((id) => /\bletter\b/.test(docToText(p.chapters[id].content)))).toBe(false)
  })

  it('counts one as found when a find points at the wrong words and what they go against', () => {
    const [age, hair] = story
    expect(states(withFinds([find(age), find(hair)]))).toMatchObject({ age: 'found', hair: 'found', knife: 'hidden' })
    expect(states(withFinds([find(age, [age.places[1]])])).age).toBe('hidden')
    expect(states(withFinds([{ ...find(age, [age.places[1]]), kind: 'card', entryId: 'cx_pim' }])).age).toBe('found')
    // The window is a few words from two typos: those are proofreading's to find.
    expect(states(withFinds([find(story[3])]))).toMatchObject({ window: 'found', recieved: 'hidden', were: 'hidden' })
    expect(states(withFinds([find(hair, [{ chapterId: 'ch_5', quote: 'Nothing grew in the Glass Marsh' }])])).hair).toBe('hidden')
  })

  it('counts one as fixed once its words are gone', () => {
    const p = createSampleProject()
    p.chapters.ch_7 = { ...p.chapters.ch_7, content: textToDoc(docToText(p.chapters.ch_7.content).replace('recieved', 'received')) }
    expect(states(p)).toMatchObject({ recieved: 'fixed', there: 'hidden' })
  })

  it('scores a read of the whole book, only on the sample story', () => {
    expect(huntScore(withFinds([]))).toContain('none of the 5')
    expect(huntScore(withFinds([find(story[0])]))).toContain('1 of the 5')
    expect(huntScore(withFinds(story.map((m) => find(m))))).toContain('all 5')
    expect(huntScore(smallStory())).toBe('')
    expect(isSampleStory(createProjectFromTemplate('sample', 'Mine', ''))).toBe(true)
  })

  it('gives the answers when asked, only on the sample story', () => {
    const scene = { selection: '', companion: 'Lunaris', memory: false }
    for (const said of [ASK_ANSWERS, 'What mistakes did you hide?', 'Show me the answers', 'Where are the mistakes hidden?']) {
      expect(plainRequest(said, { ...scene, project: createSampleProject() }), said).toEqual({ ask: 'answers' })
      expect(plainRequest(said, { ...scene, project: smallStory() }), said).toBeNull()
    }
    expect(plainRequest('What mistakes does Mira make?', { ...scene, project: createSampleProject() })).toBeNull()
  })
})
