import { useState } from 'react'
import type { CodexKind } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { Dialog, Select } from '@/ui'
import { finishImport, useImportStore } from './importStore'
import './import.css'

const KINDS: { value: CodexKind; label: string }[] = [
  { value: 'character', label: 'Character' },
  { value: 'location', label: 'Place' },
  { value: 'item', label: 'Item' },
  { value: 'faction', label: 'Faction' },
  { value: 'lore', label: 'Lore' },
]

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
  const projectTitle = useProjectStore((s) => s.project.title)
  const [into, setInto] = useState<'new' | 'current'>('new')
  if (!pending) return null
  const { fileName, manuscript, names } = pending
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
          <button className="primary" onClick={() => finishImport(into)}>
            {into === 'new' ? 'Import as a new project' : `Add ${manuscript.chapters.length === 1 ? 'the chapter' : `${manuscript.chapters.length} chapters`}`}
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
              : 'The chapters go after the ones already here. Ctrl+Z takes them out again.'}
          </p>
        </section>
      </div>
    </Dialog>
  )
}
