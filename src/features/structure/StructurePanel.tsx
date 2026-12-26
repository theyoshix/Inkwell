import { useEffect, useRef, useState } from 'react'
import type { Id, Project, StructureId } from '@/domain/types'
import { useAiStore } from '@/features/ai/aiStore'
import { createProvider, modelErrorText } from '@/features/ai/providers'
import { useAvatarStore } from '@/features/lunaris/avatarStore'
import { useCompanionStore } from '@/features/lunaris/companionStore'
import { useProjectStore } from '@/features/project/projectStore'
import { Icon, Select } from '@/ui'
import { isOwnStructure } from './ownStructures'
import { activeStructure, beatName, beatPlacements, beatsOn, percent, placeBeat, setStructure, structuresOf, type Structure } from './structures'
import { useStructureStore } from './structureStore'
import { beatMessages, parseBeatSuggestions, type BeatSuggestion } from './suggestBeats'
import './structure.css'

/** The chapter Select's "no chapter" value. */
const NONE = '-'

const change = (fn: (p: Project) => Project, label: string) => useProjectStore.getState().change(fn, { label })

/**
 * The structure beside the outline, when one is turned on (Story menu): each
 * beat with where it usually falls, the chapter placed on it and where that
 * lands. The companion can suggest placements; each is only placed when the
 * writer says so.
 */
export function StructurePanel() {
  const kept = useProjectStore((s) => s.project.structure)
  const structure = activeStructure({ structure: kept })
  // Suggestions belong to one structure: start fresh when it changes.
  return structure ? <Panel key={structure.id} structure={structure} /> : null
}

