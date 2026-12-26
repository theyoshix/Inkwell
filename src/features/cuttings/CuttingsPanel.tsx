import { useState } from 'react'
import { chapterTitleOf, cuttingsOf, shownCuttings } from './cuttings'
import type { Cutting } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { countWords } from '@/lib/text/words'
import { EmptyState, Icon, openMenuBelow, useKeys } from '@/ui'
import { clearCuttings, deleteCutting, putBack } from './cuttingsActions'
import { useCuttingsStore } from './cuttingsStore'
import './cuttings.css'

/**
 * The cuttings drawer, shown in place of the chapters: passages taken out of
 * the book, newest first, each to put back at the cursor. Those back in the
 * book are listed apart, to clear. Never exported or sent to the companion.
 */
export function CuttingsPanel() {
  const { query, setQuery, close } = useCuttingsStore()
  const project = useProjectStore((s) => s.project)
  const keys = useKeys('write.cutPassage')
  const total = cuttingsOf(project).length
  const { out, back } = shownCuttings(project, query)

  return (
    <nav
      className="cuttings-panel"
      aria-label="Cuttings"
      data-area="cuttings"
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || e.defaultPrevented) return
        e.preventDefault()
        close()
      }}
    >
      <div className="binder-head">
        <span>Cuttings</span>
        <button className="icon-btn" onClick={close} aria-label="Close Cuttings" data-tip="Back to chapters" data-tip-keys="Esc">
          ×
        </button>
      </div>
      {total > 0 && <input className="cuttings-find" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Look for…" aria-label="Look for words in the cuttings" />}
      <div className="cuttings-list-wrap">
        {total === 0 && (
          <EmptyState title="Nothing cut yet" compact>
            For passages that have to go but are too good to lose. Select one in a chapter and right-click → Move to cuttings{keys ? `, or press ${keys}` : ''}.
          </EmptyState>
        )}
        {total > 0 && !out.length && <p className="cuttings-none muted">{query.trim() ? `No cutting mentions “${query.trim()}”.` : 'Everything you cut is back in the book.'}</p>}
        {out.length > 0 && (
          <ul className="cuttings-list" aria-label="Cut from the book">
            {out.map((c) => (
              <CuttingCard key={c.id} cutting={c} />
            ))}
          </ul>
        )}
        {back.length > 0 && (
          <>
            <div className="cuttings-back-head">
              <h3>Back in the book</h3>
              <button onClick={() => clearCuttings(back.map((c) => c.id))} data-tip="Take these off the list; the book keeps them">
                Clear
              </button>
            </div>
            <ul className="cuttings-list cuttings-list--back" aria-label="Back in the book">
              {back.map((c) => (
                <CuttingCard key={c.id} cutting={c} back />
              ))}
            </ul>
          </>
        )}
      </div>
    </nav>
  )
}

/** Passages longer than this start folded. */
const FOLD_AT = 280

/** One cutting: its words, where it's from, and what can be done with it. */
function CuttingCard({ cutting, back = false }: { cutting: Cutting; back?: boolean }) {
  const project = useProjectStore((s) => s.project)
  const writing = useWorkspaceStore((s) => s.view === 'write' && !!s.activeChapterId)
  const openChapter = useWorkspaceStore((s) => s.openChapter)
  const [whole, setWhole] = useState(false)
  const long = cutting.text.length > FOLD_AT
  const words = countWords(cutting.text)
  const title = chapterTitleOf(project, cutting)
  const menu = () => [
    { label: 'Copy', onSelect: () => void navigator.clipboard.writeText(cutting.text.replace(/\n/g, '\n\n')) },
    // The book has these words, so there's nothing to ask about.
    { label: back ? 'Take off the list' : 'Delete…', danger: !back, onSelect: () => (back ? clearCuttings([cutting.id]) : void deleteCutting(cutting)) },
  ]
  return (
    <li className="cutting">
      <p className={long && !whole ? 'cutting-text cutting-text--folded' : 'cutting-text'}>{cutting.text}</p>
      {long && (
        <button className="cutting-more" aria-expanded={whole} onClick={() => setWhole(!whole)}>
          {whole ? 'Show less' : 'Show all'}
        </button>
      )}
      <p className="cutting-from muted">
        From{' '}
        {project.chapters[cutting.chapterId] ? (
          <button onClick={() => openChapter(cutting.chapterId)} data-tip="Open the chapter">
            {title}
          </button>
        ) : (
          title
        )}
        {' · '}
        <span>
          {words.toLocaleString()} {words === 1 ? 'word' : 'words'}
        </span>
        {' · '}
        <span>{new Date(cutting.cut).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
      </p>
      <div className="cutting-foot">
        <button disabled={!writing} onClick={() => putBack(cutting)} data-tip={writing ? 'Put it in at the cursor' : 'Open a chapter to put it in'}>
          {back ? 'Put in again' : 'Put back'}
        </button>
        <button className="icon-btn" aria-label="More" data-tip="More" onClick={(e) => openMenuBelow(e.currentTarget, menu())}>
          <Icon name="more" size={16} />
        </button>
      </div>
    </li>
  )
}
