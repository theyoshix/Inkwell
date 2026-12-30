import type { JSONContent } from '@tiptap/react'
import type { Chapter, CodexEntry, Id, Project } from '@/domain/types'
import { SCENE_BREAK } from '@/features/editor/sceneBreak'
import { countWords, textToDoc } from '@/lib/text/words'
import { SAMPLE_PROSE } from './sampleProse'

/** A line of `***` in the sample's text. */
const BREAK = /\n\*\*\*\n/

/** Turn *these* into italics. */
function withItalics(doc: JSONContent): JSONContent[] {
  return (doc.content ?? []).map((para) => ({
    ...para,
    content: (para.content?.[0].text ?? '')
      .split(/(\*[^*]+\*)/)
      .filter(Boolean)
      .map((t) => (t.startsWith('*') ? { type: 'text', text: t.slice(1, -1), marks: [{ type: 'italic' }] } : { type: 'text', text: t })),
  }))
}

/** A chapter's document and word count: its scenes joined by breaks whose ids are `<chapter>_s2`, `_s3`… */
function written(id: Id, prose: string): Pick<Chapter, 'content' | 'wordCount'> {
  const scenes = prose.split(BREAK)
  return {
    content: { type: 'doc', content: scenes.flatMap((s, i) => [...(i ? [{ type: SCENE_BREAK, attrs: { id: `${id}_s${i + 1}` } }] : []), ...withItalics(textToDoc(s))]) },
    wordCount: scenes.reduce((n, s) => n + countWords(s), 0),
  }
}

const planned: Pick<Chapter, 'content' | 'wordCount'> = { content: { type: 'doc', content: [{ type: 'paragraph' }] }, wordCount: 0 }

const entry = (id: Id, kind: CodexEntry['kind'], name: string, aliases: string[], summary: string, more: Partial<CodexEntry> = {}): CodexEntry => ({ id, kind, name, aliases, summary, fields: {}, ...more })

/**
 * The sample story, shown until the writer opens a project of their own: a
 * short book in progress. Seven chapters are written, the last of them roughly,
 * and one is only planned, so
 * every view has something real in it: parts, scenes, a flashback, two points
 * of view, plot threads, ideas, links and details that change. (No story
 * structure: its advice on where beats fall would be about an unfinished book.)
 * Nothing about the writer is made up: no words per day, no streak. Ten
 * mistakes are hidden in it on purpose (features/sampleHunt/planted.ts).
 */
