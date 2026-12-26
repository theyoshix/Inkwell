/**
 * Words in their forms: from the one on the page to the one in the thesaurus
 * ("walked" to walk, past), and from a suggestion back to the form the
 * sentence needs (stroll to "strolled"). The data lists irregular forms;
 * the rest follow English's rules.
 */
import type { PartOfSpeech, WordData } from './data'

/** How a word is inflected; `base` is as the thesaurus has it. */
export type WordForm = 'base' | 'plural' | 's' | 'past' | 'participle' | 'ing' | 'more' | 'most'

/** What a word on the page may be: a word in the thesaurus, and its form. */
export interface Reading {
  word: string
  pos: PartOfSpeech
  form: WordForm
}

type Forms = Pick<WordData, 'forms' | 'formOf' | 'words'>

const VOWEL = /[aeiou]/
/** Short words ending consonant-vowel-consonant double the last letter: slim, slimmed. */
const doubles = (w: string) => /^[^aeiou]*[aeiou][bdgklmnprtz]$/.test(w) || /^[^aeiou]*qu[aeiou][bdgklmnprtz]$/.test(w)

/** Verbs that don't change in the past, beyond those the data shows by doubling only in "cutting". */
const UNCHANGED = new Set(['burst', 'cast', 'cost', 'hurt', 'read', 'spread', 'thrust', 'broadcast', 'forecast', 'recast', 'typecast', 'miscast', 'reread', 'proofread', 'misread', 'cut', 'hit', 'let', 'put', 'set', 'shut', 'split', 'quit', 'rid', 'shed', 'slit', 'bet', 'wed', 'upset', 'reset', 'beset', 'offset', 'undercut'])
/** Verbs whose regular past is the usual one, whatever else the data lists ("burnt", "addrest"). */
const REGULAR = new Set(['burn', 'dream', 'learn', 'lean', 'leap', 'spell', 'spill', 'spoil', 'smell', 'bless', 'address', 'abide', 'bypass', 'clothe', 'curse', 'grip', 'knit', 'sweat', 'work', 'reave', 'dive', 'plead', 'light', 'gin', 'pen', 'swap', 'whiz', 'wake up'])
/** Verbs whose two pasts the rules below would mix up: past, participle. */
const SPECIAL: Record<string, [string, string]> = {
  be: ['was', 'been'],
  strike: ['struck', 'struck'],
  bear: ['bore', 'borne'],
  hang: ['hung', 'hung'],
  spit: ['spat', 'spat'],
  shine: ['shone', 'shone'],
  beat: ['beat', 'beaten'],
  get: ['got', 'got'],
  forbid: ['forbade', 'forbidden'],
  bid: ['bade', 'bidden'],
  cleave: ['cleft', 'cleft'],
  shoe: ['shod', 'shod'],
  weave: ['wove', 'woven'],
  win: ['won', 'won'],
}

/** Words in -o that add -es (most just add -s). */
const ES = /(^|\W)(echo|hero|potato|tomato|torpedo|veto|embargo|go|do|undo|redo|outdo|overdo|forgo|undergo)$/
/** Nouns the same in the plural. */
const SAME_PLURAL = /(^|\W)(sheep|deer|series|species|aircraft|spacecraft|hovercraft|salmon|trout|squid|swine|offspring|bison|moose|cod|elk)$|(^|[a-z])fish$/

const withEd = (w: string) => (w.endsWith('e') ? `${w}d` : /[^aeiou]y$/.test(w) ? `${w.slice(0, -1)}ied` : doubles(w) ? `${w}${w.at(-1)}ed` : `${w}ed`)
const withIng = (w: string) => (/ie$/.test(w) ? `${w.slice(0, -2)}ying` : /[^eoy]e$/.test(w) && w !== 'be' ? `${w.slice(0, -1)}ing` : doubles(w) ? `${w}${w.at(-1)}ing` : `${w}ing`)
const withS = (w: string) => (/^[^aeiou]*u?[aeiou]z$/.test(w) ? `${w}zes` : /(s|x|z|ch|sh)$/.test(w) || ES.test(w) ? `${w}es` : /[^aeiou]y$/.test(w) ? `${w.slice(0, -1)}ies` : `${w}s`)
const plural = (w: string) => (SAME_PLURAL.test(w) ? w : /man$/.test(w) && !/(^|\W)(hu|ger|ro|talis|sha|otto|cai|nor|tur)man$/.test(w) ? `${w.slice(0, -2)}en` : withS(w))
/** American spelling keeps one l where British doubles it: traveled, travelled. */
const oneL = (w: string) => /[^aeiou]?[aeiou].*[aeiou]l$/.test(w) && !/(pel|xcel|trol|rebel|annul|extol|fulfil|enrol|distil|instil|[aeiou]{2}l)$/.test(w)

