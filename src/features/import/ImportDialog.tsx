import { useState } from 'react'
import type { CodexKind } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { Dialog, Select } from '@/ui'
import type { KeywordRole } from './bringIn'
import { finishImport, useImportStore, type ScrivenerPending } from './importStore'
import './import.css'

const KINDS: { value: CodexKind; label: string }[] = [
  { value: 'character', label: 'Character' },
  { value: 'location', label: 'Place' },
  { value: 'item', label: 'Item' },
  { value: 'faction', label: 'Faction' },
  { value: 'lore', label: 'Lore' },
]

const ROLES: { value: KeywordRole; label: string }[] = [
  { value: 'thread', label: 'Plot thread' },
  ...KINDS,
  { value: 'skip', label: 'Leave out' },
]

/** Names listed before "and n more". */
const LISTED = 6

/** Some names, then how many more. */
const listed = (names: string[]) => (names.length > LISTED ? `${names.slice(0, LISTED).join(', ')} and ${names.length - LISTED} more` : names.join(', '))

/** Chapters listed before "and n more". */
const CHAPTERS_SHOWN = 8

/**
 * Reviewing an import before it happens: the chapters found, the names found
 * (tick the ones to add to the codex, and say what each is), and whether it
 * becomes a new project or joins this one.
 */
export function ImportDialog() {
  const pending = useImportStore((s) => s.pending)
  const { setNames, cancel } = useImportStore()
  const finishing = useImportStore((s) => s.finishing)
  const projectTitle = useProjectStore((s) => s.project.title)
  const [into, setInto] = useState<'new' | 'current'>('new')
  if (!pending) return null
  const { fileName, manuscript, names, scrivener } = pending
  const shown = manuscript.chapters.slice(0, CHAPTERS_SHOWN)
  const more = manuscript.chapters.length - shown.length
  const adding = names.filter((n) => n.add).length

  return (
    <Dialog
      title={`Import “${fileName}”`}
      width={620}
      onClose={cancel}
      initialFocus="action"
      actions={
        <>
          <button onClick={cancel}>Cancel</button>
          <button className="primary" disabled={finishing} onClick={() => void finishImport(into)}>
            {finishing ? 'Bringing it in…' : into === 'new' ? 'Import as a new project' : `Add ${manuscript.chapters.length === 1 ? 'the chapter' : `${manuscript.chapters.length} chapters`}`}
          </button>
        </>
      }
    >
      <div className="import">
        <section>
          <h3>
            {manuscript.chapters.length === 1 ? 'One chapter' : `${manuscript.chapters.length} chapters`} · {manuscript.wordCount.toLocaleString()} words
            <span className="import-how">{manuscript.chapters.length > 1 ? `split by ${manuscript.splitBy}` : manuscript.splitBy}</span>
          </h3>
          <ol className="import-chapters">
            {shown.map((c, i) => (
              <li key={i}>
                <span className="import-ch-title">{c.title}</span>
                <span className="import-ch-words">{c.wordCount.toLocaleString()} words</span>
              </li>
            ))}
          </ol>
          {more > 0 && <p className="import-more">and {more} more</p>}
        </section>

        {scrivener && <FromScrivener scrivener={scrivener} notes={manuscript.chapters.reduce((n, c) => n + (c.notes?.length ?? 0), 0)} />}

        <section>
          <h3>
            Names found <span className="import-how">{names.length ? `${adding} to add to the codex` : 'none that look like names'}</span>
          </h3>
          {names.length > 0 && (
            <ul className="import-names">
              {names.map((n, i) => (
                <li key={n.name} className={n.add ? 'import-name import-name--on' : 'import-name'}>
                  <label>
                    <input type="checkbox" checked={n.add} onChange={(e) => setNames(names.map((x, j) => (j === i ? { ...x, add: e.target.checked } : x)))} />
                    <span className="import-name-text">
                      {n.name}
                      {n.aliases.length > 0 && <span className="import-name-also"> · {n.aliases.join(', ')}</span>}
                    </span>
                    <span className="import-name-count">{n.count}×</span>
                  </label>
                  <Select
                    value={n.kind}
                    options={KINDS}
                    ariaLabel={`What ${n.name} is`}
                    onChange={(kind) => setNames(names.map((x, j) => (j === i ? { ...x, kind, add: true } : x)))}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h3>Bring it in</h3>
          <div className="import-into" role="radiogroup" aria-label="Where it goes">
            <button role="radio" aria-checked={into === 'new'} className={into === 'new' ? 'toggle--on' : ''} onClick={() => setInto('new')}>
              As a new project
            </button>
            <button role="radio" aria-checked={into === 'current'} className={into === 'current' ? 'toggle--on' : ''} onClick={() => setInto('current')}>
              Into “{projectTitle}”
            </button>
          </div>
          <p className="import-note">
            {into === 'new'
              ? 'It opens as a new project; use File → Save as… to keep it in a folder.'
              : 'The chapters go after the ones already here. Ctrl+Z takes back the rest of the import; the chapters stay, like any chapter with writing in it, until you delete them.'}
          </p>
        </section>
      </div>
    </Dialog>
  )
}

/**
 * What a Scrivener project brings besides chapters: what each keyword becomes
 * (a plot thread, an entry linked to its chapters, or nothing), and the
 * sketches, research and notes that come along.
 */
function FromScrivener({ scrivener, notes }: { scrivener: ScrivenerPending; notes: number }) {
  const setKeywords = useImportStore((s) => s.setKeywords)
  const { keywords, sketches, research, leftOut } = scrivener
  const loose = scrivener.notes.length
  return (
    <section>
      <h3>
        From the binder <span className="import-how">synopses, status and scene summaries come with the chapters</span>
      </h3>
      {keywords.length > 0 && (
        <>
          <p className="import-note">Keywords: what each one becomes.</p>
          <ul className="import-names">
            {keywords.map((k, i) => (
              <li key={k.name} className={k.role === 'skip' ? 'import-name' : 'import-name import-name--on'}>
                <span className="import-keyword">
                  <span className="import-name-text">{k.name}</span>
                  <span className="import-name-count">{k.count}×</span>
                </span>
                <Select
                  value={k.role}
                  options={ROLES}
                  ariaLabel={`What the keyword ${k.name} becomes`}
                  onChange={(role) => setKeywords(keywords.map((x, j) => (j === i ? { ...x, role } : x)))}
                />
              </li>
            ))}
          </ul>
        </>
      )}
      <ul className="import-extras">
        {sketches.length > 0 && (
          <li>
            {sketches.length === 1 ? 'A sketch goes' : `${sketches.length} sketches go`} to the codex: {listed(sketches.map((s) => s.name))}
          </li>
        )}
        {research.length > 0 && <li>{research.length === 1 ? 'A research document goes' : `${research.length} research documents go`} on the research shelf</li>}
        {notes > 0 && <li>{notes === 1 ? 'A document’s notes go on the canvas, linked to its chapter' : `${notes} documents’ notes go on the canvas, linked to their chapters`}</li>}
        {loose > 0 && <li>{loose === 1 ? 'A note from the Notes folder goes on the canvas' : `${loose} notes from the Notes folder go on the canvas`}</li>}
        {leftOut.length > 0 && <li className="import-left-out">Left out: {listed(leftOut)}</li>}
      </ul>
    </section>
  )
}
