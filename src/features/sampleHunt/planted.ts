/**
 * The mistakes hidden in the sample story on purpose, so a writer can see what
 * their model catches: five in the story, for a read of the whole book, and
 * five in the wording of its rough last chapter, for proofreading. Pure.
 *
 * The sample's text (features/project/sampleProse.ts) holds each quote here
 * word for word; planted.test.ts keeps the two together.
 */
import type { BookFinding, FindingPlace, Id, Project } from '@/domain/types'
import { docToText } from '@/lib/text/words'

/** One hidden mistake. */
export interface Planted {
  id: string
  /** `story`: for a read of the whole book. `wording`: for proofreading. */
  kind: 'story' | 'wording'
  /** The answer. */
  answer: string
  /** Where it is; the wrong one last. */
  places: FindingPlace[]
  /** The card that says otherwise, if one does. */
  entryId?: Id
}

/** The chapter with the wording mistakes. */
export const ROUGH_CHAPTER: Id = 'ch_7'

/** Every hidden mistake, in the order the answers are shown. */
export const PLANTED: readonly Planted[] = [
  {
    id: 'age', kind: 'story', entryId: 'cx_pim',
    answer: 'Pim is eleven, and later he’s nine.',
    places: [{ chapterId: 'ch_3', quote: 'He was eleven' }, { chapterId: 'ch_7', quote: 'He’s nine years old' }],
  },
  {
    id: 'hair', kind: 'story', entryId: 'cx_mira',
    answer: 'Mira’s card gives her short black hair. Here it’s a long red braid.',
    places: [{ chapterId: 'ch_5', quote: 'Her long red braid' }],
  },
  {
    id: 'knife', kind: 'story',
    answer: 'Mira gives Pim her only knife, then has it with her in the marsh.',
    places: [{ chapterId: 'ch_3', quote: 'the only knife she owned' }, { chapterId: 'ch_6', quote: 'drew her knife from her boot' }],
  },
  {
    id: 'window', kind: 'story', entryId: 'cx_harrow',
    answer: 'Harrow’s room has no windows, until he’s standing at one.',
    places: [{ chapterId: 'ch_2', quote: 'nine lamps and no windows' }, { chapterId: 'ch_7', quote: 'standing at the window' }],
  },
  {
    id: 'letter', kind: 'story',
    answer: 'Pim’s letter, to be opened at the marsh, is never mentioned again.',
    places: [{ chapterId: 'ch_3', quote: 'a letter, folded small and sealed with candle wax' }],
  },
  { id: 'there', kind: 'wording', answer: '“there” should be “their”.', places: [{ chapterId: 'ch_7', quote: 'with there hands' }] },
  { id: 'of', kind: 'wording', answer: '“should of” should be “should have”.', places: [{ chapterId: 'ch_7', quote: 'should of gone' }] },
  { id: 'the', kind: 'wording', answer: '“the” is there twice.', places: [{ chapterId: 'ch_7', quote: 'the the wick' }] },
  { id: 'recieved', kind: 'wording', answer: '“recieved” should be “received”.', places: [{ chapterId: 'ch_7', quote: 'recieved' }] },
  { id: 'were', kind: 'wording', answer: '“Only one … were” should be “was”.', places: [{ chapterId: 'ch_7', quote: 'Only one of his nine lamps were' }] },
]

/** Whether a project is the sample story, or one started from it. */
export const isSampleStory = (project: Pick<Project, 'codex' | 'chapters'>) => !!project.codex.cx_bettany && !!project.chapters[ROUGH_CHAPTER]

const textOf = (project: Pick<Project, 'chapters'>, id: Id) => (project.chapters[id] ? docToText(project.chapters[id].content) : '')

/** How near a find's words have to be to a mistake's to be about it, in characters. */
const NEAR = 60

/** Whether two places are about the same words, or words right beside them. */
function sameSpot(project: Pick<Project, 'chapters'>, a: FindingPlace, b: FindingPlace): boolean {
  if (a.chapterId !== b.chapterId || !a.quote) return false
  const text = textOf(project, a.chapterId)
  const [x, y] = [text.indexOf(a.quote), text.indexOf(b.quote)]
  return x >= 0 && y >= 0 && x < y + b.quote.length + NEAR && y < x + a.quote.length + NEAR
}

/** Whether a find is about a mistake: it points at the wrong words, and at what they go against. */
function isAbout(project: Pick<Project, 'chapters'>, find: BookFinding, m: Planted): boolean {
  const at = (p: FindingPlace) => find.places.some((f) => sameSpot(project, f, p))
  return at(m.places.at(-1)!) && (m.places.slice(0, -1).every(at) || (!!m.entryId && find.entryId === m.entryId))
}

/** A mistake, and what's become of it. */
export interface HuntResult extends Planted {
  /** `found`: in the last read of the whole book. `fixed`: its words are gone. `hidden`: neither, yet. */
  state: 'found' | 'fixed' | 'hidden'
}

/** How the hunt stands: every mistake with what's become of it. */
export function huntResults(project: Pick<Project, 'chapters' | 'bookRead'>): HuntResult[] {
  const finds = project.bookRead?.findings ?? []
  return PLANTED.map((m) => ({
    ...m,
    state: m.places.some((p) => !textOf(project, p.chapterId).includes(p.quote)) ? 'fixed' : m.kind === 'story' && finds.some((f) => isAbout(project, f, m)) ? 'found' : 'hidden',
  }))
}

/** What to say to see the answers. */
export const ASK_ANSWERS = 'What mistakes are hidden here?'

/** A line on how a read of the whole book did, without giving the rest away; '' outside the sample story. */
export function huntScore(project: Project): string {
  if (!isSampleStory(project)) return ''
  const left = huntResults(project).filter((m) => m.kind === 'story' && m.state !== 'fixed')
  const found = left.filter((m) => m.state === 'found').length
  if (!left.length) return ''
  if (found === left.length) return `That’s ${left.length === 1 ? 'the one mistake' : `all ${left.length} of the mistakes`} hidden in the story.`
  return `As far as I can tell, that’s ${found || 'none'} of the ${left.length} mistakes hidden in the story.`
}
