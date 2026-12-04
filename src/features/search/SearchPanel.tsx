import { kindInfo } from '@/domain/kinds'
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useFindBarStore } from '@/features/editor/find/findBarStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { fuzzyFilter } from '@/lib/text/fuzzy'
import { askConfirm, useKeys } from '@/ui'
import { replaceInProject } from './replaceInProject'
import { searchProject, type ProjectSearchResults, type Snippet } from './searchProject'
import { useSearchStore } from './searchStore'
import './search.css'

/** Most hits drawn in the list; the counts above it stay exact. */
const MAX_SHOWN = 400

const plural = (n: number, word: string) =>
  `${n.toLocaleString()} ${n === 1 ? word : word.endsWith('ch') ? `${word}es` : `${word}s`}`

/** The results with at most `max` hits in total, keeping group counts from the full results. */
function limitHits(results: ProjectSearchResults, max: number) {
  let left = max
  const cut = <T extends { hits: unknown[] }>(g: T): T & { total: number } => {
    const hits = g.hits.slice(0, Math.max(0, left))
    left -= hits.length
    return { ...g, hits, total: g.hits.length }
  }
  const chapters = results.chapters.map(cut)
  const codex = results.codex.map(cut)
  return { chapters, codex, truncated: results.chapterMatches + results.codexMatches > max }
}

function SnippetText({ s }: { s: Snippet }) {
  return (
    <span className="search-snippet">
      {s.before}
      <mark>{s.match}</mark>
      {s.after}
    </span>
  )
}

/**
 * Project-wide search (Ctrl+Shift+F), shown in place of the binder.
 * Searches every chapter and the codex; clicking a chapter match opens it
 * with the find bar on that match. Replace all changes chapters only.
 */
