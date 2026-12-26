import { useEffect, useMemo } from 'react'
import { kindPlural, kindsOf } from '@/domain/kinds'
import type { CodexKind, Id, Project } from '@/domain/types'
import { changesOf } from '@/features/codex/facts'
import { pickFile } from '@/lib/platform/pickFile'
import { Select } from '@/ui'
import { bibleDetails, bibleEntries, type BibleChoice, type CodexPart, type FactsShown } from './codexBible'
import { useExportDialogStore } from './exportDialogStore'
import { BOOK_FONTS, PRINT_LEADING, PRINT_SIZES, TRIM_SIZES, type PrintOptions } from './print/printOptions'
import { DOCX_FONTS, imageMime, READING_COPY, STANDARD_MANUSCRIPT, type DocxOptions } from './options'

const PAGE_SIZES = [
  { value: 'letter' as const, label: 'US Letter' },
  { value: 'a4' as const, label: 'A4' },
]
const SPACINGS = [
  { value: '1', label: 'Single' },
  { value: '1.5', label: '1.5 lines' },
  { value: '2', label: 'Double' },
]
const same = (a: DocxOptions, b: DocxOptions) => (Object.keys(a) as (keyof DocxOptions)[]).every((k) => a[k] === b[k])

/**
 * Page layout in the Export dialog (Word and PDF share it): two presets plus
 * each setting. `pdf` notes that PDF sets every font but Courier in Times.
 */
export function DocxLayout({ value, onChange, pdf = false }: { value: DocxOptions; onChange: (v: DocxOptions) => void; pdf?: boolean }) {
  const set = (patch: Partial<DocxOptions>) => onChange({ ...value, ...patch })
  return (
    <fieldset className="export-options">
      <legend>Layout</legend>
      <div className="export-presets">
        <button
          className={same(value, STANDARD_MANUSCRIPT) ? 'export-preset--on' : ''}
          onClick={() => onChange(STANDARD_MANUSCRIPT)}
          data-tip="Double spaced, running header, word count: for agents and editors"
        >
          Standard manuscript
        </button>
        <button
          className={same(value, READING_COPY) ? 'export-preset--on' : ''}
          onClick={() => onChange(READING_COPY)}
          data-tip="1.5 spacing, no header: for reading and sharing"
        >
          Reading copy
        </button>
      </div>
      <div className="export-row">
        <label>
          Page
          <Select value={value.pageSize} options={PAGE_SIZES} onChange={(pageSize) => set({ pageSize })} ariaLabel="Page size" />
        </label>
        <label>
          Font
          <Select value={value.font} options={DOCX_FONTS.map((f) => ({ value: f, label: f }))} onChange={(font) => set({ font })} ariaLabel="Font" />
        </label>
        <label>
          Spacing
          <Select
            value={String(value.lineSpacing)}
            options={SPACINGS}
            onChange={(s) => set({ lineSpacing: Number(s) as DocxOptions['lineSpacing'] })}
            ariaLabel="Line spacing"
          />
        </label>
      </div>
      <label className="export-check">
        <input type="checkbox" checked={value.header} onChange={(e) => set({ header: e.target.checked })} />
        Header with surname, title and page number
      </label>
      <label className="export-check">
        <input type="checkbox" checked={value.wordCountOnTitle} onChange={(e) => set({ wordCountOnTitle: e.target.checked })} />
        Approximate word count on the title page
      </label>
      {pdf && value.font !== 'Times New Roman' && value.font !== 'Courier New' && (
        <span className="muted export-note">PDF uses Times for {value.font}: only Times and Courier are built into every PDF reader.</span>
      )}
    </fieldset>
  )
}

/** How a printed book is set, in the Export dialog. The margins follow from its size and how many pages it comes to. */
export function PrintLayout({ value, onChange }: { value: PrintOptions; onChange: (v: PrintOptions) => void }) {
  const set = (patch: Partial<PrintOptions>) => onChange({ ...value, ...patch })
  const check = (field: 'justify' | 'chaptersOnRight' | 'runningHeads', label: string) => (
    <label className="export-check">
      <input type="checkbox" checked={value[field]} onChange={(e) => set({ [field]: e.target.checked })} />
      {label}
    </label>
  )
  return (
    <fieldset className="export-options">
      <legend>The book</legend>
      <div className="export-row">
        <label>
          Size
          <Select value={value.trim} options={TRIM_SIZES.map((t) => ({ value: t.id, label: t.label }))} onChange={(trim) => set({ trim })} ariaLabel="Book size" />
        </label>
        <label>
          Font
          <Select value={value.font} options={BOOK_FONTS.map((f) => ({ value: f.id, label: f.label }))} onChange={(font) => set({ font })} ariaLabel="Font" />
        </label>
      </div>
      <div className="export-row">
        <label>
          Type size
          <Select value={String(value.size)} options={PRINT_SIZES.map((s) => ({ value: String(s), label: `${s} pt` }))} onChange={(s) => set({ size: Number(s) as PrintOptions['size'] })} ariaLabel="Type size" />
        </label>
        <label>
          Spacing
          <Select value={String(value.leading)} options={PRINT_LEADING.map((l) => ({ value: String(l.value), label: l.label }))} onChange={(l) => set({ leading: Number(l) as PrintOptions['leading'] })} ariaLabel="Line spacing" />
        </label>
      </div>
      {check('justify', 'Straight right edge (justified)')}
      {check('chaptersOnRight', 'Start every chapter on a right-hand page')}
      {check('runningHeads', 'Author and title at the top of the pages')}
      <span className="muted export-note">Margins are set for you: the inside one widens as the book gets thicker.</span>
    </fieldset>
  )
}

