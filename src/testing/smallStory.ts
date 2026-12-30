/**
 * A tiny book for tests: three chapters of two sentences, five codex entries
 * and one link. Kept apart from the sample story writers see, so that can
 * change without touching tests.
 */
import { newId, type Chapter, type Project } from '@/domain/types'
import { countWords, textToDoc } from '@/lib/text/words'

const chapter = (id: string, title: string, synopsis: string, text: string, target: number): Chapter => ({
  id,
  title,
  synopsis,
  status: 'draft',
  content: textToDoc(text),
  wordCount: countWords(text),
  target,
})

/** The tiny book, with a fresh id each time. */
export function smallStory(title = 'The Ember Lantern', author = ''): Project {
  const chapters = [
    chapter('ch_1', 'The Lantern Road', 'Mira leaves Hollowmere with the stolen lantern.',
      'Mira pulled her hood low as the gates of Hollowmere fell behind her.\n\nThe Ember Lantern hummed against her ribs, warm as a second heart.',
      40),
    chapter('ch_2', 'Ashfall', 'Captain Voss picks up her trail.',
      'Captain Voss read the ash on the road the way other men read letters.\n\n"She went east," he said. "Toward the Glass Marsh."',
      300),
    chapter('ch_3', 'The Glass Marsh', 'The lantern wakes.',
      'Nothing grew in the Glass Marsh, but everything reflected.\n\nWhen Mira lifted the lantern, a thousand drowned lights answered.',
      300),
  ]
  return {
    formatVersion: 2,
    id: newId('prj'),
    title,
    author,
    chapterOrder: chapters.map((c) => c.id),
    chapters: Object.fromEntries(chapters.map((c) => [c.id, c])),
    codex: {
      cx_mira: {
        id: 'cx_mira', kind: 'character', name: 'Mira', aliases: ['the thief'],
        summary: 'A young courier-turned-thief from Hollowmere.',
        fields: { 'Voice & Tone': 'Wry, clipped, hides fear behind jokes.' },
      },
      cx_voss: {
        id: 'cx_voss', kind: 'character', name: 'Captain Voss', aliases: ['Voss'],
        summary: 'Hollowmere watch captain; patient, relentless tracker.', fields: {},
      },
      cx_lantern: {
        id: 'cx_lantern', kind: 'item', name: 'Ember Lantern', aliases: ['the lantern'],
        summary: 'An heirloom lantern that answers to old lights. Warm to the touch.', fields: {},
      },
      cx_hollowmere: {
        id: 'cx_hollowmere', kind: 'location', name: 'Hollowmere', aliases: [],
        summary: 'A walled river town ruled by the Lamplighters Guild.', fields: { Climate: 'Damp, foggy' },
      },
      cx_marsh: {
        id: 'cx_marsh', kind: 'location', name: 'Glass Marsh', aliases: ['the marsh'],
        summary: 'A dead wetland whose still water reflects things that are not there.', fields: {},
      },
    },
    relationships: [{ id: 'rel_1', from: 'cx_voss', to: 'cx_mira', label: '' }],
    canvas: { positions: {} },
    goals: { dailyWords: 250 },
  }
}