export function SearchPanel() {
  const search = useSearchStore()
  const replaceKeys = useKeys('search.projectReplace')
  const project = useProjectStore((s) => s.project)
  const inputRef = useRef<HTMLInputElement>(null)
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set())
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  const { query, caseSensitive, wholeWord } = search
  const options = useMemo(() => ({ query, caseSensitive, wholeWord }), [query, caseSensitive, wholeWord])
  // Typing stays responsive in big projects: results catch up a moment later.
  const deferred = useDeferredValue(options)
  const deferredProject = useDeferredValue(project)
  const results = useMemo(() => searchProject(deferredProject, deferred), [deferredProject, deferred])
  const shown = useMemo(() => limitHits(results, MAX_SHOWN), [results])

  useEffect(() => {
    inputRef.current?.select()
  }, [search.focusRequest])

  // "Go to": chapters and codex entries whose names match, above the text matches.
  const places = useMemo(
    () => [
      ...project.chapterOrder.map((id, i) => ({ id, kind: 'chapter' as const, name: project.chapters[id]?.title ?? '', detail: `Chapter ${i + 1}` })),
      ...Object.values(project.codex).map((e) => ({ id: e.id, kind: e.kind, name: e.name, detail: e.kind })),
    ],
    [project],
  )
  const goTo = useMemo(() => (query.trim() ? fuzzyFilter(query.trim(), places, (p) => p.name).slice(0, 6) : []), [query, places])
  const open = (place: (typeof places)[number]) => {
    if (place.kind === 'chapter') useWorkspaceStore.getState().openChapter(place.id)
    else openEntry(place.id)
  }

  const toggleGroup = (id: string) =>
    setCollapsed((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const openChapterMatch = (chapterId: string, index: number) => {
    useWorkspaceStore.getState().openChapter(chapterId)
    useFindBarStore.getState().showMatch({ ...options, chapterId, index })
  }
  const openEntry = (entryId: string) => {
    const ws = useWorkspaceStore.getState()
    ws.showCanvas()
    ws.focusCard(entryId)
    ws.inspectEntry(entryId)
  }

  const replaceAll = async () => {
    const { chapterMatches, chapters } = results
    const ok = await askConfirm({
      title: 'Replace in all chapters?',
      message:
        `Replace ${plural(chapterMatches, 'match')} of “${query}” with “${search.replacement}” in ${plural(chapters.length, 'chapter')}? ` +
        'Each chapter is snapshotted first, so you can restore it from Snapshots. Codex entries aren’t changed.',
      confirmLabel: 'Replace all',
      danger: true,
    })
    if (!ok) return
    setBusy(true)
    try {
      const done = await replaceInProject(options, search.replacement)
      setStatus(`Replaced ${plural(done.replaced, 'match')} in ${plural(done.chapters, 'chapter')}.`)
    } catch (err) {
      setStatus(`Replace failed: ${err instanceof Error ? err.message : String(err)}`)
    } finally {
      setBusy(false)
    }
  }

  const stale = deferred !== options

  return (
    <nav
      className="search-panel"
      aria-label="Find"
      data-area="search"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          search.close()
        }
      }}
    >
      <div className="binder-head">
        <span>Find</span>
        <button className="icon-btn" onClick={search.close} aria-label="Close Find" data-tip="Back to chapters" data-tip-keys="Esc">×</button>
      </div>

      <div className="search-fields">
        <div className="search-row">
          <button
            className={`icon-btn find-toggle ${search.replaceMode ? 'find-toggle--on' : ''}`}
            onClick={() => search.set({ replaceMode: !search.replaceMode })}
            aria-label="Toggle replace"
            aria-pressed={search.replaceMode}
            data-tip="Replace"
            data-tip-keys={replaceKeys}
          >
            ⇄
          </button>
          <input
            ref={inputRef}
            autoFocus
            value={query}
            placeholder="A chapter, note or passage"
            aria-label="Find a chapter, note or passage"
            onChange={(e) => { search.set({ query: e.target.value }); setStatus('') }}
            onKeyDown={(e) => {
              // Enter goes to the best-matching chapter or entry (jump), unless replacing.
              if (e.key === 'Enter' && !search.replaceMode && goTo[0]) {
                e.preventDefault()
                open(goTo[0])
              }
            }}
          />
        </div>
        {search.replaceMode && (
          <div className="search-row search-row--indent">
            <input
              value={search.replacement}
              placeholder="Replace with"
              aria-label="Replace with"
              onChange={(e) => { search.set({ replacement: e.target.value }); setStatus('') }}
            />
          </div>
        )}
        <div className="search-row search-row--indent">
          <button
            className={`icon-btn find-toggle ${caseSensitive ? 'find-toggle--on' : ''}`}
            onClick={() => search.set({ caseSensitive: !caseSensitive })}
            aria-pressed={caseSensitive}
            aria-label="Match case"
            data-tip="Match case"
          >
            Aa
          </button>
          <button
            className={`icon-btn find-toggle ${wholeWord ? 'find-toggle--on' : ''}`}
            onClick={() => search.set({ wholeWord: !wholeWord })}
            aria-pressed={wholeWord}
            aria-label="Whole words"
            data-tip="Whole words only"
          >
            <u>ab</u>
          </button>
          <span className="search-fill" />
          {search.replaceMode && (
            <button
              disabled={busy || stale || !results.chapterMatches}
              onClick={() => void replaceAll()}
              data-tip="Replace in every chapter (snapshots first)"
            >
              {busy ? 'Replacing…' : 'Replace all'}
            </button>
          )}
        </div>
      </div>

      <div className="search-summary" aria-live="polite">
        {status ||
          (query
            ? results.chapterMatches || results.codexMatches
              ? [
                  results.chapterMatches && `${plural(results.chapterMatches, 'match')} in ${plural(results.chapters.length, 'chapter')}`,
                  results.codexMatches && `${results.codexMatches.toLocaleString()} in the codex`,
                ].filter(Boolean).join(' · ')
              : 'No results'
            : 'Type a name to jump there, or words to find every passage.')}
      </div>

      <div className={`search-results ${stale ? 'search-results--stale' : ''}`}>
        {goTo.length > 0 && (
          <>
            <div className="search-section">Go to</div>
            <ul className="search-goto">
              {goTo.map((p, i) => (
                <li key={p.id}>
                  <button className={i === 0 ? 'search-hit search-goto-item search-goto-item--first' : 'search-hit search-goto-item'} onClick={() => open(p)} data-tip-keys={i === 0 && !search.replaceMode ? 'Enter' : undefined} data-tip={i === 0 && !search.replaceMode ? 'Best match' : undefined}>
                    {p.kind === 'chapter' ? <span className="search-goto-chapter" aria-hidden /> : <span className={`search-kind search-kind--${p.kind}`} aria-hidden />}
                    <span className="search-goto-name">{p.name}</span>
                    <span className="search-count">{p.detail}</span>
                  </button>
                </li>
              ))}
            </ul>
            {(shown.chapters.length > 0 || shown.codex.length > 0) && <div className="search-section">Passages</div>}
          </>
        )}
        {shown.chapters.map((c) => (
          <section key={c.chapterId} className="search-group">
            <button className="search-group-head" onClick={() => toggleGroup(c.chapterId)} aria-expanded={!collapsed.has(c.chapterId)}>
              <span className="search-caret">{collapsed.has(c.chapterId) ? '▸' : '▾'}</span>
              <span className="search-group-title">{c.title}</span>
              <span className="search-count">{c.total}</span>
            </button>
            {!collapsed.has(c.chapterId) && (
              <ul>
                {c.hits.map((h) => (
                  <li key={h.index}>
                    <button className="search-hit" onClick={() => openChapterMatch(c.chapterId, h.index)}>
                      <SnippetText s={h} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}

        {shown.codex.length > 0 && <div className="search-section">Codex</div>}
        {shown.codex.map((e) => (
          <section key={e.entryId} className="search-group">
            <button className="search-group-head" onClick={() => toggleGroup(e.entryId)} aria-expanded={!collapsed.has(e.entryId)}>
              <span className="search-caret">{collapsed.has(e.entryId) ? '▸' : '▾'}</span>
              <span className={`search-kind search-kind--${e.kind}`} aria-label={kindInfo(project, e.kind).label} />
              <span className="search-group-title">{e.name}</span>
              <span className="search-count">{e.total}</span>
            </button>
            {!collapsed.has(e.entryId) && (
              <ul>
                {e.hits.map((h, i) => (
                  <li key={i}>
                    <button className="search-hit" onClick={() => openEntry(e.entryId)}>
                      <span className="search-field">{h.field}</span>
                      <SnippetText s={h} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}

        {shown.truncated && <p className="search-more">Showing the first {MAX_SHOWN}. Narrow the search to see the rest.</p>}
      </div>
    </nav>
  )
}