/** EPUB cover in the Export dialog: preview, choose, remove. Kept for the session. */
export function CoverPicker({ onError }: { onError: (message: string) => void }) {
  const cover = useExportDialogStore((s) => s.cover)
  const setCover = useExportDialogStore((s) => s.setCover)
  const preview = useMemo(
    () => (cover ? URL.createObjectURL(new Blob([new Uint8Array(cover.bytes)], { type: cover.mime })) : null),
    [cover],
  )
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview)
  }, [preview])

  const choose = async () => {
    try {
      const file = await pickFile({ title: 'Choose a cover image', filterName: 'Images', extensions: ['jpg', 'jpeg', 'png'] })
      if (!file) return
      const mime = imageMime(file.bytes)
      if (!mime) return onError(`${file.name} isn't a JPEG or PNG image.`)
      onError('')
      setCover({ name: file.name, mime, bytes: file.bytes })
    } catch (err) {
      onError(`Couldn't read the image: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  return (
    <fieldset className="export-options">
      <legend>Cover</legend>
      <div className="export-cover">
        {preview ? <img src={preview} alt="Cover preview" /> : <div className="export-cover-empty">No cover</div>}
        <div className="export-cover-side">
          <span className="muted">{cover ? cover.name : 'JPEG or PNG. Stores recommend about 1600 × 2560 pixels.'}</span>
          <span className="export-cover-buttons">
            <button onClick={() => void choose()}>{cover ? 'Change…' : 'Choose image…'}</button>
            {cover && <button onClick={() => setCover(null)}>Remove</button>}
          </span>
        </div>
      </div>
    </fieldset>
  )
}

/**
 * The codex part in the Export dialog: which kinds and details go in, and
 * how details that change over the story are shown.
 * @param chosen The chapters chosen, in book order (an appendix can hold only the entries in them).
 */
export function CodexOptions({ part, value, onChange, project, chosen }: { part: CodexPart; value: BibleChoice; onChange: (v: BibleChoice) => void; project: Project; chosen: Id[] }) {
  const set = (patch: Partial<BibleChoice>) => onChange({ ...value, ...patch })
  const scope = { chapterIds: part === 'appendix' && value.onlyAppearing ? chosen : undefined }
  const every = bibleEntries(project, scope)
  const kinds = kindsOf(project).filter((k) => every.some((e) => e.kind === k.id))
  const picked = new Set(value.kinds ?? kinds.map((k) => k.id))
  const inScope = { ...scope, ...(value.kinds && { kinds: value.kinds }) }
  const entries = value.kinds ? bibleEntries(project, inScope) : every
  const details = bibleDetails(project, inScope)
  const changing = entries.some((e) => changesOf(e, project).length > 0)
  const leftOut = new Set(value.leaveOut.map((d) => d.toLowerCase()))

  const toggleKind = (id: CodexKind) => {
    const next = new Set(picked)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    set({ kinds: kinds.every((k) => next.has(k.id)) ? null : kinds.filter((k) => next.has(k.id)).map((k) => k.id) })
  }
  const toggleDetail = (detail: string) =>
    set({ leaveOut: leftOut.has(detail.toLowerCase()) ? value.leaveOut.filter((d) => d.toLowerCase() !== detail.toLowerCase()) : [...value.leaveOut, detail] })
  const facts: { value: FactsShown; label: string }[] = [
    { value: 'start', label: 'As they are at the start' },
    { value: 'end', label: part === 'appendix' ? 'As they stand after the last chosen chapter' : 'As they stand at the end of the book' },
    { value: 'all', label: 'Every change, chapter by chapter (gives the story away)' },
  ]

  return (
    <fieldset className="export-options">
      <legend>Entries</legend>
      {part === 'appendix' && (
        <label className="export-check">
          <input type="checkbox" checked={value.onlyAppearing} onChange={(e) => set({ onlyAppearing: e.target.checked })} />
          Only entries that appear in the chosen chapters
        </label>
      )}
      {kinds.length > 0 ? (
        <div className="export-picks" role="group" aria-label="Kinds of entry">
          {kinds.map((k) => (
            <label key={k.id} className="export-check">
              <input type="checkbox" checked={picked.has(k.id)} onChange={() => toggleKind(k.id)} />
              {kindPlural(k)} <span className="muted">{every.filter((e) => e.kind === k.id).length}</span>
            </label>
          ))}
        </div>
      ) : (
        <span className="muted export-note">{part === 'appendix' && value.onlyAppearing ? 'No codex entry appears in the chosen chapters.' : 'The codex has no entries yet.'}</span>
      )}
      {details.length > 0 && (
        <div className="export-picks" role="group" aria-label="Details">
          <span className="export-picks-head">Details</span>
          {details.map((d) => (
            <label key={d} className="export-check">
              <input type="checkbox" checked={!leftOut.has(d.toLowerCase())} onChange={() => toggleDetail(d)} />
              {d}
            </label>
          ))}
        </div>
      )}
      {changing && (
        <label>
          Details that change in the story
          <Select value={value.facts} options={facts} onChange={(f) => set({ facts: f })} ariaLabel="Details that change in the story" />
        </label>
      )}
      {entries.length > 0 && <span className="muted export-note">{entries.length === 1 ? '1 entry' : `${entries.length} entries`}, by kind, each with its other names, summary, details and connections.</span>}
    </fieldset>
  )
}
