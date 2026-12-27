// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { defaultBibleChoice } from './codexBible'
import { designOf, PLAIN_DESIGN } from './design/bookDesign'
import { PRINT_DEFAULTS } from './print/printOptions'
import { READING_COPY, STANDARD_MANUSCRIPT } from './options'
import { BUILTIN_PRESETS, loadOwnPresets, newPreset, presetNameProblem, presetOf, saveOwnPresets, sameSettings, type ExportSettings } from './presets'

const settings = (more: Partial<ExportSettings> = {}): ExportSettings => ({
  format: 'docx',
  docx: STANDARD_MANUSCRIPT,
  print: PRINT_DEFAULTS,
  design: PLAIN_DESIGN,
  includeTitles: true,
  matter: true,
  notes: 'foot',
  codex: 'none',
  bible: defaultBibleChoice('none'),
  ...more,
})

describe('export presets', () => {
  beforeEach(() => localStorage.clear())

  it('come with a submission, an e-book, a print proof and a paperback', () => {
    expect(BUILTIN_PRESETS.map((p) => [p.name, p.settings.format])).toEqual([
      ['Submission', 'docx'],
      ['E-book', 'epub'],
      ['Print proof', 'pdf'],
      ['Paperback', 'print'],
    ])
    expect(presetOf(settings(), BUILTIN_PRESETS)?.id).toBe('submission')
    expect(presetOf(settings({ docx: READING_COPY }), BUILTIN_PRESETS)).toBeNull()
    expect(presetOf(settings({ format: 'print' }), BUILTIN_PRESETS)?.id).toBe('paperback')
    expect(presetOf(settings({ format: 'print', print: { ...PRINT_DEFAULTS, trim: 'a5' } }), BUILTIN_PRESETS)).toBeNull()
    expect(presetOf(settings({ format: 'epub', design: designOf('classic') }), BUILTIN_PRESETS)).toBeNull()
    expect(presetOf(settings({ design: designOf('classic') }), BUILTIN_PRESETS)?.id).toBe('submission')
  })

  it('compare only what the format uses', () => {
    // E-books have no page layout, and Markdown no foot of the page (notes go after the chapter either way).
    expect(sameSettings(settings({ format: 'epub' }), settings({ format: 'epub', docx: READING_COPY }))).toBe(true)
    expect(sameSettings(settings({ format: 'markdown', notes: 'foot' }), settings({ format: 'markdown', notes: 'chapter' }))).toBe(true)
    expect(sameSettings(settings({ format: 'pdf', notes: 'foot' }), settings({ format: 'pdf', notes: 'chapter' }))).toBe(false)
    // A bible on its own has no chapters, so titles and notes don't count; what goes in it does.
    const only = settings({ codex: 'only', bible: defaultBibleChoice('only') })
    expect(sameSettings(only, { ...only, includeTitles: false })).toBe(true)
    expect(sameSettings(only, { ...only, bible: { ...only.bible, leaveOut: ['Secret'] } })).toBe(false)
    expect(sameSettings({ ...only, bible: { ...only.bible, leaveOut: ['secret', 'Truth'] } }, { ...only, bible: { ...only.bible, leaveOut: ['truth', 'Secret'] } })).toBe(true)
  })

  it('are saved and read back, refusing a name in use and settings that can’t be read', () => {
    expect(presetNameProblem(' submission ', BUILTIN_PRESETS)).toBe('There’s already a preset called “submission”.')
    expect(presetNameProblem('', BUILTIN_PRESETS)).toBe('Give the preset a name.')
    const mine = newPreset(' Contest ', settings({ format: 'pdf', codex: 'appendix', bible: defaultBibleChoice('appendix') }))
    saveOwnPresets([...BUILTIN_PRESETS, mine])
    expect(loadOwnPresets()).toEqual([{ ...mine, name: 'Contest' }])

    localStorage.setItem(
      'inkwell:export-presets',
      JSON.stringify([
        { id: 'a', name: 'Odd', settings: { format: 'docx', docx: { font: 'Comic Sans', lineSpacing: 3 }, notes: 'nowhere', codex: 'sideways' } },
        { id: 'b', name: 'Bad format', settings: { format: 'rtf' } },
        { id: 'c', name: '  ', settings: settings() },
      ]),
    )
    expect(loadOwnPresets()).toEqual([{ id: 'a', name: 'Odd', settings: settings({ docx: READING_COPY }) }])
    localStorage.setItem('inkwell:export-presets', '{nope')
    expect(loadOwnPresets()).toEqual([])
  })
})
