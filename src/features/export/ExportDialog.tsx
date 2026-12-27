import { Fragment, lazy, Suspense, useState } from 'react'
import { bookSections, partName } from '@/features/parts/parts'
import { useProjectStore } from '@/features/project/projectStore'
import { askConfirm, askText, Dialog, saveFile, Select, showMessage } from '@/ui'
import { EXPORT_FORMATS, type ExportFormatId } from './formats'
import { CodexOptions, DocxLayout, MatterOptions, PrintLayout } from './ExportOptions'
import { bibleChapters, bibleEntries, bibleManuscript, bibleOptionsOf, bibleTitle, defaultBibleChoice, type BibleChoice, type CodexPart } from './codexBible'
import { notesOf } from '@/features/notes/notes'
import { coverOf } from '@/features/bookDetails/bookDetails'
import { buildManuscript, type NotePlacement } from './manuscript'
import { loadDocxOptions, loadNotePlacement, notePlacements, placementFor, saveDocxOptions, saveNotePlacement, type DocxOptions } from './options'
import type { PrintBook } from './print/printBook'
import { loadPrintOptions, savePrintOptions, type PrintOptions } from './print/printOptions'
import { loadBookDesign, saveBookDesign, type BookDesign } from './design/bookDesign'
import { DesignOptions } from './design/DesignOptions'
import { useExportDialogStore } from './exportDialogStore'
import { BUILTIN_PRESETS, hasDesign, loadOwnPresets, newPreset, presetNameProblem, presetOf, saveOwnPresets, type ExportSettings } from './presets'
import './export.css'

// Loaded when first asked for.
const PrintPreview = lazy(() => import('./preview/PrintPreview').then((m) => ({ default: m.PrintPreview })))
const EbookPreview = lazy(() => import('./preview/EbookPreview').then((m) => ({ default: m.EbookPreview })))

const LAST_FORMAT_KEY = 'inkwell:export-format'

const CODEX_PARTS: { value: CodexPart; label: string }[] = [
  { value: 'none', label: 'Leave it out' },
  { value: 'appendix', label: 'Add it after the chapters' },
  { value: 'only', label: 'Export only the codex (a series bible)' },
]

/** Export the manuscript: pick a format and chapters, then save the file. */
export function ExportDialog() {
  const open = useExportDialogStore((s) => s.open)
  const setOpen = useExportDialogStore((s) => s.setOpen)
  if (!open) return null
  return <ExportForm onClose={() => setOpen(false)} />
}

function lastFormat(): ExportFormatId {
  try {
    const saved = localStorage.getItem(LAST_FORMAT_KEY)
    if (EXPORT_FORMATS.some((f) => f.id === saved)) return saved as ExportFormatId
  } catch {
    // storage unavailable
  }
  return 'docx'
}