function Panel({ structure }: { structure: Structure }) {
  const project = useProjectStore((s) => s.project)
  const companion = useCompanionStore((s) => s.active())
  const [suggestions, setSuggestions] = useState<BeatSuggestion[]>([])
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), [])

  const own = isOwnStructure(structure.id) ? structure.id : null
  const placements = beatPlacements(project)
  const chapterOptions = [
    { value: NONE, label: 'No chapter yet' },
    ...project.chapterOrder.flatMap((id, i) => (project.chapters[id] ? [{ value: id, label: `${i + 1} · ${project.chapters[id].title}` }] : [])),
  ]
  const nameOf = (id: Id) => `${project.chapterOrder.indexOf(id) + 1} · ${project.chapters[id]?.title ?? ''}`
  // Suggestions not yet taken, by beat (one already placed as suggested is dropped).
  const open = new Map(suggestions.filter((s) => project.structure?.beats?.[s.beatId] !== s.chapterId).map((s) => [s.beatId, s]))

  const place = (beatId: string, chapterId: Id | undefined) => change((p) => placeBeat(p, beatId, chapterId), 'place a chapter on a beat')
  const dismiss = (beatId: string) => setSuggestions((list) => list.filter((s) => s.beatId !== beatId))
  const placeAll = () => {
    const all = [...open.values()]
    change((p) => all.reduce((q, s) => placeBeat(q, s.beatId, s.chapterId), p), 'place suggested beats')
    setSuggestions([])
  }

  const suggest = async () => {
    if (busy) return
    setBusy(true)
    setStatus('')
    abort.current = new AbortController()
    const setMood = useAvatarStore.getState().setMood
    setMood('thinking')
    try {
      const now = useProjectStore.getState().project
      const provider = createProvider(useAiStore.getState().provider)
      let reply = ''
      for await (const chunk of provider.streamChat({ messages: beatMessages(now, structure), signal: abort.current.signal, temperature: 0.3, maxTokens: 1500 })) reply += chunk
      const found = parseBeatSuggestions(reply, now, structure).filter((s) => now.structure?.beats?.[s.beatId] !== s.chapterId)
      setSuggestions(found)
      setStatus(found.length ? '' : `Nothing new to suggest: the beats are where ${companion.name} would put them.`)
      setMood(found.length ? 'happy' : 'idle')
    } catch (err) {
      if (!abort.current?.signal.aborted) {
        setStatus(err instanceof Error && err.message.startsWith("The model's reply") ? "The model's reply couldn't be read. Try again." : modelErrorText(err))
        setMood('concerned')
      }
    } finally {
      abort.current = null
      setBusy(false)
      setTimeout(() => useAvatarStore.getState().setMood('idle'), 2000)
    }
  }

  return (
    <aside className="structure" aria-label={`${structure.name} beside the outline`} data-area="structure">
      <header className="structure-head">
        <Select<StructureId>
          className="structure-pick"
          value={structure.id}
          options={structuresOf(project).map((s) => ({ value: s.id, label: s.name }))}
          onChange={(id) => change((p) => setStructure(p, id), 'show a structure')}
          ariaLabel="Structure"
        />
        <button className="icon-btn" onClick={() => (own ? useStructureStore.getState().edit(own) : useStructureStore.getState().show())} data-tip={own ? 'Edit this structure' : 'All structures, and your own'} aria-label={own ? 'Edit this structure' : 'All structures'}>
          <Icon name="more" size={14} />
        </button>
        <button className="icon-btn" onClick={() => change((p) => setStructure(p, undefined), 'hide the structure')} data-tip="Hide the structure (placements are kept)" aria-label="Hide the structure">
          ×
        </button>
      </header>
      <p className="structure-hint">
        {structure.beats.length ? 'Place chapters on the beats they hit. Percentages are how far through the book, by words.' : 'No beats yet. Edit the structure to add some.'}
      </p>

      <ol className="structure-beats">
        {placements.map(({ beat, chapterId, lands, drift }) => {
          const idea = open.get(beat.id)
          return (
            <li key={beat.id} className={chapterId ? 'structure-beat structure-beat--placed' : 'structure-beat'}>
              <div className="structure-beat-top">
                <span className="structure-beat-name">{beatName(beat)}</span>
                <span className="structure-beat-at" data-tip="Where it usually falls">
                  ~{percent(beat.at)}
                </span>
              </div>
              {beat.about && <div className="structure-beat-about">{beat.about}</div>}
              <Select
                className={chapterId ? 'structure-chapter' : 'structure-chapter select--empty'}
                value={chapterId ?? NONE}
                options={chapterOptions}
                onChange={(v) => place(beat.id, v === NONE ? undefined : v)}
                ariaLabel={`Chapter on ${beatName(beat)}`}
              />
              {lands !== undefined && (
                <div className={drift ? 'structure-lands structure-lands--drift' : 'structure-lands'}>
                  Lands at {percent(lands)}
                  {drift && `, ${drift === 'late' ? 'later' : 'earlier'} than usual`}
                </div>
              )}
              {idea && (
                <div className="structure-idea">
                  <span className="structure-idea-text">
                    {companion.name}: <strong>{nameOf(idea.chapterId)}</strong>
                    {idea.why && ` · ${idea.why}`}
                  </span>
                  <span className="structure-idea-actions">
                    <button onClick={() => place(beat.id, idea.chapterId)}>Place</button>
                    <button className="icon-btn" onClick={() => dismiss(beat.id)} aria-label="Dismiss the suggestion" data-tip="Dismiss">
                      ×
                    </button>
                  </span>
                </div>
              )}
            </li>
          )
        })}
      </ol>

      <footer className="structure-foot">
        {open.size > 1 && (
          <button onClick={placeAll} data-tip="One undo step">
            Place all {open.size}
          </button>
        )}
        <button onClick={() => void suggest()} disabled={busy || project.chapterOrder.length === 0 || structure.beats.length === 0} data-tip="From chapter titles, synopses and scene summaries">
          {busy ? 'Asking…' : `Ask ${companion.name} where the beats fall`}
        </button>
        {busy && <button onClick={() => abort.current?.abort()}>Stop</button>}
        {status && (
          <p className="structure-status" role="status">
            {status}
          </p>
        )}
      </footer>
    </aside>
  )
}

/** The beats a chapter is placed on, as small tags under its synopsis in the outline. */
export function BeatTags({ chapterId }: { chapterId: Id }) {
  const structure = useProjectStore((s) => s.project.structure)
  const beats = beatsOn({ structure }, chapterId)
  if (!beats.length) return null
  return (
    <span className="structure-tags" aria-label="Beats">
      {beats.map((b) => (
        <span key={b.id} className="structure-tag">
          ◆ {beatName(b)}
        </span>
      ))}
    </span>
  )
}