/** A verb's past and participle. */
function pasts(data: Forms, verb: string): [string, string] {
  const regular: [string, string] = [withEd(verb), withEd(verb)]
  if (SPECIAL[verb]) return SPECIAL[verb]
  if (UNCHANGED.has(verb)) return [verb, verb]
  if (REGULAR.has(verb)) return regular
  const listed = data.forms.get(`${verb}|v`) ?? []
  const ed = listed.find((f) => f.endsWith('ed') && f.startsWith(verb.slice(0, 2)) && f.length > verb.length)
  if (ed) return [ed, ed]
  const past = listed.filter((f) => !f.endsWith('ing') && !f.endsWith('s'))
  if (!past.length) return regular
  // came, became, ran: the participle is the verb itself.
  if (past.length === 1 && (/come$/.test(verb) || /run$/.test(verb))) return [past[0], verb]
  const participle = past.find((f) => /[aeiou](ng|nk|n|m)$/.test(f) && /u(ng|nk|n|m)$/.test(f)) ?? past.find((f) => /(n|ne)$/.test(f))
  // shown, mown: only the participle is irregular.
  if (past.length === 1) return participle && !/u/.test(participle) ? [regular[0], participle] : [past[0], past[0]]
  return [past.find((f) => f !== participle && !/(en|ne)$/.test(f)) ?? past[0], participle ?? past[0]]
}

/**
 * Put one word in a form; a phrase changes in its verb ("walk about", "walked
 * about") or its last word.
 * @param spelling - The book's: American has "traveled" for "travelled".
 */
export function inflect(data: Forms, word: string, pos: PartOfSpeech, form: WordForm, spelling: 'us' | 'uk' = 'us'): string {
  if (form === 'base') return word
  const whole = data.forms.has(`${word}|${pos}`)
  if (word.includes(' ') && !whole) {
    if (form === 'more' || form === 'most') return `${form} ${word}`
    const at = pos === 'v' ? word.indexOf(' ') : word.lastIndexOf(' ')
    return pos === 'v' ? inflect(data, word.slice(0, at), pos, form, spelling) + word.slice(at) : word.slice(0, at + 1) + inflect(data, word.slice(at + 1), pos, form, spelling)
  }
  if (pos === 'v' && spelling === 'us' && oneL(word) && (form === 'past' || form === 'participle' || form === 'ing')) return `${word}${form === 'ing' ? 'ing' : 'ed'}`
  if (word === 'far' && (form === 'more' || form === 'most')) return form === 'more' ? 'farther' : 'farthest'
  const listed = data.forms.get(`${word}|${pos}`) ?? []
  switch (form) {
    case 'plural':
      return listed[0] ?? plural(word)
    case 's':
      return word === 'be' ? 'is' : word === 'have' ? 'has' : withS(word)
    case 'past':
      return pasts(data, word)[0]
    case 'participle':
      return pasts(data, word)[1]
    case 'ing':
      return listed.find((f) => f.endsWith('ing')) ?? withIng(word)
    default: {
      const end = form === 'more' ? 'er' : 'est'
      const known = listed.find((f) => (form === 'more' ? /(er|worse|less|more)$/ : /st$/).test(f))
      if (known) return known
      // One short beat takes the ending; anything longer takes "more".
      if (pos === 'a' && /^[^aeiou]*[aeiou]{1,2}[^aeiou]*e?$/.test(word) && word.length <= 7) return word.endsWith('e') ? word + end.slice(1) : doubles(word) ? word + word.at(-1) + end : word + end
      return `${form} ${word}`
    }
  }
}

/** A helping verb, and what may come between it and its participle ("had never walked"). */
const HELPERS = /(?:\b(?:have|has|had|having|be|is|are|was|were|been|being|am|get|gets|got)|['’](?:ve|d|s|re|m)|n['’]t)(?:\s+(?:not|never|just|already|always|ever|only|also|been|being|soon|\w+ly))*\s*$/i

/**
 * What a word on the page may be, likeliest first: itself, or a form of other
 * words, each only if the thesaurus has it.
 * @param before - The text just before it, to tell "walked" from "had walked", and "the walk" from "to walk".
 * @param after - The text just after it.
 */