function ExportForm({ onClose }: { onClose: () => void }) {
  const project = useProjectStore((s) => s.project)
  const [formatId, setFormatId] = useState<ExportFormatId>(lastFormat)
  const [selected, setSelected] = useState(() => new Set(project.chapterOrder))
  const [includeTitles, setIncludeTitles] = useState(true)
  const [busy, setBusy] = useState<'export' | 'preview' | null>(null)
  const [preview, setPreview] = useState<{ book: PrintBook } | { epub: Uint8Array } | null>(null)
  const [error, setError] = useState('')
  const [docx, setDocx] = useState<DocxOptions>(loadDocxOptions)
  const [print, setPrint] = useState<PrintOptions>(loadPrintOptions)
  const [design, setDesign] = useState<BookDesign>(loadBookDesign)
  const [notes, setNotes] = useState<NotePlacement>(loadNotePlacement)
  const [matter, setMatter] = useState(true)
  const [codexPart, setCodexPart] = useState<CodexPart>('none')
  const [bible, setBible] = useState<BibleChoice>(() => defaultBibleChoice('none'))
  const [own, setOwn] = useState(loadOwnPresets)

  const format = EXPORT_FORMATS.find((f) => f.id === formatId)!
  const chapters = project.chapterOrder.map((id) => project.chapters[id]).filter(Boolean)
  const words = chapters.filter((c) => selected.has(c.id)).reduce((n, c) => n + c.wordCount, 0)
  const withNotes = chapters.some((c) => selected.has(c.id) && notesOf(c.content).some((note) => note.text.trim()))
  const placement = placementFor(formatId, notes)
  const chosen = project.chapterOrder.filter((id) => selected.has(id))
  const bibleOptions = bibleOptionsOf(codexPart, bible, chosen)
  const entryCount = codexPart === 'none' ? 0 : bibleEntries(project, bibleOptions).length
  const onlyCodex = codexPart === 'only'
  const presets = [...BUILTIN_PRESETS, ...own]
  const settings: ExportSettings = { format: formatId, docx, print, design, includeTitles, matter, notes, codex: codexPart, bible }
  const preset = presetOf(settings, presets)
  const applyPreset = (id: string) => {
    const chosenPreset = presets.find((p) => p.id === id)
    if (!chosenPreset) return
    const s = structuredClone(chosenPreset.settings)
    setFormatId(s.format)
    setDocx(s.docx)
    setPrint(s.print)
    setDesign(s.design)
    setIncludeTitles(s.includeTitles)
    setMatter(s.matter)
    setNotes(s.notes)
    setCodexPart(s.codex)
    setBible(s.bible)
  }
  const savePreset = async () => {
    const name = await askText({ title: 'Save as a preset', label: 'Name', placeholder: 'Contest entry', confirmLabel: 'Save' })
    if (name === null) return
    const problem = presetNameProblem(name, presets)
    if (problem) {
      setError(problem)
      return
    }
    setError('')
    const next = [...own, newPreset(name, settings)]
    setOwn(next)
    saveOwnPresets(next)
  }
  const deletePreset = async () => {
    if (!preset || preset.builtin) return
    // Not something undo can bring back, so it always asks (askDelete is for deletes undo can reverse).
    if (!(await askConfirm({ title: `Delete the preset “${preset.name}”?`, message: 'It’s deleted for good. Exports made with it aren’t touched.', confirmLabel: 'Delete', danger: true }))) return
    const next = own.filter((p) => p.id !== preset.id)
    setOwn(next)
    saveOwnPresets(next)
  }
  const chooseCodexPart = (part: CodexPart) => {
    setCodexPart(part)
    setBible(defaultBibleChoice(part))
  }

  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  /** A part's box: all of its chapters, or none if they were all in. */
  const togglePart = (ids: string[]) =>
    setSelected((s) => {
      const all = ids.every((id) => s.has(id))
      const next = new Set(s)
      for (const id of ids) if (all) next.delete(id)
        else next.add(id)
      return next
    })

  /** The manuscript as the dialog has it set. */
  const manuscriptNow = () => {
    const manuscript = onlyCodex ? bibleManuscript(project, bibleOptions) : buildManuscript(project, { chapterIds: chosen, includeTitles, notes: placement, matter: matter && hasDesign(formatId) })
    if (codexPart === 'appendix') manuscript.chapters.push(...bibleChapters(project, bibleOptions))
    return manuscript
  }
  const write = () => format.write(manuscriptNow(), { docx, epub: { cover: coverOf(project) ?? undefined }, print, design })

  const showPreview = async () => {
    setBusy('preview')
    setError('')
    try {
      // Setting a long book keeps the app busy for a moment: let the button say so first.
      await new Promise((resolve) => setTimeout(resolve, 30))
      if (formatId === 'print') setPreview({ book: await (await import('./print/printBook')).setPrintBook(manuscriptNow(), print, design) })
      else setPreview({ epub: (await write()).data as Uint8Array })
    } catch (err) {
      setError(`The preview failed: ${err instanceof Error ? err.message : String(err)}`)
    } finally {
      setBusy(null)
    }
  }

  const run = async () => {
    setBusy('export')
    setError('')
    try {
      const file = await write()
      const where = await saveFile({ ...file, filterName: format.label, extension: format.extension })
      if (!where) return // cancelled: keep the dialog open
      try {
        localStorage.setItem(LAST_FORMAT_KEY, formatId)
      } catch {
        // storage unavailable
      }
      if (formatId === 'docx' || formatId === 'pdf') saveDocxOptions(docx)
      if (formatId === 'print') savePrintOptions(print)
      if (hasDesign(formatId)) saveBookDesign(design)
      if (withNotes && !onlyCodex) saveNotePlacement(placement)
      onClose()
      const entries = entryCount === 1 ? '1 codex entry' : `${entryCount} codex entries`
      await showMessage({
        title: 'Exported',
        message: (onlyCodex
          ? `Saved ${bibleTitle(project)} (${entries}) to ${where}.`
          : `Saved ${chosen.length} chapters (${words.toLocaleString()} words)${codexPart === 'appendix' && entryCount ? ` and ${entries}` : ''} to ${where}.`) + (file.summary ? ` ${file.summary}` : ''),
        details: file.warnings,
      })
    } catch (err) {
      setError(`Export failed: ${err instanceof Error ? err.message : String(err)}`)
    } finally {
      setBusy(null)
    }
  }

  const nothing = onlyCodex ? entryCount === 0 : selected.size === 0

  return (<>
    <Dialog
      title="Export"
      onClose={onClose}
      width={500}
      actions={<>
        <button onClick={onClose}>Cancel</button>
        {hasDesign(formatId) && (
          <button disabled={!!busy || nothing} onClick={() => void showPreview()} data-tip="See the finished book page by page">
            {busy === 'preview' ? 'Setting the pages…' : 'Preview…'}
          </button>
        )}
        <button className="primary" disabled={!!busy || nothing} onClick={() => void run()}>
          {busy === 'export' ? 'Exporting…' : 'Export…'}
        </button>
      </>}
    >
      <div className="export-preset-row">
        <label>
          Preset
          <Select
            value={preset?.id ?? ''}
            options={[...(preset ? [] : [{ value: '', label: 'Your own settings' }]), ...presets.map((p) => ({ value: p.id, label: p.name }))]}
            onChange={applyPreset}
            ariaLabel="Preset"
          />
        </label>
        {preset && !preset.builtin ? (
          <button onClick={() => void deletePreset()}>Delete preset…</button>
        ) : (
          <button disabled={!!preset} onClick={() => void savePreset()} data-tip={preset ? undefined : 'Keep these settings under a name, for every book'}>
            Save as preset…
          </button>
        )}
      </div>
      {preset?.description && <span className="muted export-note">{preset.description}</span>}

      <label>
        Format
        <Select value={formatId} options={EXPORT_FORMATS.map((f) => ({ value: f.id, label: f.label }))} onChange={setFormatId} ariaLabel="Format" />
        <span className="muted">{format.description}</span>
      </label>

      {(formatId === 'docx' || formatId === 'pdf') && <DocxLayout value={docx} onChange={setDocx} pdf={formatId === 'pdf'} />}
      {formatId === 'print' && <PrintLayout value={print} onChange={setPrint} />}
      {hasDesign(formatId) && <DesignOptions value={design} onChange={setDesign} font={formatId === 'print' ? print.font : 'eb-garamond'} titles={includeTitles} />}
      {hasDesign(formatId) && <MatterOptions value={matter} onChange={setMatter} project={project} cover={formatId === 'epub'} />}

      <label>
        Codex
        <Select value={codexPart} options={CODEX_PARTS} onChange={chooseCodexPart} ariaLabel="Codex" />
      </label>
      {codexPart !== 'none' && <CodexOptions part={codexPart} value={bible} onChange={setBible} project={project} chosen={chosen} />}

      {!onlyCodex && (
        <>
        <div className="export-chapters">
          <div className="export-chapters-head">
            <span>Chapters <span className="muted">· {selected.size} of {chapters.length}, {words.toLocaleString()} words</span></span>
            <span>
              <button className="icon-btn" onClick={() => setSelected(new Set(project.chapterOrder))}>All</button>
              <button className="icon-btn" onClick={() => setSelected(new Set())}>None</button>
            </span>
          </div>
          <ul className="export-chapter-list">
            {bookSections(project).map(({ part, chapterIds }) => {
              const inPart = chapters.filter((c) => chapterIds.includes(c.id))
              const chosenHere = inPart.filter((c) => selected.has(c.id)).length
              return (
                <Fragment key={part?.id ?? 'loose'}>
                  {part && inPart.length > 0 && (
                    <li>
                      <label className="export-check export-check--part">
                        <input
                          type="checkbox"
                          checked={chosenHere === inPart.length}
                          ref={(el) => {
                            if (el) el.indeterminate = chosenHere > 0 && chosenHere < inPart.length
                          }}
                          onChange={() => togglePart(inPart.map((c) => c.id))}
                        />
                        <span className="export-chapter-title">{partName(part)}</span>
                      </label>
                    </li>
                  )}
                  {inPart.map((c) => (
                    <li key={c.id}>
                      <label className="export-check">
                        <input type="checkbox" checked={selected.has(c.id)} onChange={() => toggle(c.id)} />
                        <span className="export-chapter-title">{chapters.indexOf(c) + 1}. {c.title}</span>
                        <span className="muted">{c.wordCount.toLocaleString()}</span>
                      </label>
                    </li>
                  ))}
                </Fragment>
              )
            })}
          </ul>
        </div>

        <label className="export-check">
          <input type="checkbox" checked={includeTitles} onChange={(e) => setIncludeTitles(e.target.checked)} />
          {project.parts?.length ? 'Part and chapter titles as headings' : 'Chapter titles as headings'}
        </label>
        {withNotes && (
          <label>
            Notes
            <Select value={placement} options={notePlacements(formatId)} onChange={setNotes} ariaLabel="Where notes go" />
          </label>
        )}
        </>
      )}
      {error && <p className="export-error">{error}</p>}
    </Dialog>
    {preview && (
      <Suspense>
        {'book' in preview ? <PrintPreview book={preview.book} onClose={() => setPreview(null)} /> : <EbookPreview epub={preview.epub} onClose={() => setPreview(null)} />}
      </Suspense>
    )}
  </>)
}
