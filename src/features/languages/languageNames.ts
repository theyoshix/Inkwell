/** Names from a language: two of its words put together ("Black River"), or its sounds alone. Offline, no model. */
import type { Language } from '@/domain/types'
import type { NameFor, NameIdea } from '@/features/names/nameHelper'
import { COMMON_MEANINGS } from './commonMeanings'
import { isMouthful, makeWords, meaningsOf } from './languages'

/** What the second half of a name is about, by what it's for. */
const HEADS: Record<NameFor, string[]> = { person: ['living', 'land', 'people'], place: ['land', 'places'], thing: ['things'], group: ['people', 'living'] }
/** What the first half is about. */
const FIRST = ['qualities', 'land', 'living']
const NAME_MAX = 14

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

/** The words of a language that mean something from these groups. */
function wordsAbout(language: Language, groups: string[]) {
  const about = new Set(COMMON_MEANINGS.filter((g) => groups.includes(g.id)).flatMap((g) => g.meanings))
  return language.words.flatMap((w) => {
    const meaning = meaningsOf(w.meaning).find((m) => about.has(m))
    return meaning ? [{ word: w.word, meaning }] : []
  })
}

/**
 * Names that sound like the language, about half with a meaning when its dictionary has the words for it.
 * @param refuse - Names not to make: the story's own, and ones already shown.
 */
export function languageNames(language: Language, forWhat: NameFor, count: number, { refuse, random = Math.random }: { refuse: (name: string) => boolean; random?: () => number }): NameIdea[] {
  const out: NameIdea[] = []
  const seen = new Set<string>()
  const firsts = wordsAbout(language, FIRST)
  const heads = wordsAbout(language, HEADS[forWhat])
  const any = <T,>(list: T[]) => list[Math.floor(random() * list.length)]
  for (let tries = 0; firsts.length && heads.length && tries < count * 20 && out.length < Math.floor(count / 2); tries++) {
    const [a, b] = [any(firsts), any(heads)]
    if (a.meaning === b.meaning) continue
    // "vel" and "lan" run together as "velan".
    const joined = a.word + (a.word.at(-1)?.toLowerCase() === b.word[0].toLowerCase() ? b.word.slice(1) : b.word)
    const name = capital(joined.replace(/\s+/g, ''))
    if (name.length > NAME_MAX || isMouthful(name) || seen.has(name) || refuse(name)) continue
    seen.add(name)
    out.push({ name, note: `${a.meaning} + ${b.meaning}` })
  }
  const plain = makeWords(language.sounds, count - out.length, { least: 2, refuse: (w) => refuse(w) || seen.has(capital(w)), random })
  return [...out, ...plain.map((w) => ({ name: capital(w), note: '' }))]
}