export function createSampleProject(): Project {
  const road = written('ch_1', SAMPLE_PROSE.road)
  const chapters: Chapter[] = [
    {
      id: 'ch_1', title: 'The Lantern Road', synopsis: 'Mira leaves Hollowmere with the stolen lantern, and finds it has its own idea of where to go.',
      status: 'done', mood: 'tense', part: 'pt_1', pov: 'cx_mira', storyDay: 1, storyTime: 'Dusk', ...road,
      threads: ['th_lantern', 'th_chase'],
      plotNotes: { th_lantern: 'It goes cold when she turns south.', th_chase: 'Lamp forty-three is dark: the Guild knows.' },
    },
    {
      id: 'ch_2', title: 'Ashfall', synopsis: 'Captain Voss picks up her trail, and the Guildmaster tells him slightly too much.',
      status: 'done', mood: 'mysterious', part: 'pt_1', pov: 'cx_voss', storyDay: 2, storyTime: 'Morning', ...written('ch_2', SAMPLE_PROSE.ashfall),
      sceneSummaries: { opening: 'Voss reads the ash and sees that she changed her mind.', ch_2_s2: 'Harrow wants the lantern back lit, and mentions the fever.' },
      threads: ['th_chase'], sceneThreads: { ch_2_s2: ['th_drowning'] },
      plotNotes: { th_chase: 'The ash is still warm. He can follow it anywhere.', th_drowning: 'How does Harrow know about the fever?' },
      target: 300,
    },
    {
      id: 'ch_3', title: 'The Locked Room', synopsis: 'The night before: Pim, a door with no lock, and a wall of names.',
      status: 'revising', mood: 'wonder', part: 'pt_1', pov: 'cx_mira', storyDay: 0, storyTime: 'Midnight', ...written('ch_3', SAMPLE_PROSE.room),
      threads: ['th_lantern', 'th_drowning'],
      plotNotes: { th_lantern: 'It knows the family’s old name.', th_drowning: 'Every lamp has a name beside its number.' },
      target: 300,
    },
    {
      id: 'ch_4', title: 'Rusk’s Ferry', synopsis: 'An old ferrywoman has been expecting them both.',
      status: 'revising', mood: 'mysterious', part: 'pt_2', pov: 'cx_mira', storyDay: 3, storyTime: 'Afternoon', ...written('ch_4', SAMPLE_PROSE.ferry),
      sceneSummaries: { opening: 'Bettany lets Mira aboard: the lantern was her sister’s.', ch_4_s2: 'Voss finds a cup of tea waiting for him.' },
      scenePov: { ch_4_s2: 'cx_voss' },
      threads: ['th_lantern', 'th_chase'],
      plotNotes: { th_lantern: 'It used to sit on a kitchen sill.', th_chase: 'He could swim for it. He drinks the tea.' },
      target: 350,
    },
    {
      id: 'ch_5', title: 'The Glass Marsh', synopsis: 'What lies under the water, and who put it there. The lantern wakes.',
      status: 'draft', mood: 'dread', part: 'pt_2', pov: 'cx_mira', storyDay: 4, storyTime: 'Evening', ...written('ch_5', SAMPLE_PROSE.marsh),
      threads: ['th_lantern', 'th_drowning'],
      plotNotes: { th_lantern: 'A thousand lights answer it.', th_drowning: 'The Guild opened the sluices.' },
      target: 400,
    },
    {
      id: 'ch_6', title: 'Low Water', synopsis: 'For one hour the drowned street stands dry, and Voss finds his own front door.',
      status: 'draft', mood: 'melancholy', part: 'pt_2', pov: 'cx_mira', storyDay: 4, storyTime: 'Moonset', ...written('ch_6', SAMPLE_PROSE.water),
      sceneSummaries: { opening: 'Mira and Voss, face to face at the blue door.', ch_6_s2: 'Bettany explains what the fire could do.' },
      threads: ['th_chase', 'th_drowning'],
      plotNotes: { th_chase: 'The hunt ends here. Does he use the warrant?', th_drowning: 'There was no fever.' },
      target: 500,
    },
    {
      id: 'ch_7', title: 'The Drowned Bell', synopsis: 'Pim is missing from the Guild house, and the bell is ringing in Hollowmere now. Mira and Voss go back together.',
      status: 'draft', mood: 'tense', part: 'pt_3', pov: 'cx_voss', storyDay: 5, storyTime: 'Dawn', ...written('ch_7', SAMPLE_PROSE.bell),
      sceneSummaries: { opening: 'The bell gets there first. Pim’s bed is empty.', ch_7_s2: 'Harrow says what he did, and what he didn’t.' },
      threads: ['th_lantern', 'th_drowning'],
      plotNotes: { th_lantern: 'It’s burning low. How long do they have?', th_drowning: 'Harrow’s side: who would have chosen differently?' },
      target: 500,
    },
    {
      id: 'ch_8', title: 'What the Fire Kept', synopsis: 'One night without lamps.',
      status: 'draft', part: 'pt_3', pov: 'cx_mira', storyDay: 6, storyTime: 'Night', ...planned,
      threads: ['th_lantern'],
      plotNotes: { th_lantern: 'Forty-three goes first.' },
      target: 600,
    },
  ]
  // A target just past what's written: a sentence or two reaches it, and the companion notices.
  chapters[0].target = Math.ceil((road.wordCount + 8) / 10) * 10
  const codex = [
    entry('cx_mira', 'character', 'Mira', ['the thief'], 'A courier from Hollowmere, and a thief for one night so far.', {
      fields: { 'Voice & Tone': 'Wry, clipped, hides fear behind jokes.', Wants: 'To get Pim out of the Guild house.', Age: '19', Looks: 'Small and quick, with short black hair.' },
    }),
    entry('cx_voss', 'character', 'Captain Voss', ['Voss', 'Edric'], 'Captain of the Hollowmere watch: patient, courteous, and very hard to lose.', {
      fields: { 'Voice & Tone': 'Few words, all of them considered.', Loyalty: 'The Guild, for thirty years.', Age: '67' },
      changes: [{ id: 'fc_voss', field: 'Loyalty', chapterId: 'ch_6', value: 'Nobody’s, since the blue door.' }],
    }),
    entry('cx_pim', 'character', 'Pim', [], 'Mira’s brother, eleven, apprenticed to the Lamplighters. Hears the lantern in his sleep.', {
      fields: { 'Voice & Tone': 'Earnest, literal, insufferable when right.', Age: '11' },
    }),
    entry('cx_bettany', 'character', 'Bettany Rusk', ['Bettany', 'the ferrywoman'], 'Runs the only ferry to the marsh. The last person who remembers the low town.', {
      fields: { 'Voice & Tone': 'Dry as a biscuit. Never explains twice.', Secret: 'She quarreled with her sister the night of the flood.' },
    }),
    entry('cx_harrow', 'character', 'Guildmaster Harrow', ['Harrow', 'the Guildmaster'], 'Head of the Lamplighters. Keeps nine lamps in a room with no windows.', {
      fields: { 'Voice & Tone': 'Mild. Answers a different question than the one you asked.' },
    }),
    entry('cx_lantern', 'item', 'Ember Lantern', ['the lantern'], 'A dented kitchen lantern whose fire has never gone out. It goes warm or cold to say where it wants to go.', {
      fields: { Holds: 'The last hearth fire of the low town.', Leaves: 'A trail of ash that stays warm all night.' },
    }),
    entry('cx_hollowmere', 'location', 'Hollowmere', [], 'A walled river town, lit every night by the Lamplighters’ white lamps.', { fields: { Climate: 'Damp, foggy' } }),
    entry('cx_marsh', 'location', 'Glass Marsh', ['the marsh'], 'Still water that reflects things that aren’t there. The low town of Hollowmere lies under it.'),
    entry('cx_guild', 'faction', 'Lamplighters', ['the Guild'], 'The guild that lights Hollowmere, and rules it.', { fields: { Seat: 'The Guild house, by the river gate' } }),
    entry('cx_drowning', 'lore', 'The Drowning', ['the sluices', 'low town'], 'Sixty years ago the river was going to take half of Hollowmere. The Guild chose which half.', {
      fields: { 'What the Guild says': 'There was no flood, only a fever.' },
    }),
  ]
  return {
    formatVersion: 2,
    id: 'sample',
    title: 'The Ember Lantern',
    author: '',
    chapterOrder: chapters.map((c) => c.id),
    chapters: Object.fromEntries(chapters.map((c) => [c.id, c])),
    parts: [
      { id: 'pt_1', title: 'Part One: Ash' },
      { id: 'pt_2', title: 'Part Two: Water' },
      { id: 'pt_3', title: 'Part Three: Fire' },
    ],
    codex: Object.fromEntries(codex.map((e) => [e.id, e])),
    relationships: [
      { id: 'rel_1', from: 'cx_voss', to: 'cx_mira', label: 'hunts', kind: 'rival', steps: [{ id: 'ls_1', chapterId: 'ch_6', label: 'truce', kind: 'ally' }] },
      { id: 'rel_2', from: 'cx_mira', to: 'cx_pim', label: 'brother', kind: 'family' },
      { id: 'rel_3', from: 'cx_bettany', to: 'cx_voss', label: 'knew him as a boy' },
      { id: 'rel_4', from: 'cx_harrow', to: 'cx_guild', label: 'leads' },
      { id: 'rel_5', from: 'cx_lantern', to: 'cx_drowning', label: 'survived' },
    ],
    threads: {
      th_lantern: { id: 'th_lantern', name: 'What the lantern wants', color: 'amber' },
      th_chase: { id: 'th_chase', name: 'The chase', color: 'blue' },
      th_drowning: { id: 'th_drowning', name: 'What the Guild did', color: 'violet' },
    },
    ideas: {
      cards: {
        id_1: { id: 'id_1', text: 'What if the bell is Pim’s?', author: 'writer', color: 'violet' },
        id_2: { id: 'id_2', text: 'Harrow lost someone in the low town too.', author: 'writer', color: 'amber' },
        id_3: { id: 'id_3', text: 'The last line should be a match being struck.', author: 'writer' },
      },
      positions: { id_1: { x: 0, y: 0 }, id_2: { x: 280, y: 40 }, id_3: { x: 120, y: 190 } },
      links: [{ id: 'il_1', from: 'id_1', to: 'id_2' }],
    },
    synopses: {
      blurb: 'Every lamp in Hollowmere burns white, and steady, and all night long. Nobody asks what they burn. Then a courier named Mira steals the one lantern that burns red, and it starts telling her where to go.',
    },
    bookDetails: { epigraph: 'A lamp is a promise.\n\nHollowmere saying' },
    // A block about as tall as it is wide, so the first look at the canvas is close enough to read: a row for each part, the
    // codex under them, and the bottom right corner left to the minimap.
    canvas: {
      positions: {
        ch_1: { x: 0, y: 0 }, ch_2: { x: 290, y: 0 }, ch_3: { x: 580, y: 0 },
        ch_4: { x: 0, y: 180 }, ch_5: { x: 290, y: 180 }, ch_6: { x: 580, y: 180 },
        ch_7: { x: 0, y: 360 }, ch_8: { x: 290, y: 360 }, cx_bettany: { x: 580, y: 400 },
        cx_pim: { x: 0, y: 550 }, cx_mira: { x: 290, y: 550 }, cx_voss: { x: 580, y: 550 },
        cx_lantern: { x: 0, y: 630 }, cx_drowning: { x: 290, y: 630 },
        cx_harrow: { x: 0, y: 710 }, cx_guild: { x: 290, y: 710 },
        cx_hollowmere: { x: 0, y: 790 }, cx_marsh: { x: 290, y: 790 },
      },
    },
    goals: { dailyWords: 250, projectWords: 3000 },
  }
}
