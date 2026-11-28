import { useEffect, useMemo } from 'react'
import { pickFile } from '@/lib/platform/pickFile'
import { Select } from '@/ui'
import { useExportDialogStore } from './exportDialogStore'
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