export function readingsOf(data: Forms & Pick<WordData, 'meanings'>, onPage: string, before = '', after = ''): Reading[] {
  const word = onPage.toLowerCase().replace(/’/g, "'").replace(/'s$|'$/, '')
  const out: Reading[] = []
  const add = (r: Reading) => {
    if (data.words.has(r.word) && !out.some((o) => o.word === r.word && o.pos === r.pos)) out.push(r)
  }
  const past: WordForm = HELPERS.test(before) ? 'participle' : 'past'
  const verb = (w: string, form: WordForm) => add({ word: w, pos: 'v', form })
  if (data.words.has(word)) for (const pos of ['n', 'v', 'a', 'r'] as const) if (usesAs(data, word, pos)) out.push({ word, pos, form: 'base' })
  for (const { word: w, pos } of data.formOf.get(word) ?? []) {
    if (pos === 'n') add({ word: w, pos, form: 'plural' })
    else if (pos === 'a') add({ word: w, pos, form: /st$/.test(word) ? 'most' : 'more' })
    else if (pos === 'v') {
      if (word.endsWith('ing')) verb(w, 'ing')
      else if (word.endsWith('s') && !['was'].includes(word)) verb(w, 's')
      else {
        const [p, pp] = pasts(data, w)
        verb(w, p !== pp && word === pp ? 'participle' : p !== pp && word === p ? 'past' : past)
      }
    }
  }
  // Regular forms: undo the ending, and keep what the thesaurus knows and would put back the same way.
  const from = (end: RegExp, ...swaps: string[]) => (end.test(word) ? swaps.map((s) => word.replace(end, s)) : [])
  const undouble = (w: string) => (w.length > 2 && w.at(-1) === w.at(-2) ? [w.slice(0, -1)] : [])
  const regular = (stems: string[], pos: PartOfSpeech, form: WordForm) => {
    for (const s of stems) if (s.length > 1 && VOWEL.test(s.replace(/y/g, 'i')) && (inflect(data, s, pos, form) === word || inflect(data, s, pos, form, 'uk') === word)) add({ word: s, pos, form })
  }
  const s = [...from(/ies$/, 'y', 'ie'), ...from(/es$/, '', 'e'), ...from(/s$/, '')]
  regular(s, 'n', 'plural')
  regular(s, 'v', 's')
  const ed = [...from(/ied$/, 'y', 'ie'), ...from(/ed$/, '', 'e')]
  regular([...ed, ...ed.flatMap(undouble)], 'v', past)
  const ing = [...from(/ying$/, 'ie'), ...from(/ing$/, '', 'e')]
  regular([...ing, ...ing.flatMap(undouble)], 'v', 'ing')
  const er = [...from(/iest$|ier$/, 'y'), ...from(/est$|er$/, '', 'e')]
  regular([...er, ...er.flatMap(undouble)], 'a', word.endsWith('est') ? 'most' : 'more')
  // A phrase changes in its first word ("gave up") or its last ("street lamps"); "more elated" is a form of elated.
  const space = word.indexOf(' ')
  if (space > 0) {
    const [head, rest] = [word.slice(0, space), word.slice(space + 1)]
    const last = word.lastIndexOf(' ')
    if (head === 'more' || head === 'most') for (const pos of ['a', 'r'] as const) if (usesAs(data, rest, pos)) add({ word: rest, pos, form: head })
    for (const r of readingsOf(data, head, before)) if (r.pos === 'v' && r.form !== 'base') add({ word: `${r.word} ${rest}`, pos: 'v', form: r.form })
    for (const r of readingsOf(data, word.slice(last + 1))) if (r.pos === 'n' && r.form === 'plural') add({ word: `${word.slice(0, last)} ${r.word}`, pos: 'n', form: 'plural' })
  }
  // The likeliest first, and of two as likely, the one with more meanings.
  const wanted = likelyKind(before, after)
  const score = (r: Reading) => (r.pos === wanted ? 200 : 0) + (r.form === 'base' ? 0 : 100) + Math.min(usesAs(data, r.word, r.pos), 99)
  return out.sort((a, b) => score(b) - score(a))
}

/** How many meanings a word has as one part of speech. */
const usesAs = (data: Pick<WordData, 'words' | 'meanings'>, word: string, pos: PartOfSpeech) => (data.words.get(word) ?? []).filter((n) => data.meanings[n].startsWith(pos)).length

const BEFORE_VERB = /^(to|i|you|he|she|it|we|they|who|will|would|can|could|shall|should|may|might|must|do|does|did|let's|\w+n't|\w+'(ll|d|ve))$/
const BEFORE_NOUN = /^(the|a|an|my|your|his|her|its|our|their|this|that|these|those|some|any|no|every|each|in|on|at|of|with|from|into|\w+'s)$/
const BEFORE_ADJECTIVE = /^(very|so|too|quite|rather|more|most|is|are|was|were|am|be|been|seemed|felt|looked|became|grew)$/
const LITTLE = /^\s+(and|or|but|of|to|in|on|at|by|for|from|with|was|is|were|are|had|has|that|who|which|as|when|while|then|he|she|it|they|i|you|we|the|a|an)\b/i

/** The part of speech a word's neighbours suggest, if they do. */
function likelyKind(before: string, after: string): PartOfSpeech | null {
  const prev = /([\w'’]+)\s+$/.exec(before)?.[1].toLowerCase().replace(/’/g, "'") ?? ''
  if (BEFORE_VERB.test(prev)) return 'v'
  // "the dark house", but "the dark of the house".
  if (BEFORE_NOUN.test(prev)) return /^\s+[a-z]/i.test(after) && !LITTLE.test(after) ? 'a' : 'n'
  return BEFORE_ADJECTIVE.test(prev) ? 'a' : null
}

/** Whether a word is said with a vowel first, for "a" or "an". */
export function vowelSound(word: string): boolean {
  const w = word.toLowerCase()
  if (/^(hour|honou?r|honest|heir)/.test(w)) return true
  if (/^(uni(?!n|m)|us(e|u|ing)|uti|ub|eu|ewe|one\b|once\b|ura)/.test(w)) return false
  return /^[aeiou]/.test(w)
}
