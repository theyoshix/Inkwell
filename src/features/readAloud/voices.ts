/**
 * The voices reading aloud can use: only the ones on this computer. A webview
 * may also offer online voices, which send the text away to be spoken; those
 * are never listed or used.
 */
import type { HouseStyle } from '@/domain/types'

/** What's needed of a voice to list it and choose one. */
export type Voice = Pick<SpeechSynthesisVoice, 'voiceURI' | 'name' | 'lang' | 'localService' | 'default'>

/** How long to wait for the system's list of voices, which can arrive late. */
const VOICES_WAIT_MS = 2000

/** The voices on this computer (none if the webview can't speak). */
export async function localVoices(): Promise<SpeechSynthesisVoice[]> {
  if (typeof speechSynthesis === 'undefined') return []
  const speech = speechSynthesis
  if (!speech.getVoices().length) {
    await new Promise<void>((resolve) => {
      const done = () => {
        clearTimeout(timer)
        speech.removeEventListener('voiceschanged', done)
        resolve()
      }
      const timer = setTimeout(done, VOICES_WAIT_MS)
      speech.addEventListener('voiceschanged', done)
    })
  }
  return speech.getVoices().filter((v) => v.localService)
}

/** The language a book is written in, as a voice would call it ("en-GB", "de-DE"). */
export function bookLanguage(style: HouseStyle | undefined): string {
  if (!style?.language) return style?.spelling === 'uk' ? 'en-GB' : 'en-US'
  // An added dictionary is `own:` and its file name: own:de_DE_frami.
  const [language, region] = style.language.replace(/^own:/, '').split(/[-_]/)
  return region && /^[A-Za-z]{2}$/.test(region) ? `${language}-${region.toUpperCase()}` : language
}

const tag = (lang: string) => lang.replace('_', '-').toLowerCase()
const base = (lang: string) => tag(lang).split('-')[0]

/**
 * The voice to read a book with: the writer's choice if it speaks the book's
 * language, else one that does (its own region first), else their choice or
 * the system's default anyway.
 */
export function pickVoice<V extends Voice>(voices: V[], chosen: string, language: string): V | undefined {
  const theirs = voices.find((v) => v.voiceURI === chosen)
  if (theirs && base(theirs.lang) === base(language)) return theirs
  const speaks = voices.filter((v) => base(v.lang) === base(language))
  const usual = (list: V[]) => list.find((v) => v.default) ?? list[0]
  return usual(speaks.filter((v) => tag(v.lang) === tag(language))) ?? usual(speaks) ?? theirs ?? usual(voices)
}

/**
 * A voice's name as the picker shows it: "Microsoft Zira - English (United
 * States)" is "Zira", with its language ("Zira (en-US)") when the list has
 * more than one.
 */
export function voiceLabel(voice: Voice, list: Voice[]): string {
  const name = voice.name.replace(/^Microsoft\s+/, '').replace(/\s+-\s+.*$/, '').replace(/\s+Desktop$/, '')
  return list.some((v) => tag(v.lang) !== tag(voice.lang)) ? `${name} (${voice.lang.replace('_', '-')})` : name
}
